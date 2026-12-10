"use client";

import { Fragment, useRef, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { Bold } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

// Bold is stored as markdown (**text**) inside the plain strings the backend
// already accepts, so no schema change is needed — the careers site just has
// to render ** as bold.

/** Renders one line of text, turning **text** into <strong>. React escapes the rest. */
export function renderInlineBold(line: string): ReactNode {
  return line.split(/(\*\*[^*]+?\*\*)/g).map((part, i) =>
    part.length > 4 && part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

// Each line is its own bullet, so a selection spanning lines is bolded line by
// line: one ** pair across a newline would leave both bullets broken.
function toggleBold(text: string, start: number, end: number) {
  const selected = text.slice(start, end);

  // Already wrapped (markers just outside the selection) → unwrap.
  if (text.slice(start - 2, start) === "**" && text.slice(end, end + 2) === "**") {
    return {
      value: text.slice(0, start - 2) + selected + text.slice(end + 2),
      selStart: start - 2,
      selEnd: end - 2,
    };
  }
  // Selection itself includes the markers → unwrap.
  if (selected.length > 4 && selected.startsWith("**") && selected.endsWith("**")) {
    const inner = selected.slice(2, -2);
    return {
      value: text.slice(0, start) + inner + text.slice(end),
      selStart: start,
      selEnd: start + inner.length,
    };
  }
  // Nothing selected → insert an empty pair with the caret between.
  if (start === end) {
    return { value: text.slice(0, start) + "****" + text.slice(end), selStart: start + 2, selEnd: start + 2 };
  }

  const wrapped = selected
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      // Keep surrounding spaces outside the markers: "** word**" isn't bold in markdown.
      const lead = line.slice(0, line.indexOf(trimmed));
      const tail = line.slice(lead.length + trimmed.length);
      return `${lead}**${trimmed}**${tail}`;
    })
    .join("\n");
  return {
    value: text.slice(0, start) + wrapped + text.slice(end),
    selStart: start,
    selEnd: start + wrapped.length,
  };
}

export function BoldTextarea({
  value,
  onChange,
  preview = "list",
  ...props
}: Omit<ComponentProps<typeof Textarea>, "value" | "onChange"> & {
  value: string;
  onChange: (value: string) => void;
  /** "list": each line is a bullet. "text": lines shown as written. */
  preview?: "list" | "text";
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  function applyBold() {
    const el = ref.current;
    if (!el) return;
    const next = toggleBold(value, el.selectionStart, el.selectionEnd);
    onChange(next.value);
    // Restore the selection once React has written the new value.
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(next.selStart, next.selEnd);
    });
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
      e.preventDefault();
      applyBold();
    }
  }

  const lines = value.split(/\r?\n/).filter((line) => line.trim());
  const hasBold = /\*\*[^*]+?\*\*/.test(value);

  return (
    <div className="grid gap-2">
      <div className="overflow-hidden rounded-lg border border-input">
        <div className="flex items-center gap-2 border-b border-input bg-muted/40 px-1 py-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onMouseDown={(e) => e.preventDefault()} // keep the textarea's selection
            onClick={applyBold}
            title="Bold (Ctrl/Cmd + B)"
            aria-label="Bold selected text"
          >
            <Bold className="size-4" />
          </Button>
          <span className="text-muted-foreground text-xs">
            Select text and press B (or Ctrl/Cmd + B) to make it bold
          </span>
        </div>
        <Textarea
          ref={ref}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          className="rounded-none border-0 shadow-none focus-visible:ring-0"
          {...props}
        />
      </div>

      {hasBold && lines.length > 0 && (
        <div className="rounded-lg border border-dashed px-3 py-2 text-sm">
          <p className="text-muted-foreground mb-1 text-xs">Preview</p>
          {preview === "list" ? (
            <ul className="list-disc space-y-0.5 pl-5">
              {lines.map((line, i) => (
                <li key={i}>{renderInlineBold(line.trim())}</li>
              ))}
            </ul>
          ) : (
            <div className="space-y-0.5">
              {lines.map((line, i) => (
                <p key={i}>{renderInlineBold(line)}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
