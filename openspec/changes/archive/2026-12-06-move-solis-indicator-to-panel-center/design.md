# Design

## Context

The separate Solis button has its own popup. GNOME Shell 50.1 makes the clock the source of the combined calendar and notifications menu. Weather O'Clock replaces the clock label in place with its weather and clock container. [GNOME Shell date menu](https://github.com/GNOME/gnome-shell/blob/50.1/js/ui/dateMenu.js) · [Weather O'Clock](https://github.com/CleoMenezesJr/weather-oclock)

## Goals / Non-Goals

Reuse the local snapshot reader and presentation model for the shared GNOME control and its telemetry card.

## Decisions

- Wrap the existing clock content and Solis reading in a single container with the shell's clock styling. Keep Solis non-reactive so the date menu owns activation and focus. Scope nested clock styling to this container so the weather and clock share one highlight.
- Keep the existing 16 px symbolic solar panel icon. Build the shared button's accessible name from the current clock text and the Solis presentation state.
- Add a compact Solis telemetry card above the existing notifications actor. The calendar, events, world clocks, and weather keep their own column. Refresh on the shared menu's open signal and with the existing timer.
- Present three rows in the card. Append the stale marker to the last successful timestamp and use a dash where a value is unavailable. The collector continues publishing the full telemetry snapshot.
- Restore the current clock content and the notifications actor to their original positions on disable. Weather O'Clock can replace the clock content while Solis is enabled.

## Risks / Trade-offs

- This uses GNOME Shell 50 date menu actors. Verify that clicking the solar icon or clock opens the same menu. Toggle Solis and Weather O'Clock in both orders and check that the clock and notifications return to their original layout.
- Verify the icon and extension stylesheet in the installed ZIP and inspect the common highlight and card on the target theme.

## Migration Plan

Install the updated extension ZIP under the existing UUID and load it in a fresh Wayland session. To roll back, reinstall the previous ZIP under the same UUID and load that version in a fresh session.
