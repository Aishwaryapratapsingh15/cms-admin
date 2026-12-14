"use client";

import { useEffect, useRef, useState } from "react";
import { LayoutTemplate } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { EmailPreview } from "@/components/email-preview";
import { previewCampaignAction } from "@/lib/actions/newsletter";
import { withFreshIds, type EmailBlock, type LayoutSettings } from "@/lib/newsletter-blocks";
import { BlockEditor } from "./block-editor";

export interface LayoutStarter {
  id: string;
  label: string;
  description: string;
  build: () => { blocks: EmailBlock[]; settings: LayoutSettings };
}

const PREVIEW_DELAY_MS = 700;

function ColorSetting({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        id={id}
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-10 cursor-pointer rounded border bg-transparent p-1"
      />
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
    </div>
  );
}

export function LayoutDesigner({
  blocks,
  settings,
  onBlocksChange,
  onSettingsChange,
  starters,
  subject,
  preheader,
}: {
  blocks: EmailBlock[];
  settings: LayoutSettings;
  onBlocksChange: (blocks: EmailBlock[]) => void;
  onSettingsChange: (settings: LayoutSettings) => void;
  starters: LayoutStarter[];
  subject: string;
  preheader: string;
}) {
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  // Live preview: the backend renders exactly what recipients get, so the
  // preview can't drift from the real email. Debounced while typing; a stale
  // response (an older request finishing late) is ignored.
  useEffect(() => {
    const id = ++requestId.current;
    const timer = setTimeout(async () => {
      setLoading(true);
      let result: { html?: string; error?: string };
      try {
        result = await previewCampaignAction({ subject, preheader, blocks, settings });
      } catch {
        // Network drop or an expired session: the action rethrows non-API errors.
        result = { error: "Couldn't refresh the preview. Check your connection or sign in again." };
      }
      if (id !== requestId.current) return;
      setLoading(false);
      if (result.error) {
        setError(result.error);
      } else {
        setError(null);
        setHtml(result.html ?? "");
      }
    }, PREVIEW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [blocks, settings, subject, preheader]);

  function applyStarter(starter: LayoutStarter) {
    if (
      blocks.length > 0 &&
      !window.confirm(
        `Replace the current layout with “${starter.label}”? Your current blocks will be lost.`,
      )
    ) {
      return;
    }
    const built = starter.build();
    onBlocksChange(withFreshIds(built.blocks));
    onSettingsChange(built.settings);
  }

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <div className="grid content-start gap-5">
        <div className="grid gap-2">
          <p className="text-sm font-medium">Start from a layout</p>
          <div className="flex flex-wrap gap-2">
            {starters.map((starter) => (
              <Button
                key={starter.id}
                type="button"
                variant="secondary"
                size="sm"
                title={starter.description}
                onClick={() => applyStarter(starter)}
              >
                <LayoutTemplate className="size-4" />
                {starter.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 rounded-md border p-3">
          <ColorSetting
            id="layout-accent"
            label="Accent colour (links, buttons)"
            value={settings.accentColor}
            onChange={(accentColor) => onSettingsChange({ ...settings, accentColor })}
          />
          <ColorSetting
            id="layout-background"
            label="Page background"
            value={settings.backgroundColor}
            onChange={(backgroundColor) => onSettingsChange({ ...settings, backgroundColor })}
          />
        </div>

        <BlockEditor blocks={blocks} onChange={onBlocksChange} />
      </div>

      <section className="grid content-start gap-2 xl:sticky xl:top-4 xl:self-start">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Live preview</h3>
          {loading && <span className="text-muted-foreground text-xs">Updating…</span>}
        </div>
        {error && (
          <p
            role="alert"
            className="text-destructive rounded-md border border-red-200 bg-red-50 p-2 text-xs dark:bg-transparent"
          >
            {error}
          </p>
        )}
        {html !== null ? (
          <EmailPreview html={html} title="Layout preview" />
        ) : (
          <div className="text-muted-foreground flex h-[640px] items-center justify-center rounded-md border text-sm">
            Preparing preview…
          </div>
        )}
        <p className="text-muted-foreground text-xs">
          Images are picked from your Media library (or uploaded right there) — no need to copy
          links by hand.
        </p>
      </section>
    </div>
  );
}
