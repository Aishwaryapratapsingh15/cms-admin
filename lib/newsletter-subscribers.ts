import type { NewsletterSubscriber } from "@/lib/types";

export type SubscriberState =
  | "subscribed"
  | "pending"
  | "unsubscribed"
  | "bounced"
  | "complained";

// Precedence matters: a bounce/complaint outranks everything, because that
// address is never mailed again whatever else is true of it.
export function subscriberState(s: NewsletterSubscriber): SubscriberState {
  if (s.suppressedAt) return s.suppressionReason === "COMPLAINT" ? "complained" : "bounced";
  if (s.unsubscribedAt) return "unsubscribed";
  if (!s.confirmedAt) return "pending";
  return "subscribed";
}

export const SUBSCRIBER_STATE_LABELS: Record<SubscriberState, string> = {
  subscribed: "Subscribed",
  pending: "Awaiting confirmation",
  unsubscribed: "Unsubscribed",
  bounced: "Bounced",
  complained: "Spam complaint",
};

export const SUBSCRIBER_STATE_VARIANT: Record<
  SubscriberState,
  "default" | "secondary" | "outline" | "destructive"
> = {
  subscribed: "default",
  pending: "outline",
  unsubscribed: "secondary",
  bounced: "destructive",
  complained: "destructive",
};
