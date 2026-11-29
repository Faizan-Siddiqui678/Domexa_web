import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { BACKEND_URL, GET_ROUTES, POST_ROUTES } from "@/lib/backend";

// LLM + live price scraping + image generation can be slow.
export const maxDuration = 180;

type Ctx = { params: Promise<{ path: string[] }> };

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

async function forward(url: string, init: RequestInit) {
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(170_000), cache: "no-store" });
    const text = await res.text();
    return new NextResponse(text, { status: res.status, headers: { "content-type": res.headers.get("content-type") ?? "application/json" } });
  } catch (e) {
    const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    return fail(
      timeout
        ? "The Domexa backend took too long to answer."
        : `Cannot reach the Domexa backend at ${BACKEND_URL}. Make sure it is running (uvicorn main:app --port 8000).`,
      timeout ? 504 : 502,
    );
  }
}

/** Signed-in users only: the browser never talks to FastAPI directly. */
export async function GET(req: Request, ctx: Ctx) {
  const { userId } = await auth();
  if (!userId) return fail("Please sign in.", 401);
  const { path } = await ctx.params;
  const target = GET_ROUTES[path.join("/")];
  if (!target) return fail("Unknown endpoint.", 404);
  const search = new URL(req.url).search;
  return forward(`${BACKEND_URL}${target}${search}`, { method: "GET" });
}

export async function POST(req: Request, ctx: Ctx) {
  const { userId } = await auth();
  if (!userId) return fail("Please sign in.", 401);
  const { path } = await ctx.params;
  const target = POST_ROUTES[path.join("/")];
  if (!target) return fail("Unknown endpoint.", 404);
  const body = await req.text();
  return forward(`${BACKEND_URL}${target}`, { method: "POST", headers: { "Content-Type": "application/json" }, body });
}
