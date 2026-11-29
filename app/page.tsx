import Link from "next/link";
import { Suspense } from "react";
import { Show, SignInButton, SignUpButton } from "@clerk/nextjs";

const FEATURES = [
  ["📐", "AI floor plans", "Room layouts for every floor, drawn to scale."],
  ["🧱", "Material guide", "Quantities, brands and live Pakistani prices."],
  ["💰", "Cost estimate", "Economy, Standard and Premium budgets in PKR."],
  ["🎨", "Interior ideas", "Colours, furniture and an AI room picture."],
  ["📄", "PDF report", "Share your plan with family or your contractor."],
  ["🤖", "Ask AI", "A civil-engineering assistant that knows local prices."],
];

export default function Landing() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4">
      <header className="flex items-center justify-between py-4">
        <span className="flex items-center gap-2 text-xl font-extrabold text-brand">
          <span aria-hidden>🏠</span> Domexa
        </span>
        <Suspense fallback={null}>
          <nav className="flex items-center gap-2">
            <Show when="signed-out">
              <SignInButton>
                <button className="min-h-11 rounded-xl px-4 font-semibold hover:bg-white">Sign in</button>
              </SignInButton>
              <SignUpButton>
                <button className="min-h-11 rounded-xl bg-brand px-4 font-bold text-white hover:bg-brand-dark">Create account</button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              <Link href="/dashboard" className="inline-flex min-h-11 items-center rounded-xl bg-brand px-4 font-bold text-white hover:bg-brand-dark">
                Open dashboard
              </Link>
            </Show>
          </nav>
        </Suspense>
      </header>

      <section className="my-6 rounded-3xl bg-gradient-to-br from-brand to-brand-dark p-8 text-white sm:p-12">
        <p className="text-sm font-semibold text-sky-100">Built for Pakistani homeowners</p>
        <h1 className="mt-2 max-w-2xl text-4xl font-extrabold leading-tight sm:text-5xl">Plan your dream home in minutes, not weeks</h1>
        <p className="mt-3 max-w-xl text-sky-100">Enter your plot size once. Get a floor plan, material quantities and a cost estimate in PKR.</p>
        <div className="mt-6">
          <Suspense fallback={null}>
            <Show when="signed-out">
              <SignUpButton>
                <button className="min-h-12 rounded-xl bg-white px-6 font-bold text-brand hover:bg-sky-50">Start planning - it is free</button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              <Link href="/project" className="inline-flex min-h-12 items-center rounded-xl bg-white px-6 font-bold text-brand hover:bg-sky-50">
                Start a new project
              </Link>
            </Show>
          </Suspense>
        </div>
      </section>

      <section aria-labelledby="f" className="my-8">
        <h2 id="f" className="mb-4 text-2xl font-extrabold">
          Everything in one place
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([icon, t, d]) => (
            <li key={t} className="rounded-2xl border border-line/60 bg-white p-5">
              <div className="text-3xl" aria-hidden>
                {icon}
              </div>
              <h3 className="mt-2 font-bold">{t}</h3>
              <p className="text-sm text-muted">{d}</p>
            </li>
          ))}
        </ul>
      </section>

      <footer className="py-8 text-center text-sm text-muted">
        COMSATS University Islamabad, Sahiwal Campus · Final Year Project · Estimates are for planning only.
      </footer>
    </div>
  );
}
