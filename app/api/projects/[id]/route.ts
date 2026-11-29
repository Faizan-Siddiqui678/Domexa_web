import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Project } from "@/models/Project";

type Ctx = { params: Promise<{ id: string }> };

const unauthorized = () => NextResponse.json({ error: "Please sign in." }, { status: 401 });
const notFound = () => NextResponse.json({ error: "Project not found." }, { status: 404 });

/** GET /api/projects/:id -> one project including its saved floor plan */
export async function GET(_req: Request, ctx: Ctx) {
  const { userId } = await auth();
  if (!userId) return unauthorized();
  const { id } = await ctx.params;
  await connectDB();
  const doc = await Project.findOwned(userId, id);
  return doc ? NextResponse.json({ project: doc.toClient(true) }) : notFound();
}

/** PATCH /api/projects/:id -> update name / settings / results */
export async function PATCH(req: Request, ctx: Ctx) {
  const { userId } = await auth();
  if (!userId) return unauthorized();
  const { id } = await ctx.params;
  try {
    const body = await req.json();
    await connectDB();
    const doc = await Project.findOwned(userId, id);
    if (!doc) return notFound();
    for (const key of ["name", "city", "budget", "plot", "totalCost", "layout"] as const) {
      if (body[key] !== undefined) doc.set(key, body[key]);
    }
    await doc.save();
    return NextResponse.json({ project: doc.toClient() });
  } catch (e) {
    const status = e instanceof Error && e.name === "ValidationError" ? 400 : 500;
    return NextResponse.json({ error: e instanceof Error ? e.message : "Update failed." }, { status });
  }
}

/** DELETE /api/projects/:id -> returns the removed project so the UI can offer Undo */
export async function DELETE(_req: Request, ctx: Ctx) {
  const { userId } = await auth();
  if (!userId) return unauthorized();
  const { id } = await ctx.params;
  await connectDB();
  const doc = await Project.findOwned(userId, id);
  if (!doc) return notFound();
  const project = doc.toClient(true);
  await doc.deleteOne();
  return NextResponse.json({ ok: true, project });
}
