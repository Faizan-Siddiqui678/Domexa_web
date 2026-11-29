"use client";
import { Card, Field, LoadingPanel, ErrorPanel, Note, Segmented, btn, inputCls } from "@/components/ui";
import { ProjectSummaryBar } from "@/components/AppShell";
import { BUDGETS } from "@/lib/constants";
import { pkr, title } from "@/lib/format";
import { useProject } from "@/viewmodels/ProjectContext";
import { useExportViewModel } from "@/viewmodels/useExportViewModel";

export default function ExportPage() {
  const p = useProject();
  const vm = useExportViewModel();
  const r = vm.result;

  return (
    <>
      <h1 className="mb-3 text-2xl font-extrabold">PDF report</h1>
      <ProjectSummaryBar />

      <Card title="Report details" icon="🪪">
        <Field label="Project name" htmlFor="pname">
          <input id="pname" className={inputCls} value={p.name} placeholder="My House Plan" onChange={(e) => p.setName(e.target.value)} maxLength={80} />
        </Field>
        <Field label="Owner name (optional)" htmlFor="owner">
          <input id="owner" className={inputCls} value={p.owner} onChange={(e) => p.setOwner(e.target.value)} />
        </Field>
        <Segmented label="Budget level" value={p.budget} onChange={p.setBudget} options={BUDGETS.map((b) => ({ value: b, label: title(b) }))} />
      </Card>

      <Card title="What the report contains" icon="✅">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Project name, owner and date</li>
          <li>Plot size, floors, bedrooms and bathrooms</li>
          <li>Total cost for the chosen budget level</li>
          <li>Grey structure, finishing and labour split</li>
        </ul>
      </Card>
      <Note tone="warning">The floor-plan drawing is not part of the PDF yet - take a screenshot of the plan page if you need to share it.</Note>

      {vm.loading ? (
        <LoadingPanel messages={[vm.step || "Preparing…"]} hint="usually 5–15 s" onCancel={vm.cancel} />
      ) : vm.error ? (
        <ErrorPanel message={vm.error} onRetry={vm.retryable ? vm.exportReport : undefined} />
      ) : r ? (
        <>
          <Note tone="success" title="Your report is ready">
            {r.filename} ({r.sizeKb} KB) · Total in report: {pkr(r.total)}
          </Note>
          <div className="flex flex-wrap gap-3">
            <a href={r.url} download={r.filename} className={btn.primary}>
              ⬇ Download PDF
            </a>
            <button className={btn.outline} onClick={vm.exportReport}>
              Create again
            </button>
          </div>
        </>
      ) : (
        <button className={`${btn.primary} w-full`} onClick={vm.exportReport}>
          📄 Create PDF report
        </button>
      )}
    </>
  );
}
