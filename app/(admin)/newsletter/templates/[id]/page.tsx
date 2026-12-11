import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { getCurrentUser } from "@/lib/session";
import { hasPermission } from "@/lib/nav";
import type { NewsletterTemplate } from "@/lib/types";
import { EmailPreview } from "@/components/email-preview";
import { TemplateForm } from "../template-form";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function TemplatePage({ params }: PageProps) {
  const { id } = await params;

  const user = await getCurrentUser();
  const canManage = user ? hasPermission(user.permissions, "newsletter:manage") : false;

  const [template, preview] = await Promise.all([
    apiFetch<NewsletterTemplate>(`/newsletter/templates/${id}`),
    apiFetch<{ html: string }>(`/newsletter/templates/${id}/preview`),
  ]);

  return (
    <div className="grid gap-6">
      <div>
        <Link
          href="/newsletter/templates"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" />
          Templates
        </Link>
        <h2 className="mt-2 text-xl font-semibold">{template.name}</h2>
      </div>

      <div className="grid gap-8 xl:grid-cols-2">
        {canManage ? (
          <TemplateForm template={template} />
        ) : (
          <p className="text-muted-foreground text-sm">
            You can view this template but not edit it.
          </p>
        )}
        <section className="grid content-start gap-3">
          <h3 className="text-lg font-semibold">Preview</h3>
          <p className="text-muted-foreground text-xs">
            Shows the saved template around its starter content. Save changes to refresh it.
          </p>
          <EmailPreview html={preview.html} title={`${template.name} preview`} />
        </section>
      </div>
    </div>
  );
}
