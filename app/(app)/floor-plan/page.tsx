"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Bullets, Card, ChipGroup, ErrorPanel, LoadingPanel, Note, StatTile, btn } from "@/components/ui";
import { ProjectSummaryBar } from "@/components/AppShell";
import { useToast } from "@/components/Toast";
import { interiorTypeForRoom } from "@/lib/constants";
import { sqft } from "@/lib/format";
import { toMessage } from "@/lib/api";
import { useLayoutViewModel } from "@/viewmodels/useLayoutViewModel";
import { prefillInteriorFromRoom } from "@/viewmodels/useInteriorViewModel";
import { useSavedProjectsViewModel } from "@/viewmodels/useSavedProjectsViewModel";

export default function FloorPlanPage() {
  const vm = useLayoutViewModel();
  const router = useRouter();
  const toast = useToast();
  const saved = useSavedProjectsViewModel();
  const [zoom, setZoom] = useState(1);
  const svg = vm.floor?.svg ?? "";
  // An <img> data URL renders the drawing (incl. its text labels) and cannot run scripts.
  const src = useMemo(() => (svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : ""), [svg]);

  if (vm.loading) {
    return (
      <>
        <ProjectSummaryBar />
        <LoadingPanel
          messages={["Planning room sizes…", "Placing rooms on each floor…", "Drawing doors and windows…", "Finishing the floor plan…"]}
          hint="usually 15–40 s"
          onCancel={() => {
            vm.cancel();
            if (!vm.layout) router.push("/project");
          }}
        />
      </>
    );
  }

  if (!vm.layout) {
    return vm.error ? (
      <ErrorPanel
        message={vm.error}
        onRetry={vm.retryable ? vm.regenerate : undefined}
        secondary={
          <Link href="/project" className={btn.outline}>
            Change details
          </Link>
        }
      />
    ) : null;
  }

  const l = vm.layout;
  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Your floor plan</h1>
        <div className="flex gap-2">
          <button className={btn.outline} onClick={vm.regenerate}>
            ↻ New layout
          </button>
          <button
            className={btn.tonal}
            onClick={async () => {
              try {
                toast.show(await saved.saveCurrent());
              } catch (e) {
                toast.show(toMessage(e));
              }
            }}
          >
            Save
          </button>
        </div>
      </div>
      <ProjectSummaryBar />

      {vm.error && <Note tone="error" title="Could not refresh the plan">{vm.error}</Note>}
      {vm.stale && (
        <Note tone="warning" title="Plan is out of date">
          Your details changed after this plan was made. Press “New layout” to update it.
        </Note>
      )}

      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatTile label="Plot" value={`${l.plot_width.toFixed(0)} × ${l.plot_length.toFixed(0)} ft`} />
        <StatTile label="Covered" value={sqft(l.total_covered_area)} />
        <StatTile label="Open" value={sqft(l.total_open_area)} />
        <StatTile label="Rooms" value={String(l.total_rooms)} />
      </div>

      {l.floors.length > 1 && (
        <div className="mb-3">
          <ChipGroup
            label="Floor"
            value={String(vm.floorIndex)}
            onChange={(v) => vm.selectFloor(Number(v))}
            options={l.floors.map((f, i) => ({ value: String(i), label: f.floor_name }))}
          />
        </div>
      )}

      {vm.floor && (
        <>
          <Card
            title={vm.floor.floor_name}
            icon="📐"
            subtitle="Use the zoom buttons, then scroll the drawing"
            action={
              <div className="flex gap-1">
                <button aria-label="Zoom out" className={btn.outline} onClick={() => setZoom((z) => Math.max(1, z - 0.5))}>
                  −
                </button>
                <button aria-label="Reset zoom" className={btn.outline} onClick={() => setZoom(1)}>
                  {Math.round(zoom * 100)}%
                </button>
                <button aria-label="Zoom in" className={btn.outline} onClick={() => setZoom((z) => Math.min(4, z + 0.5))}>
                  +
                </button>
              </div>
            }
          >
            {src ? (
              <div className="max-h-[70vh] overflow-auto rounded-xl border border-line bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`${vm.floor.floor_name} drawing. Room names and sizes are listed below.`} style={{ width: `${zoom * 100}%`, maxWidth: "none" }} />
              </div>
            ) : (
              <Note tone="warning">The drawing is not available for this floor, but the room list below is complete.</Note>
            )}
          </Card>

          <Card title={`Rooms on this floor (${vm.floor.rooms.length})`} subtitle={`Total ${sqft(vm.floor.floor_area)}`} icon="🚪">
            <ul className="divide-y divide-line/60">
              {vm.floor.rooms.map((r) => (
                <li key={r.room_id} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <p className="font-bold">{r.room_name}</p>
                    <p className="text-sm text-muted">
                      {r.width.toFixed(0)} × {r.length.toFixed(0)} ft · {sqft(r.area_sqft)}
                    </p>
                  </div>
                  {interiorTypeForRoom(r.room_type) && (
                    <button
                      className={btn.tonal}
                      onClick={() => {
                        prefillInteriorFromRoom(r.room_type, r.area_sqft);
                        router.push("/interior");
                      }}
                    >
                      Interior ideas
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}

      {l.recommendations.length > 0 && (
        <Card title="Design recommendations" icon="💡">
          <Bullets items={l.recommendations} />
        </Card>
      )}
      {l.vastu_notes.length > 0 && (
        <Card title="Orientation notes" icon="🧭">
          <Bullets items={l.vastu_notes} />
        </Card>
      )}

      <Card title="Next step" icon="➡️">
        <div className="flex flex-wrap gap-3">
          <Link href="/materials" className={btn.primary}>
            🧱 Materials
          </Link>
          <Link href="/cost" className={btn.tonal}>
            💰 Cost estimate
          </Link>
        </div>
      </Card>
    </>
  );
}
