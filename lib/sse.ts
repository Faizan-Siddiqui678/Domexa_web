/** Server-Sent Events helpers, used by the streaming route (server) and the chat ViewModel (browser). */

export interface SseEvent {
  event: string;
  data: unknown;
}

export const sseEvent = (event: string, data: unknown) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

function parseBlock(block: string): SseEvent | null {
  let event = "message";
  const data: string[] = [];
  for (const line of block.split("\n")) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
  }
  if (!data.length) return null;
  try {
    return { event, data: JSON.parse(data.join("\n")) };
  } catch {
    return null; // ignore a malformed block
  }
}

/** Feed it raw text chunks (they may split an event anywhere); it calls onEvent per complete event. */
export function createSseParser(onEvent: (e: SseEvent) => void) {
  let buf = "";
  const drain = (final: boolean) => {
    let i: number;
    while ((i = buf.indexOf("\n\n")) !== -1) {
      const e = parseBlock(buf.slice(0, i));
      buf = buf.slice(i + 2);
      if (e) onEvent(e);
    }
    if (final && buf.trim()) {
      const e = parseBlock(buf);
      if (e) onEvent(e);
      buf = "";
    }
  };
  return {
    push(chunk: string) {
      buf += chunk.replace(/\r\n/g, "\n");
      drain(false);
    },
    flush() {
      drain(true);
    },
  };
}