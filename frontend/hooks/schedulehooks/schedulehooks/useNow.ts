"use client";

import { useMemo, useSyncExternalStore } from "react";

const subscribe = (callback: () => void) => {
  const id = setInterval(callback, 30_000);
  return () => clearInterval(id);
};

// Minute ka number (primitive), isliye same minute mein re-render nahi hota
const getSnapshot = () => Math.floor(Date.now() / 60_000);
const getServerSnapshot = () => 0;

/** Server par null, browser mein current time (har 30s mein check hota hai). */
export function useNow(): Date | null {
  const minute = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => (minute === 0 ? null : new Date(minute * 60_000)), [minute]);
}