"use client";
import Link from "next/link";
import { Card, ErrorPanel, KeyValue, LoadingPanel, Note, Segmented, btn, inputCls } from "@/components/ui";
import { ProjectSummaryBar } from "@/components/AppShell";
import { BUDGETS, CITIES } from "@/lib/constants";
import { normaliseRates, num, pkr, title, when } from "@/lib/format";
import { useProject } from "@/viewmodels/ProjectContext";
import { useMaterialsViewModel } from "@/viewmodels/useMaterialsViewModel";
import type { MaterialItem } from "@/types";

export default function MaterialsPage() {
  const p = useProject();
  const vm = useMaterialsViewModel();
  const r = vm.data;
  const rates = normaliseRates(r?.live_rates);

  const groups = new Map<string, MaterialItem[]>();
  r?.materials.forEach((m) => groups.set(m.category, [...(groups.get(m.category) ?? []), m]));

  return (
    <>
      <h1 className="mb-3 text-2xl font-extrabold">Material guide</h1>
      <ProjectSummaryBar />

      <Card title="Options" icon="🎚️">
        <div className="mb-3">
          <Segmented label="Budget level" value={p.budget} onChange={p.setBudget} options={BUDGETS.map((b) => ({ value: b, label: title(b) }))} />
        </div>
        <label htmlFor="city" className="mb-1 block text-sm font-semibold">
          City
        </label>
        <select id="city" className={inputCls} value={p.city} onChange={(e) => p.setCity(e.target.value as (typeof CITIES)[number])}>
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {title(c)}
            </option>
          ))}
        </select>
      </Card>

      {vm.loading && !r && (
        <LoadingPanel messages={["Fetching today's market prices…", "Calculating quantities…", "Choosing brands for your budget…"]} hint="usually 5–20 s" onCancel={vm.cancel} />
      )}
      {vm.loading && r && <p className="mb-3 text-sm text-muted">Updating…</p>}
      {vm.error && !r && <ErrorPanel message={vm.error} onRetry={vm.retryable ? vm.reload : undefined} />}
      {vm.error && r && (
        <Note tone="error" title="Could not update">
          {vm.error}
        </Note>
      )}

      {r && (
        <>
          <div className="mb-4 rounded-2xl bg-brand p-5 text-white">
            <p className="text-sky-100">{r.budget_label}</p>
            <p className="text-4xl font-extrabold">{pkr(r.total_estimated_cost)}</p>
            <p className="text-sky-100">estimated cost of all materials</p>
          </div>

          {rates && (
            <Note tone={rates.isFallback ? "warning" : "success"} title={rates.isFallback ? "Reference prices" : "Live market prices"}>
              Cement PKR {num(rates.cement)}/bag · Steel PKR {num(rates.steel)}/kg · Bricks PKR {num(rates.brick)} each.{" "}
              {rates.isFallback
                ? "Live prices were unavailable, so saved reference prices were used."
                : `Source: ${rates.source}${rates.scrapedAt ? `, updated ${when(rates.scrapedAt)}` : ""}.`}
            </Note>
          )}

          <Card title="Cost by group" icon="🥧">
            {Object.entries(r.summary).map(([k, v]) => (
              <KeyValue key={k} label={title(k.replace("_cost", ""))} value={pkr(v)} />
            ))}
          </Card>

          {[...groups.entries()].map(([cat, items]) => (
            <Card key={cat} title={cat} subtitle={pkr(items.reduce((s, i) => s + i.total_price_pkr, 0))}>
              <ul className="divide-y divide-line/60">
                {items.map((m) => (
                  <li key={m.name} className="py-3">
                    <div className="flex justify-between gap-3">
                      <p className="font-bold">{m.name}</p>
                      <p className="font-extrabold">{pkr(m.total_price_pkr)}</p>
                    </div>
                    <p className="text-sm font-semibold">
                      {num(m.quantity)} {m.unit} × PKR {num(m.unit_price_pkr)}
                    </p>
                    {m.brand && <p className="text-sm text-muted">Brand: {m.brand}</p>}
                    {m.note && <p className="text-sm text-muted">{m.note}</p>}
                  </li>
                ))}
              </ul>
            </Card>
          ))}

          {r.climate_advice.trim() && <Note title="Climate advice for Pakistan">{r.climate_advice.trim()}</Note>}
          <Note tone="warning" title="Buying tips">
            Add 10–15% extra for wastage and breakage. Buy PSQCA-certified materials and compare at least three quotes.
          </Note>
          <Link href="/cost" className={`${btn.primary} mb-8`}>
            See full cost estimate
          </Link>
        </>
      )}
    </>
  );
}
