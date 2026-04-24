/**
 * ESP32-S3 7" Retro Clock - Web Interface JavaScript
 * Hardware: Waveshare ESP32-S3-Touch-LCD-7
 *
 * Features:
 * - Live display mirror rendering with RGB LED Matrix (HUB75) emulation
 * - Real-time system state polling (1-second interval)
 * - Instant auto-apply for all configuration changes
 * - Timezone dropdown with 88 options across 13 regions
 * - NTP server dropdown with 9 preset servers
 * - Date format selection (5 formats)
 * - Debug level runtime adjustment
 * - System diagnostics with formatted uptime and memory usage (includes firmware version)
 * - Color picker with dirty input tracking to prevent override
 * - Human-readable formatting utilities
 */

const $ = (id) => document.getElementById(id);

const canvas = $("mirror");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;
let mirrorPitch = 1;

const TFT_W = 800;
const TFT_H = 480;
const STATUS_BAR_H = 0;  // Status bar removed — all modes render date in matrix bottom rows
const LED_W = 64;
const LED_H = 32;

const dirtyInputs = new Set();  // Tracks user-modified fields to prevent override
let timezonesLoaded = false;

const CLOCK_MODE_DETAILS = {
  0: {
    name: "Morphing (Classic)",
    description: "Smooth morphing LED digits inspired by HariFun."
  },
  1: {
    name: "Tetris Animation",
    description: "Animated falling blocks build the time digits."
  },
  2: {
    name: "Morphing (Remix)",
    description: "Segment-based morphing with optional date/sensor data."
  }
};

function updateClockDescription(mode) {
  const target = $("clockDescription");
  if (!target) return;
  const details = CLOCK_MODE_DETAILS[mode] || { name: "Unknown", description: "" };
  const description = details.description ? ` - ${details.description}` : "";
  target.textContent = `Current display: ${details.name}${description}`;
}

function rgbFromHex(hex) {
  const v = parseInt(hex.replace("#",""), 16);
  return { r: (v>>16)&255, g: (v>>8)&255, b: v&255 };
}

async function fetchState() {
  const r = await fetch("/api/state", { cache: "no-store" });
  return r.json();
}

async function fetchTimezones() {
  const r = await fetch("/api/timezones", { cache: "no-store" });
  return r.json();
}

async function populateTimezones() {
  if (timezonesLoaded) return;

  try {
    const data = await fetchTimezones();
    const select = $("tz");
    select.innerHTML = "";  // Clear loading message

    // Populate with optgroups for each region
    data.regions.forEach(region => {
      const optgroup = document.createElement("optgroup");
      optgroup.label = region.name;

      region.timezones.forEach(tz => {
        const option = document.createElement("option");
        option.value = tz.name;
        option.textContent = tz.name;
        optgroup.appendChild(option);
      });

      select.appendChild(optgroup);
    });

    timezonesLoaded = true;
    console.log(`Loaded ${data.count} timezones in ${data.regions.length} regions`);
  } catch (e) {
    console.error("Failed to load timezones:", e);
    $("tz").innerHTML = '<option value="">Failed to load timezones</option>';
  }
}

function setMsg(s, ok=true) {
  const el = $("msg");
  el.textContent = s;
  el.style.opacity = "0.9";
  el.style.color = ok ? "#b6f2c2" : "#ffb3b3";
  setTimeout(()=>{ el.style.opacity = "0.6"; }, 2500);
}

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function setControls(state) {
  // Time & Network
  $("time").textContent = state.time;
  $("date").textContent = state.date;
  $("wifi").textContent = state.wifi;
  $("ip").textContent = state.ip;

  // Environment (Sensor Data) - Display only available readings
  const envReadings = $("envReadings");
  if (state.sensorAvailable) {
    const tempUnit = state.useFahrenheit ? "°F" : "°C";
    let temp = state.temperature;

    // Convert to Fahrenheit if needed
    if (state.useFahrenheit) {
      temp = Math.round(temp * 9 / 5 + 32);
    }

    // Build HTML based on sensor capabilities from state.sensors
    let html = `<div class="status-item"><span class="k">Temperature</span> <span id="temperature">${temp}${tempUnit}</span></div>`;

    // Check sensor type to determine what readings to show
    if (state.sensors && state.sensors.includes("Humid")) {
      html += `<div class="status-item"><span class="k">Humidity</span> <span id="humidity">${state.humidity}%</span></div>`;
    }

    if (state.sensors && state.sensors.includes("Press")) {
      html += `<div class="status-item"><span class="k">Pressure</span> <span id="pressure">${state.pressure} hPa</span></div>`;
    }

    envReadings.innerHTML = html;
  } else {
    envReadings.innerHTML = `
      <div class="status-item"><span class="k">Temperature</span> <span>--</span></div>
    `;
  }

  // Hardware (static, but included for completeness)
  if (state.board) $("board").textContent = state.board;
  if (state.display) $("display").textContent = state.display;
  if (state.sensors) $("sensors").textContent = state.sensors;
  if (state.firmware) {
    $("firmware").textContent = state.firmware;
  }
  if (state.otaEnabled !== undefined) {
    $("ota").textContent = state.otaEnabled ? "Enabled" : "Disabled";
  }

  // System Resources
  if (state.uptime !== undefined) {
    $("uptime").textContent = formatUptime(state.uptime);
  }
  if (state.freeHeap !== undefined) {
    $("freeHeap").textContent = formatBytes(state.freeHeap);
  }
  if (state.heapSize !== undefined && state.freeHeap !== undefined) {
    const usedHeap = state.heapSize - state.freeHeap;
    const usagePercent = ((usedHeap / state.heapSize) * 100).toFixed(1);
    $("heapUsage").textContent = `${formatBytes(usedHeap)} / ${formatBytes(state.heapSize)} (${usagePercent}%)`;
  }
  if (state.cpuFreq !== undefined) {
    $("cpuFreq").textContent = `${state.cpuFreq} MHz`;
  }

  // Debug Level
  if (document.activeElement !== $("debugLevel") && state.debugLevel !== undefined) {
    $("debugLevel").value = String(state.debugLevel);
  }

  // Load timezones on first run
  await populateTimezones();

  // Config fields
  if (document.activeElement !== $("tz")) $("tz").value = state.tz || "";
  if (document.activeElement !== $("ntp")) $("ntp").value = state.ntp || "";
  if (document.activeElement !== $("use24h")) $("use24h").value = String(state.use24h);
  if (document.activeElement !== $("dateFormat")) $("dateFormat").value = String(state.dateFormat || 0);
  if (document.activeElement !== $("useFahrenheit")) $("useFahrenheit").value = String(state.useFahrenheit || false);

  if (!dirtyInputs.has("ledd")) $("ledd").value = state.ledDiameter;
  if (!dirtyInputs.has("ledg")) $("ledg").value = state.ledGap;

  // Don't update color picker if user is actively selecting or has made changes
  if (document.activeElement !== $("col") && !dirtyInputs.has("col")) {
    const col = (state.ledColor >>> 0).toString(16).padStart(6,"0");
    $("col").value = "#" + col;
  }

  if (!dirtyInputs.has("bl")) $("bl").value = state.brightness;
  if (!dirtyInputs.has("morphSpeed")) {
    $("morphSpeed").value = state.morphSpeed || 1;
    $("morphSpeedVal").textContent = (state.morphSpeed || 1) + "x";
  }

  // Clock mode settings
  if (document.activeElement !== $("clockMode")) $("clockMode").value = String(state.clockMode || 0);
  updateClockDescription(state.clockMode || 0);
  if (document.activeElement !== $("autoRotate")) $("autoRotate").value = String(state.autoRotate || false);
  if (!dirtyInputs.has("rotateInterval")) $("rotateInterval").value = state.rotateInterval || 5;

  // Morphing (Remix) mode settings
  if (document.activeElement !== $("morphShowSensor")) $("morphShowSensor").value = String(state.morphShowSensor !== false);
  if (document.activeElement !== $("morphShowDate")) $("morphShowDate").value = String(state.morphShowDate !== false);
  // Morph sensor/date colors (RGB888 to hex string)
  if (!dirtyInputs.has("morphSensorColor")) {
    const sensorCol = state.morphSensorColor || 0xFFFF00;
    $("morphSensorColor").value = "#" + sensorCol.toString(16).padStart(6, "0");
  }
  if (!dirtyInputs.has("morphDateColor")) {
    const dateCol = state.morphDateColor || 0xFFFF00;
    $("morphDateColor").value = "#" + dateCol.toString(16).padStart(6, "0");
  }

  // Update mode-specific section visibility
  updateModeVisibility(state.clockMode || 0);
}

// Show/hide settings sections based on selected clock mode
function updateModeVisibility(mode) {
  const isRemix = (mode === 2);
  const isClassicOrTetris = (mode === 0 || mode === 1);

  // Classic & Tetris settings (LED diameter, gap, morph speed)
  const classicTetrisHeader = $("classicTetrisHeader");
  const leddLabel = $("leddLabel");
  const ledgLabel = $("ledgLabel");
  const morphSpeedLabel = $("morphSpeedLabel");

  // Remix-only settings (sensor overlay)
  const remixHeader = $("remixHeader");
  const morphShowSensorLabel = $("morphShowSensorLabel");
  const morphSensorColorLabel = $("morphSensorColorLabel");
  // Date settings are now shared across all modes
  const morphShowDateLabel = $("morphShowDateLabel");
  const morphDateColorLabel = $("morphDateColorLabel");

  if (classicTetrisHeader) classicTetrisHeader.style.display = isClassicOrTetris ? "" : "none";
  if (leddLabel) leddLabel.style.display = isClassicOrTetris ? "" : "none";
  if (ledgLabel) ledgLabel.style.display = isClassicOrTetris ? "" : "none";
  if (morphSpeedLabel) morphSpeedLabel.style.display = isClassicOrTetris ? "" : "none";

  if (remixHeader) remixHeader.style.display = isRemix ? "" : "none";
  if (morphShowSensorLabel) morphShowSensorLabel.style.display = isRemix ? "" : "none";
  if (morphSensorColorLabel) morphSensorColorLabel.style.display = isRemix ? "" : "none";
  // Show date controls for all modes
  if (morphShowDateLabel) morphShowDateLabel.style.display = "";
  if (morphDateColorLabel) morphDateColorLabel.style.display = "";
}

async function fetchMirror() {
  const r = await fetch("/api/mirror", { cache: "no-store" });
  const buf = new Uint8Array(await r.arrayBuffer());
  console.log(`[Fetch] Buffer size: ${buf.length} bytes (expected ${LED_W * LED_H})`);
  // Log first few values
  console.log(`[Fetch] First 10 bytes: ${Array.from(buf.slice(0, 10)).join(',')}`);
  return buf;
}

async function saveConfig() {
  const state = await fetchState();

  const tz = $("tz").value.trim() || state.tz;
  const ntp = $("ntp").value.trim() || state.ntp;
  const use24h = $("use24h").value === "true";
  const dateFormat = parseInt($("dateFormat").value, 10) || 0;
  const useFahrenheit = $("useFahrenheit").value === "true";

  const ledDiameterRaw = parseInt($("ledd").value, 10);
  const ledGapRaw = parseInt($("ledg").value, 10);
  const brightness = parseInt($("bl").value, 10);
  const morphSpeed = parseInt($("morphSpeed").value, 10) || 1;
  const debugLevel = parseInt($("debugLevel").value, 10);

  const clockMode = parseInt($("clockMode").value, 10) || 0;
  const autoRotate = $("autoRotate").value === "true";
  const rotateInterval = parseInt($("rotateInterval").value, 10) || 5;

  // Morphing (Remix) mode settings
  const morphShowSensor = $("morphShowSensor").value === "true";
  const morphShowDate = $("morphShowDate").value === "true";
  // Morph sensor/date colors (hex string to RGB888)
  const sensorColorRgb = rgbFromHex($("morphSensorColor").value);
  const morphSensorColor = (sensorColorRgb.r << 16) | (sensorColorRgb.g << 8) | sensorColorRgb.b;
  const dateColorRgb = rgbFromHex($("morphDateColor").value);
  const morphDateColor = (dateColorRgb.r << 16) | (dateColorRgb.g << 8) | dateColorRgb.b;

  const { r, g, b } = rgbFromHex($("col").value);
  const ledColor = (r<<16) | (g<<8) | b;

  const ledDiameter = Number.isFinite(ledDiameterRaw) ? ledDiameterRaw : state.ledDiameter;
  const ledGap = Number.isFinite(ledGapRaw) ? ledGapRaw : state.ledGap;
  const payload = { tz, ntp, use24h, dateFormat, useFahrenheit, ledDiameter, ledGap, ledColor, brightness, morphSpeed, debugLevel, clockMode, autoRotate, rotateInterval, morphShowSensor, morphShowDate, morphSensorColor, morphDateColor };

  const res = await fetch("/api/config", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    setMsg("Save failed: " + (await res.text()), false);
    return;
  }
  setMsg("Saved");
  dirtyInputs.clear();
}

$("save").addEventListener("click", () => {
  saveConfig().catch(e => setMsg(String(e), false));
});

// Flip display button handler
$("flipBtn").addEventListener("click", async () => {
  try {
    // Fetch current state to get current flip setting
    const currentState = await fetchState();
    const currentFlip = currentState.flipDisplay || false;
    const newFlip = !currentFlip;

    const res = await fetch("/api/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flipDisplay: newFlip })
    });

    if (!res.ok) {
      setMsg("Flip failed: " + (await res.text()), false);
      return;
    }

    setMsg(newFlip ? "Display flipped 180°" : "Display orientation normal");
  } catch (e) {
    setMsg(String(e), false);
  }
});

// Reset WiFi button handler
$("resetWifiBtn").addEventListener("click", async () => {
  if (!confirm("Reset WiFi credentials? Device will restart in AP mode for reconfiguration.")) {
    return;
  }

  try {
    const res = await fetch("/api/reset-wifi", {
      method: "POST",
      headers: { "Content-Type": "application/json" }
    });

    if (!res.ok) {
      setMsg("WiFi reset failed: " + (await res.text()), false);
      return;
    }

    const data = await res.json();
    setMsg(data.status || "WiFi reset initiated. Device restarting...");

    // Show a message about reconnecting
    setTimeout(() => {
      setMsg("Device restarting... Connect to Touchdown-RetroClock-Setup AP to reconfigure WiFi.");
    }, 2000);
  } catch (e) {
    // Device likely restarted, which is expected
    setMsg("WiFi reset sent. Device restarting in AP mode...");
  }
});

// Reboot button handler
$("rebootBtn").addEventListener("click", async () => {
  if (!confirm("Reboot the device? The clock will restart and reconnect to WiFi.")) {
    return;
  }

  try {
    const res = await fetch("/api/reboot", {
      method: "POST",
      headers: { "Content-Type": "application/json" }
    });

    if (!res.ok) {
      setMsg("Reboot failed: " + (await res.text()), false);
      return;
    }

    const data = await res.json();
    setMsg(data.status || "Device rebooting...");

    // Show a message about reconnecting
    setTimeout(() => {
      setMsg("Device rebooting... Refreshing page in a moment...");
    }, 2000);

    // Auto-refresh after device has time to reboot
    setTimeout(() => {
      window.location.reload();
    }, 10000);
  } catch (e) {
    // Device likely restarted, which is expected
    setMsg("Reboot command sent. Page will refresh automatically...");
    setTimeout(() => {
      window.location.reload();
    }, 10000);
  }
});

function renderMirror(buf, state) {
  // IMPORTANT: This must exactly match the TFT rendering logic in main.cpp:394-475
  // The TFT uses cfg.ledDiameter and cfg.ledGap to determine dot size and spacing

  console.log(`[State] ledDiameter=${state.ledDiameter} ledGap=${state.ledGap} type=${typeof state.ledDiameter}`);

  let ledDiameter = parseInt(state.ledDiameter, 10);
  let ledGap = parseInt(state.ledGap, 10);
  if (isNaN(ledDiameter)) ledDiameter = 5;
  if (isNaN(ledGap)) ledGap = 0;

  const matrixAreaH = TFT_H;  // All modes use full display height; date in matrix bottom rows

  // For Morph Remix mode, use configurable non-square pixels
  // ⚠️  CRITICAL: These values MUST match MORPH_PITCH_X and MORPH_PITCH_Y in include/config.h!
  //    When you change pitch values in config.h, update these values to match.
  //    Location in config.h: lines 74-75
  let pitchX, pitchY;
  if (state.clockMode == 2) {
    // Non-square pixels (must match config.h values exactly)
    pitchX = 12;  // ⚠️  MUST MATCH: MORPH_PITCH_X in include/config.h
    pitchY = 15;  // ⚠️  MUST MATCH: MORPH_PITCH_Y in include/config.h
  } else {
    // Square pixels for other modes
    const pitch = Math.min(Math.floor(TFT_W / LED_W), Math.floor(matrixAreaH / LED_H));
    pitchX = pitch;
    pitchY = pitch;
  }
  mirrorPitch = Math.min(pitchX, pitchY);  // For legacy compatibility

  if (canvas.width !== TFT_W || canvas.height !== TFT_H) {
    canvas.width = TFT_W;
    canvas.height = TFT_H;
  }

  // Calculate LED dot size based on smaller pitch
  const pitch = Math.min(pitchX, pitchY);
  let gapWanted = ledGap;
  if (gapWanted < 0) gapWanted = 0;
  if (gapWanted > pitch - 1) gapWanted = pitch - 1;

  let dot = pitch - gapWanted;
  let maxDot = ledDiameter;
  if (maxDot < 1) maxDot = 1;
  if (dot > maxDot) dot = maxDot;
  if (dot < 1) dot = 1;

  const gap = pitch - dot;
  const insetX = Math.floor((pitchX - dot) / 2);
  const insetY = Math.floor((pitchY - dot) / 2);

  // Debug logging
  console.log(`[Mirror] pitchX=${pitchX} pitchY=${pitchY} dot=${dot} gap=${gap} insetX=${insetX} insetY=${insetY}`);

  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, TFT_W, TFT_H);

  // Calculate sprite dimensions
  const sprW = LED_W * pitchX;
  const sprH = LED_H * pitchY;

  let x0, y0;
  if (state.clockMode == 2) {
    // Morph Remix mode: center both horizontally and vertically
    // pitchX=12, pitchY=15: 64*12=768px width, 32*15=480px height
    x0 = Math.floor((TFT_W - sprW) / 2);  // Center horizontally: (800-768)/2 = 16
    y0 = Math.floor((TFT_H - sprH) / 2);  // Center vertically: (480-480)/2 = 0
  } else {
    // Other modes: center in matrix area
    x0 = Math.floor((TFT_W - sprW) / 2);
    y0 = Math.floor((matrixAreaH - sprH) / 2);
  }

  // CRITICAL: The C++ framebuffer is declared as fb[LED_MATRIX_H][LED_MATRIX_W]
  // which means fb[y][x], so in linear memory it's row-major: [row0][row1][row2]...
  // Each pixel is RGB565 (uint16_t), stored as 2 bytes (little-endian on ESP32)
  // Index calculation: buf[y * LED_W * 2 + x * 2] for byte offset

  let nonZeroCount = 0;
  for (let y = 0; y < LED_H; y++) {
    for (let x = 0; x < LED_W; x++) {
      // RGB565 is 2 bytes per pixel (little-endian: low byte first, high byte second)
      const byteIdx = (y * LED_W + x) * 2;
      const low = buf[byteIdx];
      const high = buf[byteIdx + 1];
      const rgb565 = (high << 8) | low;

      if (!rgb565) continue;  // Skip black pixels

      nonZeroCount++;

      // Decode RGB565 to RGB888
      // RGB565 format: RRRRR GGGGGG BBBBB (5 bits R, 6 bits G, 5 bits B)
      const r = ((rgb565 >> 11) & 0x1F) << 3;  // 5 bits -> 8 bits
      const g = ((rgb565 >> 5) & 0x3F) << 2;   // 6 bits -> 8 bits
      const b = (rgb565 & 0x1F) << 3;          // 5 bits -> 8 bits

      ctx.fillStyle = `rgb(${r},${g},${b})`;
      // For Morph mode: non-square pixels (pitchX=7, pitchY=10)
      // For other modes: square pixels (pitchX=pitchY)
      ctx.fillRect(x0 + x * pitchX + insetX, y0 + y * pitchY + insetY, dot, dot);
    }
  }
  console.log(`[Render] Drew ${nonZeroCount} non-zero LEDs`);

}

// Auto-apply on any config field change (instant feedback)
["tz", "ntp", "use24h", "dateFormat", "useFahrenheit", "ledd", "ledg", "col", "bl", "morphSpeed", "debugLevel", "clockMode", "autoRotate", "rotateInterval", "morphShowSensor", "morphShowDate", "morphSensorColor", "morphDateColor"].forEach((id) => {
  const el = $(id);
  if (!el) return;  // Skip if element doesn't exist

  // Immediate save on change for dropdowns and text inputs
  el.addEventListener("change", () => {
    dirtyInputs.add(id);
    // Update mode-specific visibility when clock mode changes
    if (id === "clockMode") {
      updateModeVisibility(parseInt(el.value, 10) || 0);
      updateClockDescription(parseInt(el.value, 10) || 0);
    }
    saveConfig().catch(e => setMsg(String(e), false));
  });

  // For number/color/range inputs, also apply on input (real-time updates as you drag/type)
  if (["ledd", "ledg", "col", "bl", "morphSpeed", "morphSensorColor", "morphDateColor"].includes(id)) {
    el.addEventListener("input", () => {
      dirtyInputs.add(id);
      // Update morph speed label in real-time
      if (id === "morphSpeed") {
        $("morphSpeedVal").textContent = el.value + "x";
      }
      saveConfig().catch(e => setMsg(String(e), false));
    });
  }
});

// Initialize visibility on page load (will be called after first state fetch)
// The tick() function will call setControls() which calls updateModeVisibility()

async function tick() {
  try {
    const state = await fetchState();
    setControls(state);
    const buf = await fetchMirror();
    renderMirror(buf, state);
  } catch (e) {
    console.warn(e);
  } finally {
    setTimeout(tick, 1000);
  }
}

tick();
