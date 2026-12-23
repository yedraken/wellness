#!/usr/bin/env bash
# Installs the APK on an emulator, opens it, and fails if it crashes or shows nothing.
set -euo pipefail
APP=app.yedraken.wellness
adb install -r "$1"
adb logcat -c
adb shell am start -W -n "$APP/.MainActivity"
for i in $(seq 1 20); do
  sleep 3
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true
  if adb shell cat /sdcard/ui.xml 2>/dev/null | grep -q "Set it up"; then
    adb shell pidof "$APP" >/dev/null || { echo "The app closed itself"; exit 1; }
    adb shell dumpsys package "$APP" | grep -q "USE_EXACT_ALARM: granted=true" && echo "Exact alarms allowed" || { echo "Exact alarms not granted"; exit 1; }
    echo "Opened fine"; exit 0
  fi
done
adb logcat -d -t 200 | grep -E "FATAL|AndroidRuntime|Capacitor" || true
echo "The first screen never appeared"; exit 1
