"use client";
import { useEffect } from "react";
import { backend } from "@/lib/api";
import { plotKey } from "@/lib/project-rules";
import { createStore } from "@/lib/store";
import type { LayoutData } from "@/types";
import { useProject } from "./ProjectContext";
import { useRequest } from "./useRequest";

export const layoutStore = createStore<{ layout: LayoutData | null; forKey: string | null; floorIndex: number }>({
  layout: null,
  forKey: null,
  floorIndex: 0,
});

export function useLayoutViewModel() {
  const { plot, ready } = useProject();
  const s = layoutStore.useStore();
  const req = useRequest();
  const key = plotKey(plot);

  const generate = () => {
    if (req.loading) return; // ignore duplicate taps
    return req.run(
      (signal) => backend.layout(plot, signal),
      (layout) => layoutStore.set({ layout, forKey: key, floorIndex: 0 }),
    );
  };

  // Generate once per distinct set of inputs; re-visits reuse the cached plan.
  useEffect(() => {
    if (!ready || layoutStore.get().forKey === key) return;
    req.run(
      (signal) => backend.layout(plot, signal),
      (layout) => layoutStore.set({ layout, forKey: key, floorIndex: 0 }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key]);

  const count = s.layout?.floors.length ?? 0;
  return {
    layout: s.layout,
    floor: s.layout ? s.layout.floors[Math.min(s.floorIndex, count - 1)] ?? null : null,
    floorIndex: s.floorIndex,
    selectFloor: (i: number) => layoutStore.set((p) => ({ ...p, floorIndex: i })),
    /** Inputs changed after this plan was generated. */
    stale: s.layout !== null && s.forKey !== key,
    loading: req.loading,
    error: req.error,
    retryable: req.retryable,
    regenerate: generate,
    cancel: req.cancel,
  };
}
