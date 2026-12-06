# Verification

Verified on Ubuntu 26.04 LTS with GNOME Shell 50.1 and Wayland. Rust formatting, Clippy with warnings denied, and all nine Rust tests passed. The GJS presentation checks also passed.

An isolated GNOME Shell session on the target system displayed the live Rust snapshot in the panel and opened the detailed menu. Tests covered stale and malformed data, recovery, two enable and disable cycles, and extension removal and reinstallation. The installed user service was started and stopped with a local Modbus simulator. The installed extension awaits discovery by the main GNOME session at the next sign-in.

## Hardware run

The Rust collector polled the S6-EH1P6K-L-PLUS via an S2-WL-ST on firmware `100171b6`. It opened one short read-only connection per minute. Times below are local on 6 December 2026 (UTC+02:00).

| Event | Result |
| --- | --- |
| Collector running | 18:58:54 to 19:10:24 |
| Local results | 11 successful snapshots and one Modbus timeout |
| Last SolisCloud measurement before and throughout the run | 18:55:09 |
| First SolisCloud measurement observed after stopping | 19:15:10 |

The next SolisCloud measurement arrived after polling stopped. The user service remains stopped and disabled.
