# solis-telemetry Specification

## Purpose

Provides timestamped local measurements from a supported Solis inverter so a desktop interface can show energy flows and battery status without a SolisCloud account.

## Requirements

### Requirement: Read telemetry over the local network

The collector SHALL use read-only Modbus TCP requests to a configured S2-WL-ST logger connected to a Solis S6-EH1P6K-L-PLUS inverter. The user SHALL be able to set the logger address before starting the collector. Collection SHALL work without SolisCloud credentials or internet access.

#### Scenario: Start with a reachable logger

- **WHEN** the collector starts with a reachable, correctly configured logger on the local network
- **THEN** it begins reading telemetry and publishes the first successful snapshot with its collection time

#### Scenario: Logger address missing or invalid

- **WHEN** the collector starts without a valid logger address
- **THEN** it makes no Modbus request and reports the configuration problem

### Requirement: Close the connection between poll cycles

While running, the collector SHALL start one poll cycle every 60 seconds. Each cycle SHALL use one short connection with a bounded timeout and close it on success or failure. Cycles SHALL run sequentially without immediate retries or catch-up requests.

#### Scenario: Normal minute-by-minute polling

- **WHEN** the collector reads a snapshot successfully
- **THEN** it closes the TCP connection and opens a new one on the next scheduled cycle

#### Scenario: A connection or Modbus read times out

- **WHEN** a cycle reaches its timeout
- **THEN** any open connection is closed and the next attempt waits for the next scheduled cycle

### Requirement: Publish the measurements used by the widget

Each successful snapshot SHALL include available battery charge in percent, battery power and direction, current solar power, today's solar production, grid import or export, grid-port voltage, and the reported loads on the grid side and backup output. Each snapshot SHALL record the time of the successful collection.

#### Scenario: Battery discharges while the grid imports power

- **WHEN** the inverter reports battery discharge and the meter reports grid import
- **THEN** the snapshot represents the two directions separately and retains the reported load channels

#### Scenario: A field is unavailable or reports zero

- **WHEN** the device reports an unavailable value for one measurement and a valid zero for another
- **THEN** the snapshot distinguishes the unavailable field from the zero reading

### Requirement: Preserve the last successful snapshot when collection fails

The collector SHALL make the latest complete snapshot and the current collection status available together. A failed cycle SHALL retain the previous successful readings and their original timestamp while marking them stale. A later successful cycle SHALL replace the snapshot and clear the failure state.

#### Scenario: A cycle fails after a successful read

- **WHEN** a Modbus read fails and an earlier snapshot is available
- **THEN** the earlier readings and timestamp remain available with stale status

#### Scenario: No successful reading yet

- **WHEN** no snapshot is available and the first collection attempt fails
- **THEN** the collector reports unavailable readings without substituting default values

#### Scenario: Collection recovers

- **WHEN** a subsequent cycle completes successfully after one or more failures
- **THEN** the collector makes the new readings and timestamp available with current status
