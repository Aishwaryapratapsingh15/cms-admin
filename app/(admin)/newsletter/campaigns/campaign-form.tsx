"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createCampaignAction,
  updateCampaignAction,
  type CampaignActionState,
} from "@/lib/actions/newsletter";
import type { Campaign, NewsletterTemplate } from "@/lib/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RichTextEditor } from "../../blogs/rich-text-editor";
import { DraftBanner } from "@/components/draft-banner";
import { useFormDraft } from "@/lib/use-form-draft";
import { setCampaignUnsaved } from "@/lib/campaign-unsaved";
import { LayoutDesigner, type LayoutStarter } from "../designer/layout-designer";
import {
  DEFAULT_SETTINGS,
  LAYOUT_PRESETS,
  type EmailBlock,
  type LayoutSettings,
} from "@/lib/newsletter-blocks";

const initialState: CampaignActionState = {};

const NO_TEMPLATE = "NONE";

export function CampaignForm({
  campaign,
  templates = [],
}: {
  campaign?: Campaign;
  templates?: NewsletterTemplate[];
}) {
  const action = campaign ? updateCampaignAction.bind(null, campaign.id) : createCampaignAction;

  // Controlled so a failed submit doesn't reset the fields (React resets
  // uncontrolled inputs when a useActionState action settles).
  const [subject, setSubject] = useState(campaign?.subject ?? "");
  const [preheader, setPreheader] = useState(campaign?.preheader ?? "");
  const [content, setContent] = useState(campaign?.content ?? "");
  const [templateId, setTemplateId] = useState(campaign?.templateId ?? NO_TEMPLATE);
  // Two ways to write an email: the simple rich-text editor, or the block designer.
  const [designer, setDesigner] = useState(Boolean(campaign?.blocks?.length));
  const [blocks, setBlocks] = useState<EmailBlock[]>(campaign?.blocks ?? []);
  const [settings, setSettings] = useState<LayoutSettings>(campaign?.settings ?? DEFAULT_SETTINGS);

  // Saved templates that carry a designer layout can be used as starting points.
  const starters: LayoutStarter[] = [
    ...LAYOUT_PRESETS,
    ...templates
      .filter((t) => t.blocks && t.blocks.length > 0)
      .map((t) => ({
        id: `template-${t.id}`,
        label: `Template: ${t.name}`,
        description: t.description ?? "Layout saved in this template",
        build: () => ({
          blocks: t.blocks as EmailBlock[],
          settings: t.settings ?? DEFAULT_SETTINGS,
        }),
      })),
  ];
  // The editor only reads its markdown on mount, so applying a template's starter
  // text means remounting it.
  const [editorKey, setEditorKey] = useState(0);
  // Remounts the designer (and the rich-text editors inside it) when a draft is
  // restored, since those editors only read their text on mount.
  const [designerKey, setDesignerKey] = useState(0);

  function chooseTemplate(value: string | null) {
    const next = value ?? NO_TEMPLATE;
    const previousStarter = templates.find((t) => t.id === templateId)?.contentStarter ?? "";
    const starter = templates.find((t) => t.id === next)?.contentStarter ?? "";

    // Never overwrite what someone has written: the starter is only dropped in
    // when the editor is empty or still holds the previous template's starter.
    if (starter && (!content.trim() || content === previousStarter)) {
      setContent(starter);
      setEditorKey((key) => key + 1);
    }
    setTemplateId(next);
  }

  // Everything typed so far is mirrored to the browser, so a reload (or a tab the
  // browser discarded while you were off copying a URL) doesn't lose the work.
  const draft = useFormDraft(
    `newsletter:campaign:${campaign?.id ?? "new"}`,
    { subject, preheader, content, templateId, designer, blocks, settings },
    (saved) => {
      // A draft written by an older build may lack newer fields; never trust its shape.
      setSubject(saved.subject ?? "");
      setPreheader(saved.preheader ?? "");
      setContent(saved.content ?? "");
      setTemplateId(saved.templateId ?? NO_TEMPLATE);
      setDesigner(Boolean(saved.designer));
      setBlocks(Array.isArray(saved.blocks) ? saved.blocks : []);
      setSettings(saved.settings ?? DEFAULT_SETTINGS);
      setDesignerKey((key) => key + 1);
      setEditorKey((key) => key + 1);
    },
  );

  useEffect(() => {
    setCampaignUnsaved(draft.dirty);
    return () => setCampaignUnsaved(false);
  }, [draft.dirty]);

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
      className="grid gap-5"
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
        <p className="text-muted-foreground text-xs">Shown next to the subject in most inboxes.</p>
      </div>

      <div className="grid gap-2">
        <Label>How do you want to build it?</Label>
        <input type="hidden" name="mode" value={designer ? "designer" : "simple"} />
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant={designer ? "outline" : "default"}
            onClick={() => setDesigner(false)}
          >
            Simple editor
          </Button>
          <Button
            type="button"
            size="sm"
            variant={designer ? "default" : "outline"}
            onClick={() => setDesigner(true)}
          >
            Block designer
          </Button>
        </div>
        <p className="text-muted-foreground text-xs">
          {designer
            ? "Pick components, arrange them and fill in the content."
            : "Write the email as formatted text, optionally inside a template."}
        </p>
      </div>

      {designer ? (
        <>
          <input type="hidden" name="blocks" value={JSON.stringify(blocks)} />
          <input type="hidden" name="settings" value={JSON.stringify(settings)} />
          <LayoutDesigner
            key={designerKey}
            blocks={blocks}
            settings={settings}
            onBlocksChange={setBlocks}
            onSettingsChange={setSettings}
            starters={starters}
            subject={subject}
            preheader={preheader}
          />
          <p className="text-muted-foreground text-xs">
            An unsubscribe link is added at the very end of every email automatically.
          </p>
        </>
      ) : (
        <>
          {templates.length > 0 && (
            <div className="grid gap-2">
              <Label>Template</Label>
              <input
                type="hidden"
                name="templateId"
                value={templateId === NO_TEMPLATE ? "" : templateId}
              />
              <Select value={templateId} onValueChange={chooseTemplate}>
                <SelectTrigger className="w-72">
                  <SelectValue placeholder="Plain layout" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_TEMPLATE}>Plain layout (no template)</SelectItem>
                  {templates.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-muted-foreground text-xs">
                A template adds its header image, colour and footer around your content.
              </p>
            </div>
          )}

          <div className="grid gap-2">
            <Label>Content</Label>
            <input type="hidden" name="content" value={content} />
            <RichTextEditor
              key={editorKey}
              markdown={content}
              onChange={setContent}
              placeholder="Write your newsletter..."
            />
            <p className="text-muted-foreground text-xs">
              An unsubscribe link is added to the footer of every email automatically.
            </p>
          </div>
        </>
      )}

      {state.error && <p className="text-destructive text-sm">{state.error}</p>}

      <div>
        <Button
          type="submit"
          disabled={
            isPending || !subject.trim() || (designer ? blocks.length === 0 : !content.trim())
          }
        >
          {isPending ? "Saving..." : campaign ? "Save changes" : "Create draft"}
        </Button>
      </div>
    </form>
  );
}
