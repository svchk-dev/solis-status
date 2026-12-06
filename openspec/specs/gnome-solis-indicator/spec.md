# gnome-solis-indicator Specification

## Purpose

Lets Ubuntu users see their Solis battery charge at a glance and inspect the inverter's latest energy readings from the GNOME top bar.

## Requirements

### Requirement: Show the inverter battery charge in the GNOME top bar

On Ubuntu 26.04 LTS with GNOME Shell 50 on Wayland, the enabled extension SHALL show a monochrome solar panel symbol and the latest available inverter battery percentage inside the existing date and time button. The shared button's accessible name SHALL retain the clock information and identify the Solis inverter battery, its charge, and the charge status.

#### Scenario: A reading with battery charge is available

- **WHEN** the current snapshot reports 81 percent charge
- **THEN** the date and time button shows the solar panel symbol followed by `81%` and exposes an accessible name identifying the Solis inverter battery and its charge

#### Scenario: Battery charge is unavailable

- **WHEN** no valid battery percentage is available
- **THEN** the indicator shows the solar panel symbol followed by a dash while the available battery power and reading time remain visible in the menu

#### Scenario: Weather appears next to the date and time

- **WHEN** the top bar displays weather alongside the date and time
- **THEN** one Solis reading appears immediately before weather and the clock inside the same button and shares its focus and hover styling

#### Scenario: The panel shows the date and time without weather

- **WHEN** the top bar displays the date and time without weather
- **THEN** one Solis reading appears immediately before the clock inside the date and time button

#### Scenario: The charge reading is stale

- **WHEN** the latest displayed charge reading is stale
- **THEN** the shared button shows the solar panel symbol and last successful percentage, with a visible stale indication that is also conveyed in its accessible name

### Requirement: Open detailed telemetry from the top bar

Activating the date and time button SHALL open the GNOME calendar and notifications menu with one Solis card above the notifications. The card SHALL contain three rows in this order: Battery charge, Battery power, and Last reading. Battery power includes its direction when available, and Last reading shows the time of the last successful reading and marks it when stale. Unavailable values SHALL appear as a dash. The card and the top bar SHALL use the same snapshot.

#### Scenario: Open the menu with a current snapshot

- **WHEN** the user activates any part of the shared button, including the Solis reading
- **THEN** the existing calendar and notifications menu opens with the three Solis rows alongside the built-in content and shows battery power with units and direction and a local-time reading timestamp

#### Scenario: A new snapshot arrives while the menu is open

- **WHEN** the collector publishes newer measurements while the shared menu is open
- **THEN** the panel reading and the Solis card reflect the new snapshot together without an additional Modbus poll

#### Scenario: Solis is disabled and re-enabled

- **WHEN** the user disables Solis and then enables it again
- **THEN** the date and time button and its menu work throughout, and exactly one Solis reading and one telemetry card return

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
