use crate::modbus::Readings;
use anyhow::{Context, Result};
use serde::{Deserialize, Serialize};
use std::fs;
use std::io::{ErrorKind, Write};
use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

const SCHEMA_VERSION: u8 = 1;

#[derive(Debug, Deserialize, PartialEq, Serialize)]
#[serde(rename_all = "snake_case")]
enum Status {
    Current,
    Stale,
    Unavailable,
}

#[derive(Debug, Deserialize, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
struct Sample {
    sampled_at_ms: u64,
    readings: Readings,
}

#[derive(Debug, Deserialize, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Snapshot {
    schema_version: u8,
    status: Status,
    last_attempt_at_ms: Option<u64>,
    last_success: Option<Sample>,
}

impl Default for Snapshot {
    fn default() -> Self {
        Self {
            schema_version: SCHEMA_VERSION,
            status: Status::Unavailable,
            last_attempt_at_ms: None,
            last_success: None,
        }
    }
}

impl Snapshot {
    pub fn load(path: &Path) -> Result<Self> {
        let content = match fs::read(path) {
            Ok(content) => content,
            Err(error) if error.kind() == ErrorKind::NotFound => return Ok(Self::default()),
            Err(error) => return Err(error).context("Read previous snapshot"),
        };
        let snapshot: Self =
            serde_json::from_slice(&content).context("Decode previous snapshot")?;
        if snapshot.schema_version == SCHEMA_VERSION {
            Ok(snapshot)
        } else {
            Ok(Self::default())
        }
    }

    pub fn record(&mut self, collected_at_ms: u64, readings: Option<Readings>) {
        self.last_attempt_at_ms = Some(collected_at_ms);
        self.status = match readings {
            Some(readings) => {
                self.last_success = Some(Sample {
                    sampled_at_ms: collected_at_ms,
                    readings,
                });
                Status::Current
            }
            None if self.last_success.is_some() => Status::Stale,
            None => Status::Unavailable,
        };
    }

    pub fn publish(&self, path: &Path) -> Result<()> {
        let directory = path
            .parent()
            .context("Snapshot path must have a parent directory")?;
        let mut temporary = tempfile::NamedTempFile::new_in(directory)
            .context("Create temporary telemetry file")?;
        serde_json::to_writer(temporary.as_file_mut(), self)
            .context("Encode telemetry snapshot")?;
        writeln!(temporary).context("Complete telemetry file")?;
        temporary
            .persist(path)
            .context("Replace telemetry snapshot")?;
        Ok(())
    }
}

pub fn timestamp_ms() -> Result<u64> {
    let duration = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .context("Read system time")?;
    u64::try_from(duration.as_millis()).context("Timestamp is outside the supported range")
}

#[cfg(test)]
mod tests {
    use super::*;

    fn readings(percent: u16) -> Readings {
        serde_json::from_value(serde_json::json!({
            "batteryPercent": percent, "batteryWatts": 0, "batteryDirection": "idle",
            "solarWatts": 0, "solarTodayKwh": 0.0, "gridMeterWatts": 0,
            "gridPortVolts": 230.0, "gridSideLoadWatts": 0, "backupLoadWatts": 0,
        }))
        .unwrap()
    }

    #[test]
    fn keeps_the_last_success_through_a_failed_poll_and_replaces_it_on_recovery() {
        let directory = tempfile::tempdir().unwrap();
        let path = directory.path().join("snapshot.json");
        let mut snapshot = Snapshot::load(&path).unwrap();
        snapshot.record(1000, None);
        snapshot.publish(&path).unwrap();
        assert_eq!(Snapshot::load(&path).unwrap().status, Status::Unavailable);

        snapshot.record(2000, Some(readings(81)));
        snapshot.publish(&path).unwrap();
        let mut snapshot = Snapshot::load(&path).unwrap();
        snapshot.record(3000, None);
        snapshot.publish(&path).unwrap();
        let stale = Snapshot::load(&path).unwrap();
        assert_eq!(
            (stale.status, stale.last_attempt_at_ms, stale.last_success),
            (
                Status::Stale,
                Some(3000),
                Some(Sample {
                    sampled_at_ms: 2000,
                    readings: readings(81)
                }),
            )
        );

        snapshot.record(4000, Some(readings(80)));
        snapshot.publish(&path).unwrap();
        let current = Snapshot::load(&path).unwrap();
        assert_eq!(
            (current.status, current.last_success),
            (
                Status::Current,
                Some(Sample {
                    sampled_at_ms: 4000,
                    readings: readings(80)
                }),
            )
        );
    }
}
