"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import type { ReactNode } from "react";
import { marla, sqft, title } from "@/lib/format";
import { useProject } from "@/viewmodels/ProjectContext";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/project", label: "Project" },
  { href: "/floor-plan", label: "Floor plan" },
  { href: "/materials", label: "Materials" },
  { href: "/cost", label: "Cost" },
  { href: "/interior", label: "Interior" },
  { href: "/assistant", label: "Ask AI" },
  { href: "/export", label: "PDF report" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-3">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5">
          <Link href="/dashboard" className="flex items-center gap-2 text-xl font-extrabold text-brand">
            <span aria-hidden>🏠</span> Domexa
          </Link>
          <UserButton />
        </div>
        <nav aria-label="Main" className="mx-auto max-w-5xl overflow-x-auto px-2">
          <ul className="flex gap-1 pb-2">
            {NAV.map((n) => {
              const on = path === n.href;
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={on ? "page" : undefined}
                    className={`block whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold ${on ? "bg-info-bg text-info" : "text-muted hover:bg-slate-100"}`}
                  >
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>
      <main id="main" className="mx-auto max-w-5xl px-4 py-5">
        {children}
      </main>
    </div>
  );
}

/** "10.0 Marla (2,250 sqft) · 2 floors · Lahore · Standard   [Edit]" - shown on every result page. */
export function ProjectSummaryBar({ showBudget = true }: { showBudget?: boolean }) {
  const p = useProject();
  const parts = [
    `${marla(p.plot.plot_area)} Marla (${sqft(p.plot.plot_area)})`,
    `${p.plot.num_floors} floor${p.plot.num_floors > 1 ? "s" : ""}`,
    title(p.city),
    ...(showBudget ? [title(p.budget)] : []),
  ];
  return (
    <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl bg-info-bg px-4 py-2 text-info">
      <p className="text-sm font-bold">🏠 {parts.join("  ·  ")}</p>
      <Link href="/project" className="min-h-10 rounded-lg px-3 py-2 text-sm font-bold underline">
        Edit
      </Link>
    </div>
  );
}
