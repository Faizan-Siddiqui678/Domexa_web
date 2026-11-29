"use client";
import Link from "next/link";
import { Card, ErrorPanel, KeyValue, LoadingPanel, Note, btn, inputCls } from "@/components/ui";
import { ProjectSummaryBar } from "@/components/AppShell";
import { BUDGETS, CITIES } from "@/lib/constants";
import { budgetFromBackend, marla, normaliseRates, num, pkr, sqft, title, when } from "@/lib/format";
import { useProject } from "@/viewmodels/ProjectContext";
import { useCostViewModel } from "@/viewmodels/useCostViewModel";
import type { CostResult } from "@/types";

export default function CostPage() {
  const p = useProject();
  const vm = useCostViewModel();
  const c = vm.current;

  return (
    <>
      <h1 className="mb-3 text-2xl font-extrabold">Cost estimator</h1>
      <ProjectSummaryBar showBudget={false} />

      <label htmlFor="city" className="mb-1 block text-sm font-semibold">
        City
      </label>
      <select id="city" className={`${inputCls} mb-4`} value={p.city} onChange={(e) => p.setCity(e.target.value as (typeof CITIES)[number])}>
        {CITIES.map((x) => (
          <option key={x} value={x}>
            {title(x)}
          </option>
        ))}
      </select>

      <h2 className="mb-2 font-bold">Choose a budget level</h2>
      <div role="radiogroup" aria-label="Budget level" className="mb-4 grid grid-cols-3 gap-2">
        {BUDGETS.map((b) => {
          const r = vm.results[b];
          const on = vm.budget === b;
          return (
            <button
              key={b}
              role="radio"
              aria-checked={on}
              onClick={() => vm.select(b)}
              className={`min-h-28 rounded-2xl border-2 p-3 text-center ${on ? "border-brand bg-info-bg" : "border-line bg-white hover:bg-slate-50"}`}
            >
              <p className="font-extrabold">
                {on && "✓ "}
                {title(b)}
              </p>
              {r ? (
                <>
                  <p className="mt-2 text-base font-extrabold">{pkr(r.total_cost)}</p>
                  <p className="text-xs text-muted">PKR {num(r.cost_per_sqft)}/sqft</p>
                </>
              ) : vm.pending.includes(b) || (on && vm.loading) ? (
                <p className="mt-3 text-sm text-muted">Calculating…</p>
              ) : (
                <p className="mt-3 text-sm text-muted">{vm.failed.includes(b) ? "Failed - tap to retry" : "Tap to calculate"}</p>
              )}
            </button>
          );
        })}
      </div>

      {!c && vm.loading && (
        <LoadingPanel messages={["Reading live cement, steel and brick prices…", "Pricing the grey structure…", "Adding finishing and labour…"]} hint="usually 5–20 s" onCancel={vm.cancel} />
      )}
      {!c && vm.error && <ErrorPanel message={vm.error} onRetry={vm.retryable ? vm.reload : undefined} />}
      {c && <Detail c={c} />}
    </>
  );
}

function Detail({ c }: { c: CostResult }) {
  const rates = normaliseRates(c.live_rates_used);
  const s = c.cost_summary;
  const mb = c.material_breakdown;
  const n = (k: string) => Number(mb[k] ?? 0);
  return (
    <>
      <Card title="Project summary" icon="🏠">
        <KeyValue label="Plot area" value={`${sqft(c.plot_area)} (${marla(c.plot_area)} Marla)`} />
        <KeyValue label="Floors" value={c.num_floors} />
        <KeyValue label="Total built area" value={sqft(c.total_built_area)} />
        <KeyValue label="Cost per sqft" value={`PKR ${num(c.cost_per_sqft)}`} />
      </Card>

      <Card title={`Cost breakdown - ${title(budgetFromBackend(c.budget_range))}`} icon="📊">
        {[
          ["Grey structure", c.grey_structure_cost, s.grey_structure_pct],
          ["Finishing", c.finishing_cost, s.finishing_pct],
          ["Labour", c.labor_cost, s.labour_pct],
        ].map(([label, value, pct]) => (
          <div key={label as string} className="mb-3">
            <div className="flex justify-between text-sm">
              <span className="font-semibold">{label}</span>
              <span className="font-bold">
                {pkr(value as number)} ({(pct as number).toFixed(1)}%)
              </span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded bg-slate-200" role="presentation">
              <div className="h-full rounded bg-brand" style={{ width: `${Math.min(100, pct as number)}%` }} />
            </div>
          </div>
        ))}
        <hr className="my-3 border-line" />
        <KeyValue label="Total" value={pkr(c.total_cost)} bold />
        <Note tone="warning" title="Contingency">
          Keep about 10% ({pkr(s.contingency_10pct)}) aside for surprises. Budget with contingency: {pkr(s.total_with_contingency)}.
        </Note>
      </Card>

      {Object.keys(mb).length > 0 && (
        <Card title="Main materials" icon="🏗️" subtitle={String(mb.note ?? "")}>
          <KeyValue label="Bricks" value={`${num(n("bricks_qty"))} · ${pkr(n("bricks_cost"))}`} />
          <KeyValue label="Cement bags" value={`${num(n("cement_qty"))} · ${pkr(n("cement_cost"))}`} />
          <KeyValue label="Steel (kg)" value={`${num(n("steel_qty"))} · ${pkr(n("steel_cost"))}`} />
          <KeyValue label="Sand and crush" value={pkr(n("sand_crush_cost"))} />
        </Card>
      )}

      {Object.keys(c.timeline).length > 0 && (
        <Card title="Expected timeline" icon="🗓️">
          {Object.entries(c.timeline).map(([k, v]) => (
            <KeyValue key={k} label={title(k)} value={v} bold={k === "total"} />
          ))}
        </Card>
      )}

      {rates && (
        <Note tone={rates.isFallback ? "warning" : "info"} title="Price basis">
          Based on cement PKR {num(rates.cement)}/bag, steel PKR {num(rates.steel)}/kg, bricks PKR {num(rates.brick)} each.{" "}
          {rates.isFallback ? "Live prices were unavailable - saved reference prices used." : `Source: ${rates.source}${rates.scrapedAt ? `, updated ${when(rates.scrapedAt)}` : ""}.`}
        </Note>
      )}

      {c.notes.length > 0 && (
        <Card title="Important notes" icon="🗒️">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {c.notes.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </Card>
      )}

      <Link href="/export" className={`${btn.primary} mb-8`}>
        📄 Create PDF report
      </Link>
    </>
  );
}
