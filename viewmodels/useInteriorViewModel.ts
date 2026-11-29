"use client";
import { useEffect } from "react";
import { backend } from "@/lib/api";
import { INTERIOR_CITIES, LIMITS, interiorTypeForRoom } from "@/lib/constants";
import { createStore } from "@/lib/store";
import type { InteriorBudget, InteriorDesign } from "@/types";
import { useProject } from "./ProjectContext";
import { useRequest } from "./useRequest";

interface Form {
  room_type: string;
  room_size: number;
  style: string;
  budget: InteriorBudget;
  city: string;
  generate_image: boolean;
}

const store = createStore<{ form: Form; design: InteriorDesign | null; synced: boolean }>({
  form: { room_type: "bedroom", room_size: 200, style: "modern", budget: "standard", city: "lahore", generate_image: true },
  design: null,
  synced: false,
});

/** Used by "Interior ideas" on a room of the floor plan. */
export function prefillInteriorFromRoom(roomType: string, area: number) {
  const t = interiorTypeForRoom(roomType);
  const [min, max] = LIMITS.roomSize;
  store.set((s) => ({
    ...s,
    synced: true,
    design: null,
    form: { ...s.form, room_type: t ?? s.form.room_type, room_size: Math.min(max, Math.max(min, Math.round(area))) },
  }));
}

export function useInteriorViewModel() {
  const project = useProject();
  const s = store.useStore();
  const req = useRequest();

  // Start from the project's own settings once (project "premium" == interior "luxury").
  useEffect(() => {
    if (!project.ready || store.get().synced) return;
    store.set((p) => ({
      ...p,
      synced: true,
      form: {
        ...p.form,
        city: (INTERIOR_CITIES as readonly string[]).includes(project.city) ? project.city : "lahore",
        budget: project.budget === "premium" ? "luxury" : project.budget,
        style: project.plot.house_style,
      },
    }));
  }, [project.ready, project.city, project.budget, project.plot.house_style]);

  const [min, max] = LIMITS.roomSize;
  const sizeError = s.form.room_size < min || s.form.room_size > max || Number.isNaN(s.form.room_size) ? `Room size must be between ${min} and ${max} sqft` : null;

  return {
    form: s.form,
    design: s.design,
    sizeError,
    update: (patch: Partial<Form>) => store.set((p) => ({ ...p, form: { ...p.form, ...patch } })),
    generate: () => {
      if (req.loading || sizeError) return;
      const f = store.get().form;
      return req.run(
        (signal) =>
          backend.interior({ room_type: f.room_type, room_size: f.room_size, style_preference: f.style, budget: f.budget, city: f.city, generate_image: f.generate_image }, signal),
        (design) => store.set((p) => ({ ...p, design })),
      );
    },
    loading: req.loading,
    error: req.error,
    retryable: req.retryable,
    cancel: req.cancel,
  };
}
