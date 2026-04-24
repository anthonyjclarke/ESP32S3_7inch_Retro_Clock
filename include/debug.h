#pragma once

#include <Arduino.h>

// Leveled debug logging — set DEBUG_LEVEL via build flag (default 3 = Info)
// Levels: 0=Off  1=Error  2=Warn  3=Info  4=Verbose

#ifndef DEBUG_LEVEL
#define DEBUG_LEVEL 3
#endif

#define DBG_LEVEL_OFF     0
#define DBG_LEVEL_ERROR   1
#define DBG_LEVEL_WARN    2
#define DBG_LEVEL_INFO    3
#define DBG_LEVEL_VERBOSE 4

// Runtime-adjustable level (can be changed via web API)
// Declared extern so main.cpp can define it and every .cpp can read it.
extern uint8_t debugLevel;

#define DBG_ERROR(...)   do { if (debugLevel >= DBG_LEVEL_ERROR)   { Serial.print("[ERR ] "); Serial.printf(__VA_ARGS__); } } while(0)
#define DBG_WARN(...)    do { if (debugLevel >= DBG_LEVEL_WARN)    { Serial.print("[WARN] "); Serial.printf(__VA_ARGS__); } } while(0)
#define DBG_INFO(...)    do { if (debugLevel >= DBG_LEVEL_INFO)    { Serial.print("[INFO] "); Serial.printf(__VA_ARGS__); } } while(0)
#define DBG_VERBOSE(...) do { if (debugLevel >= DBG_LEVEL_VERBOSE) { Serial.print("[VERB] "); Serial.printf(__VA_ARGS__); } } while(0)

// Convenience aliases
#define DBG(...)      DBG_INFO(__VA_ARGS__)
#define DBGLN(s)      DBG_INFO("%s\n", s)
#define DBG_STEP(s)   DBG_INFO("%s\n", s)
#define DBG_OK(s)     DBG_INFO("OK: %s\n", s)
#define DBG_ERR(s)    DBG_ERROR("%s\n", s)
