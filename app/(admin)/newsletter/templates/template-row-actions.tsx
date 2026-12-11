"use client";

import { DeleteConfirmButton } from "@/components/delete-confirm-button";
import { deleteTemplateAction } from "@/lib/actions/newsletter";
import type { NewsletterTemplate } from "@/lib/types";

export function TemplateRowActions({ template }: { template: NewsletterTemplate }) {
  return (
    <DeleteConfirmButton
      title={`Delete "${template.name}"?`}
      description="Draft campaigns that use it fall back to the plain layout. Campaigns already sent are not affected."
      onConfirm={() => deleteTemplateAction(template.id)}
      successMessage="Template deleted"
    />
  );
}
