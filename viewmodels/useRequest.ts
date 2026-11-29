"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, toMessage } from "@/lib/api";

/**
 * Shared loading / error / cancel handling for every ViewModel.
 * A new run() aborts the previous one, cancel() stops waiting, unmounting aborts.
 */
export function useRequest() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryable, setRetryable] = useState(true);
  const ctrl = useRef<AbortController | null>(null);

  useEffect(() => () => ctrl.current?.abort(), []);

  const run = useCallback(async <T,>(task: (signal: AbortSignal) => Promise<T>, onOk: (r: T) => void) => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setLoading(true);
    setError(null);
    try {
      const r = await task(c.signal);
      if (!c.signal.aborted) onOk(r);
    } catch (e) {
      if (c.signal.aborted) return;
      setError(toMessage(e));
      setRetryable(e instanceof ApiError ? e.retryable : true);
    } finally {
      if (ctrl.current === c) setLoading(false);
    }
  }, []);

  const cancel = useCallback(() => {
    ctrl.current?.abort();
    setLoading(false);
  }, []);

  const reset = useCallback(() => setError(null), []);

  return { loading, error, retryable, run, cancel, reset };
}
