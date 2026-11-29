import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Chat } from "@/models/Chat";

/** GET /api/chats -> the signed-in user's conversations (newest first, without messages) */
export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  try {
    await connectDB();
    const chats = await Chat.findByUser(userId);
    return NextResponse.json({ chats: chats.map((c) => c.toSummary()) });
  } catch (e) {
    return NextResponse.json({ error: `Could not load your chats. ${e instanceof Error ? e.message : ""}` }, { status: 500 });
  }
}