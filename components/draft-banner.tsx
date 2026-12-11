"use client";

import { Button } from "@/components/ui/button";

export function DraftBanner({
  savedAt,
  onRestore,
  onDiscard,
}: {
  savedAt: number | null;
  onRestore: () => void;
  onDiscard: () => void;
}) {
  if (savedAt === null) return null;

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:bg-transparent dark:text-amber-200"
    >
      <span>You have unsaved work from {new Date(savedAt).toLocaleString()}. Restore it?</span>
      <span className="flex gap-2">
        <Button type="button" size="sm" onClick={onRestore}>
          Restore
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onDiscard}>
          Discard
        </Button>
      </span>
    </div>
  );
}
