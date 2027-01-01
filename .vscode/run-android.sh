#!/usr/bin/env bash
# Build, install and run Oftly on Android, preferring a USB-connected phone over an emulator.
# Used by the "Android: run" configuration in launch.json.
set -euo pipefail

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
PORT="${RCT_METRO_PORT:-8081}"

adb start-server >/dev/null

# Serials of devices that are ready ("device" state). Physical devices first, then emulators.
mapfile -t ready < <(adb devices | awk 'NR>1 && $2=="device" {print $1}')
serial=""
for s in "${ready[@]}"; do [[ $s != emulator-* ]] && { serial=$s; break; }; done
if [[ -z $serial ]]; then
  for s in "${ready[@]}"; do serial=$s; break; done
fi

if [[ -n $serial ]]; then
  echo "▶ Using device: $serial ($(adb -s "$serial" shell getprop ro.product.model | tr -d '\r'))"
  # Let the application reach Metro on the computer at localhost:$PORT.
  adb -s "$serial" reverse "tcp:$PORT" "tcp:$PORT"
  exec npx expo run:android --device "$serial" --port "$PORT"
fi

# Nothing connected: let Expo boot an emulator and set up the port forward once it appears.
echo "▶ No device connected; Expo will start an emulator."
( adb wait-for-device && adb reverse "tcp:$PORT" "tcp:$PORT" >/dev/null ) &
exec npx expo run:android --port "$PORT"
