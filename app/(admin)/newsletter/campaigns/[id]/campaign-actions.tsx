"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { DeleteConfirmButton } from "@/components/delete-confirm-button";
import {
  cancelCampaignAction,
  deleteCampaignAction,
  scheduleCampaignAction,
  sendCampaignAction,
  sendTestAction,
  type ActionState,
} from "@/lib/actions/newsletter";
import type { CampaignStatus } from "@/lib/types";
import { useCampaignUnsaved } from "@/lib/campaign-unsaved";

interface Props {
  campaignId: string;
  status: CampaignStatus;
  canManage: boolean;
  canSend: boolean;
  // Active subscribers right now: what "Send now" would reach.
  recipientCount: number;
}

// A datetime-local value is wall-clock time in the viewer's zone; converting
// through Date gives the matching absolute instant for the API.
function localToIso(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function CampaignActions({ campaignId, status, canManage, canSend, recipientCount }: Props) {
  const [pending, startTransition] = useTransition();
  // Sending mails what is *saved*; with edits on screen that aren't, it would send
  // something different from what the editor is looking at.
  const unsaved = useCampaignUnsaved();
  const [testEmail, setTestEmail] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");

  function run(task: () => Promise<ActionState>, successMessage: string, onSuccess?: () => void) {
    startTransition(async () => {
      const result = await task();
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success(successMessage);
        onSuccess?.();
      }
    });
  }

  const isDraft = status === "DRAFT";

  return (
    <div className="grid gap-5">
      {canSend && isDraft && unsaved && (
        <p
          role="alert"
          className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:bg-transparent dark:text-amber-200"
        >
          You have unsaved edits. Sending, scheduling and test mails use the last saved version, so
          save your changes first.
        </p>
      )}
      {canSend && isDraft && (
        <section className="grid gap-2">
          <Label htmlFor="test-email">Send a test</Label>
          <div className="flex max-w-md gap-2">
            <Input
              id="test-email"
              type="email"
              placeholder="you@example.com"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
            />
            <Button
              type="button"
              variant="outline"
              disabled={pending || !testEmail || unsaved}
              onClick={() =>
                run(() => sendTestAction(campaignId, testEmail), `Test sent to ${testEmail}`)
              }
            >
              Send test
            </Button>
          </div>
          <p className="text-muted-foreground text-xs">
            Goes to this one address only, marked [TEST]. Save your changes first.
          </p>
        </section>
      )}

      {canSend && isDraft && (
        <section className="grid gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <AlertDialog>
              <AlertDialogTrigger
                render={
                  <Button type="button" disabled={pending || unsaved || recipientCount === 0}>
                    Send now
                  </Button>
                }
              />
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Send to {recipientCount} subscribers?</AlertDialogTitle>
                  <AlertDialogDescription>
                    The campaign goes to every active subscriber right away. This can&apos;t be
                    undone, though you can stop a send that is still in progress.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => run(() => sendCampaignAction(campaignId), "Campaign is sending")}
                  >
                    Send now
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <div className="grid gap-1">
              <Label htmlFor="schedule-at" className="text-xs">
                Or schedule for
              </Label>
              <div className="flex gap-2">
                <Input
                  id="schedule-at"
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending || unsaved || !localToIso(scheduledAt)}
                  onClick={() => {
                    const iso = localToIso(scheduledAt);
                    if (iso) {
                      run(
                        () => scheduleCampaignAction(campaignId, iso),
                        "Campaign scheduled",
                        () => setScheduledAt(""),
                      );
                    }
                  }}
                >
                  Schedule
                </Button>
              </div>
            </div>
          </div>
          {recipientCount === 0 && (
            <p className="text-destructive text-sm">
              There are no active subscribers to send to yet.
            </p>
          )}
        </section>
      )}

      {canSend && status === "SCHEDULED" && (
        <div>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => run(() => cancelCampaignAction(campaignId), "Back to draft")}
          >
            Unschedule
          </Button>
        </div>
      )}

      {canSend && status === "SENDING" && (
        <div>
          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button type="button" variant="destructive" disabled={pending}>
                  Stop sending
                </Button>
              }
            />
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Stop sending?</AlertDialogTitle>
                <AlertDialogDescription>
                  Recipients not yet reached are skipped and won&apos;t be mailed. Emails already
                  sent can&apos;t be recalled, and a stopped campaign can&apos;t be resumed.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep sending</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => run(() => cancelCampaignAction(campaignId), "Sending stopped")}
                >
                  Stop sending
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}

      {canManage && (isDraft || status === "CANCELLED") && (
        <div className="flex items-center gap-2">
          <DeleteConfirmButton
            title="Delete this campaign?"
            description="This permanently removes the campaign."
            onConfirm={() => deleteCampaignAction(campaignId)}
            successMessage="Campaign deleted"
          />
          <span className="text-muted-foreground text-sm">Delete campaign</span>
        </div>
      )}
    </div>
  );
}
