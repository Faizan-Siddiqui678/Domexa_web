import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Chat } from "@/models/Chat";

type Ctx = { params: Promise<{ id: string }> };

const unauthorized = () => NextResponse.json({ error: "Please sign in." }, { status: 401 });
const notFound = () => NextResponse.json({ error: "Chat not found." }, { status: 404 });

/** GET /api/chats/:id -> one conversation with all its messages */
export async function GET(_req: Request, ctx: Ctx) {
  const { userId } = await auth();
  if (!userId) return unauthorized();
  const { id } = await ctx.params;
  await connectDB();
  const chat = await Chat.findOwned(userId, id);
  return chat ? NextResponse.json({ chat: chat.toClient() }) : notFound();
}

/** PATCH /api/chats/:id {title} -> rename */
export async function PATCH(req: Request, ctx: Ctx) {
  const { userId } = await auth();
  if (!userId) return unauthorized();
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { title?: string };
  const title = (body.title ?? "").trim().slice(0, 80);
  if (!title) return NextResponse.json({ error: "The title cannot be empty." }, { status: 400 });
  await connectDB();
  const chat = await Chat.findOwned(userId, id);
  if (!chat) return notFound();
  chat.title = title;
  await chat.save();
  return NextResponse.json({ chat: chat.toSummary() });
}

/** DELETE /api/chats/:id */
export async function DELETE(_req: Request, ctx: Ctx) {
  const { userId } = await auth();
  if (!userId) return unauthorized();
  const { id } = await ctx.params;
  await connectDB();
  const chat = await Chat.findOwned(userId, id);
  if (!chat) return notFound();
  await chat.deleteOne();
  return NextResponse.json({ ok: true });
}