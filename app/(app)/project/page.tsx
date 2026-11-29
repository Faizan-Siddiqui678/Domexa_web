"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Card, Field, Note, Segmented, Stepper, Switch, ChipGroup, btn, inputCls } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { BUDGETS, CITIES, EXTRA_ROOMS, LIMITS, PLOT_PRESETS, STYLES } from "@/lib/constants";
import { marla, sqft, title } from "@/lib/format";
import { areaError, builtArea, warnings } from "@/lib/project-rules";
import { useProject } from "@/viewmodels/ProjectContext";

export default function ProjectPage() {
  const p = useProject();
  const router = useRouter();
  const toast = useToast();
  const [text, setText] = useState("2250");

  // The saved draft is read from the browser after the first render.
  useEffect(() => {
    if (p.ready) setText(String(p.plot.plot_area));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.ready]);

  const err = areaError(Number(text));
  const warn = warnings(p.plot);

  const reset = () => {
    const prev = { plot: p.plot, city: p.city, budget: p.budget, name: p.name };
    p.reset();
    setText("2250");
    toast.show("Reset to defaults", {
      label: "Undo",
      run: () => {
        p.setPlot(prev.plot);
        p.setCity(prev.city);
        p.setBudget(prev.budget);
        p.setName(prev.name);
        setText(String(prev.plot.plot_area));
      },
    });
  };

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Design your home</h1>
        <button className={btn.outline} onClick={reset}>
          Reset
        </button>
      </div>

      {warn.map((w) => (
        <Note key={w} tone="warning">
          {w}
        </Note>
      ))}

      <Card title="Plot size" icon="⬜" subtitle="Pick a common size or type your own.">
        <div className="mb-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Common plot sizes">
          {PLOT_PRESETS.map((pr) => {
            const on = p.plot.plot_area === pr.sqft;
            return (
              <button
                key={pr.label}
                role="radio"
                aria-checked={on}
                className={`min-h-11 rounded-full border px-4 font-semibold ${on ? "border-brand bg-info-bg text-info" : "border-line bg-white hover:bg-slate-50"}`}
                onClick={() => {
                  setText(String(pr.sqft));
                  p.setPlot({ plot_area: pr.sqft });
                }}
              >
                {on && "✓ "}
                {pr.label}
              </button>
            );
          })}
        </div>
        <Field
          label="Plot area (sqft)"
          htmlFor="area"
          error={err}
          hint={`= ${marla(p.plot.plot_area)} Marla · about ${sqft(builtArea(p.plot))} built across ${p.plot.num_floors} floor${p.plot.num_floors > 1 ? "s" : ""}`}
        >
          <input
            id="area"
            inputMode="numeric"
            className={inputCls}
            value={text}
            aria-invalid={!!err}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "").slice(0, 5);
              setText(v);
              const n = Number(v);
              if (v && !areaError(n)) p.setPlot({ plot_area: n });
            }}
          />
        </Field>
      </Card>

      <Card title="Structure" icon="🏢">
        <Stepper label="Floors" value={p.plot.num_floors} min={LIMITS.floors[0]} max={LIMITS.floors[1]} onChange={(v) => p.setPlot({ num_floors: v })} />
        <hr className="border-line/60" />
        <Stepper label="Bedrooms" value={p.plot.bedrooms} min={LIMITS.bedrooms[0]} max={LIMITS.bedrooms[1]} onChange={(v) => p.setPlot({ bedrooms: v })} />
        <hr className="border-line/60" />
        <Stepper label="Bathrooms" value={p.plot.bathrooms} min={LIMITS.bathrooms[0]} max={LIMITS.bathrooms[1]} onChange={(v) => p.setPlot({ bathrooms: v })} />
        <hr className="border-line/60" />
        <Stepper label="Kitchens" value={p.plot.kitchen} min={LIMITS.kitchens[0]} max={LIMITS.kitchens[1]} onChange={(v) => p.setPlot({ kitchen: v })} />
      </Card>

      <Card title="Design style" icon="🎨">
        <ChipGroup label="House style" value={p.plot.house_style} onChange={(v) => p.setPlot({ house_style: v })} options={STYLES.map((s) => ({ value: s, label: title(s) }))} />
      </Card>

      <Card title="Additional rooms" icon="➕">
        {EXTRA_ROOMS.map((e) => (
          <Switch key={e.key} label={e.label} hint={e.hint} checked={p.plot[e.key] === true} onChange={(v) => p.setPlot({ [e.key]: v })} />
        ))}
      </Card>

      <Card title="Location and budget" icon="📍" subtitle="Used for live prices in Materials, Cost and the PDF report.">
        <Field label="City" htmlFor="city">
          <select id="city" className={inputCls} value={p.city} onChange={(e) => p.setCity(e.target.value as (typeof CITIES)[number])}>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {title(c)}
              </option>
            ))}
          </select>
        </Field>
        <Segmented label="Budget level" value={p.budget} onChange={p.setBudget} options={BUDGETS.map((b) => ({ value: b, label: title(b) }))} />
      </Card>

      <div className="sticky bottom-0 -mx-4 border-t border-line bg-white/95 p-3 backdrop-blur">
        <div className="mx-auto max-w-5xl">
          <button className={`${btn.primary} w-full`} disabled={!!err} onClick={() => router.push("/floor-plan")}>
            ✨ Generate layout
          </button>
        </div>
      </div>
    </>
  );
}
