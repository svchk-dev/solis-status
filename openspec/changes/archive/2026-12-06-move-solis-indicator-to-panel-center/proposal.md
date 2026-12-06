# Proposal

## Why

Solis Status should read as part of the central weather and clock display. A separate button and popup split closely related information across two controls in the same space.

## What Changes

- Put the monochrome solar panel symbol and battery percentage inside the existing date and time button, before weather when present.
- Include the Solis battery reading and its status in the shared button's accessible name.
- Show battery charge, battery power, and last reading time in the Solis card in the existing GNOME calendar and notifications menu.
- Update the English quick start so users know where to find Solis Status.

## Capabilities

### New Capabilities

### Modified Capabilities

- `gnome-solis-indicator` integrates the Solis reading and telemetry into the date and time button and its menu.

## Impact

Panel and calendar menu integration, extension packaging, and the English quick start are affected. Verification targets Ubuntu 26.04 LTS with GNOME Shell 50 on Wayland, with and without Weather O'Clock.
