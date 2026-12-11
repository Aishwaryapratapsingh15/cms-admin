import { ApiError } from "@/lib/api-client";
import { fetchAll } from "@/lib/fetch-all";
import { subscriberState } from "@/lib/newsletter-subscribers";
import type { NewsletterSubscriber } from "@/lib/types";

// A cell starting with = + - @ is run as a formula by spreadsheet apps, so
// neutralise it; quote everything so commas/quotes in a value can't shift columns.
function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const filters = new URLSearchParams();
  for (const key of ["search", "status"]) {
    const value = searchParams.get(key);
    if (value) filters.set(key, value);
  }
  filters.set("sortBy", "createdAt");
  filters.set("sortOrder", "desc");

  let subscribers: NewsletterSubscriber[];
  try {
    subscribers = await fetchAll<NewsletterSubscriber>(
      `/newsletter/subscribers?${filters.toString()}`,
    );
  } catch (err) {
    if (err instanceof ApiError) {
      return new Response(err.detail, { status: err.status });
    }
    throw err;
  }

  const rows = [
    ["email", "status", "subscribed_at", "confirmed_at", "unsubscribed_at"],
    ...subscribers.map((s) => [
      s.email,
      subscriberState(s),
      s.createdAt,
      s.confirmedAt ?? "",
      s.unsubscribedAt ?? "",
    ]),
  ];
  const body = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="newsletter-subscribers.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
