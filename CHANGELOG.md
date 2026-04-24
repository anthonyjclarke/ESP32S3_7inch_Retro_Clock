# Changelog

## [1.1.2] 2026-04-24

### Fixed
- Classic mode: global `morphStep` was reset on every second tick (SS changes every
  second), constantly interrupting any in-progress HH/MM morph before it could be seen.
  Replaced with `morphStep[6]` per-digit counters — only the digit that actually changed
  gets its counter reset; all other in-progress morphs continue uninterrupted.
- Classic mode: morph step advancement was coupled to the 33ms render rate (one step
  per frame), making animation duration unpredictable and dependent on frame timing.
  Replaced with two independent time-based timers:
  - SS digits (4-5): advances every 50ms → 20 steps = 1000ms, always completes within
    one second before the next tick.
  - HH/MM digits (0-3): advances every `50 × morphSpeed` ms → at default morphSpeed=2
    each digit takes 2000ms, giving a clearly appreciable animation.
- Classic mode: removed `prevT` global (was only used as a changed-digit flag; per-digit
  morphStep counters replace it cleanly). Removed `effectiveMorphSteps` normalization
  from `drawFrame()` — step values now live natively in [0, MORPH_STEPS].
- Morphing slider (1–50): now directly controls HH/MM animation duration in seconds
  (`50ms × morphSpeed × 20 steps`). SS is intentionally unaffected — it is locked to
  1000ms so it always completes between ticks regardless of slider position.

### Changed
- Default `morphSpeed` 3 → 2 (HH/MM morph takes 2s at default; SS stays at 1s)

## [1.1.1] 2026-04-24

### Fixed
- Classic mode: morphSpeed slider now actually controls animation duration.
  Root cause: `step` passed to the morph interpolator was clamped directly
  from `morphStep` with no normalization — animation always completed in 20
  frames regardless of slider value. Fix: normalize
  `step = (morphStep × MORPH_STEPS) / effectiveMorphSteps` so the full
  interpolation curve is stretched over `morphSpeed × MORPH_STEPS` frames.
- Classic mode: main-loop needsUpdate gate changed from `morphStep < MORPH_STEPS`
  to `morphStep < MORPH_STEPS * cfg.morphSpeed` — previously the render loop
  stopped driving frames after 20 ticks, cutting the animation short regardless
  of morphSpeed.
- Tetris mode: blocks were falling at 30fps (one LED row per 33ms frame) because
  `modeNeedsAnimation()` returned `isAnimating()` which is true the whole
  animation, triggering `needsUpdate` every loop. Replaced with a dedicated
  `TETRIS_ANIM_STEP_MS = 80` timer so each block falls one row per 80ms (~12 fps
  per step); full digit animation takes ~4-6 seconds — visually readable.
- Tetris mode: separated idle-refresh timer (`TETRIS_IDLE_REFRESH_MS = 2000`) from
  animation-step timer; removed now-unused `modeNeedsAnimation()` helper.

### Changed
- Default `morphSpeed` raised from 1 → 3 (60 frames ≈ 2 s per digit transition)
  so the morphing effect is visible without adjusting the slider on first boot.
- `TETRIS_ANIMATION_SPEED` replaced by `TETRIS_ANIM_STEP_MS` (80 ms) and
  `TETRIS_IDLE_REFRESH_MS` (2000 ms) in config.h.

## [1.1.0] 2026-04-24

### Added
- Vendored TetrisAnimation library into `lib/TetrisAnimation/` — removed upstream git dependency

### Fixed
- Tetris mode: suppressed rogue `Serial.println` debug calls in `TetrisMatrixDraw::setNumState()`
  that printed each digit value (-1, 3, 4, 9) to serial on every time change
- Classic mode: `[TIME]` log reduced from once per second to once per minute (on `:00`)

### Changed
- README: expanded hardware section with full Waveshare ESP32-S3-Touch-LCD-7 spec table,
  board documentation link, GitHub repo link, and source project attribution
- Removed Claude.ai credit from `main.cpp` file header and `index.html` footer
- Removed two stale "affects status bar height" comments from mode-switch code in `main.cpp`

## [1.0.9] 2026-04-24

### Fixed
- Classic mode: colon spacing is now fully symmetric — both colons have 1px gap on each side
- Root cause: 9px digit width left only 6px of gap budget, forcing the second colon's post-gap
  to 0; fixed by reducing `DIGIT_W` 9→8 and segment thickness `th` 4→3, freeing 1px for gaps
- Side effect improvement: interior hole between vertical segments widens from 1px to 2px,
  improving digit readability at LED pitch 12 (2×12=24px vs 1×12=12px interior space)
- Layout: `H1[1]H2[1]:[1]M1[1]M2[1]:[1]S1[1]S2` (59px, centred with 2px margins each side)

## [1.0.8] 2026-04-24

### Fixed
- Classic mode: date no longer overlaps time digits; digits now render into rows 0–23 of the
  32-row matrix (75% of height = 288px physical at pitch 12), leaving a 3-row gap (rows 24–26)
  above the date (rows 27–31)
- Added `renderH` parameter to `drawBitmapSolid` and `drawSpawnMorphToTarget` to control
  rendered digit height independently of bitmap resolution; default = `LED_MATRIX_H` so all
  other callers are unaffected

### Changed
- Updated `drawFrame()` header comment with full display layout breakdown

## [1.0.7] 2026-04-24

### Changed
- Removed 120px status bar from Classic and Tetris modes; all three modes now use the full
  480px display height and render the date in the bottom rows of the virtual matrix (y=27–31)
  using the same 3×5 bitmap font and configurable color as Morphing Remix
- `GET_STATUS_BAR_H()` now returns 0 for all modes — Classic/Tetris pitch increases from 11→12px
- Date show/color controls in web UI now visible for all modes (previously Remix-only)
- Removed `statusLine1`/`statusLine2` from `/api/status` response (no longer displayed)

## [1.0.6] 2026-04-24

### Fixed
- Classic mode (`drawFrame`): SS pair now has same 1-px intra-pair gap as HH and MM
  (superseded by 1.0.9 which achieves fully symmetric layout without budget compromise)

## [1.0.5] 2026-04-23

### Fixed
- Morphing Classic (`drawFrame`): rewrote layout with running-x, symmetric 1-px gaps either
  side of each colon, and 1-px intra-pair gaps between H1–H2 and M1–M2; previously had 0px
  before the colon and no intra-pair gaps; S1–S2 has no intra-pair gap (budget exhausted)
- Layout: `H1[1]H2[1]:[1]M1[1]M2[1]:[1]S1[0]S2` — totalW=64px, x0=0

## [1.0.4] 2026-04-23

### Changed
- Doubled vsync porches (`vsync_front_porch` and `vsync_back_porch` 8→16) to match the
  official Waveshare LovyanGFX reference timing — reduces display jitter
- Morph mode: added 2-virtual-px pre-colon gap (was 1) after HH and after MM groups so the
  colon reads as a clear separator; post-colon gap (before MM/SS) stays at 1 virtual px
  Layout: `HH[2]:[ 1]MM[2]:[ 1]SS` — content 54px, left margin 5, right margin 4

## [1.0.3] 2026-04-23

### Added
- WiFi setup screen on TFT when captive portal opens — shows AP name to join, IP to browse
  to, and step-by-step instructions; replaces blank screen that appeared to be a hang
- Enhanced serial output in `configModeCallback`: AP name, portal URL, and 3-minute timeout

## [1.0.2] 2026-04-23

### Fixed
- `LoadProhibited` crash in `Bus_RGB::init()` caused by `_cfg.panel` being null — added
  `cfg.panel = &_panel` to the bus config in the LGFX constructor
- Added `config_detail` with `use_psram = 1` so the RGB framebuffer is allocated in PSRAM
  (required for 800×480 framebuffer; without it init would allocate from DRAM and fail)
- Reordered LGFX constructor: panel config → panel config_detail → bus config → setBus →
  setPanel (matches LovyanGFX example for ESP32-S3 RGB parallel panels)

## [1.0.1] 2026-04-23

### Fixed
- Replaced ESP32_IO_Expander library with lightweight Wire-based CH422G driver to resolve
  `E (271) i2c: CONFLICT! driver_ng is not allowed to be used with this old driver` crash
  on pioarduino / ESP-IDF 5.5.0 (ESP32_IO_Expander used legacy `i2c_driver_install` which
  conflicts with driver_ng used by Arduino Wire on ESP-IDF ≥ 5.4.0)
- Rewrote GT911 I2C helpers using Wire API (driver_ng compatible)
- Added explicit `#include` of LovyanGFX ESP32-S3 platform headers (`Bus_RGB.hpp`,
  `Panel_RGB.hpp`) — not included by `v1_init.hpp` by default
- Fixed `min()` type mismatch (`int32_t` vs `int`) in LED pitch calculation
- Fixed `DBG_OK` called with printf-style args (single-arg macro) — replaced with `DBG_INFO`

### Removed
- `ESP32_IO_Expander` library dependency (replaced by inline Wire transactions)

## [1.0.0] 2026-04-23

### Added
- Initial port from ESP32_Touchdown_Retro_Clock (v2.6.0) to Waveshare ESP32-S3-Touch-LCD-7
- LovyanGFX Panel_RGB driver for ST7262 800×480 16-bit RGB parallel display
- CH422G IO expander control via ESP32_IO_Expander (backlight, LCD reset, touch reset)
- GT911 capacitive touch via direct ESP-IDF I2C (address 0x5D, GPIO 8/9)
- Morph Remix pitch updated: MORPH_PITCH_X=12, MORPH_PITCH_Y=15 for 800×480
- STATUS_BAR_H=120 for larger display
- Classic/Tetris LED pitch=11 (800×480 with 120px status bar)
- OPI PSRAM support (pioarduino platform, qio_opi memory type)
- Sensors disabled (DISABLE_SENSORS=1) — I2C bus shared with CH422G and GT911
