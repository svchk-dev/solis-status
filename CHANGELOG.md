# Changelog

## Unreleased

## 0.2.0 - 2026-12-06

### Changed

- Integrated the Solis solar panel icon and battery percentage into the GNOME date and time button. The menu shows battery charge, battery power, and the last reading time above the notifications. The shared button announces the charge status to screen readers.

### Upgrade

- Install the updated extension ZIP with `gnome-extensions install --force`, then sign out and back in to load it. To restore the separate detailed telemetry menu, build the extension ZIP from the `v0.1.0` tag using its quick start and install it the same way.

## 0.1.0 - 2026-12-06

### Added

- Local Solis Modbus TCP collector with one short connection per minute.
- GNOME top-bar battery percentage and a detailed telemetry menu with reading freshness.
- English installation and troubleshooting instructions for Ubuntu 26.04 with GNOME Shell 50.
