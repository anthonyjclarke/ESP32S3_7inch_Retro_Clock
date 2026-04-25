# ESP32-S3 7" Retro Clock

<!-- Update version badge when FIRMWARE_VERSION changes in include/config.h -->
![Version](https://img.shields.io/badge/version-1.1.2-blue.svg)
![Platform](https://img.shields.io/badge/platform-ESP32--S3-green.svg)
![PlatformIO](https://img.shields.io/badge/PlatformIO-6.x-orange.svg)
![Board](https://img.shields.io/badge/Waveshare-ESP32--S3--Touch--LCD--7-yellow.svg)
![License](https://img.shields.io/badge/license-MIT-lightgrey.svg)
![Status](https://img.shields.io/badge/status-active-brightgreen.svg)

A retro-style RGB LED Matrix clock emulator for the [Waveshare ESP32-S3-Touch-LCD-7](https://docs.waveshare.com/ESP32-S3-Touch-LCD-7). Renders a virtual 64×32 HUB75 LED panel across the full 800×480 display with three animated clock modes.

Refactored from [ESP32\_Touchdown\_Retro\_Clock](https://github.com/anthonyjclarke/ESP32_Touchdown_Retro_Clock) — ported from the Makerfabs ESP32 Touchdown (TFT\_eSPI, ILI9341) to the Waveshare 7" board (LovyanGFX, ST7262 RGB parallel).

**GitHub:** [anthonyjclarke/ESP32S3\_7inch\_Retro\_Clock](https://github.com/anthonyjclarke/ESP32S3_7inch_Retro_Clock)

---

## Screenshots

### Clock Modes

**Morphing Classic** — spawn-morph 7-segment digits with retro LED dot matrix style

![Morphing Classic](images/Clock-Morphing-Classic.png)

**Tetris** — falling Tetris blocks assemble into HH:MM digits

![Tetris](images/Clock-Tetris.png)

**Morphing Remix** — Bezier segment morphing, full 800×480 canvas

![Morphing Remix](images/Clock-Morphing-Remix.png)

---

## Hardware

### Waveshare ESP32-S3-Touch-LCD-7

| Feature         | Detail                                        |
|:----------------|:----------------------------------------------|
| Product         | ESP32-S3-Touch-LCD-7 (SKU 27078)              |
| MCU             | ESP32-S3N16R8, Xtensa LX7 dual-core @ 240 MHz |
| Flash           | 16 MB                                         |
| PSRAM           | 8 MB OPI                                      |
| Display         | 7" IPS, 800×480, 65K colours, 345 cd/m²       |
| Display driver  | ST7262, 16-bit RGB parallel, DE mode          |
| Touch           | GT911, 5-point capacitive, tempered glass     |
| Touch interface | I2C, GPIO 8/9, address 0x5D                   |
| IO expander     | CH422G — BL VP2, LCD_RST VP3, TP_RST VP1      |
| WiFi            | 802.11 b/g/n 2.4 GHz, onboard antenna         |
| Bluetooth       | 5.0 LE                                        |
| USB             | Type-C full-speed (programming + power)       |
| Other           | TF card, RS485, CAN, LiPo (PH2.0)             |
| Power           | 5 V Type-C, ~450 mA typical                   |
| Dimensions      | 192.96 × 110.76 mm                            |

---

## Clock Modes

| Mode | Name               | Description                                          |
|-----:|:-------------------|:-----------------------------------------------------|
|    0 | Morphing (Classic) | HariFun spawn-morph 7-segment HH:MM:SS + retro date  |
|    1 | Tetris             | Falling Tetris blocks form HH:MM + retro date        |
|    2 | Morphing (Remix)   | Bezier segment morphing, full 800×480, retro date    |

All modes render the date in the bottom rows of the virtual matrix (rows 27–31 of the 64×32 grid).

---

## Web Interface

Connect to the device IP address in a browser. Configure timezone, NTP server, LED colour, brightness, clock mode, and more. A live display mirror shows the framebuffer in real time.

**WiFi setup:** first boot creates AP `S3-RetroClock-Setup`.

![Web UI — Clock Settings](images/WebUI-1.png)

![Web UI — System Settings](images/WebUI-2.png)

---

## Build

```bash
pio run                                      # compile
pio run -t upload                            # flash firmware (USB)
pio run -t uploadfs                          # upload web UI to LittleFS
pio run -e esp32s3-7inch-ota -t upload      # OTA update
```

---

## Credits

- Morphing Classic: [HariFun](https://github.com/hwiguna/HariFun_166_Morphing_Clock)
- Tetris Animation: [toblum](https://github.com/toblum/TetrisAnimation)
- Morphing Remix: [lmirel](https://github.com/lmirel/MorphingClockRemix)
- Display library: [LovyanGFX](https://github.com/lovyan03/LovyanGFX)
- Source project: [ESP32\_Touchdown\_Retro\_Clock](https://github.com/anthonyjclarke/ESP32_Touchdown_Retro_Clock) by Anthony Clarke
