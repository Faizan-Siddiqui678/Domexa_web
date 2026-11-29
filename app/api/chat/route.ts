import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/backend";
import { CITIES } from "@/lib/constants";
import { connectDB } from "@/lib/db";
import { createSseParser, sseEvent } from "@/lib/sse";
import { Chat } from "@/models/Chat";
import type { City } from "@/types";

export const maxDuration = 120;

const MAX_MESSAGE_CHARS = 2000;

/**
 * POST /api/chat  {chatId?, message, city}
 * Streams the assistant's answer as Server-Sent Events and keeps the conversation in MongoDB:
 *   chat    {chatId, title, isNew}   (first event)
 *   status  {text}                   what the assistant is doing
 *   delta   {text}                   next piece of the answer
 *   done / error                     end of the answer
 * Whatever the user saw is saved, even if they press Stop or close the tab.
 */
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { chatId?: string | null; message?: string; city?: string } | null;
  const message = (body?.message ?? "").trim();
  if (!message) return NextResponse.json({ error: "Type a question first." }, { status: 400 });
  if (message.length > MAX_MESSAGE_CHARS) return NextResponse.json({ error: `Please keep questions under ${MAX_MESSAGE_CHARS} characters.` }, { status: 400 });
  const city: City = (CITIES as string[]).includes(body?.city ?? "") ? (body!.city as City) : "lahore";

  let chat;
  let isNew = false;
  try {
    await connectDB();
    if (body?.chatId) {
      chat = await Chat.findOwned(userId, body.chatId);
      if (!chat) return NextResponse.json({ error: "Chat not found." }, { status: 404 });
    } else {
      chat = await Chat.startFor(userId, message, city);
      isNew = true;
    }
    const history = chat.historyForModel(10); // before adding this question
    if (!chat.endsWithUser(message)) {
      // (a "Try again" resend does not duplicate the question)
      chat.addMessage("user", message);
      await chat.save();
    }

    const upstreamCtl = new AbortController();
    req.signal.addEventListener("abort", () => upstreamCtl.abort());
    const enc = new TextEncoder();
    const activeChat = chat;

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: string, data: unknown) => {
          try {
            controller.enqueue(enc.encode(sseEvent(event, data)));
          } catch {
            /* the browser has gone away */
          }
        };
        let answer = "";
        let finished = false;

        send("chat", { chatId: activeChat.id, title: activeChat.title, isNew });
        try {
          const upstream = await fetch(`${BACKEND_URL}/api/chatbot/stream`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message, conversation_history: history, city }),
            signal: upstreamCtl.signal,
            cache: "no-store",
          });
          if (!upstream.ok || !upstream.body) throw new Error(`backend ${upstream.status}`);

          const parser = createSseParser(({ event, data }) => {
            if (event === "delta") answer += (data as { text?: string }).text ?? "";
            if (event === "done") finished = true;
            send(event, data); // forward as it arrives
          });
          const reader = upstream.body.getReader();
          const dec = new TextDecoder();
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            parser.push(dec.decode(value, { stream: true }));
          }
          parser.flush();
        } catch {
          if (!upstreamCtl.signal.aborted) {
            send("error", { message: `Cannot reach the Domexa backend at ${BACKEND_URL}. Make sure it is running.` });
          }
        } finally {
          if (answer.trim()) {
            try {
              activeChat.addMessage("assistant", answer.trim(), !finished);
              await activeChat.save();
            } catch {
              /* saving must never break the stream */
            }
          }
          try {
            controller.close();
          } catch {
            /* already closed */
          }
        }
      },
      cancel() {
        upstreamCtl.abort(); // user pressed Stop / closed the page
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Could not start the chat." }, { status: 500 });
  }
}