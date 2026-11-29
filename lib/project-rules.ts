import { COVERAGE, DEFAULT_PLOT, EXTRA_ROOMS, LIMITS, SQFT_PER_MARLA } from "./constants";
import type { PlotInput } from "@/types";

export const builtArea = (p: PlotInput) => p.plot_area * COVERAGE * p.num_floors;
export const marlaOf = (p: PlotInput) => p.plot_area / SQFT_PER_MARLA;

export function areaError(value: number): string | null {
  const [min, max] = LIMITS.plotArea;
  if (Number.isNaN(value)) return "Enter the plot area as a number";
  return value < min || value > max ? `Plot area must be between ${min.toLocaleString()} and ${max.toLocaleString()} sqft` : null;
}

/** Soft, non-blocking advice (helps users foresee problems). */
export function warnings(p: PlotInput): string[] {
  const out: string[] = [];
  const extras = EXTRA_ROOMS.filter((e) => !["basement", "open_area"].includes(e.key) && p[e.key] === true).length;
  const rooms = p.bedrooms + p.bathrooms + p.kitchen + 2 + extras;
  if (builtArea(p) / rooms < 95) {
    out.push("That is a lot of rooms for this plot - rooms may come out very small. Try a bigger plot, more floors or fewer rooms.");
  }
  if (p.bathrooms > p.bedrooms + 3) out.push("You have many more bathrooms than bedrooms.");
  if (p.num_floors >= 3) out.push("3+ floors need a structural engineer and a soil test.");
  return out;
}

/** Order-independent cache key for a set of plot inputs. */
export const plotKey = (p: PlotInput) => JSON.stringify(Object.keys(DEFAULT_PLOT).map((k) => p[k as keyof PlotInput]));
