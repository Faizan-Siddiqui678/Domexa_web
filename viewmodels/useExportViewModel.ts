"use client";
import { useState } from "react";
import { backend } from "@/lib/api";
import { createStore } from "@/lib/store";
import { costKey, costStore } from "./useCostViewModel";
import { useProject } from "./ProjectContext";
import { useRequest } from "./useRequest";

interface Exported {
  filename: string;
  url: string;
  sizeKb: number;
  total: number;
}
const store = createStore<Exported | null>(null);

function base64ToBlobUrl(b64: string): { url: string; size: number } {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { url: URL.createObjectURL(new Blob([bytes], { type: "application/pdf" })), size: bytes.length };
}

export function useExportViewModel() {
  const project = useProject();
  const result = store.useStore();
  const req = useRequest();
  const [step, setStep] = useState("");

  return {
    result,
    step,
    loading: req.loading,
    error: req.error,
    retryable: req.retryable,
    cancel: req.cancel,
    exportReport: () =>
      req.run(
        async (signal) => {
          const { plot, city, budget } = project;
          setStep("Calculating costs...");
          const cached = costStore.get().byKey[costKey(plot, city, budget)];
          const cost = cached ?? (await backend.cost(plot, budget, city, signal));
          setStep("Building your PDF...");
          const r = await backend.exportPdf({ project_name: project.name, owner_name: project.owner, plot, cost }, signal);
          return { r, cost };
        },
        ({ r, cost }) => {
          const prev = store.get();
          if (prev) URL.revokeObjectURL(prev.url);
          const { url, size } = base64ToBlobUrl(r.pdf_base64);
          store.set({ filename: r.filename, url, sizeKb: Math.round(size / 1024), total: cost.total_cost });
        },
      ),
  };
}
