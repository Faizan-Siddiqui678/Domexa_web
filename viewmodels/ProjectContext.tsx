"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_PLOT } from "@/lib/constants";
import type { Budget, City, PlotInput, ProjectDTO } from "@/types";

interface State {
  plot: PlotInput;
  city: City;
  budget: Budget;
  name: string;
  owner: string;
}

const DEFAULT: State = { plot: DEFAULT_PLOT, city: "lahore", budget: "standard", name: "My House Plan", owner: "" };
const KEY = "domexa.project.v1";

interface ProjectApi extends State {
  /** false until the saved draft has been read from the browser */
  ready: boolean;
  setPlot: (patch: Partial<PlotInput>) => void;
  setCity: (c: City) => void;
  setBudget: (b: Budget) => void;
  setName: (n: string) => void;
  setOwner: (o: string) => void;
  reset: () => void;
  load: (p: ProjectDTO) => void;
}

const Ctx = createContext<ProjectApi | null>(null);

/**
 * The current project (plot form + city + budget + names), entered once and read by every
 * page. Draft is kept in localStorage so a refresh does not lose it.
 */
export function ProjectProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(DEFAULT);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw) as Partial<State>;
        setS({ ...DEFAULT, ...d, plot: { ...DEFAULT_PLOT, ...(d.plot ?? {}) } });
      }
    } catch {
      /* ignore a corrupt draft */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(s));
  }, [s, ready]);

  const setPlot = useCallback((patch: Partial<PlotInput>) => setS((p) => ({ ...p, plot: { ...p.plot, ...patch } })), []);
  const setCity = useCallback((city: City) => setS((p) => ({ ...p, city })), []);
  const setBudget = useCallback((budget: Budget) => setS((p) => ({ ...p, budget })), []);
  const setName = useCallback((name: string) => setS((p) => ({ ...p, name })), []);
  const setOwner = useCallback((owner: string) => setS((p) => ({ ...p, owner })), []);
  const reset = useCallback(() => setS(DEFAULT), []);
  const load = useCallback(
    (p: ProjectDTO) => setS((prev) => ({ ...prev, plot: { ...DEFAULT_PLOT, ...p.plot }, city: p.city, budget: p.budget, name: p.name })),
    [],
  );

  const value = useMemo<ProjectApi>(
    () => ({ ...s, ready, setPlot, setCity, setBudget, setName, setOwner, reset, load }),
    [s, ready, setPlot, setCity, setBudget, setName, setOwner, reset, load],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProject(): ProjectApi {
  const c = useContext(Ctx);
  if (!c) throw new Error("useProject must be used inside <ProjectProvider>");
  return c;
}
