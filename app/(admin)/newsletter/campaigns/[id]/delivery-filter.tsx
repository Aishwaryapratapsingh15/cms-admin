"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DELIVERY_STATUS_LABELS } from "@/lib/newsletter";

export function DeliveryFilter() {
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
        <SelectValue placeholder="All recipients" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="ALL">All recipients</SelectItem>
        {Object.entries(DELIVERY_STATUS_LABELS).map(([value, label]) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
