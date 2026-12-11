import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requirePermission } from "@/lib/guard";
import { TemplateForm } from "../template-form";

const ManageGuard = requirePermission("newsletter:manage");

export default function NewTemplatePage() {
  return (
    <ManageGuard>
      <div className="grid gap-6">
        <div>
          <Link
            href="/newsletter/templates"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
          >
            <ArrowLeft className="size-4" />
            Templates
          </Link>
          <h2 className="mt-2 text-xl font-semibold">New template</h2>
        </div>
        <TemplateForm />
      </div>
    </ManageGuard>
  );
}
