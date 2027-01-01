// SPDX-FileCopyrightText: Copyright © 2026 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { AppState, AppStateStatus, Platform, StatusBar, TurboModuleRegistry } from "react-native";
import { act, renderHook } from "@testing-library/react-native";
import { readStatusBarHeight, useStatusBarHeight } from "../statusBarHeight";

const originalOS = Platform.OS;
const setOS = (os: typeof Platform.OS) => Object.defineProperty(Platform, "OS", { value: os, configurable: true });

afterEach(() => {
  setOS(originalOS);
  jest.restoreAllMocks();
});

it("is 0 on iOS", () => {
  setOS("ios");
  expect(readStatusBarHeight()).toBe(0);
});

it("asks Android for a fresh height rather than the value cached at startup", () => {
  setOS("android");
  StatusBar.currentHeight = 0; // what a fast release build sees at startup
  jest.spyOn(TurboModuleRegistry, "get").mockReturnValue({ getConstants: () => ({ HEIGHT: 54 }) } as never);
  expect(readStatusBarHeight()).toBe(54);
});

it("falls back to StatusBar.currentHeight when the native module is unavailable", () => {
  setOS("android");
  StatusBar.currentHeight = 24;
  jest.spyOn(TurboModuleRegistry, "get").mockReturnValue(null);
  expect(readStatusBarHeight()).toBe(24);
});

describe("useStatusBarHeight", () => {
  let height: number;
  let changeListeners: ((state: AppStateStatus) => void)[];

  beforeEach(() => {
    jest.useFakeTimers();
    height = 0;
    changeListeners = [];
    StatusBar.currentHeight = 0;
    jest
      .spyOn(TurboModuleRegistry, "get")
      .mockImplementation(() => ({ getConstants: () => ({ HEIGHT: height }) }) as never);
    jest.spyOn(AppState, "addEventListener").mockImplementation((_type, listener) => {
      changeListeners.push(listener as (state: AppStateStatus) => void);
      return { remove: jest.fn() } as never;
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("is 0 on iOS and never measures", async () => {
    setOS("ios");
    const { result } = await renderHook(() => useStatusBarHeight());
    expect(result.current).toBe(0);
    expect(TurboModuleRegistry.get).not.toHaveBeenCalled();
  });

  it("uses the height at once when Android already knows it", async () => {
    setOS("android");
    height = 30;
    const { result } = await renderHook(() => useStatusBarHeight());
    expect(result.current).toBe(30);
  });

  it("keeps measuring until Android reports a height", async () => {
    setOS("android");
    const { result } = await renderHook(() => useStatusBarHeight());
    expect(result.current).toBe(0);

    height = 28;
    await act(async () => {
      jest.advanceTimersByTime(50);
    });
    expect(result.current).toBe(28);
  });

  it("gives up after about two seconds", async () => {
    setOS("android");
    await renderHook(() => useStatusBarHeight());
    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    // The first try plus 40 retries.
    expect(TurboModuleRegistry.get).toHaveBeenCalledTimes(41);
  });

  it("measures again when the application returns to the foreground, e.g. after rotating", async () => {
    setOS("android");
    height = 30;
    const { result } = await renderHook(() => useStatusBarHeight());

    height = 0; // landscape: no status bar
    await act(async () => changeListeners.forEach(l => l("background")));
    expect(result.current).toBe(30);

    height = 24;
    await act(async () => changeListeners.forEach(l => l("active")));
    expect(result.current).toBe(24);
  });

  it("stops measuring after unmounting", async () => {
    setOS("android");
    const { unmount } = await renderHook(() => useStatusBarHeight());
    await unmount();
    const calls = jest.mocked(TurboModuleRegistry.get).mock.calls.length;
    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    expect(TurboModuleRegistry.get).toHaveBeenCalledTimes(calls);
  });
});
