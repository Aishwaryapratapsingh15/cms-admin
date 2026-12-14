"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

interface StoredDraft<T> {
  savedAt: number;
  value: T;
}

const SAVE_DELAY_MS = 400;
// A forgotten draft shouldn't ask to be restored months later.
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const noopSubscribe = () => () => {};

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    // Private mode / blocked storage: drafts simply aren't kept.
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Quota or blocked storage: losing the draft is no worse than before.
  }
}

// What was in storage when the form opened. Read once per visit and then frozen:
// our own autosaves must not turn into a "restore this?" prompt for the very
// edit that is being typed.
const draftAtOpen = new Map<string, StoredDraft<unknown> | null>();

function draftOnOpen(key: string): StoredDraft<unknown> | null {
  if (!draftAtOpen.has(key)) {
    let draft: StoredDraft<unknown> | null = null;
    const raw = readRaw(key);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as StoredDraft<unknown>;
        if (typeof parsed.savedAt === "number" && Date.now() - parsed.savedAt < MAX_AGE_MS) {
          draft = parsed;
        }
      } catch {
        draft = null;
      }
    }
    draftAtOpen.set(key, draft);
  }
  return draftAtOpen.get(key) ?? null;
}

function isRedirect(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")
  );
}

// Keeps a long form from being lost when the page reloads under you (a tab the
// browser discarded while you copied a URL elsewhere, an expired session, an
// accidental refresh). The form keeps its own state; this hook mirrors a
// snapshot of it to localStorage, offers to restore it on the next visit, and
// asks before the tab is closed with unsaved changes.
export function useFormDraft<T>(key: string, snapshot: T, restore: (value: T) => void) {
  const serialized = JSON.stringify(snapshot);
  // The version the form opened with (or was last saved as); "dirty" and
  // "is this draft any different" are measured against it.
  const [baseline, setBaseline] = useState(serialized);
  const latest = useRef(serialized);
  const submitting = useRef(false);
  const [dismissed, setDismissed] = useState(false);

  // localStorage doesn't exist on the server, so the server render sees no draft
  // and the client picks it up right after hydration.
  const opened = useSyncExternalStore(
    noopSubscribe,
    () => draftOnOpen(key),
    () => null,
  );

  // Forget it when the form closes, so the next visit reads storage afresh.
  useEffect(() => () => void draftAtOpen.delete(key), [key]);

  const pending =
    opened && !dismissed && JSON.stringify(opened.value) !== baseline
      ? (opened as StoredDraft<T>)
      : null;
  const dirty = serialized !== baseline;

  useEffect(() => {
    latest.current = serialized;
  }, [serialized]);

  // Autosave. Held back while a stored draft is waiting for a decision, or the
  // untouched empty form would overwrite it before it can be restored.
  useEffect(() => {
    if (pending) return;
    const timer = setTimeout(() => {
      if (serialized === baseline) {
        write(key, null);
      } else {
        write(key, JSON.stringify({ savedAt: Date.now(), value: JSON.parse(serialized) }));
      }
    }, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [key, serialized, baseline, pending]);

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      if (submitting.current) return;
      event.preventDefault();
      // Required by some browsers to show the prompt.
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const discard = useCallback(() => {
    write(key, null);
    setDismissed(true);
  }, [key]);

  const restoreDraft = useCallback(() => {
    if (!pending) return;
    restore(pending.value);
    setDismissed(true);
  }, [pending, restore]);

  // Call just before submitting: a successful save must not leave a stale draft
  // (or a "leave site?" prompt) behind...
  const beforeSubmit = useCallback(() => {
    submitting.current = true;
    write(key, null);
  }, [key]);

  // ...and call this if the save failed, so the work is kept after all.
  const afterFailure = useCallback(() => {
    submitting.current = false;
    write(key, JSON.stringify({ savedAt: Date.now(), value: JSON.parse(latest.current) }));
  }, [key]);

  // A save that stayed on the page: what is shown is now the saved version.
  const afterSuccess = useCallback(() => {
    submitting.current = false;
    setBaseline(latest.current);
  }, []);

  // Wraps a save: the draft is cleared up front, kept again if the save fails
  // (an error result *or* a thrown error), and left cleared when it succeeds.
  // A redirect is how a successful create finishes, so it isn't a failure.
  const run = useCallback(
    async <R extends { error?: string }>(save: () => Promise<R>): Promise<R> => {
      beforeSubmit();
      try {
        const result = await save();
        if (result.error) afterFailure();
        else afterSuccess();
        return result;
      } catch (error) {
        if (!isRedirect(error)) afterFailure();
        throw error;
      }
    },
    [beforeSubmit, afterFailure, afterSuccess],
  );

  return {
    dirty,
    pendingSavedAt: pending?.savedAt ?? null,
    restoreDraft,
    discard,
    run,
  };
}
