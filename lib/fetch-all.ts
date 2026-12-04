import "server-only";

import { apiFetch } from "./api-client";
import type { PaginatedResult } from "./types";

const PAGE_SIZE = 100; // backend's maximum `limit`

// The API caps `limit` at 100. Pickers that need every row (blog tags and
// categories) must page through, otherwise anything past the first page is
// silently missing and looks like it doesn't exist.
export async function fetchAll<T>(path: string): Promise<T[]> {
  const sep = path.includes("?") ? "&" : "?";
  const url = (page: number) => `${path}${sep}limit=${PAGE_SIZE}&page=${page}`;

  const first = await apiFetch<PaginatedResult<T>>(url(1));
  if (first.meta.totalPages <= 1) return first.items;

  const rest = await Promise.all(
    Array.from({ length: first.meta.totalPages - 1 }, (_, i) =>
      apiFetch<PaginatedResult<T>>(url(i + 2)),
    ),
  );
  return [first.items, ...rest.map((r) => r.items)].flat();
}
