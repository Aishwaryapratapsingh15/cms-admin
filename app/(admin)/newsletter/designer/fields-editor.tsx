"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { FieldSpec } from "@/lib/newsletter-blocks";
import { RichTextEditor } from "../../blogs/rich-text-editor";
import { MediaUrlPicker } from "@/components/media-url-picker";

type Values = Record<string, unknown>;

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asStrings(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => String(item ?? "")) : [];
}

function asRows(value: unknown): Values[] {
  return Array.isArray(value) ? (value as Values[]) : [];
}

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
    <div className="grid gap-1.5">
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
      {children}
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
    </div>
  );
}

export function FieldsEditor({
  fields,
  values,
  onChange,
  idPrefix,
}: {
  fields: FieldSpec[];
  values: Values;
  onChange: (key: string, value: unknown) => void;
  idPrefix: string;
}) {
  return (
    <div className="grid gap-3">
      {fields.map((field) => {
        const id = `${idPrefix}-${field.key}`;
        const value = values[field.key];

        switch (field.kind) {
          case "text":
          case "url":
          case "image":
            return (
              <Field
                key={field.key}
                id={id}
                label={field.label}
                hint={"hint" in field ? field.hint : undefined}
              >
                <Input
                  id={id}
                  type={field.kind === "text" ? "text" : "url"}
                  value={asString(value)}
                  placeholder={
                    "placeholder" in field
                      ? field.placeholder
                      : field.kind === "text"
                        ? undefined
                        : "https://..."
                  }
                  onChange={(e) => onChange(field.key, e.target.value)}
                />
                {field.kind === "image" && (
                  <div>
                    <MediaUrlPicker onPick={(media) => onChange(field.key, media.url)} />
                  </div>
                )}
                {field.kind === "image" && /^https:\/\//i.test(asString(value)) && (
                  // eslint-disable-next-line @next/next/no-img-element -- arbitrary external host
                  <img
                    src={asString(value)}
                    alt=""
                    className="bg-muted max-h-16 w-auto max-w-full rounded border object-contain p-1"
                  />
                )}
              </Field>
            );

          case "textarea":
            return (
              <Field key={field.key} id={id} label={field.label} hint={field.hint}>
                <Textarea
                  id={id}
                  rows={3}
                  value={asString(value)}
                  onChange={(e) => onChange(field.key, e.target.value)}
                />
              </Field>
            );

          case "markdown":
            return (
              <div key={field.key} className="grid gap-1.5">
                <Label className="text-xs">{field.label}</Label>
                <RichTextEditor
                  markdown={asString(value)}
                  onChange={(markdown) => onChange(field.key, markdown)}
                  placeholder="Write..."
                />
              </div>
            );

          case "color": {
            const color = asString(value);
            return (
              <Field key={field.key} id={id} label={field.label}>
                <div className="flex items-center gap-3">
                  <input
                    id={id}
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(color) ? color : "#ffffff"}
                    onChange={(e) => onChange(field.key, e.target.value)}
                    className="h-9 w-14 cursor-pointer rounded border bg-transparent p-1"
                  />
                  <span className="text-muted-foreground text-sm">{color || "default"}</span>
                  {color && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onChange(field.key, "")}
                    >
                      Reset
                    </Button>
                  )}
                </div>
              </Field>
            );
          }

          case "number":
            return (
              <Field key={field.key} id={id} label={field.label} hint={field.hint}>
                <Input
                  id={id}
                  type="number"
                  min={field.min}
                  max={field.max}
                  className="w-32"
                  value={typeof value === "number" ? value : asString(value)}
                  onChange={(e) =>
                    onChange(field.key, e.target.value === "" ? "" : Number(e.target.value))
                  }
                />
              </Field>
            );

          case "select":
            return (
              <Field key={field.key} id={id} label={field.label}>
                <Select
                  value={asString(value) || field.options[0].value}
                  onValueChange={(next) => onChange(field.key, next ?? field.options[0].value)}
                >
                  <SelectTrigger id={id} className="w-56">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {field.options.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            );

          case "strings": {
            const items = asStrings(value);
            return (
              <div key={field.key} className="grid gap-1.5">
                <Label className="text-xs">{field.label}</Label>
                {items.map((item, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      aria-label={`${field.label} ${index + 1}`}
                      value={item}
                      onChange={(e) => {
                        const next = [...items];
                        next[index] = e.target.value;
                        onChange(field.key, next);
                      }}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remove"
                      onClick={() =>
                        onChange(
                          field.key,
                          items.filter((_, i) => i !== index),
                        )
                      }
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onChange(field.key, [...items, ""])}
                  >
                    <Plus className="size-4" />
                    {field.addLabel}
                  </Button>
                </div>
                {field.hint && <p className="text-muted-foreground text-xs">{field.hint}</p>}
              </div>
            );
          }

          case "list": {
            const rows = asRows(value);
            return (
              <div key={field.key} className="grid gap-2">
                <Label className="text-xs">{field.label}</Label>
                {rows.map((row, index) => (
                  <div key={index} className="grid gap-3 rounded-md border p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground text-xs font-medium">
                        {field.itemLabel} {index + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${field.itemLabel.toLowerCase()} ${index + 1}`}
                        onClick={() =>
                          onChange(
                            field.key,
                            rows.filter((_, i) => i !== index),
                          )
                        }
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                    <FieldsEditor
                      fields={field.fields}
                      values={row}
                      idPrefix={`${id}-${index}`}
                      onChange={(subKey, subValue) => {
                        const next = rows.map((r, i) =>
                          i === index ? { ...r, [subKey]: subValue } : r,
                        );
                        onChange(field.key, next);
                      }}
                    />
                  </div>
                ))}
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onChange(field.key, [...rows, {}])}
                  >
                    <Plus className="size-4" />
                    {field.addLabel}
                  </Button>
                </div>
              </div>
            );
          }
        }
      })}
    </div>
  );
}
