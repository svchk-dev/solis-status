mod config;
mod modbus;
mod snapshot;

use anyhow::{Context, Result};
use config::{LoggerConfig, absolute_env_path};
use snapshot::{Snapshot, timestamp_ms};
use std::fs;
use std::time::Duration;
use tokio::time::{Instant, sleep_until};

const POLL_INTERVAL: Duration = Duration::from_secs(60);

#[tokio::main(flavor = "current_thread")]
async fn main() -> Result<()> {
    let config = LoggerConfig::load()?;
    let directory = absolute_env_path("XDG_RUNTIME_DIR")
        .context("XDG_RUNTIME_DIR must point to the current user's runtime directory")?
        .join("solis-status");
    fs::create_dir_all(&directory).context("Create Solis Status runtime directory")?;
    let path = directory.join("snapshot.json");
    let mut snapshot = Snapshot::load(&path).unwrap_or_else(|error| {
        eprintln!("Solis Status rejected the previous snapshot: {error:#}");
        Snapshot::default()
    });
    let mut next_poll = Instant::now();

    loop {
        wait_for_poll(&mut next_poll).await;
        let readings = match modbus::poll(&config).await {
            Ok(readings) => {
                println!("Solis Status updated telemetry");
                Some(readings)
            }
            Err(error) => {
                eprintln!("Solis Status could not update telemetry: {error:#}");
                None
            }
        };
        snapshot.record(timestamp_ms()?, readings);
        snapshot.publish(&path)?;
    }
}

async fn wait_for_poll(next_poll: &mut Instant) {
    sleep_until(*next_poll).await;
    *next_poll = Instant::now() + POLL_INTERVAL;
}

#[cfg(test)]
mod tests {
    use super::*;
    use tokio::time::advance;

    #[tokio::test(start_paused = true)]
    async fn schedules_one_poll_per_minute_without_catching_up_after_delays() {
        let start = Instant::now();
        let mut next_poll = start;
        wait_for_poll(&mut next_poll).await;
        assert_eq!(next_poll, start + POLL_INTERVAL);

        advance(Duration::from_secs(180)).await;
        wait_for_poll(&mut next_poll).await;
        let delayed_poll = Instant::now();
        wait_for_poll(&mut next_poll).await;
        assert_eq!(Instant::now() - delayed_poll, POLL_INTERVAL);
    }
}
