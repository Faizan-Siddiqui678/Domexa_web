"use client";
import { useEffect } from "react";
import { backend } from "@/lib/api";
import { createStore } from "@/lib/store";
import type { PriceResult } from "@/types";
import { useProject } from "./ProjectContext";
import { useRequest } from "./useRequest";

const store = createStore<Record<string, PriceResult>>({});

/** Live material prices (GET /api/prices) shown on the dashboard. */
export function usePricesViewModel() {
  const { city, ready } = useProject();
  const cache = store.useStore();
  const req = useRequest();

  const load = () => req.run((signal) => backend.prices(city, signal), (p) => store.set((c) => ({ ...c, [city]: p })));

  useEffect(() => {
    if (ready && !store.get()[city]) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, city]);

  return { city, prices: cache[city] ?? null, loading: req.loading, error: req.error, refresh: load };
}
