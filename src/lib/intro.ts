import { useSyncExternalStore } from "react";

// Tiny store that lets the loader wait for the scene, and the hero wait for the loader.
type Key = "sceneReady" | "introDone";
const state: Record<Key, boolean> = { sceneReady: false, introDone: false };
const listeners = new Set<() => void>();

export function signal(key: Key) {
  if (state[key]) return;
  state[key] = true;
  listeners.forEach((l) => l());
}

export function isSet(key: Key) {
  return state[key];
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export function useSignal(key: Key) {
  return useSyncExternalStore(subscribe, () => state[key], () => false);
}

export function whenSet(key: Key) {
  return new Promise<void>((resolve) => {
    if (state[key]) return resolve();
    const off = subscribe(() => {
      if (state[key]) {
        off();
        resolve();
      }
    });
  });
}
