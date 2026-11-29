"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { useState } from "react";
import { Card, ErrorPanel, Note, btn } from "@/components/ui";
import { ProjectSummaryBar } from "@/components/AppShell";
import { useToast } from "@/components/Toast";
import { marla, num, pkr, sqft, title, when } from "@/lib/format";
import { useProject } from "@/viewmodels/ProjectContext";
import { usePricesViewModel } from "@/viewmodels/usePricesViewModel";
import { useSavedProjectsViewModel } from "@/viewmodels/useSavedProjectsViewModel";
import { toMessage } from "@/lib/api";

const TOOLS = [
  { href: "/project", icon: "📐", name: "AI Layout", desc: "Floor plans for every floor" },
  { href: "/materials", icon: "🧱", name: "Materials", desc: "Quantities and live prices" },
  { href: "/cost", icon: "💰", name: "Cost", desc: "Budget in PKR" },
  { href: "/interior", icon: "🎨", name: "Interior", desc: "Colours, furniture, image" },
  { href: "/export", icon: "📄", name: "PDF report", desc: "Share your plan" },
  { href: "/assistant", icon: "🤖", name: "Ask AI", desc: "Civil engineering help" },
];

export default function Dashboard() {
  const { user } = useUser();
  const router = useRouter();
  const project = useProject();

  return (
    <>
      <section className="mb-5 rounded-3xl bg-gradient-to-br from-brand to-brand-dark p-6 text-white sm:p-8">
        <p className="text-sm text-sky-100">Hello, {user?.firstName ?? "there"}</p>
        <h1 className="text-3xl font-extrabold">Plan your dream home</h1>
        <p className="mt-1 text-sky-100">Layouts, materials and PKR costs - built for Pakistan.</p>
        <button
          className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-white px-5 font-bold text-brand hover:bg-sky-50"
          onClick={() => {
            project.reset();
            router.push("/project");
          }}
        >
          ＋ Start new project
        </button>
      </section>

      <ProjectSummaryBar />

      <h2 className="mb-3 text-xl font-extrabold">Tools</h2>
      <ul className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {TOOLS.map((t) => (
          <li key={t.href}>
            <Link href={t.href} className="block h-full rounded-2xl border border-line/60 bg-white p-4 transition hover:border-brand hover:shadow-sm">
              <span className="text-3xl" aria-hidden>
                {t.icon}
              </span>
              <p className="mt-2 font-bold">{t.name}</p>
              <p className="text-sm text-muted">{t.desc}</p>
            </Link>
          </li>
        ))}
      </ul>

      <PricesCard />
      <SavedProjects />
    </>
  );
}

function PricesCard() {
  const vm = usePricesViewModel();
  const p = vm.prices;
  const avg = (k: string) => p?.prices?.[k]?.average ?? 0;
  return (
    <Card
      title={`Live prices - ${title(vm.city)}`}
      icon="📈"
      action={
        <button className={btn.outline} onClick={vm.refresh} disabled={vm.loading} aria-label="Refresh prices">
          {vm.loading ? "Updating…" : "Refresh"}
        </button>
      }
    >
      {vm.error && !p ? (
        <p className="text-bad">{vm.error}</p>
      ) : !p ? (
        <p>Fetching today&apos;s market prices…</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3 text-sm">
            {[
              ["Cement", `PKR ${num(avg("cement"))}`, "per bag"],
              ["Steel", `PKR ${num(avg("steel"))}`, "per kg"],
              ["Bricks", `PKR ${num(avg("bricks"))}`, "each"],
            ].map(([n, v, u]) => (
              <div key={n}>
                <p className="text-muted">{n}</p>
                <p className="font-extrabold">{v}</p>
                <p className="text-muted">{u}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted">
            Source: {p.source_label ?? "n/a"}
            {p.scraped_at ? ` · updated ${when(p.scraped_at)}` : ""}
          </p>
          {p.warning && (
            <div className="mt-3">
              <Note tone="warning">{p.warning}</Note>
            </div>
          )}
        </>
      )}
    </Card>
  );
}

function SavedProjects() {
  const vm = useSavedProjectsViewModel();
  const project = useProject();
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const guard = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast.show(toMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title="Saved projects"
      icon="📁"
      subtitle="Stored in your account (MongoDB)."
      action={
        <button className={btn.tonal} disabled={busy} onClick={() => guard(async () => toast.show(await vm.saveCurrent()))}>
          Save current
        </button>
      }
    >
      {vm.loading ? (
        <p>Loading your projects…</p>
      ) : vm.error ? (
        <ErrorPanel message={vm.error} onRetry={vm.reload} />
      ) : vm.projects.length === 0 ? (
        <p className="text-muted">Nothing saved yet. Set up a project, then press “Save current”.</p>
      ) : (
        <ul className="divide-y divide-line/60">
          {vm.projects.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-3">
              <button
                className="min-h-11 flex-1 text-left"
                disabled={busy}
                onClick={() =>
                  guard(async () => {
                    await vm.open(p);
                    toast.show(`Opened “${p.name}”`);
                    router.push(p.hasLayout ? "/floor-plan" : "/project");
                  })
                }
              >
                <span className="block font-bold">{p.name}</span>
                <span className="block text-sm text-muted">
                  {marla(p.plot.plot_area)} Marla · {sqft(p.plot.plot_area)} · {p.plot.num_floors} floor{p.plot.num_floors > 1 ? "s" : ""} · {title(p.city)} · {title(p.budget)}
                  {p.totalCost ? ` · ${pkr(p.totalCost)}` : ""}
                </span>
              </button>
              <button
                className="min-h-11 rounded-lg px-3 font-semibold text-bad hover:bg-bad-bg"
                aria-label={`Delete ${p.name}`}
                disabled={busy}
                onClick={() =>
                  guard(async () => {
                    await vm.remove(p);
                    toast.show(`“${p.name}” deleted`, { label: "Undo", run: () => void vm.undoRemove().catch((e) => toast.show(toMessage(e))) });
                  })
                }
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted">Current draft: “{project.name}”.</p>
    </Card>
  );
}
