"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { backend } from "@/lib/api";
import { BUDGETS } from "@/lib/constants";
import { createStore } from "@/lib/store";
import type { Budget, CostResult } from "@/types";
import { useProject } from "./ProjectContext";
import { useRequest } from "./useRequest";

export const costStore = createStore<{ byKey: Record<string, CostResult>; failed: string[] }>({ byKey: {}, failed: [] });

export const costKey = (p: { plot_area: number; num_floors: number; basement: boolean; garage: boolean }, city: string, b: Budget) =>
  `${p.plot_area}|${p.num_floors}|${p.basement}|${p.garage}|${city}|${b}`;

/**
 * The backend prices one budget per call, so the three comparison cards are filled by
 * up to three calls: the selected budget first, the other two quietly afterwards.
 */
export function useCostViewModel() {
  const { plot, budget, city, ready, setBudget } = useProject();
  const store = costStore.useStore();
  const req = useRequest();
  const bg = useRef<AbortController | null>(null);
  const [pending, setPending] = useState<Budget[]>([]);

  useEffect(() => () => bg.current?.abort(), []);

  const fillOthers = useCallback(async () => {
    bg.current?.abort();
    const c = new AbortController();
    bg.current = c;
    for (const b of BUDGETS) {
      if (c.signal.aborted) return;
      const k = costKey(plot, city, b);
      const st = costStore.get();
      if (st.byKey[k] || st.failed.includes(k)) continue;
      setPending((p) => [...p, b]);
      try {
        const r = await backend.cost(plot, b, city, c.signal);
        costStore.set((s) => ({ byKey: { ...s.byKey, [k]: r }, failed: s.failed.filter((x) => x !== k) }));
      } catch {
        if (c.signal.aborted) return;
        costStore.set((s) => ({ ...s, failed: [...s.failed, k] })); // card offers "Tap to retry"
      } finally {
        setPending((p) => p.filter((x) => x !== b));
      }
    }
  }, [plot, city]);

  const loadSelected = useCallback(
    (b: Budget) => {
      const k = costKey(plot, city, b);
      costStore.set((s) => ({ ...s, failed: s.failed.filter((x) => x !== k) }));
      return req.run(
        (signal) => backend.cost(plot, b, city, signal),
        (r) => {
          costStore.set((s) => ({ ...s, byKey: { ...s.byKey, [k]: r } }));
          fillOthers();
        },
      );
    },
    [plot, city, req, fillOthers],
  );

  useEffect(() => {
    if (!ready) return;
    if (costStore.get().byKey[costKey(plot, city, budget)]) fillOthers();
    else loadSelected(budget);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, plot.plot_area, plot.num_floors, plot.basement, plot.garage, city, budget]);

  const results = Object.fromEntries(BUDGETS.map((b) => [b, store.byKey[costKey(plot, city, b)]])) as Record<Budget, CostResult | undefined>;

  return {
    budget,
    results,
    current: results[budget] ?? null,
    pending,
    failed: BUDGETS.filter((b) => store.failed.includes(costKey(plot, city, b))),
    loading: req.loading,
    error: req.error,
    retryable: req.retryable,
    select: (b: Budget) => {
      if (b === budget) {
        if (!results[b]) loadSelected(b); // re-tap = retry
      } else setBudget(b);
    },
    reload: () => loadSelected(budget),
    cancel: req.cancel,
  };
}
