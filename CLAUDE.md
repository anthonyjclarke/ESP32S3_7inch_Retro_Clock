# Project: ESP32-S3 7" Retro Clock

## Overview
Port of the ESP32_Touchdown_Retro_Clock to the Waveshare ESP32-S3-Touch-LCD-7. Renders a virtual 64×32 HUB75-style LED matrix across the 800×480 ST7262 RGB display with three animated clock modes (Morphing Classic, Tetris, Morphing Remix). All modes render a retro date in the bottom rows of the matrix; no TFT status bar is used.

## Hardware

- **MCU**: ESP32-S3, 16MB flash, 8MB OPI PSRAM
- **Display**: ST7262 7" 800×480, 16-bit RGB parallel (DE mode, LovyanGFX Panel_RGB)
- **Touch**: GT911 capacitive, I2C on GPIO 8/9, address 0x5D (INT low during reset)
- **IO expander**: CH422G on I2C (GPIO 8/9 shared), virtual pins: VP1=TP_RST, VP2=BL, VP3=LCD_RST

## Pin Assignments

### RGB Display (16-bit parallel)

| Signal | GPIO | Signal | GPIO |
|:-------|-----:|:-------|-----:|
| D0     | 14   | D8     | 48   |
| D1     | 38   | D9     | 47   |
| D2     | 18   | D10    | 21   |
| D3     | 17   | D11    | 1    |
| D4     | 10   | D12    | 2    |
| D5     | 39   | D13    | 42   |
| D6     | 0    | D14    | 41   |
| D7     | 45   | D15    | 40   |
| HSYNC  | 46   | VSYNC  | 3    |
| PCLK   | 7    | DE     | 5    |

### I2C (shared: CH422G + GT911)

| Signal      | GPIO |
|:------------|-----:|
| SDA         | 8    |
| SCL         | 9    |
| GT911 INT   | 4    |

### CH422G Virtual Pins

| VP   | Function    |
|:-----|:------------|
| VP1  | GT911 reset |
| VP2  | Backlight   |
| VP3  | LCD reset   |

## Key Architectural Notes

- **I2C**: Both CH422G and GT911 use `Wire` (Arduino driver_ng). `Wire.begin(8, 9)` called once in `setup()`. Sensors remain disabled (`DISABLE_SENSORS=1`) because the bus is fully occupied by CH422G and GT911 — adding a sensor requires a second I2C bus on different GPIOs.
- **Backlight**: CH422G VP2 is digital only (no PWM). `setBacklight()` sets it on/off based on `brightness > 0`.
- **Rotation**: LovyanGFX uses 0=normal, 2=flipped (vs TFT_eSPI 1/3).
- **GT911 address**: Latched at 0x5D by holding INT (GPIO 4) LOW during reset sequence.
- **PSRAM**: OPI PSRAM requires `board_build.arduino.memory_type = qio_opi` and pioarduino platform.
- **Touch polling**: `pollGT911()` called every 20ms from `loop()`.

## Display Geometry

| Constant / value | Notes |
|:-----------------|:------|
| `MORPH_PITCH_X` = 12 | Remix: 64×12 = 768px (16px margin each side of 800px) |
| `MORPH_PITCH_Y` = 15 | Remix: 32×15 = 480px (perfect vertical fit) |
| Classic/Tetris pitch = 12 | `computeRenderPitch()` → min(800/64, 480/32) = 12 |
| `digitAreaH` = 24 | Classic: digits rendered into rows 0–23 (288px at pitch 12) |
| Gap rows 24–26 | Classic: 3-row breathing gap (36px) between digits and date |
| Date rows 27–31 | All modes: 3×5 retro font, centered, configurable colour |
| `DEFAULT_LED_DIAMETER` = 11 | Max dot size; actual dot = min(pitch − gap, ledDiameter) |

⚠️ `MORPH_PITCH_X` and `MORPH_PITCH_Y` must match `data/app.js` (pitchX/pitchY).

## Classic Mode Layout (HH:MM:SS)

```
Virtual matrix: 64×32 px, pitch 12 → 768×384px physical (centred in 800×480)

Horizontal (59px of 64px virtual, x0 = 2):
  H1[1]H2[1]:[1]M1[1]M2[1]:[1]S1[1]S2
  DIGIT_W = 8, COLON_W = 2, th = 3, interior gap = 2px

Vertical:
  rows  0–23  digits (digitAreaH = 24, 288px physical)
  rows 24–26  gap    (36px physical)
  rows 27–31  date   (60px physical, 3×5 bitmap font)
```

## Classic Mode Animation Architecture

Each of the 6 digits has its own `morphStep[i]` counter (0 → `MORPH_STEPS`). Advancement
is **time-based and decoupled from the 33ms render rate**; two independent timers control
how fast each group advances:

| Group        | Digits | Step interval       | Total duration          |
|:-------------|:-------|:--------------------|:------------------------|
| SS (seconds) | 4, 5   | 50ms fixed          | 1000ms (fits in 1 tick) |
| HH/MM        | 0–3    | 50ms × `morphSpeed` | `morphSpeed` seconds    |

- `morphSpeed` slider (1–50) controls HH/MM duration only. At default `morphSpeed = 2`,
  hours and minutes take **2 seconds** to morph; at `morphSpeed = 5` they take 5 seconds.
- SS is locked at 1000ms so it always completes before the next second arrives regardless
  of the slider position.
- Only the digit(s) that actually changed have their counter reset; a seconds tick never
  interrupts an in-progress hours or minutes animation.
- `drawFrame()` is a pure renderer — it reads `morphStep[pos]` and draws; it does not
  advance any counter. Counters advance in `loop()` via the two timers above.

## Tetris Mode Animation Architecture

Blocks fall at a controlled rate of one LED row per `TETRIS_ANIM_STEP_MS` (80ms), giving
~12fps per step. A full digit rebuild takes 4–6 seconds. When animation completes the
display redraws every `TETRIS_IDLE_REFRESH_MS` (2000ms) to stay live. Both constants are
in `config.h`.

## Known Issues / Hardware Quirks

- Backlight is on/off only — `cfg.brightness` > 0 turns it on, 0 turns it off. No dimming.
- I2C_NUM_0 is shared between CH422G and GT911; do not run concurrent I2C operations.
- GT911 requires the reset sequence in `resetGT911()` before it responds — must run after `initIoExpander()`.
- Morphing Remix digit morphing animation is not fully correct (known upstream issue).

## Build Notes

- Platform: pioarduino (not standard espressif32) — required for OPI PSRAM support
- OTA hostname: `S3-7inch-RetroClock`
- WiFi setup AP: `S3-RetroClock-Setup`
- USB: upload via native USB or UART; check `upload_port` if device not auto-detected

## Source Project

Ported from `ESP32_Touchdown_Retro_Clock` (v2.6.0). Hardware layer: LovyanGFX replaces TFT_eSPI, Wire-based CH422G driver replaces ledc backlight, Wire-based GT911 driver replaces FT6206. Classic mode drawing has been significantly redesigned: status bar removed, 7-segment digits constrained to rows 0–23, retro 3×5 date added to all three modes' matrix bottom rows (rows 27–31), colon spacing made fully symmetric, and morph animation rearchitected with per-digit step counters and time-based advancement. Tetris animation rate fixed (was 30fps, now 80ms/step). NTP, OTA, WebServer, and Remix drawing code is substantially unchanged from the source project.
