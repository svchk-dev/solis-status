# gnome-solis-indicator Specification

## Purpose

Lets Ubuntu users see their Solis battery charge at a glance and inspect the inverter's latest energy readings from the GNOME top bar.

## Requirements

### Requirement: Show the inverter battery charge in the GNOME top bar

On Ubuntu 26.04 LTS with GNOME Shell 50 on Wayland, the enabled extension SHALL provide a dedicated Solis indicator showing the most recent available inverter battery percentage. It SHALL distinguish the inverter battery from the computer battery.

#### Scenario: A reading with battery charge is available

- **WHEN** the current snapshot reports 81 percent charge
- **THEN** the top bar shows the Solis battery charge as 81 percent

#### Scenario: Battery charge is unavailable

- **WHEN** no valid battery percentage is available
- **THEN** the indicator shows an unavailable value while any other valid readings remain visible in the menu

### Requirement: Open detailed telemetry from the top bar

Activating the indicator SHALL open a menu showing the latest battery charge and power direction, current solar generation, today's solar production, grid power and direction, grid-port voltage, grid-side load, backup load, and the time of the last successful reading. The menu and the top bar SHALL use the same snapshot.

#### Scenario: Open the menu with a current snapshot

- **WHEN** the user activates the Solis indicator from the top bar
- **THEN** the menu displays the current snapshot with units, clear flow directions, and a local-time reading timestamp

#### Scenario: A new snapshot arrives while the menu is open

- **WHEN** the collector publishes newer measurements while the menu is open
- **THEN** the indicator and menu reflect the new snapshot together without an additional Modbus poll

### Requirement: Identify stale and unavailable readings

The indicator and menu SHALL distinguish current, stale, and unavailable data. A failed collection or a snapshot at least two minutes old SHALL be shown as stale. When displaying stale data, the menu SHALL retain the original timestamp and visibly indicate that the values are outdated.

#### Scenario: Collector stops updating readings

- **WHEN** the most recent snapshot reaches two minutes of age without an update
- **THEN** the indicator signals that the percentage is stale and the menu displays the last successful timestamp

#### Scenario: The indicator starts before the first reading

- **WHEN** there is no usable snapshot
- **THEN** the indicator and menu show that readings are unavailable

#### Scenario: A fresh reading arrives after an outage

- **WHEN** the collector publishes a fresh snapshot after an outage
- **THEN** the stale or unavailable indication clears automatically

### Requirement: Document initial Ubuntu setup

The project SHALL provide an English quick start covering the supported inverter, logger, Ubuntu and GNOME versions, logger IP configuration, and how to start the collector and enable the indicator.

#### Scenario: First-time setup

- **WHEN** a user with supported equipment follows the quick start
- **THEN** they can start local collection, enable the indicator, and verify that a reading appears in the top bar
