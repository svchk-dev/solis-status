# Design

## Context

The repository contains OpenSpec and an English README. It is ready for the first implementation. On the target hardware, a minute-by-minute test with short connections returned 10 of 12 complete snapshots while SolisCloud advanced twice. An earlier test with a connection kept open between reads stalled cloud updates. See [proposal.md](proposal.md) for release scope.

## Goals / Non-Goals

**Goals**

- Keep register decoding and polling in one Rust process that a future interface can reuse.
- Keep the GNOME extension responsive when the logger is slow or unavailable.
- Make the collector and extension installable for the current Ubuntu user.

**Non-Goals**

- SolisCloud API integration, inverter control, historical charts, and additional register maps.
- Integration into GNOME's calendar and weather menu, a pinned desktop card, and support for other desktop environments in this release.

## Decisions

### One read-only Rust collector

Use a single Cargo binary with Tokio and the TCP client from [`tokio-modbus`](https://github.com/slowtec/tokio-modbus). Load a user-level TOML config under `$XDG_CONFIG_HOME/solis-status/config.toml`, defaulting to `~/.config/solis-status/config.toml`. Require the logger address and default the port to `502` and the Modbus unit ID to `1`. The hardware adapter owns the address map and converts registers into typed measurements. Direct Modbus reads from the shell extension would couple decoding and logger failures to GNOME Shell.

Start the first cycle promptly after configuration validates. Schedule subsequent starts with a monotonic clock at least 60 seconds apart. Budget up to 10 seconds for the entire connection and read cycle. Read input registers serially over one Modbus TCP connection, allow at least 350 ms between read requests as in the hardware test, and release the connection after the cycle. A failure ends the cycle and the next attempt occurs on the regular schedule.

Start with the three input-register blocks used in the hardware test. Decode only fields presented by this release. Preserve signed meter power and the battery direction register separately so that import, export, charge, discharge, and an idle reading stay distinct. Show grid-side and backup loads separately. Use the [Solis hybrid Modbus register map](https://oss.soliscloud.com/file/RS485_MODBUS%28ESINV-33000ID%29%20Hybrid%20Inverter.pdf) for units and documented unavailable values.

| Tested block | Fields used |
| --- | --- |
| `33029` through `33073` | Today's production `33035`, PV power `33057–33058`, grid-port voltage `33073` |
| `33135` through `33150` | Battery direction `33135`, charge `33139`, grid-side load `33147`, backup load `33148`, battery power `33149–33150` |
| `33263` through `33264` | Signed grid meter power |

### Share the latest state through an atomic local snapshot

Write a versioned JSON record under `$XDG_RUNTIME_DIR/solis-status/snapshot.json`. The record contains the last attempt time, collection status, and an optional last successful snapshot with its own UTC timestamp and measurements. Publish it with an atomic rename of a temporary file in the same directory. On a read failure, update the status and keep the successful timestamp and values intact. This file gives a stateless UI a local read path. D-Bus would add a service interface and lifecycle contract for this first release.

### Use a dedicated GNOME Shell indicator

Use GJS and GNOME Shell's `PanelMenu.Button` for an indicator named Solis and its popup. Target GNOME Shell 50 in the extension metadata. The shell reads the file asynchronously on enable, on menu open, and on a short local refresh timer. The timer also lets the UI detect a stopped collector when the last reading crosses the two-minute threshold. Apply state changes to both views together. Cancel pending file reads, stop the timer, and remove the indicator on disable. Inserting rows in the existing date menu would depend on its internal layout.

### Run the collector as a user service

Use a `systemd --user` service to give the collector a single process per user and make status available in the user journal. Run the collector independently of shell extension enablement so clicks and extension restarts cannot trigger additional inverter polls. Starting the collector from the extension would tie the polling lifecycle to shell reloads.

## Risks / Trade-offs

- Firmware-specific Modbus behavior can affect readings and cloud coexistence. Verify the implemented collector on the target hardware and document the tested firmware and polling mode.
- Two components have to be installed. Document the setup in one English quick start and explain how to check both the user service and the indicator.
- A stopped collector or invalid snapshot could leave an old value on screen. Validate the snapshot before display and derive freshness from the last successful timestamp as well as the reported collection status.

## Migration Plan

Build and install the collector and extension for the current user, set the logger address, start the user service, and enable the extension. To roll back, disable the extension and stop or remove the service. The inverter and logger configuration remain under the user's control.
