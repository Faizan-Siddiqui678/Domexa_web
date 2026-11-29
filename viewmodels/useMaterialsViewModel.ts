"use client";
import { useEffect } from "react";
import { backend } from "@/lib/api";
import { createStore } from "@/lib/store";
import type { MaterialResult } from "@/types";
import { useProject } from "./ProjectContext";
import { useRequest } from "./useRequest";

const store = createStore<Record<string, MaterialResult>>({});

export function useMaterialsViewModel() {
  const { plot, budget, city, ready } = useProject();
  const cache = store.useStore();
  const req = useRequest();
  const key = `${plot.plot_area}|${plot.num_floors}|${budget}|${city}`;

  const load = () =>
    req.run(
      (signal) => backend.materials({ plot_area: plot.plot_area, num_floors: plot.num_floors, budget_range: budget, city }, signal),
      (r) => store.set((p) => ({ ...p, [key]: r })),
    );

  useEffect(() => {
    if (ready && !store.get()[key]) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key]);

  return { data: cache[key] ?? null, loading: req.loading, error: req.error, retryable: req.retryable, reload: load, cancel: req.cancel };
}
