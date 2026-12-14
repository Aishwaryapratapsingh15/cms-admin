import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { getCurrentUser } from "@/lib/session";
import { hasPermission } from "@/lib/nav";
import {
  CAMPAIGN_STATUS_LABELS,
  CAMPAIGN_STATUS_VARIANT,
  DELIVERY_STATUS_LABELS,
  DELIVERY_STATUS_VARIANT,
} from "@/lib/newsletter";
import type {
  Campaign,
  CampaignDelivery,
  NewsletterSubscriber,
  NewsletterTemplate,
  PaginatedResult,
} from "@/lib/types";
import { EmailPreview } from "@/components/email-preview";
import { LocalDateTime } from "@/components/local-date-time";
import { PaginationControls } from "@/components/pagination-controls";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CampaignForm } from "../campaign-form";
import { AutoRefresh } from "./auto-refresh";
import { CampaignActions } from "./campaign-actions";
import { DeliveryFilter } from "./delivery-filter";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string; status?: string }>;
}

export default async function CampaignPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { page, status } = await searchParams;

  const user = await getCurrentUser();
  const canManage = user ? hasPermission(user.permissions, "newsletter:manage") : false;
  const canSend = user ? hasPermission(user.permissions, "newsletter:send") : false;

  const deliveryQuery = new URLSearchParams({ page: page ?? "1", limit: "20" });
  if (status) deliveryQuery.set("status", status);

  const [campaign, deliveries, preview, templates] = await Promise.all([
    apiFetch<Campaign>(`/newsletter/campaigns/${id}`),
    apiFetch<PaginatedResult<CampaignDelivery>>(
      `/newsletter/campaigns/${id}/deliveries?${deliveryQuery.toString()}`,
    ),
    apiFetch<{ html: string }>(`/newsletter/campaigns/${id}/preview`),
    apiFetch<NewsletterTemplate[]>("/newsletter/templates"),
  ]);

  // Only a draft can be sent, so only then does the live subscriber count matter.
  const recipientCount =
    campaign.status === "DRAFT"
      ? (
          await apiFetch<PaginatedResult<NewsletterSubscriber>>(
            "/newsletter/subscribers?status=active&limit=1",
          )
        ).meta.total
      : 0;

  const { stats } = campaign;
  const isDraft = campaign.status === "DRAFT";

  return (
    <div className="grid gap-6">
      <AutoRefresh active={campaign.status === "SENDING"} />

      <div>
        <Link
          href="/newsletter"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" />
          Campaigns
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h2 className="text-xl font-semibold">{campaign.subject}</h2>
          <Badge variant={CAMPAIGN_STATUS_VARIANT[campaign.status]}>
            {CAMPAIGN_STATUS_LABELS[campaign.status]}
          </Badge>
        </div>
        <p className="text-muted-foreground mt-1 text-sm">
          {campaign.createdBy ? `Created by ${campaign.createdBy.fullName} · ` : ""}
          {campaign.status === "SCHEDULED" && campaign.scheduledAt && (
            <>
              Sends <LocalDateTime value={campaign.scheduledAt} />
            </>
          )}
          {campaign.completedAt && (
            <>
              Finished <LocalDateTime value={campaign.completedAt} />
            </>
          )}
          {campaign.status === "SENDING" && campaign.startedAt && (
            <>
              Started <LocalDateTime value={campaign.startedAt} />
            </>
          )}
        </p>
      </div>

      {stats.total > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {(["SENT", "PENDING", "SENDING", "FAILED", "SKIPPED"] as const).map((key) => (
            <div key={key} className="rounded-md border p-3">
              <div className="text-2xl font-semibold">{stats[key]}</div>
              <div className="text-muted-foreground text-xs">{DELIVERY_STATUS_LABELS[key]}</div>
            </div>
          ))}
        </div>
      )}

      {(stats.opened > 0 || stats.clicked > 0) && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {(
            [
              ["Opened", stats.opened],
              ["Clicked", stats.clicked],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="rounded-md border p-3">
              <div className="text-2xl font-semibold">{value}</div>
              <div className="text-muted-foreground text-xs">
                {label}
                {stats.SENT > 0 && ` (${Math.round((value / stats.SENT) * 100)}%)`}
              </div>
            </div>
          ))}
          <p className="text-muted-foreground col-span-full text-xs">
            Opens are approximate: some mail apps preload images, which counts as an open.
          </p>
        </div>
      )}

      <CampaignActions
        campaignId={campaign.id}
        status={campaign.status}
        canManage={canManage}
        canSend={canSend}
        recipientCount={recipientCount}
      />

      <section className="grid gap-3">
        <h3 className="text-lg font-semibold">{isDraft && canManage ? "Edit" : "Content"}</h3>
        {isDraft && canManage ? (
          <CampaignForm campaign={campaign} templates={templates} />
        ) : (
          <div className="grid gap-2 rounded-md border p-4 text-sm">
            {campaign.preheader && (
              <p className="text-muted-foreground">Preview text: {campaign.preheader}</p>
            )}
            {campaign.blocks && campaign.blocks.length > 0 ? (
              <p className="text-muted-foreground">
                Built with the block designer ({campaign.blocks.length} blocks). See the preview
                below.
              </p>
            ) : (
              <pre className="font-sans whitespace-pre-wrap">{campaign.content}</pre>
            )}
          </div>
        )}
      </section>

      <section className="grid gap-3">
        <h3 className="text-lg font-semibold">Preview</h3>
        <p className="text-muted-foreground text-xs">
          How the email looks to a recipient
          {campaign.template ? ` (template: ${campaign.template.name})` : ""}.
          {isDraft && canManage && " Save your changes to refresh it."}
        </p>
        <EmailPreview html={preview.html} title="Campaign preview" />
      </section>

      {stats.total > 0 && (
        <section className="grid gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Recipients</h3>
            <DeliveryFilter />
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Sent</TableHead>
                  <TableHead>Engagement</TableHead>
                  <TableHead>Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {deliveries.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-muted-foreground py-8 text-center">
                      No recipients match.
                    </TableCell>
                  </TableRow>
                )}
                {deliveries.items.map((delivery) => (
                  <TableRow key={delivery.id}>
                    <TableCell className="font-medium">{delivery.email}</TableCell>
                    <TableCell>
                      <Badge variant={DELIVERY_STATUS_VARIANT[delivery.status]}>
                        {DELIVERY_STATUS_LABELS[delivery.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {delivery.sentAt ? <LocalDateTime value={delivery.sentAt} /> : "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {delivery.openCount > 0 || delivery.clickCount > 0
                        ? [
                            delivery.openCount > 0 && `Opened ×${delivery.openCount}`,
                            delivery.clickCount > 0 && `Clicked ×${delivery.clickCount}`,
                          ]
                            .filter(Boolean)
                            .join(" · ")
                        : "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-xs truncate text-xs">
                      {delivery.error ?? ""}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <PaginationControls page={deliveries.meta.page} totalPages={deliveries.meta.totalPages} />
        </section>
      )}
    </div>
  );
}
