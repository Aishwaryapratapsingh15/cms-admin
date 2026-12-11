"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Copy, GripVertical, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  BLOCK_DEFINITION_BY_TYPE,
  BLOCK_DEFINITIONS,
  createBlock,
  newId,
  type BlockType,
  type EmailBlock,
} from "@/lib/newsletter-blocks";
import { FieldsEditor } from "./fields-editor";

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function BlockEditor({
  blocks,
  onChange,
}: {
  blocks: EmailBlock[];
  onChange: (blocks: EmailBlock[]) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  // Only the grip handle starts a drag, so selecting text inside a field never does.
  const [armedId, setArmedId] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  function add(type: BlockType) {
    const block = createBlock(type);
    onChange([...blocks, block]);
    setOpenId(block.id);
  }

  function update(id: string, key: string, value: unknown) {
    onChange(blocks.map((b) => (b.id === id ? { ...b, [key]: value } : b)));
  }

  function duplicate(index: number) {
    const copy = { ...structuredClone(blocks[index]), id: newId() };
    const next = [...blocks];
    next.splice(index + 1, 0, copy);
    onChange(next);
    setOpenId(copy.id);
  }

  function remove(id: string) {
    onChange(blocks.filter((b) => b.id !== id));
    if (openId === id) setOpenId(null);
  }

  return (
    <div className="grid gap-4">
      <div>
        <p className="mb-2 text-sm font-medium">Add a block</p>
        <div className="flex flex-wrap gap-2">
          {BLOCK_DEFINITIONS.map((definition) => (
            <Button
              key={definition.type}
              type="button"
              variant="outline"
              size="sm"
              title={definition.description}
              onClick={() => add(definition.type)}
            >
              <Plus className="size-4" />
              {definition.label}
            </Button>
          ))}
        </div>
      </div>

      {blocks.length === 0 ? (
        <p className="text-muted-foreground rounded-md border border-dashed p-6 text-center text-sm">
          No blocks yet. Add one above or start from a ready-made layout.
        </p>
      ) : (
        <ol className="grid gap-2">
          {blocks.map((block, index) => {
            const definition = BLOCK_DEFINITION_BY_TYPE[block.type];
            const open = openId === block.id;
            const summary = definition.summary(block);

            return (
              <li
                key={block.id}
                draggable={armedId === block.id}
                onDragStart={(e) => {
                  setDragIndex(index);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", block.id);
                }}
                onDragOver={(e) => {
                  if (dragIndex === null) return;
                  e.preventDefault();
                  setOverIndex(index);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null) onChange(move(blocks, dragIndex, index));
                  setDragIndex(null);
                  setOverIndex(null);
                  setArmedId(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setOverIndex(null);
                  setArmedId(null);
                }}
                className={`rounded-md border bg-white dark:bg-transparent ${
                  overIndex === index && dragIndex !== null && dragIndex !== index
                    ? "border-primary ring-primary/30 ring-2"
                    : ""
                } ${dragIndex === index ? "opacity-50" : ""}`}
              >
                <div className="flex items-center gap-1 p-2">
                  <span
                    role="presentation"
                    title="Drag to reorder"
                    className="text-muted-foreground cursor-grab px-1"
                    onMouseDown={() => setArmedId(block.id)}
                    onMouseUp={() => setArmedId(null)}
                  >
                    <GripVertical className="size-4" />
                  </span>
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-baseline gap-2 text-left"
                    aria-expanded={open}
                    onClick={() => setOpenId(open ? null : block.id)}
                  >
                    <span className="text-sm font-medium">{definition.label}</span>
                    {summary && (
                      <span className="text-muted-foreground truncate text-xs">{summary}</span>
                    )}
                  </button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Move up"
                    disabled={index === 0}
                    onClick={() => onChange(move(blocks, index, index - 1))}
                  >
                    <ChevronUp className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Move down"
                    disabled={index === blocks.length - 1}
                    onClick={() => onChange(move(blocks, index, index + 1))}
                  >
                    <ChevronDown className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Duplicate"
                    onClick={() => duplicate(index)}
                  >
                    <Copy className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Delete block"
                    onClick={() => remove(block.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>

                {open && definition.fields.length > 0 && (
                  <div className="border-t p-3">
                    <FieldsEditor
                      fields={definition.fields}
                      values={block}
                      idPrefix={`block-${block.id}`}
                      onChange={(key, value) => update(block.id, key, value)}
                    />
                  </div>
                )}
                {open && definition.fields.length === 0 && (
                  <p className="text-muted-foreground border-t p-3 text-xs">
                    This block has nothing to edit.
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
