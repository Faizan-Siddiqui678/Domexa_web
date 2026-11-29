import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Project } from "@/models/Project";

function message(e: unknown) {
  return e instanceof Error ? e.message : "Something went wrong.";
}

/** GET /api/projects -> the signed-in user's saved projects */
export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  try {
    await connectDB();
    const docs = await Project.findByUser(userId);
    return NextResponse.json({ projects: docs.map((d) => d.toClient()) });
  } catch (e) {
    return NextResponse.json({ error: `Could not load projects. ${message(e)}` }, { status: 500 });
  }
}

/** POST /api/projects -> save a project */
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  try {
    const body = await req.json();
    await connectDB();
    const doc = await Project.createForUser(userId, {
      name: body.name,
      city: body.city,
      budget: body.budget,
      plot: body.plot,
      totalCost: body.totalCost ?? null,
      layout: body.layout ?? null,
    });
    return NextResponse.json({ project: doc.toClient() }, { status: 201 });
  } catch (e) {
    const status = e instanceof Error && e.name === "ValidationError" ? 400 : 500;
    return NextResponse.json({ error: message(e) }, { status });
  }
}
