"use client";

import Link from "next/link";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DeleteConfirmButton } from "@/components/delete-confirm-button";
import { deleteJobAction } from "@/lib/actions/jobs";
import type { Job } from "@/lib/types";

export function JobRowActions({
  job,
  canEdit,
  canDelete,
}: {
  job: Job;
  canEdit: boolean;
  canDelete: boolean;
}) {
  if (!canEdit && !canDelete) return null;

  return (
    <div className="flex items-center gap-1">
      {canEdit && (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Edit job"
          nativeButton={false}
          render={<Link href={`/jobs/${job.id}`} />}
        >
          <Pencil className="size-4" />
        </Button>
      )}
      {canDelete && (
        <DeleteConfirmButton
          title={`Delete "${job.title}"?`}
          description="This removes the job from the careers page and from this list."
          onConfirm={() => deleteJobAction(job.id)}
          successMessage="Job deleted"
        />
      )}
    </div>
  );
}
