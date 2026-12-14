import { Download } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { getCurrentUser } from "@/lib/session";
import { hasPermission } from "@/lib/nav";
import type { NewsletterSubscriber, PaginatedResult } from "@/lib/types";
import { SearchInput } from "@/components/search-input";
import { PaginationControls } from "@/components/pagination-controls";
import { SortableHeader } from "@/components/sortable-header";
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
import { StatusFilter } from "./status-filter";
import {
  SUBSCRIBER_STATE_LABELS,
  SUBSCRIBER_STATE_VARIANT,
  subscriberState,
} from "@/lib/newsletter-subscribers";
import { SubscriberRowActions } from "./subscriber-row-actions";

interface PageProps {
  searchParams: Promise<{
    page?: string;
    search?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: string;
  }>;
}

export default async function NewsletterPage({ searchParams }: PageProps) {
  const params = await searchParams;

  const filters = new URLSearchParams();
  if (params.search) filters.set("search", params.search);
  if (params.status) filters.set("status", params.status);
  if (params.sortBy) filters.set("sortBy", params.sortBy);
  if (params.sortOrder) filters.set("sortOrder", params.sortOrder);

  const query = new URLSearchParams(filters);
  query.set("page", params.page ?? "1");
  query.set("limit", "20");

  const [result, user] = await Promise.all([
    apiFetch<PaginatedResult<NewsletterSubscriber>>(`/newsletter/subscribers?${query.toString()}`),
    getCurrentUser(),
  ]);
  // Deleting a subscriber needs its own permission; don't offer a button that can only fail.
  const canDelete = user ? hasPermission(user.permissions, "newsletter:delete") : false;

  // Export honours the current search/status filters but not pagination.
  const exportHref = `/newsletter/subscribers/export${filters.toString() ? `?${filters.toString()}` : ""}`;

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Subscribers</h2>
          <p className="text-muted-foreground text-sm">{result.meta.total} subscribers</p>
        </div>
        {/* A plain link, not a server action: the browser needs a file download. */}
        <a href={exportHref} download className={buttonVariants({ variant: "outline" })}>
          <Download className="size-4" />
          Export CSV
        </a>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput placeholder="Search by email..." />
        <StatusFilter />
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <SortableHeader field="email" label="Email" />
              </TableHead>
              <TableHead>Status</TableHead>
              <TableHead>
                <SortableHeader field="createdAt" label="Subscribed" />
              </TableHead>
              <TableHead className="w-16" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground py-8 text-center">
                  No subscribers found.
                </TableCell>
              </TableRow>
            )}
            {result.items.map((subscriber) => (
              <TableRow key={subscriber.id}>
                <TableCell className="font-medium">{subscriber.email}</TableCell>
                <TableCell>
                  <Badge variant={SUBSCRIBER_STATE_VARIANT[subscriberState(subscriber)]}>
                    {SUBSCRIBER_STATE_LABELS[subscriberState(subscriber)]}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {new Date(subscriber.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  {canDelete && <SubscriberRowActions subscriber={subscriber} />}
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
