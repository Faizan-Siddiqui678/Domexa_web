import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Suspense fallback={<p>Loading sign in…</p>}>
        <SignIn />
      </Suspense>
    </main>
  );
}
