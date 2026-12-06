# Spec Delta

## MODIFIED Requirements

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
