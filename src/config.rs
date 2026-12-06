use anyhow::{Context, Result, ensure};
use serde::Deserialize;
use std::env;
use std::fs;
use std::net::{IpAddr, SocketAddr};
use std::path::{Path, PathBuf};

const CONFIG_FILE: &str = "solis-status/config.toml";

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct LoggerConfig {
    address: IpAddr,
    #[serde(default = "default_port")]
    port: u16,
    #[serde(default = "default_unit_id")]
    pub unit_id: u8,
}

impl LoggerConfig {
    pub fn load() -> Result<Self> {
        let directory = absolute_env_path("XDG_CONFIG_HOME")
            .or_else(|| absolute_env_path("HOME").map(|home| home.join(".config")))
            .context("Set XDG_CONFIG_HOME or HOME to locate the logger configuration")?;
        Self::read(&directory.join(CONFIG_FILE))
    }

    fn read(path: &Path) -> Result<Self> {
        let content = fs::read_to_string(path).with_context(|| {
            format!(
                "Read {} and set the logger's local IP address",
                path.display()
            )
        })?;
        Self::parse(&content)
            .with_context(|| format!("Invalid configuration in {}", path.display()))
    }

    pub(crate) fn parse(content: &str) -> Result<Self> {
        let config: Self = toml::from_str(content)
            .context("Expected a logger IP address and optional port and unit_id")?;
        ensure!(
            config.port != 0,
            "The logger port must be greater than zero"
        );
        Ok(config)
    }

    pub fn endpoint(&self) -> SocketAddr {
        SocketAddr::new(self.address, self.port)
    }
}

pub fn absolute_env_path(name: &str) -> Option<PathBuf> {
    env::var_os(name)
        .map(PathBuf::from)
        .filter(|path| path.is_absolute())
}

const fn default_port() -> u16 {
    502
}

const fn default_unit_id() -> u8 {
    1
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn loads_default_port_and_unit_id_from_a_user_file() {
        let directory = tempfile::tempdir().unwrap();
        let config_path = directory.path().join("config.toml");
        fs::write(&config_path, "address = '192.0.2.5'\n").unwrap();

        let config = LoggerConfig::read(&config_path).unwrap();
        assert_eq!(
            (config.endpoint().to_string(), config.unit_id),
            ("192.0.2.5:502".into(), 1)
        );
    }

    #[test]
    fn accepts_explicit_port_and_unit_id() {
        let config = LoggerConfig::parse("address = '::1'\nport = 1502\nunit_id = 7\n").unwrap();
        assert_eq!(
            (config.endpoint().to_string(), config.unit_id),
            ("[::1]:1502".into(), 7)
        );
    }

    #[test]
    fn rejects_missing_or_invalid_addresses_and_zero_port() {
        for content in [
            "port = 502",
            "address = 'wrong'",
            "address = '192.0.2.5'\nport = 0",
        ] {
            assert!(LoggerConfig::parse(content).is_err(), "accepted {content}");
        }
    }
}
