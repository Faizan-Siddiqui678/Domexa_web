"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, projectsApi, toMessage } from "@/lib/api";
import { plotKey } from "@/lib/project-rules";
import { costKey, costStore } from "./useCostViewModel";
import { layoutStore } from "./useLayoutViewModel";
import { useProject } from "./ProjectContext";
import type { ProjectDTO } from "@/types";

/** Saved projects, stored in MongoDB through the /api/projects routes (Mongoose). */
export function useSavedProjectsViewModel() {
  const project = useProject();
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const deleted = useRef<ProjectDTO | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProjects(await projectsApi.list());
    } catch (e) {
      setError(toMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return {
    projects,
    loading,
    error,
    reload,

    /** Saves the current project, with its floor plan and the selected budget's total if known. */
    saveCurrent: async (): Promise<string> => {
      const { plot, city, budget, name } = project;
      const l = layoutStore.get();
      const total = costStore.get().byKey[costKey(plot, city, budget)]?.total_cost ?? null;
      try {
        const saved = await projectsApi.create({
          name: name.trim() || "My House Plan",
          city,
          budget,
          plot,
          totalCost: total,
          layout: l.layout && l.forKey === plotKey(plot) ? l.layout : null,
        });
        setProjects((p) => [saved, ...p]);
        return "Project saved";
      } catch (e) {
        throw new ApiError(toMessage(e));
      }
    },

    /** Loads inputs and, if saved, the floor plan, so nothing has to be regenerated. */
    open: async (p: ProjectDTO) => {
      const full = await projectsApi.get(p.id);
      project.load(full);
      if (full.layout) layoutStore.set({ layout: full.layout, forKey: plotKey({ ...project.plot, ...full.plot }), floorIndex: 0 });
    },

    remove: async (p: ProjectDTO) => {
      const gone = await projectsApi.remove(p.id);
      deleted.current = gone;
      setProjects((list) => list.filter((x) => x.id !== p.id));
    },

    /** Undo for the "deleted" toast: re-creates the project (including its floor plan). */
    undoRemove: async () => {
      const g = deleted.current;
      if (!g) return;
      const saved = await projectsApi.create({ name: g.name, city: g.city, budget: g.budget, plot: g.plot, totalCost: g.totalCost, layout: g.layout ?? null });
      deleted.current = null;
      setProjects((list) => [saved, ...list]);
    },
  };
}
