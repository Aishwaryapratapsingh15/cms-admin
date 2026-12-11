import Link from "next/link";
import { Plus } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { getCurrentUser } from "@/lib/session";
import { hasPermission } from "@/lib/nav";
import { CAMPAIGN_STATUS_LABELS, CAMPAIGN_STATUS_VARIANT } from "@/lib/newsletter";
import type { Campaign, PaginatedResult } from "@/lib/types";
import { SearchInput } from "@/components/search-input";
import { PaginationControls } from "@/components/pagination-controls";
import { LocalDateTime } from "@/components/local-date-time";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CampaignStatusFilter } from "./campaign-status-filter";

interface PageProps {
  searchParams: Promise<{ page?: string; search?: string; status?: string }>;
}

export default async function CampaignsPage({ searchParams }: PageProps) {
  const params = await searchParams;

  const query = new URLSearchParams();
  query.set("page", params.page ?? "1");
  query.set("limit", "10");
  if (params.search) query.set("search", params.search);
  if (params.status) query.set("status", params.status);

  const [result, user] = await Promise.all([
    apiFetch<PaginatedResult<Campaign>>(`/newsletter/campaigns?${query.toString()}`),
    getCurrentUser(),
  ]);
  const canManage = user ? hasPermission(user.permissions, "newsletter:manage") : false;

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Campaigns</h2>
          <p className="text-muted-foreground text-sm">{result.meta.total} total</p>
        </div>
        {canManage && (
          <Link href="/newsletter/campaigns/new" className={buttonVariants()}>
            <Plus className="size-4" />
            New campaign
          </Link>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput placeholder="Search by subject..." />
        <CampaignStatusFilter />
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Subject</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Delivered</TableHead>
              <TableHead>When</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground py-8 text-center">
                  No campaigns yet.
                </TableCell>
              </TableRow>
            )}
            {result.items.map((campaign) => (
              <TableRow key={campaign.id}>
                <TableCell className="font-medium">
                  <Link
                    href={`/newsletter/campaigns/${campaign.id}`}
                    className="hover:underline"
                  >
                    {campaign.subject}
                  </Link>
                </TableCell>
                <TableCell>
                  <Badge variant={CAMPAIGN_STATUS_VARIANT[campaign.status]}>
                    {CAMPAIGN_STATUS_LABELS[campaign.status]}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {campaign.stats.total > 0
                    ? `${campaign.stats.SENT} / ${campaign.stats.total}`
                    : "—"}
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {campaign.completedAt ? (
                    <LocalDateTime value={campaign.completedAt} />
                  ) : campaign.scheduledAt ? (
                    <LocalDateTime value={campaign.scheduledAt} />
                  ) : (
                    <LocalDateTime value={campaign.createdAt} />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <PaginationControls page={result.meta.page} totalPages={result.meta.totalPages} />
    </div>
  );
}
