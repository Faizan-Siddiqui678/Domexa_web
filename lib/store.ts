"use client";
import { useSyncExternalStore } from "react";

/**
 * Tiny external store (module singleton). It plays the role Flutter's ChangeNotifier
 * had: results survive navigation between pages, so nothing is fetched twice.
 */
export function createStore<T>(initial: T) {
  let state = initial;
  const subs = new Set<() => void>();
  const get = () => state;
  const set = (next: T | ((prev: T) => T)) => {
    state = typeof next === "function" ? (next as (p: T) => T)(state) : next;
    subs.forEach((f) => f());
  };
  const subscribe = (f: () => void) => {
    subs.add(f);
    return () => subs.delete(f);
  };
  const useStore = () => useSyncExternalStore(subscribe, get, () => initial);
  return { get, set, useStore };
}
