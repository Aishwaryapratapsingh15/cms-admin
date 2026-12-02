import Link from "next/link";
import { Plus } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { getCurrentUser } from "@/lib/session";
import { hasPermission } from "@/lib/nav";
import {
  DEPARTMENT_LABELS,
  EMPLOYMENT_TYPE_LABELS,
  formatExperience,
  WORK_MODE_LABELS,
} from "@/lib/jobs";
import type { Job, JobStatus, PaginatedResult } from "@/lib/types";
import { SearchInput } from "@/components/search-input";
import { PaginationControls } from "@/components/pagination-controls";
import { SortableHeader } from "@/components/sortable-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { JobFilters } from "./job-filters";
import { JobRowActions } from "./job-row-actions";

const STATUS_VARIANT: Record<JobStatus, "outline" | "secondary" | "default" | "destructive"> = {
  DRAFT: "secondary",
  PUBLISHED: "default",
  CLOSED: "outline",
};

interface PageProps {
  searchParams: Promise<{
    page?: string;
    search?: string;
    sortBy?: string;
    sortOrder?: string;
    status?: string;
    department?: string;
  }>;
}

export default async function JobsPage({ searchParams }: PageProps) {
  const params = await searchParams;

  const query = new URLSearchParams();
  query.set("page", params.page ?? "1");
  query.set("limit", "10");
  if (params.search) query.set("search", params.search);
  if (params.sortBy) query.set("sortBy", params.sortBy);
  if (params.sortOrder) query.set("sortOrder", params.sortOrder);
  if (params.status) query.set("status", params.status);
  if (params.department) query.set("department", params.department);

  const [result, currentUser] = await Promise.all([
    apiFetch<PaginatedResult<Job>>(`/jobs?${query.toString()}`),
    getCurrentUser(),
  ]);
  const permissions = currentUser?.permissions ?? [];
  const canCreate = hasPermission(permissions, "jobs:create");
  const canEdit = hasPermission(permissions, "jobs:update");
  const canDelete = hasPermission(permissions, "jobs:delete");

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Jobs</h1>
          <p className="text-muted-foreground text-sm">{result.meta.total} total</p>
        </div>
        {canCreate && (
          <Button nativeButton={false} render={<Link href="/jobs/new" />}>
            <Plus className="size-4" />
            New job
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput placeholder="Search jobs..." />
        <JobFilters />
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <SortableHeader field="title" label="Title" />
              </TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Experience</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>
                <SortableHeader field="closingDate" label="Closes" />
              </TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-muted-foreground py-8 text-center">
                  No jobs found.
                </TableCell>
              </TableRow>
            )}
            {result.items.map((job) => (
              <TableRow key={job.id}>
                <TableCell className="max-w-xs font-medium">
                  <Link href={`/jobs/${job.id}`} className="block truncate hover:underline">
                    {job.title}
                  </Link>
                  <div className="text-muted-foreground text-xs font-normal">
                    {EMPLOYMENT_TYPE_LABELS[job.employmentType]} · {WORK_MODE_LABELS[job.workMode]}
                    {job.openings > 1 && ` · ${job.openings} openings`}
                  </div>
                </TableCell>
                <TableCell>{DEPARTMENT_LABELS[job.department]}</TableCell>
                <TableCell className="text-muted-foreground">{job.location}</TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {formatExperience(job.experienceMin, job.experienceMax)}
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS_VARIANT[job.status]}>{job.status}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {/* Stored as end-of-day UTC, so show the UTC date to keep the
                      day the user picked regardless of their timezone. */}
                  {job.closingDate
                    ? new Date(job.closingDate).toLocaleDateString(undefined, { timeZone: "UTC" })
                    : "—"}
                </TableCell>
                <TableCell>
                  <JobRowActions job={job} canEdit={canEdit} canDelete={canDelete} />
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
