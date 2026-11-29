"use client";
import { useCallback, useEffect } from "react";
import { chatsApi, toMessage } from "@/lib/api";
import { createSseParser } from "@/lib/sse";
import { createStore } from "@/lib/store";
import type { ChatMessage, ChatSummary } from "@/types";
import { useProject } from "./ProjectContext";

export const CHAT_SUGGESTIONS = [
  "How much does a 10 Marla house cost?",
  "Which cement is best for foundations?",
  "How much steel does a 2-storey house need?",
  "How can I keep my house cooler in summer?",
];

const ACTIVE_KEY = "domexa.chat.active";

interface State {
  chats: ChatSummary[];
  listLoading: boolean;
  listError: string | null;
  activeId: string | null;
  messages: ChatMessage[];
  opening: boolean;
  sending: boolean;
}

const store = createStore<State>({ chats: [], listLoading: true, listError: null, activeId: null, messages: [], opening: false, sending: false });

// The running request lives outside React so it survives page changes and re-renders.
let controller: AbortController | null = null;

const setActive = (id: string | null) => {
  try {
    if (id) localStorage.setItem(ACTIVE_KEY, id);
    else localStorage.removeItem(ACTIVE_KEY);
  } catch {
    /* storage unavailable */
  }
};

/** Updates the last message (the answer being streamed). */
const patchLast = (fn: (m: ChatMessage) => ChatMessage) =>
  store.set((s) => {
    const messages = [...s.messages];
    if (messages.length) messages[messages.length - 1] = fn(messages[messages.length - 1]);
    return { ...s, messages };
  });

async function refreshList() {
  try {
    const chats = await chatsApi.list();
    store.set((s) => ({ ...s, chats, listLoading: false, listError: null }));
    return chats;
  } catch (e) {
    store.set((s) => ({ ...s, listLoading: false, listError: toMessage(e) }));
    return [];
  }
}

function stop() {
  controller?.abort();
}

async function openChat(id: string) {
  stop();
  store.set((s) => ({ ...s, opening: true }));
  try {
    const chat = await chatsApi.get(id);
    store.set((s) => ({ ...s, activeId: chat.id, messages: chat.messages, opening: false }));
    setActive(chat.id);
  } catch (e) {
    store.set((s) => ({ ...s, opening: false, listError: toMessage(e) }));
    setActive(null);
  }
}

function newChat() {
  stop();
  store.set((s) => ({ ...s, activeId: null, messages: [], sending: false }));
  setActive(null);
}

async function send(text: string, city: string) {
  const t = text.trim();
  if (!t || store.get().sending) return;

  store.set((s) => ({
    ...s,
    sending: true,
    messages: [...s.messages, { role: "user", content: t }, { role: "assistant", content: "", streaming: true, steps: ["Sending your question"] }],
  }));

  const ctl = new AbortController();
  controller = ctl;
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chatId: store.get().activeId, message: t, city }),
      signal: ctl.signal,
    });

    if (!res.ok || !res.body) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      patchLast(() => ({ role: "assistant", content: err.error ?? "The assistant could not answer. Please try again.", isError: true }));
      return;
    }

    const parser = createSseParser(({ event, data }) => {
      const d = data as { text?: string; message?: string; chatId?: string; title?: string; isNew?: boolean };
      if (event === "chat" && d.chatId) {
        store.set((s) => ({
          ...s,
          activeId: d.chatId!,
          chats: d.isNew ? [{ id: d.chatId!, title: d.title ?? "New chat", messageCount: 1, updatedAt: new Date().toISOString() }, ...s.chats] : s.chats,
        }));
        setActive(d.chatId);
      } else if (event === "status" && d.text) {
        patchLast((m) => ({ ...m, steps: m.steps?.includes(d.text!) ? m.steps : [...(m.steps ?? []), d.text!] }));
      } else if (event === "delta" && d.text) {
        patchLast((m) => ({ ...m, content: m.content + d.text }));
      } else if (event === "done") {
        patchLast((m) => ({ ...m, streaming: false }));
      } else if (event === "error") {
        patchLast((m) => (m.content ? { ...m, streaming: false, stopped: true } : { role: "assistant", content: d.message ?? "Something went wrong.", isError: true }));
      }
    });

    const reader = res.body.getReader();
    const dec = new TextDecoder();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parser.push(dec.decode(value, { stream: true }));
    }
    parser.flush();
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") {
      // The user pressed Stop (or opened another chat): keep what has arrived.
      patchLast((m) => (m.content ? { ...m, streaming: false, stopped: true } : { role: "assistant", content: "Stopped.", stopped: true }));
    } else {
      patchLast((m) => (m.content ? { ...m, streaming: false, stopped: true } : { role: "assistant", content: toMessage(e), isError: true }));
    }
  } finally {
    patchLast((m) => ({ ...m, streaming: false, steps: undefined }));
    store.set((s) => ({ ...s, sending: false }));
    if (controller === ctl) controller = null;
    refreshList(); // new title / order
  }
}

export function useChatViewModel() {
  const { city, ready } = useProject();
  const s = store.useStore();

  // Load the history once, and reopen the conversation that was open before a refresh.
  useEffect(() => {
    if (!ready) return;
    (async () => {
      const chats = await refreshList();
      if (store.get().activeId) return;
      let saved: string | null = null;
      try {
        saved = localStorage.getItem(ACTIVE_KEY);
      } catch {
        /* ignore */
      }
      if (saved && chats.some((c) => c.id === saved)) await openChat(saved);
    })();
  }, [ready]);

  const retry = useCallback(() => {
    const st = store.get();
    if (st.sending) return;
    const msgs = [...st.messages];
    if (msgs.at(-1)?.isError) msgs.pop();
    const lastUser = [...msgs].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    if (msgs.at(-1)?.role === "user") msgs.pop(); // it is re-added by send(); the server does not duplicate it
    store.set((x) => ({ ...x, messages: msgs }));
    return send(lastUser.content, city);
  }, [city]);

  return {
    chats: s.chats,
    listLoading: s.listLoading,
    listError: s.listError,
    activeId: s.activeId,
    messages: s.messages,
    opening: s.opening,
    sending: s.sending,
    send: (text: string) => send(text, city),
    stop,
    retry,
    newChat,
    open: openChat,
    reloadList: refreshList,
    remove: async (id: string) => {
      await chatsApi.remove(id);
      store.set((x) => ({ ...x, chats: x.chats.filter((c) => c.id !== id) }));
      if (store.get().activeId === id) newChat();
    },
  };
}