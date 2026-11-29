"use client";
import { useEffect, useState, type ReactNode } from "react";

export const btn = {
  primary:
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-5 font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50",
  outline:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 font-semibold text-ink transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50",
  tonal:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-info-bg px-4 font-semibold text-info transition hover:bg-sky-200 disabled:cursor-not-allowed disabled:opacity-50",
};

export const inputCls =
  "min-h-12 w-full rounded-xl border border-line bg-white px-3.5 text-ink placeholder:text-slate-400 focus:border-brand";

/** White rounded section with a clear heading. */
export function Card({ title, subtitle, icon, action, children }: { title?: string; subtitle?: string; icon?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-4 rounded-2xl border border-line/60 bg-white p-4 sm:p-5">
      {title && (
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold">
              {icon && <span aria-hidden>{icon}</span>}
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const tones = {
  info: ["bg-info-bg text-info", "ℹ️"],
  warning: ["bg-warn-bg text-warn", "⚠️"],
  success: ["bg-ok-bg text-ok", "✅"],
  error: ["bg-bad-bg text-bad", "⛔"],
} as const;

/** Icon + text, never colour alone. */
export function Note({ tone = "info", title, children }: { tone?: keyof typeof tones; title?: string; children: ReactNode }) {
  const [cls, icon] = tones[tone];
  return (
    <div role={tone === "error" ? "alert" : "note"} className={`mb-3 flex gap-3 rounded-xl p-3 text-sm leading-relaxed ${cls}`}>
      <span aria-hidden>{icon}</span>
      <div>
        {title && <p className="font-bold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

/** Spinner + rotating status text + elapsed time + Cancel (visibility of status, user control). */
export function LoadingPanel({ messages, hint, onCancel }: { messages: string[]; hint?: string; onCancel?: () => void }) {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const msg = messages[Math.floor(sec / 4) % messages.length];
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center gap-3 px-4 py-14 text-center">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-brand border-t-transparent" aria-hidden />
      <p className="text-base font-semibold">{msg}</p>
      <p className="text-sm text-muted">
        {sec} s{hint ? ` · ${hint}` : ""}
      </p>
      {onCancel && (
        <button className={btn.outline} onClick={onCancel}>
          Cancel
        </button>
      )}
    </div>
  );
}

/** Plain-language error with a way out. */
export function ErrorPanel({ message, onRetry, secondary }: { message: string; onRetry?: () => void; secondary?: ReactNode }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-4 py-12 text-center">
      <div className="text-5xl" aria-hidden>☁️</div>
      <h2 className="text-lg font-bold">That did not work</h2>
      <p className="max-w-md text-muted">{message}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {onRetry && (
          <button className={btn.primary} onClick={onRetry}>
            Try again
          </button>
        )}
        {secondary}
      </div>
    </div>
  );
}

/** Label with - / + buttons and enforced limits. */
export function Stepper({ label, value, min, max, onChange, hint }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div>
        <p className="font-semibold">{label}</p>
        {hint && <p className="text-sm text-muted">{hint}</p>}
      </div>
      <div className="flex items-center gap-2">
        <button aria-label={`Decrease ${label}`} className="h-11 w-11 rounded-full bg-info-bg text-xl font-bold text-info disabled:opacity-40" disabled={value <= min} onClick={() => onChange(value - 1)}>
          −
        </button>
        <output aria-label={`${label}: ${value}`} className="w-8 text-center text-xl font-bold">
          {value}
        </output>
        <button aria-label={`Increase ${label}`} className="h-11 w-11 rounded-full bg-info-bg text-xl font-bold text-info disabled:opacity-40" disabled={value >= max} onClick={() => onChange(value + 1)}>
          +
        </button>
      </div>
    </div>
  );
}

/** Single-select chips; the selected chip shows a check mark (not colour only). */
export function ChipGroup<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`min-h-11 rounded-full border px-4 font-semibold transition ${on ? "border-brand bg-info-bg text-info" : "border-line bg-white hover:bg-slate-50"}`}
          >
            {on && <span aria-hidden>✓ </span>}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Equal-width segmented control (budgets). */
export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col overflow-hidden rounded-xl border border-line">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`min-h-12 px-2 font-semibold ${on ? "bg-info-bg text-info" : "bg-white hover:bg-slate-50"}`}
          >
            {on && <span aria-hidden>✓ </span>}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** On/off switch that also says "On"/"Off" in words. */
export function Switch({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div>
        <p className="font-semibold">{label}</p>
        {hint && <p className="text-sm text-muted">{hint}</p>}
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`flex min-h-10 min-w-[4.5rem] items-center justify-center rounded-full border-2 px-3 text-sm font-bold ${checked ? "border-brand bg-brand text-white" : "border-muted bg-white text-muted"}`}
      >
        {checked ? "On" : "Off"}
      </button>
    </div>
  );
}

export function Field({ label, htmlFor, hint, error, children }: { label: string; htmlFor: string; hint?: string; error?: string | null; children: ReactNode }) {
  return (
    <div className="mb-3">
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1 text-sm font-medium text-bad" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1 text-sm text-muted">{hint}</p>
      )}
    </div>
  );
}

export function KeyValue({ label, value, bold }: { label: string; value: ReactNode; bold?: boolean }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <span className="text-muted">{label}</span>
      <span className={`text-right ${bold ? "font-extrabold" : "font-semibold"}`}>{value}</span>
    </div>
  );
}

export function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-info-bg p-3 text-center text-info">
      <p className="text-base font-extrabold">{value}</p>
      <p className="text-xs">{label}</p>
    </div>
  );
}

export function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  );
}
