import Link from "next/link";
import { Plus } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { getCurrentUser } from "@/lib/session";
import { hasPermission } from "@/lib/nav";
import type { NewsletterTemplate } from "@/lib/types";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TemplateRowActions } from "./template-row-actions";

export default async function TemplatesPage() {
  const [templates, user] = await Promise.all([
    apiFetch<NewsletterTemplate[]>("/newsletter/templates"),
    getCurrentUser(),
  ]);
  const canManage = user ? hasPermission(user.permissions, "newsletter:manage") : false;

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Templates</h2>
          <p className="text-muted-foreground text-sm">
            Reusable looks for your emails. Pick one when writing a campaign and only change the
            content.
          </p>
        </div>
        {canManage && (
          <Link href="/newsletter/templates/new" className={buttonVariants()}>
            <Plus className="size-4" />
            New template
          </Link>
        )}
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Template</TableHead>
              <TableHead>Colour</TableHead>
              <TableHead className="w-24" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {templates.length === 0 && (
              <TableRow>
                <TableCell colSpan={3} className="text-muted-foreground py-8 text-center">
                  No templates yet.
                </TableCell>
              </TableRow>
            )}
            {templates.map((template) => (
              <TableRow key={template.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    {template.headerImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- arbitrary external host
                      <img
                        src={template.headerImageUrl}
                        alt=""
                        className="h-10 w-20 rounded border object-cover"
                      />
                    ) : (
                      <div className="bg-muted h-10 w-20 rounded border" />
                    )}
                    <div>
                      <Link
                        href={`/newsletter/templates/${template.id}`}
                        className="font-medium hover:underline"
                      >
                        {template.name}
                      </Link>
                      {template.description && (
                        <p className="text-muted-foreground text-xs">{template.description}</p>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="inline-flex items-center gap-2 text-sm">
                    <span
                      className="size-4 rounded border"
                      style={{ background: template.accentColor }}
                    />
                    {template.accentColor}
                  </span>
                </TableCell>
                <TableCell>{canManage && <TemplateRowActions template={template} />}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
