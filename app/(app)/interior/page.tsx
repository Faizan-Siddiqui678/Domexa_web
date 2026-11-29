"use client";
import { useRef } from "react";
import { Bullets, Card, ChipGroup, ErrorPanel, Field, KeyValue, LoadingPanel, Note, Segmented, Switch, btn, inputCls } from "@/components/ui";
import { INTERIOR_BUDGETS, INTERIOR_CITIES, ROOM_TYPES, STYLES } from "@/lib/constants";
import { title } from "@/lib/format";
import { useInteriorViewModel } from "@/viewmodels/useInteriorViewModel";
import type { InteriorBudget, Swatch } from "@/types";

/** Flattens free-form maps (flooring, lighting, ...) into label/value rows. */
function rows(m: Record<string, unknown> | undefined, prefix = ""): [string, string][] {
  if (!m) return [];
  const out: [string, string][] = [];
  for (const [k, v] of Object.entries(m)) {
    const label = `${prefix}${title(k)}`;
    if (v && typeof v === "object" && !Array.isArray(v)) out.push(...rows(v as Record<string, unknown>, `${label}: `));
    else if (Array.isArray(v)) {
      const t = v.map((e) => (e && typeof e === "object" ? Object.values(e).join(", ") : String(e))).filter(Boolean).join("\n");
      if (t) out.push([label, t]);
    } else if (v !== null && v !== undefined && String(v) !== "") out.push([label, String(v)]);
  }
  return out;
}

function MapCard({ title: t, icon, data }: { title: string; icon: string; data?: Record<string, unknown> }) {
  const r = rows(data);
  if (!r.length) return null;
  return (
    <Card title={t} icon={icon}>
      {r.map(([k, v]) => (
        <KeyValue key={k} label={k} value={<span className="whitespace-pre-line">{v}</span>} />
      ))}
    </Card>
  );
}

const hex = (h?: string) => (h && /^#?[0-9a-f]{6}$/i.test(h) ? (h.startsWith("#") ? h : `#${h}`) : "#d0d5dd");

function SwatchTile({ label, s }: { label: string; s: Swatch }) {
  return (
    <div className="flex w-44 items-start gap-2">
      <span className="mt-0.5 h-10 w-10 shrink-0 rounded-full border border-line" style={{ background: hex(s.hex) }} aria-hidden />
      <div className="text-sm">
        <p className="font-bold">{label}</p>
        <p className="text-muted">
          {s.color} {s.hex}
        </p>
        {s.paint_brand && (
          <p className="text-muted">
            {s.paint_brand}
            {s.pkr_price ? ` · ${s.pkr_price}` : ""}
          </p>
        )}
      </div>
    </div>
  );
}

export default function InteriorPage() {
  const vm = useInteriorViewModel();
  const f = vm.form;
  const d = vm.design;
  const result = useRef<HTMLDivElement>(null);
  const cs = d?.color_scheme;

  return (
    <>
      <h1 className="mb-4 text-2xl font-extrabold">Interior design</h1>
      <Card title="Describe the room" icon="🪑">
        <p className="mb-2 font-bold">Room type</p>
        <ChipGroup label="Room type" value={f.room_type} onChange={(v) => vm.update({ room_type: v })} options={Object.entries(ROOM_TYPES).map(([value, label]) => ({ value, label }))} />
        <p className="mb-2 mt-4 font-bold">Style</p>
        <ChipGroup label="Style" value={f.style} onChange={(v) => vm.update({ style: v })} options={STYLES.map((s) => ({ value: s as string, label: title(s) }))} />
        <p className="mb-2 mt-4 font-bold">Budget</p>
        <Segmented<InteriorBudget> label="Budget" value={f.budget} onChange={(v) => vm.update({ budget: v })} options={INTERIOR_BUDGETS.map((b) => ({ value: b, label: title(b) }))} />

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="City" htmlFor="icity">
            <select id="icity" className={inputCls} value={f.city} onChange={(e) => vm.update({ city: e.target.value })}>
              {INTERIOR_CITIES.map((c) => (
                <option key={c} value={c}>
                  {title(c)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Room size (sqft)" htmlFor="size" error={vm.sizeError}>
            <input id="size" inputMode="numeric" className={inputCls} value={Number.isNaN(f.room_size) ? "" : f.room_size} onChange={(e) => vm.update({ room_size: Number(e.target.value.replace(/\D/g, "")) })} />
          </Field>
        </div>

        <Switch label="Also create a room picture" hint="AI image - adds roughly 20–40 seconds. Turn off for a faster text-only design." checked={f.generate_image} onChange={(v) => vm.update({ generate_image: v })} />

        <button
          className={`${btn.primary} mt-2 w-full`}
          disabled={vm.loading || !!vm.sizeError}
          onClick={async () => {
            await vm.generate();
            result.current?.scrollIntoView({ behavior: "smooth" });
          }}
        >
          {vm.loading ? "Designing…" : "✨ Generate design"}
        </button>
      </Card>

      <div ref={result} />
      {vm.loading ? (
        <LoadingPanel
          messages={f.generate_image ? ["Choosing colours and furniture…", "Pricing items in PKR…", "Painting the room picture (slowest step)…"] : ["Choosing colours and furniture…", "Pricing items in PKR…"]}
          hint={f.generate_image ? "up to ~60 s" : "about 10–20 s"}
          onCancel={vm.cancel}
        />
      ) : vm.error ? (
        <ErrorPanel message={vm.error} onRetry={vm.retryable ? vm.generate : undefined} />
      ) : d ? (
        <>
          {d.image_base64 ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`data:image/png;base64,${d.image_base64}`} alt={`AI picture of the ${title(d.room_type)}`} className="mb-4 w-full rounded-2xl" />
          ) : d.image_error ? (
            <Note tone="warning" title="Room picture unavailable">
              {d.image_error}. Your written design is ready below; you can try the picture again later.
            </Note>
          ) : null}

          <Card title={d.design_theme || `${title(d.style)} ${title(d.room_type)}`} icon="✨" subtitle={cs?.mood}>
            <div className="flex flex-wrap gap-4">
              {cs?.primary_wall && <SwatchTile label="Main wall" s={cs.primary_wall} />}
              {cs?.accent_wall && <SwatchTile label="Accent wall" s={cs.accent_wall} />}
              {cs?.ceiling && <SwatchTile label="Ceiling" s={cs.ceiling} />}
              {cs?.trim && <SwatchTile label="Trim" s={cs.trim} />}
            </div>
          </Card>

          {d.furniture && d.furniture.length > 0 && (
            <Card title="Furniture" icon="🛋️">
              <ul className="divide-y divide-line/60">
                {d.furniture.map((x) => (
                  <li key={x.item} className="py-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-extrabold">{x.item}</p>
                      <span className={`rounded-lg px-2 py-0.5 text-xs font-bold ${x.priority === "essential" ? "bg-warn-bg text-warn" : "bg-info-bg text-info"}`}>{title(x.priority ?? "recommended")}</span>
                    </div>
                    {x.description && <p className="text-sm">{x.description}</p>}
                    {x.pkr_price_range && <p className="text-sm font-bold">{x.pkr_price_range}</p>}
                    <p className="text-xs text-muted">
                      {[x.dimensions, x.material, x.local_brand, x.placement && `Place: ${x.placement}`].filter(Boolean).join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <MapCard title="Flooring" icon="🔲" data={d.flooring} />
          <MapCard title="Lighting" icon="💡" data={d.lighting} />
          <MapCard title="Ceiling" icon="⬆️" data={d.ceiling} />
          <MapCard title="Windows and doors" icon="🚪" data={d.windows_doors} />
          {d.ac_placement && <Note title="AC placement">{d.ac_placement}</Note>}
          {d.special_features && d.special_features.length > 0 && (
            <Card title="Special features" icon="⭐">
              <Bullets items={d.special_features} />
            </Card>
          )}
          {d.design_tips && d.design_tips.length > 0 && (
            <Card title="Design tips" icon="💡">
              <Bullets items={d.design_tips} />
            </Card>
          )}
          <MapCard title="Estimated cost to furnish and finish" icon="💵" data={d.estimated_cost} />
        </>
      ) : null}
    </>
  );
}
