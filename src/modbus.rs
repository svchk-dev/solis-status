use crate::config::LoggerConfig;
use anyhow::{Context as _, Result, anyhow};
use serde::{Deserialize, Serialize};
use std::time::Duration;
use tokio::time::{sleep, timeout};
use tokio_modbus::client::{Context, Reader, tcp};
use tokio_modbus::prelude::Slave;

const CYCLE_TIMEOUT: Duration = Duration::from_secs(10);
const READ_SPACING: Duration = Duration::from_millis(350);

#[derive(Debug, Deserialize, PartialEq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum BatteryDirection {
    Charging,
    Discharging,
    Idle,
}

#[derive(Debug, Deserialize, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Readings {
    pub battery_percent: Option<u16>,
    pub battery_watts: u32,
    pub battery_direction: Option<BatteryDirection>,
    pub solar_watts: u32,
    pub solar_today_kwh: f64,
    pub grid_meter_watts: i32,
    pub grid_port_volts: f64,
    pub grid_side_load_watts: u16,
    pub backup_load_watts: i16,
}

pub async fn poll(config: &LoggerConfig) -> Result<Readings> {
    timeout(CYCLE_TIMEOUT, poll_connection(config))
        .await
        .context("Modbus poll timed out")?
}

async fn poll_connection(config: &LoggerConfig) -> Result<Readings> {
    let endpoint = config.endpoint();
    let mut client = tcp::connect_slave(endpoint, Slave(config.unit_id))
        .await
        .with_context(|| format!("Connect to logger at {endpoint}"))?;

    let solar = read_block::<45>(&mut client, 33029).await?;
    sleep(READ_SPACING).await;
    let battery = read_block::<16>(&mut client, 33135).await?;
    sleep(READ_SPACING).await;
    let meter = read_block::<2>(&mut client, 33263).await?;
    Ok(decode(&solar, &battery, meter))
}

async fn read_block<const N: usize>(client: &mut Context, start: u16) -> Result<[u16; N]> {
    client
        .read_input_registers(start, u16::try_from(N)?)
        .await
        .with_context(|| format!("Read input registers at {start}"))?
        .map_err(|error| anyhow!("Modbus exception at register {start}: {error}"))?
        .try_into()
        .map_err(|words: Vec<u16>| {
            anyhow!("Expected {N} registers at {start}, got {}", words.len())
        })
}

fn decode(solar: &[u16; 45], battery: &[u16; 16], meter: [u16; 2]) -> Readings {
    // The Solis map gives register addresses, while the arrays start at the first address in each block.
    let battery_direction = battery[0];
    let battery_percent = battery[33139 - 33135];
    let battery_power = i32::from_be_bytes(register_bytes([
        battery[33149 - 33135],
        battery[33150 - 33135],
    ]));
    let battery_watts = battery_power.unsigned_abs();
    let direction = match (battery_watts, battery_direction) {
        (0, _) => Some(BatteryDirection::Idle),
        (_, 0) => Some(BatteryDirection::Charging),
        (_, 1) => Some(BatteryDirection::Discharging),
        _ => None,
    };

    Readings {
        battery_percent: (1..=100)
            .contains(&battery_percent)
            .then_some(battery_percent),
        battery_watts,
        battery_direction: direction,
        solar_watts: u32::from_be_bytes(register_bytes([
            solar[33057 - 33029],
            solar[33058 - 33029],
        ])),
        solar_today_kwh: f64::from(solar[33035 - 33029]) / 10.0,
        grid_meter_watts: i32::from_be_bytes(register_bytes(meter)),
        grid_port_volts: f64::from(solar[33073 - 33029]) / 10.0,
        grid_side_load_watts: battery[33147 - 33135],
        backup_load_watts: i16::from_be_bytes(battery[33148 - 33135].to_be_bytes()),
    }
}

fn register_bytes([first, second]: [u16; 2]) -> [u8; 4] {
    let [a, b] = first.to_be_bytes();
    let [c, d] = second.to_be_bytes();
    [a, b, c, d]
}

#[cfg(test)]
mod tests {
    use super::*;
    use tokio::io::{AsyncReadExt, AsyncWriteExt};
    use tokio::net::TcpListener;
    use tokio::time::{Instant, advance, pause};

    #[test]
    fn decodes_solis_scaling_signed_load_and_flow_directions() {
        let mut solar = [0; 45];
        solar[6] = 125;
        solar[28..30].copy_from_slice(&[1, 2]);
        solar[44] = 2317;
        let mut battery = [0; 16];
        battery[0] = 1;
        battery[4] = 81;
        battery[12] = 43;
        battery[13] = u16::from_be_bytes((-35i16).to_be_bytes());
        battery[14..16].copy_from_slice(&[0xffff, 0xfe00]);

        assert_eq!(
            decode(&solar, &battery, [0xffff, 0xff38]),
            Readings {
                battery_percent: Some(81),
                battery_watts: 512,
                battery_direction: Some(BatteryDirection::Discharging),
                solar_watts: 65_538,
                solar_today_kwh: 12.5,
                grid_meter_watts: -200,
                grid_port_volts: 231.7,
                grid_side_load_watts: 43,
                backup_load_watts: -35,
            }
        );
    }

    #[test]
    fn preserves_valid_zero_power_when_battery_charge_is_unavailable() {
        let readings = decode(&[0; 45], &[0; 16], [0; 2]);
        assert_eq!(
            (
                readings.battery_percent,
                readings.solar_watts,
                readings.battery_direction
            ),
            (None, 0, Some(BatteryDirection::Idle))
        );
    }

    async fn listener_and_config() -> (TcpListener, LoggerConfig) {
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let port = listener.local_addr().unwrap().port();
        let config = LoggerConfig::parse(&format!("address = '127.0.0.1'\nport = {port}")).unwrap();
        (listener, config)
    }

    #[tokio::test]
    async fn polls_all_blocks_over_one_connection_and_closes_after_success() {
        let (listener, config) = listener_and_config().await;
        let simulator = tokio::spawn(async move {
            let (mut stream, _) = listener.accept().await.unwrap();
            let mut previous_request = None;
            for (address, count) in [(33029u16, 45u16), (33135, 16), (33263, 2)] {
                let mut request = [0u8; 12];
                stream.read_exact(&mut request).await.unwrap();
                let now = Instant::now();
                if let Some(previous) = previous_request {
                    assert!(now - previous >= Duration::from_millis(330));
                }
                previous_request = Some(now);
                assert_eq!(
                    request[6..],
                    [
                        1,
                        4,
                        address.to_be_bytes()[0],
                        address.to_be_bytes()[1],
                        0,
                        count as u8
                    ]
                );
                let payload_length = count as usize * 2;
                let mut response = request[..4].to_vec();
                response.extend(((payload_length as u16) + 3).to_be_bytes());
                response.extend([1, 4, payload_length as u8]);
                response.resize(response.len() + payload_length, 0);
                stream.write_all(&response).await.unwrap();
            }
            assert_eq!(stream.read(&mut [0u8]).await.unwrap(), 0);
        });

        assert!(poll(&config).await.is_ok());
        simulator.await.unwrap();
    }

    #[tokio::test]
    async fn closes_the_connection_when_the_simulated_device_never_replies() {
        let (listener, config) = listener_and_config().await;
        let poller = tokio::spawn(async move { poll(&config).await });
        let (mut stream, _) = listener.accept().await.unwrap();
        stream.read_exact(&mut [0u8; 12]).await.unwrap();

        pause();
        advance(CYCLE_TIMEOUT).await;
        assert!(
            poller
                .await
                .unwrap()
                .unwrap_err()
                .to_string()
                .contains("timed out")
        );
        assert_eq!(stream.read(&mut [0u8]).await.unwrap(), 0);
    }
}
