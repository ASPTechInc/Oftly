// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { useEffect, useState } from "react";
import { AppState, Platform, StatusBar, TurboModule, TurboModuleRegistry } from "react-native";

type StatusBarManager = TurboModule & { getConstants(): { HEIGHT?: number } };

const RETRY_MS = 50;
const MAX_RETRIES = 40; // give up after ~2 s

/**
 * Reads the status bar height (dp) from Android directly.
 *
 * StatusBar.currentHeight is read once when JavaScript starts. In fast release builds that can
 * happen before the window has its insets, so it is 0 and the header slides under the status
 * bar (the application draws edge-to-edge). React Native caches the value in JavaScript, so ask the
 * native module itself, which measures again on every call.
 */
export function readStatusBarHeight(): number {
  if (Platform.OS !== "android") return 0;
  try {
    const constants = TurboModuleRegistry.get<StatusBarManager>("StatusBarManager")?.getConstants() as
      { HEIGHT?: number } | undefined;
    const height = constants?.HEIGHT;
    if (typeof height === "number" && height > 0) return height;
  } catch {
    // Fall through to React Native's cached value.
  }
  return StatusBar.currentHeight ?? 0;
}

/** The status bar height to pad the top of the screen by; 0 on iOS. */
export function useStatusBarHeight(): number {
  const [height, setHeight] = useState(() => (Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) : 0));

  useEffect(() => {
    if (Platform.OS !== "android") return;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      const h = readStatusBarHeight();
      if (h > 0) setHeight(h);
      else if (tries++ < MAX_RETRIES) timer = setTimeout(update, RETRY_MS);
    };
    update();
    // The height can change, e.g. after rotating or folding the device.
    const sub = AppState.addEventListener("change", state => {
      if (state === "active") {
        tries = 0;
        update();
      }
    });
    return () => {
      if (timer) clearTimeout(timer);
      sub.remove();
    };
  }, []);

  return height;
}
