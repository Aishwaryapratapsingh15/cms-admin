"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createTemplateAction,
  updateTemplateAction,
  type CampaignActionState,
} from "@/lib/actions/newsletter";
import type { NewsletterTemplate } from "@/lib/types";
import { RichTextEditor } from "../../blogs/rich-text-editor";
import { DraftBanner } from "@/components/draft-banner";
import { MediaUrlPicker } from "@/components/media-url-picker";
import { useFormDraft } from "@/lib/use-form-draft";
import { LayoutDesigner } from "../designer/layout-designer";
import {
  DEFAULT_SETTINGS,
  LAYOUT_PRESETS,
  type EmailBlock,
  type LayoutSettings,
} from "@/lib/newsletter-blocks";

const initialState: CampaignActionState = {};

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
    </div>
  );
}

export function TemplateForm({ template }: { template?: NewsletterTemplate }) {
  const action = template ? updateTemplateAction.bind(null, template.id) : createTemplateAction;

  // Controlled so a failed submit doesn't wipe the form (useActionState resets
  // uncontrolled inputs once an action settles).
  const [name, setName] = useState(template?.name ?? "");
  const [description, setDescription] = useState(template?.description ?? "");
  const [headerImageUrl, setHeaderImageUrl] = useState(template?.headerImageUrl ?? "");
  const [headerImageAlt, setHeaderImageAlt] = useState(template?.headerImageAlt ?? "");
  const [headerLinkUrl, setHeaderLinkUrl] = useState(template?.headerLinkUrl ?? "");
  const [accentColor, setAccentColor] = useState(template?.accentColor ?? "#18181b");
  const [contentStarter, setContentStarter] = useState(template?.contentStarter ?? "");
  const [footerImageUrl, setFooterImageUrl] = useState(template?.footerImageUrl ?? "");
  const [footerText, setFooterText] = useState(template?.footerText ?? "");
  const [useBlocks, setUseBlocks] = useState(Boolean(template?.blocks?.length));
  const [blocks, setBlocks] = useState<EmailBlock[]>(template?.blocks ?? []);
  const [settings, setSettings] = useState<LayoutSettings>(template?.settings ?? DEFAULT_SETTINGS);

  // The starter editor only reads its markdown on mount, so restoring remounts it.
  const [editorKey, setEditorKey] = useState(0);

  // Mirrors the form to the browser so a reload (or a tab discarded while you
  // went off to copy a Media URL) doesn't lose a half-built template.
  const draft = useFormDraft(
    `newsletter:template:${template?.id ?? "new"}`,
    {
      name,
      description,
      headerImageUrl,
      headerImageAlt,
      headerLinkUrl,
      accentColor,
      contentStarter,
      footerImageUrl,
      footerText,
      useBlocks,
      blocks,
      settings,
    },
    (saved) => {
      setName(saved.name ?? "");
      setDescription(saved.description ?? "");
      setHeaderImageUrl(saved.headerImageUrl ?? "");
      setHeaderImageAlt(saved.headerImageAlt ?? "");
      setHeaderLinkUrl(saved.headerLinkUrl ?? "");
      setAccentColor(saved.accentColor ?? "#18181b");
      setContentStarter(saved.contentStarter ?? "");
      setFooterImageUrl(saved.footerImageUrl ?? "");
      setFooterText(saved.footerText ?? "");
      setUseBlocks(Boolean(saved.useBlocks));
      setBlocks(Array.isArray(saved.blocks) ? saved.blocks : []);
      setSettings(saved.settings ?? DEFAULT_SETTINGS);
      setEditorKey((key) => key + 1);
    },
  );

  const [state, formAction, isPending] = useActionState(
    async (prev: CampaignActionState, formData: FormData) => {
      const result = await draft.run(() => action(prev, formData));
      if (result.error) toast.error(result.error);
      else if (result.message) toast.success(result.message);
      return result;
    },
    initialState,
  );

  return (
    <form
      action={formAction}
      className={`grid gap-5 ${useBlocks ? "" : "max-w-3xl"}`}
      onKeyDown={(e) => {
        // Enter in a single-line field must not submit the whole form (it would save
        // or create the campaign mid-edit); only the submit button does that.
        if (e.key === "Enter" && e.target instanceof HTMLInputElement) e.preventDefault();
      }}
    >
      <DraftBanner
        savedAt={draft.pendingSavedAt}
        onRestore={draft.restoreDraft}
        onDiscard={draft.discard}
      />
      <Field id="name" label="Template name">
        <Input
          id="name"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          required
        />
      </Field>

      <Field id="description" label="Note (optional)" hint="Only visible to your team.">
        <Input
          id="description"
          name="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={300}
        />
      </Field>

      <fieldset className="grid gap-4 rounded-md border p-4">
        <legend className="px-1 text-sm font-medium">Header</legend>
        <Field
          id="headerImageUrl"
          label="Header image URL"
          hint="Ideally 1200px wide. Choose it from Media, or paste a full https:// link."
        >
          <Input
            id="headerImageUrl"
            name="headerImageUrl"
            type="url"
            placeholder="https://..."
            value={headerImageUrl}
            onChange={(e) => setHeaderImageUrl(e.target.value)}
          />
          <div>
            <MediaUrlPicker onPick={(media) => setHeaderImageUrl(media.url)} />
          </div>
        </Field>
        <Field id="headerImageAlt" label="Header image description (alt text)">
          <Input
            id="headerImageAlt"
            name="headerImageAlt"
            value={headerImageAlt}
            onChange={(e) => setHeaderImageAlt(e.target.value)}
            maxLength={200}
          />
        </Field>
        <Field
          id="headerLinkUrl"
          label="Header link (optional)"
          hint="Where a click on the header image goes, usually your website."
        >
          <Input
            id="headerLinkUrl"
            name="headerLinkUrl"
            type="url"
            placeholder="https://..."
            value={headerLinkUrl}
            onChange={(e) => setHeaderLinkUrl(e.target.value)}
          />
        </Field>
      </fieldset>

      <Field id="accentColor" label="Accent colour" hint="Used for the top bar and links.">
        <div className="flex items-center gap-3">
          <input
            id="accentColor"
            name="accentColor"
            type="color"
            value={accentColor}
            onChange={(e) => setAccentColor(e.target.value)}
            className="h-9 w-14 cursor-pointer rounded border bg-transparent p-1"
          />
          <span className="text-muted-foreground text-sm">{accentColor}</span>
        </div>
      </Field>

      <div className="grid gap-2">
        <Label>Starter content (optional)</Label>
        <input type="hidden" name="contentStarter" value={contentStarter} />
        <RichTextEditor
          key={editorKey}
          markdown={contentStarter}
          onChange={setContentStarter}
          placeholder="Text that new campaigns start with..."
        />
        <p className="text-muted-foreground text-xs">
          Pre-filled when someone picks this template for a campaign; they then only edit it.
        </p>
      </div>

      <fieldset className="grid gap-4 rounded-md border p-4">
        <legend className="px-1 text-sm font-medium">Footer</legend>
        <Field id="footerImageUrl" label="Footer image URL (optional)">
          <Input
            id="footerImageUrl"
            name="footerImageUrl"
            type="url"
            placeholder="https://..."
            value={footerImageUrl}
            onChange={(e) => setFooterImageUrl(e.target.value)}
          />
          <div>
            <MediaUrlPicker onPick={(media) => setFooterImageUrl(media.url)} />
          </div>
        </Field>
        <Field
          id="footerText"
          label="Footer text (optional)"
          hint="Shown under the unsubscribe link, e.g. company name and address."
        >
          <Textarea
            id="footerText"
            name="footerText"
            rows={3}
            value={footerText}
            onChange={(e) => setFooterText(e.target.value)}
            maxLength={500}
          />
        </Field>
      </fieldset>

      <fieldset className="grid gap-4 rounded-md border p-4">
        <legend className="px-1 text-sm font-medium">Block layout (optional)</legend>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            name="useBlocks"
            checked={useBlocks}
            onChange={(e) => setUseBlocks(e.target.checked)}
            className="mt-1"
          />
          <span>
            Save a block layout with this template
            <span className="text-muted-foreground block text-xs">
              Campaigns built in the block designer can start from it. It replaces the header,
              colour and footer fields above for those campaigns.
            </span>
          </span>
        </label>
        {useBlocks && (
          <>
            <input type="hidden" name="blocks" value={JSON.stringify(blocks)} />
            <input type="hidden" name="settings" value={JSON.stringify(settings)} />
            <LayoutDesigner
              key={editorKey}
              blocks={blocks}
              settings={settings}
              onBlocksChange={setBlocks}
              onSettingsChange={setSettings}
              starters={LAYOUT_PRESETS}
              subject={name || "Template"}
              preheader=""
            />
          </>
        )}
      </fieldset>

      {state.error && <p className="text-destructive text-sm">{state.error}</p>}

      <div>
        <Button type="submit" disabled={isPending || !name.trim()}>
          {isPending ? "Saving..." : template ? "Save changes" : "Create template"}
        </Button>
      </div>
    </form>
  );
}
