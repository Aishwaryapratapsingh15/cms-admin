"use client";

import { useEffect, useState } from "react";
import { ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { MediaPickerGrid } from "@/components/media-picker-grid";
import { searchMediaAction } from "@/lib/actions/media";
import type { Media } from "@/lib/types";

// Fills an image-URL field from the media library, so nobody has to open the
// Media page, copy a link and come back. Uploading works from inside the dialog
// too (drop or choose a file and it is selected as soon as it has uploaded).
export function MediaUrlPicker({
  onPick,
  label = "Choose from Media",
}: {
  onPick: (media: Media) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [media, setMedia] = useState<Media[] | null>(null);

  // Loaded when the dialog opens (not with the form), so the library is current
  // and a form with many image fields doesn't fetch it many times up front.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    searchMediaAction("").then((items) => {
      if (!cancelled) setMedia(items);
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button type="button" variant="outline" size="sm" />}>
        <ImageIcon className="size-4" />
        {label}
      </DialogTrigger>
      <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Choose an image</DialogTitle>
          <DialogDescription>
            Pick one from your media library, or upload a new one — its link is filled in for you.
          </DialogDescription>
        </DialogHeader>
        {media === null ? (
          <p className="text-muted-foreground py-8 text-center text-sm">Loading your media…</p>
        ) : (
          <MediaPickerGrid
            media={media}
            onSelect={(item) => {
              onPick(item);
              setOpen(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
