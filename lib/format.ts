import { SQFT_PER_MARLA } from "./constants";
import type { Budget, LiveRates } from "@/types";

export const num = (v: number) => Math.round(v).toLocaleString("en-US");

function trim(v: number) {
  return v.toFixed(2).replace(/\.?0+$/, "");
}

/** Pakistani money style: 88.2 Lac, 1.4 Cr. */
export function pkr(v: number): string {
  if (v >= 1e7) return `PKR ${trim(v / 1e7)} Cr`;
  if (v >= 1e5) return `PKR ${trim(v / 1e5)} Lac`;
  return `PKR ${num(v)}`;
}

export const sqft = (v: number) => `${num(v)} sqft`;
export const marla = (sqftValue: number) => (sqftValue / SQFT_PER_MARLA).toFixed(1);

export function title(s: string): string {
  return s
    .replace(/_/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

export function when(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

/** Backend returns budget_range as low / medium / high. */
export function budgetFromBackend(v: string): Budget {
  const s = v.toLowerCase();
  if (s === "low" || s === "economy") return "economy";
  if (s === "high" || s === "premium") return "premium";
  return "standard";
}

/** Materials use cement_per_bag_pkr, cost uses cement_pkr_per_bag. */
export function normaliseRates(r?: LiveRates) {
  if (!r) return null;
  return {
    cement: r.cement_per_bag_pkr ?? r.cement_pkr_per_bag ?? 0,
    steel: r.steel_per_kg_pkr ?? r.steel_pkr_per_kg ?? 0,
    brick: r.brick_per_piece_pkr ?? r.brick_pkr_per_piece ?? 0,
    source: r.source ?? "unknown",
    scrapedAt: r.scraped_at ?? "",
    isFallback: (r.source ?? "").toLowerCase().includes("fallback"),
  };
}
