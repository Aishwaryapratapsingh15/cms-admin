"use client";

import { useSyncExternalStore } from "react";

// The campaign form and the send/schedule controls are siblings on the page, so
// "there are unsaved edits" has to live outside both. Sending mails the *saved*
// campaign, so mass-sending while the screen shows something else must be blocked.
let unsaved = false;
const listeners = new Set<() => void>();

export function setCampaignUnsaved(value: boolean) {
  if (unsaved === value) return;
  unsaved = value;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCampaignUnsaved(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => unsaved,
    () => false,
  );
}
