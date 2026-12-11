"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createCampaignAction,
  updateCampaignAction,
  type CampaignActionState,
} from "@/lib/actions/newsletter";
import type { Campaign } from "@/lib/types";
import { RichTextEditor } from "../../blogs/rich-text-editor";

const initialState: CampaignActionState = {};

export function CampaignForm({ campaign }: { campaign?: Campaign }) {
  const action = campaign ? updateCampaignAction.bind(null, campaign.id) : createCampaignAction;

  // Controlled so a failed submit doesn't reset the fields (React resets
  // uncontrolled inputs when a useActionState action settles).
  const [subject, setSubject] = useState(campaign?.subject ?? "");
  const [preheader, setPreheader] = useState(campaign?.preheader ?? "");
  const [content, setContent] = useState(campaign?.content ?? "");

  const [state, formAction, isPending] = useActionState(
    async (prev: CampaignActionState, formData: FormData) => {
      const result = await action(prev, formData);
      if (result.error) toast.error(result.error);
      else if (result.message) toast.success(result.message);
      return result;
    },
    initialState,
  );

  return (
    <form action={formAction} className="grid gap-5">
      <div className="grid gap-2">
        <Label htmlFor="subject">Subject</Label>
        <Input
          id="subject"
          name="subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          maxLength={150}
          required
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="preheader">Preview text (optional)</Label>
        <Input
          id="preheader"
          name="preheader"
          value={preheader}
          onChange={(e) => setPreheader(e.target.value)}
          maxLength={200}
        />
        <p className="text-muted-foreground text-xs">
          Shown next to the subject in most inboxes.
        </p>
      </div>

      <div className="grid gap-2">
        <Label>Content</Label>
        <input type="hidden" name="content" value={content} />
        <RichTextEditor
          markdown={content}
          onChange={setContent}
          placeholder="Write your newsletter..."
        />
        <p className="text-muted-foreground text-xs">
          An unsubscribe link is added to the footer of every email automatically.
        </p>
      </div>

      {state.error && <p className="text-destructive text-sm">{state.error}</p>}

      <div>
        <Button type="submit" disabled={isPending || !subject.trim() || !content.trim()}>
          {isPending ? "Saving..." : campaign ? "Save changes" : "Create draft"}
        </Button>
      </div>
    </form>
  );
}
