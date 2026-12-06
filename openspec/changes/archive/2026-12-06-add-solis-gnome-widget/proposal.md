# Proposal

## Why

Solis owners want to see their home battery charge at a glance from Ubuntu and open the rest of the inverter readings without visiting SolisCloud. The tested S2-WL-ST logger can provide these readings over the home network without a SolisCloud API key.

## What Changes

- Add a local Rust collector for the Solis S6-EH1P6K-L-PLUS and S2-WL-ST on Ubuntu 26.04 LTS. It reads Modbus TCP once per minute and closes the connection after each reading cycle.
- Add a dedicated GNOME Shell 50 top-bar indicator for the inverter battery percentage. Clicking it opens a menu with solar generation, battery power and direction, grid import or export, load, and the latest reading time.
- Keep the last successful readings visible and identify them as stale when collection fails. Show an unavailable state when there has been no successful reading.
- Provide an English quick start for configuring the logger, starting the collector, and enabling the GNOME indicator.

## Capabilities

### New Capabilities

- `solis-telemetry` provides read-only local inverter measurements with timestamps and collection status.
- `gnome-solis-indicator` shows the inverter battery charge in the GNOME top bar and the latest telemetry in a click-to-open menu.

### Modified Capabilities

None.

## Impact

The first release adds a Rust collector, a small GJS extension, and Ubuntu setup instructions. It targets the documented inverter and logger on the local network. The release scope is current readings and the inverter's daily production counter.
