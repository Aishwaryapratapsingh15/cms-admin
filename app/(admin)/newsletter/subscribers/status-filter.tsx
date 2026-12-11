"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STATUSES = [
  { value: "active", label: "Subscribed" },
  { value: "pending", label: "Awaiting confirmation" },
  { value: "unsubscribed", label: "Unsubscribed" },
  { value: "suppressed", label: "Bounced / complained" },
];

export function StatusFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setStatus(value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "ALL") {
      params.delete("status");
    } else {
      params.set("status", value);
    }
    params.delete("page");
    router.replace(`${pathname}?${params.toString()}`);
  }

  return (
    <Select value={searchParams.get("status") ?? "ALL"} onValueChange={setStatus}>
      <SelectTrigger className="w-44">
        <SelectValue placeholder="All subscribers" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="ALL">All subscribers</SelectItem>
        {STATUSES.map((status) => (
          <SelectItem key={status.value} value={status.value}>
            {status.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
