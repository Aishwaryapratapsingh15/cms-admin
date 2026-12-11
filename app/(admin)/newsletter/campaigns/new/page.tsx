import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requirePermission } from "@/lib/guard";
import { CampaignForm } from "../campaign-form";

const ManageGuard = requirePermission("newsletter:manage");

export default function NewCampaignPage() {
  return (
    <ManageGuard>
      <div className="grid gap-6">
        <div>
          <Link
            href="/newsletter"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
          >
            <ArrowLeft className="size-4" />
            Campaigns
          </Link>
          <h2 className="mt-2 text-xl font-semibold">New campaign</h2>
        </div>
        <CampaignForm />
      </div>
    </ManageGuard>
  );
}
