#pragma once

// -----------------------------
// Project: ESP32-S3 7-inch Retro Clock
// Hardware: Waveshare ESP32-S3-Touch-LCD-7
//   MCU:     ESP32-S3, 16MB flash, 8MB OPI PSRAM
//   Display: 7" ST7262, 800x480, 16-bit RGB parallel interface
//   Touch:   GT911 capacitive, I2C (GPIO 8/9, address 0x5D)
//   IO exp:  CH422G on I2C — backlight VP2, LCD_RST VP3, TP_RST VP1
// -----------------------------

// ===== FIRMWARE VERSION =====
#define FIRMWARE_VERSION "1.1.2"

// ===== LED MATRIX PANEL EMULATION =====
#ifndef LED_MATRIX_W
#define LED_MATRIX_W 64
#endif
#ifndef LED_MATRIX_H
#define LED_MATRIX_H 32
#endif

// Default LED dot diameter (px). Actual dot = min(pitch − ledGap, ledDiameter).
// All modes use pitch=12; dots render at up to 11px with 1px gap (or 12px solid).
#define DEFAULT_LED_DIAMETER 11
#define DEFAULT_LED_GAP      0

// Status bar height — kept for reference but GET_STATUS_BAR_H() returns 0 for all modes.
// All modes now render the date in the bottom rows of the virtual matrix instead.
#define STATUS_BAR_H 120

// Rendering mode: direct TFT (delta rendering)
#define DISABLE_SPRITE_RENDERING 1

// Default LED color (RGB565). Start with red.
#define DEFAULT_LED_COLOR_565 0xF800

// ===== MORPHING REMIX MODE PIXEL PITCH =====
// These scale the 64x32 virtual matrix onto the 800x480 display.
// pitchX: 64 * 12 = 768px (16px margin each side of 800px width)
// pitchY: 32 * 15 = 480px (perfect fit, full height)
//
// ⚠️  CRITICAL: When you change these values, also update data/app.js
//    (search for pitchX and pitchY in the mirror rendering section).
//
#define MORPH_PITCH_X 12
#define MORPH_PITCH_Y 15

// ===== TIME / NTP =====
#define DEFAULT_TZ  "Sydney, Australia"
#define DEFAULT_NTP "pool.ntp.org"
#define DEFAULT_24H true

// ===== CLOCK DISPLAY MODES =====
#define CLOCK_MODE_7SEG   0   // Morphing Classic (HariFun)
#define CLOCK_MODE_TETRIS 1   // Tetris Animation (toblum)
#define CLOCK_MODE_MORPH  2   // Morphing Remix (lmirel)

#define DEFAULT_CLOCK_MODE    CLOCK_MODE_MORPH
#define DEFAULT_AUTO_ROTATE   false
#define DEFAULT_ROTATE_INTERVAL 5

// ===== SENSOR CONFIGURATION =====
// Sensors are DISABLED for this hardware.
// The I2C bus (GPIO 8/9) is occupied by the CH422G IO expander and GT911
// touch controller which use the ESP-IDF native I2C driver.  Arduino Wire
// on the same pins would conflict.  To enable a sensor, wire it to a second
// I2C bus on different GPIOs, call Wire1.begin() with those pins, and adapt
// testSensor() / updateSensorData() accordingly.
//
// Adafruit sensor libraries remain in lib_deps so they're available if needed.
//
// #define USE_BME280
// #define USE_BMP280
// #define USE_BMP180
// #define USE_SHT3X
// #define USE_HTU21D
#define DISABLE_SENSORS 1

// Placeholder I2C pin definitions (not used while DISABLE_SENSORS is set)
#define SENSOR_SDA_PIN 8
#define SENSOR_SCL_PIN 9

// ===== CAPACITIVE TOUCH — GT911 =====
#define TOUCH_I2C_ADDR         0x5D   // Primary GT911 address (INT low during reset)
#define TOUCH_I2C_ALT_ADDR     0x14   // Secondary GT911 address
#define I2C_SDA_PIN            8
#define I2C_SCL_PIN            9
#define GT911_INT_PIN          4      // GPIO 4 — drives I2C address latch during reset

#define ENABLE_TOUCH           1
#define TOUCH_DEBOUNCE_MS      300
#define TOUCH_LONG_PRESS_MS    3000
#define TOUCH_INFO_PAGES       2
#define INFO_PAGE_TIMEOUT_MS   30000

// ===== CH422G IO EXPANDER VIRTUAL PINS =====
#define CH422G_TP_RST  1   // GT911 reset
#define CH422G_LCD_BL  2   // Backlight enable
#define CH422G_LCD_RST 3   // LCD reset

// Temperature unit
#define DEFAULT_TEMP_C true

// ===== OTA =====
#define OTA_HOSTNAME "S3-7inch-RetroClock"
#define OTA_PASSWORD "change-me"   // Change before deployment

// ===== WEB =====
#define HTTP_PORT 80

// ===== RENDER =====
#define FRAME_MS    33    // ~30 FPS render rate

// Classic mode morph animation
// MORPH_STEPS: interpolation resolution (0→MORPH_STEPS). Higher = smoother curve.
// Step timing is time-based (not frame-based) via two independent timers:
//   SS digits (4-5): fixed 50ms/step → 20 steps = 1000ms (always completes in 1 s)
//   HH/MM digits (0-3): 50ms × morphSpeed per step → morphSpeed=2 gives 2000ms
// morphSpeed range: 1–50 (1 = fastest, higher = slower HH/MM morph)
#define MORPH_STEPS 20

// Tetris animation timing
// TETRIS_ANIM_STEP_MS: ms per animation tick — one LED row of fall per tick.
//   Lower = faster falling blocks. 80ms ≈ 12fps per step, full digit ~4-6 s.
// TETRIS_IDLE_REFRESH_MS: ms between redraws when animation is complete.
#define TETRIS_ANIM_STEP_MS    80
#define TETRIS_IDLE_REFRESH_MS 2000

// Sensor update interval (ms) — unused while DISABLE_SENSORS is set
#define SENSOR_UPDATE_INTERVAL 60000
