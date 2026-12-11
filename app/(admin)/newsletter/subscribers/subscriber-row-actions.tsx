"use client";

import { DeleteConfirmButton } from "@/components/delete-confirm-button";
import { deleteSubscriberAction } from "@/lib/actions/newsletter";
import type { NewsletterSubscriber } from "@/lib/types";

export function SubscriberRowActions({ subscriber }: { subscriber: NewsletterSubscriber }) {
  return (
    <DeleteConfirmButton
      title={`Delete ${subscriber.email}?`}
      description="This permanently removes the subscriber. If they sign up again they will be added as a new subscriber."
      onConfirm={() => deleteSubscriberAction(subscriber.id)}
      successMessage="Subscriber deleted"
    />
  );
}
