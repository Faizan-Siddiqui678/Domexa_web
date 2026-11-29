import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { ToastProvider } from "@/components/Toast";
import { ProjectProvider } from "@/viewmodels/ProjectContext";

// Everything inside (app) is signed-in only (see proxy.ts).
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <ProjectProvider>
      <ToastProvider>
        <AppShell>{children}</AppShell>
      </ToastProvider>
    </ProjectProvider>
  );
}
