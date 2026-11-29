"use client";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Note, btn } from "@/components/ui";
import { CHAT_SUGGESTIONS, useChatViewModel } from "@/viewmodels/useChatViewModel";

/** The backend's replies are Markdown (bold, bullets, | tables |): render them properly. */
function Markdown({ text }: { text: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        p: (p) => <p className="my-1.5 leading-relaxed" {...p} />,
        ul: (p) => <ul className="my-1.5 list-disc space-y-1 pl-5" {...p} />,
        ol: (p) => <ol className="my-1.5 list-decimal space-y-1 pl-5" {...p} />,
        h1: (p) => <h3 className="mb-1 mt-3 text-base font-extrabold" {...p} />,
        h2: (p) => <h3 className="mb-1 mt-3 text-base font-extrabold" {...p} />,
        h3: (p) => <h3 className="mb-1 mt-3 text-base font-extrabold" {...p} />,
        table: (p) => (
          <div className="my-2 overflow-x-auto">
            <table className="min-w-full border-collapse text-sm" {...p} />
          </div>
        ),
        th: (p) => <th className="border border-line bg-info-bg px-2 py-1.5 text-left font-bold" {...p} />,
        td: (p) => <td className="border border-line px-2 py-1.5" {...p} />,
      }}
    >
      {text}
    </ReactMarkdown>
  );
}

export default function AssistantPage() {
  const vm = useChatViewModel();
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [vm.messages.length, vm.sending]);

  const submit = async (t: string) => {
    if (!t.trim() || vm.sending) return;
    setText("");
    await vm.send(t);
  };

  return (
    <div className="flex min-h-[calc(100vh-9rem)] flex-col">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">AI assistant</h1>
        {vm.messages.length > 0 && (
          <button
            className={btn.outline}
            onClick={() => {
              if (window.confirm("Clear this conversation? All messages will be removed.")) vm.clear();
            }}
          >
            Clear
          </button>
        )}
      </div>

      <div className="flex-1" aria-live="polite">
        {vm.messages.length === 0 ? (
          <>
            <Note title="Your civil engineering helper">Ask about costs, materials, structure or climate. Answers are general guidance - confirm important decisions with a licensed engineer.</Note>
            <p className="mb-2 mt-4 font-bold">Try asking</p>
            <div className="flex flex-wrap gap-2">
              {CHAT_SUGGESTIONS.map((s) => (
                <button key={s} className={btn.outline} onClick={() => submit(s)}>
                  {s}
                </button>
              ))}
            </div>
          </>
        ) : (
          <ul className="space-y-3">
            {vm.messages.map((m, i) => {
              const user = m.role === "user";
              const last = i === vm.messages.length - 1;
              return (
                <li key={i} className={`flex ${user ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[92%] rounded-2xl px-4 py-2.5 sm:max-w-[80%] ${
                      user ? "bg-brand text-white" : m.isError ? "border border-bad/40 bg-bad-bg text-bad" : "border border-line bg-white"
                    }`}
                  >
                    <span className="sr-only">{user ? "You said:" : "Assistant said:"}</span>
                    {user || m.isError ? <p className="whitespace-pre-wrap">{m.content}</p> : <Markdown text={m.content} />}
                    {m.isError && last && (
                      <button className="mt-1 min-h-10 font-bold underline" onClick={() => vm.retry()}>
                        Try again
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
            {vm.sending && (
              <li className="flex">
                <div className="flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-2.5" role="status">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" aria-hidden /> Thinking…
                </div>
              </li>
            )}
          </ul>
        )}
        <div ref={end} />
      </div>

      <form
        className="sticky bottom-0 -mx-4 mt-4 flex items-end gap-2 border-t border-line bg-white p-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit(text);
        }}
      >
        <label htmlFor="msg" className="sr-only">
          Type your question
        </label>
        <textarea
          id="msg"
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit(text);
            }
          }}
          placeholder="Type your question…"
          className="max-h-32 min-h-12 flex-1 resize-none rounded-xl border border-line px-3 py-3"
        />
        <button type="submit" className={btn.primary} disabled={vm.sending || !text.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
