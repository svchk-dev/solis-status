# Tasks

## 1. Indicator and shared menu

- [x] 1.1 Put the Solis reading inside the date and time button and add the telemetry card to its menu. Restore the original clock and notifications layout when disabled. Run `gjs -m tests/presentation.js` and verify the common button, accessible name, and card in GNOME Shell 50.

## 2. Packaging and desktop verification

- [x] 2.1 Update the English quick start and the `Unreleased` entry. Build the ZIP with the documented command and verify that the icon and stylesheet are included.
- [x] 2.2 Verify the installed ZIP on Ubuntu 26.04 LTS with GNOME Shell 50 on Wayland. Click the Solis reading and the clock to open the same menu. Check current, stale, and unavailable data, toggle Weather O'Clock, and verify that re-enabling Solis restores exactly one reading and one telemetry card.

## 3. Three-row Solis card

- [x] 3.1 Keep Battery charge, Battery power, and Last reading in the card. Show staleness in the Last reading row and update the documentation and presentation tests. Build the ZIP and verify exactly three rows for current, stale, and unavailable snapshots in the shared GNOME menu.
