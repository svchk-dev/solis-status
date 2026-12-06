# Solis Widget for Linux

Solis Widget is a planned desktop monitor for a Solis solar inverter. It will show your home battery charge in the GNOME top bar. The detailed view will show solar generation, battery charge or discharge, household load, and power imported from or exported to the grid.

The widget will read your inverter over your home network using Modbus TCP. A local connection lets you view readings without a SolisCloud API key. The widget is intended for monitoring only.

This is the initial project setup. The quick start below helps you check whether your hardware is ready for the widget.

## Hardware and system

| Component | Initial target |
| --- | --- |
| Inverter | Solis `S6-EH1P6K-L-PLUS` |
| Communication stick | Solis `S2-WL-ST` Wi-Fi/LAN data logger connected to the inverter |
| Desktop | Ubuntu 26.04 LTS with GNOME Shell 50 on Wayland |
| Connection | Modbus TCP on port `502` over the local network |

Local reads were tested with stick firmware `100171b6`. Other inverter models, logger models, firmware versions, and desktop environments need their own compatibility checks. [Solis guide to Modbus TCP on the S2-WL-ST](https://solis-service.solisinverters.com/en/support/solutions/articles/44002530087-solis-s2-wl-st-modbus-tcp-communication)

## Quick start

1. Connect the `S2-WL-ST` stick to your inverter and set it up on your home network. Your Ubuntu computer needs to be on the same network.
2. Find the stick's local IP address in your router's connected-device list. If you already use SolisCloud, look for **LAN IP** on the data logger details page.
3. Open a terminal on the Ubuntu computer and run the following commands. Replace the example address with your stick's IP address. On Ubuntu, `nc` is available in the `netcat-openbsd` package.

   ```sh
   LOGGER_IP=192.168.1.50
   nc -vz -w 3 "$LOGGER_IP" 502
   ```

   A successful connection means your computer can reach the Modbus port. If the connection fails, check the address, make sure the stick is online, and check whether its firmware supports local Modbus TCP. A successful port check is the first step toward reading actual inverter data.

## How the widget will read data

The collector will open one short connection per minute, read the measurements, and close the connection. The panel and detailed view will share the most recent successful reading and show when it was collected.

In the initial hardware test, SolisCloud continued to receive updates during minute-by-minute polling with short connections. A test with a connection kept open between polls paused cloud updates. Results may vary with the stick and firmware. [Solis Modbus documentation](https://developer.soliscloud.com/guide/modbus.html)

## Project development

Project specifications and changes are managed with [OpenSpec](openspec/).
