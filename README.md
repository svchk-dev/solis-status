# Solis Status

Solis Status is a local desktop monitor for a Solis solar inverter. It shows your home battery charge beside the clock in the GNOME top bar. Open the date and time menu to see the battery charge, battery power, and time of the last reading. A full desktop widget is planned for the same Ubuntu setup.

The collector reads your inverter over your home network using Modbus TCP. A local connection lets you view readings without a SolisCloud API key. Solis Status is a read-only monitor.

## Hardware and system

| Component | Initial target |
| --- | --- |
| Inverter | Solis `S6-EH1P6K-L-PLUS` |
| Communication stick | Solis `S2-WL-ST` Wi-Fi/LAN data logger connected to the inverter |
| Desktop | Ubuntu 26.04 LTS with GNOME Shell 50 on Wayland |
| Connection | Modbus TCP on port `502` over the local network |

Local reads were tested with stick firmware `100171b6`. Other inverter models, logger models, firmware versions, and desktop environments need their own compatibility checks. [Solis guide to Modbus TCP on the S2-WL-ST](https://solis-service.solisinverters.com/en/support/solutions/articles/44002530087-solis-s2-wl-st-modbus-tcp-communication)

## Quick start

1. Connect the `S2-WL-ST` stick to your inverter and set it up on the same home network as the Ubuntu computer. Find its local IP address in your router's connected-device list or under **LAN IP** on the SolisCloud data logger details page.
2. Install a [stable Rust toolchain](https://rustup.rs/) and the Ubuntu build tools (`build-essential`). `gnome-extensions` is included with GNOME Shell on the target system. If you want to check the Modbus port before installing, use `nc -vz -w 3 192.168.1.50 502` with your stick's IP address. On Ubuntu, `nc` is available in the `netcat-openbsd` package.
3. Open a terminal in the project directory. Build and install the collector and prepare its user service and the GNOME extension.

   ```sh
   cargo install --locked --path . --root "$HOME/.local"
   install -Dm644 packaging/solis-status.service "$HOME/.config/systemd/user/solis-status.service"
   gnome-extensions pack --force --extra-source=presentation.js --extra-source=solis-panel-symbolic.svg --out-dir=target extension
   gnome-extensions install target/solis-status@svchk-dev.github.io.shell-extension.zip
   ```

4. Create `~/.config/solis-status/config.toml` or use `$XDG_CONFIG_HOME/solis-status/config.toml` if you set a custom config directory. Replace the example address with your stick's IP address. The port and unit ID are optional when using the defaults shown here.

   ```toml
   address = "192.168.1.50"
   port = 502
   unit_id = 1
   ```

5. Start the collector and enable the indicator.

   ```sh
   systemctl --user daemon-reload
   systemctl --user enable --now solis-status.service
   gnome-extensions enable solis-status@svchk-dev.github.io
   ```

   If GNOME does not list the extension immediately after installation, sign out and back in, then run the enable command again. Look for the solar panel icon and battery percentage inside the date and time button, before the weather and clock. Open the button to find the Solis Status card above the notifications.

### Troubleshooting and removal

- If the indicator shows an empty or stale reading, check `journalctl --user -u solis-status.service -n 20` and verify the logger address, network connection, and firmware. After editing the configuration, run `systemctl --user restart solis-status.service`.
- To remove the application, run `gnome-extensions uninstall solis-status@svchk-dev.github.io`, then `systemctl --user disable --now solis-status.service`. Remove the installed service file, run `systemctl --user daemon-reload`, and run `cargo uninstall --root "$HOME/.local" solis-status`. You can keep the logger configuration for a later installation.

## How the widget will read data

The collector opens one short connection per minute, reads the measurements, and closes the connection. The panel and detailed view share the most recent successful reading and show when it was collected. A failed poll or a reading that is at least two minutes old is marked stale.

SolisCloud updated during an early minute-by-minute test with short connections. In the first test of the Rust collector on firmware `100171b6`, local readings succeeded in 11 of 12 cycles. SolisCloud updates paused during that run and resumed after the collector stopped. If you rely on SolisCloud, check that its readings continue to refresh after starting the service. [Solis Modbus documentation](https://developer.soliscloud.com/guide/modbus.html)

## Project development

Project specifications and changes are managed with [OpenSpec](openspec/). See the [changelog](CHANGELOG.md) and [release process](docs/releases.md) for versioned changes.
