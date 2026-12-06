# Tasks

## 1. Rust Collector

- [x] 1.1 Create the Cargo binary, record dependencies in `Cargo.lock`, and implement user configuration for the logger address, port, and unit ID. Verify valid configuration and clear errors for missing or invalid addresses with configuration tests.
- [x] 1.2 Read the documented Solis input-register blocks over Modbus TCP and decode the widget measurements. Verify signed power, meter and battery directions, scaling, valid zeros, and unavailable values against register fixtures.
- [x] 1.3 Implement sequential 60-second cycles with one bounded connection per cycle. Verify request order, connection closure on success or timeout, and the interval between cycles against a local simulated device with a controllable clock.
- [x] 1.4 Publish the versioned per-user JSON snapshot atomically. Verify startup without readings, successful collection, failure with preserved measurements and timestamp, and recovery using a temporary runtime directory.

## 2. GNOME Shell Indicator

- [x] 2.1 Add the GNOME Shell 50 GJS indicator and popup for the fields listed in the spec. Verify the displayed percentage, units, power directions, and reading time against a sample snapshot on GNOME Shell 50.
- [x] 2.2 Read the snapshot asynchronously and keep the indicator and popup in sync. Verify current, stale, missing, malformed, and recovered snapshots, including aging out when the collector stops.
- [x] 2.3 Release the UI and pending callbacks when the extension is disabled. Verify that repeated enable and disable cycles leave one indicator and one refresh timer while enabled, with neither left running after disable.

## 3. Installation and Quick Start

- [x] 3.1 Provide a reproducible per-user installation for the built collector, user service, and GNOME extension. Verify that the current user can install, start, stop, enable, and remove the components.
- [x] 3.2 Update the English README with supported hardware, prerequisites, logger IP configuration, installation, first reading, and troubleshooting. Verify each command on the target Ubuntu setup.

## 4. End-to-End Verification

- [x] 4.1 Run `cargo fmt --check`, `cargo clippy --locked --all-targets -- -D warnings`, and `cargo test --locked`. Verify the collector and GNOME extension together on Ubuntu 26.04 LTS with GNOME Shell 50 on Wayland, including stale values and recovery.
- [x] 4.2 Run the implemented collector on the S6-EH1P6K-L-PLUS with the S2-WL-ST for at least two expected SolisCloud reporting intervals. Record the logger firmware, successful and failed poll cycles, and actual cloud update timestamps to verify whether both modes coexist in this setup.
