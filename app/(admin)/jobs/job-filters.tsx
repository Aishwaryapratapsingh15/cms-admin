"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DEPARTMENT_LABELS, JOB_STATUS_LABELS, optionsOf } from "@/lib/jobs";

function useFilterParam(key: string) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const value = searchParams.get(key) ?? "ALL";

  function setValue(next: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (!next || next === "ALL") {
      params.delete(key);
    } else {
      params.set(key, next);
    }
    params.delete("page");
    router.replace(`${pathname}?${params.toString()}`);
  }

  return [value, setValue] as const;
}

export function JobFilters() {
  const [status, setStatus] = useFilterParam("status");
  const [department, setDepartment] = useFilterParam("department");

  return (
    <>
      <Select
        items={{ ALL: "All statuses", ...JOB_STATUS_LABELS }}
        value={status}
        onValueChange={setStatus}
      >
        <SelectTrigger className="w-40">
          <SelectValue placeholder="All statuses" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All statuses</SelectItem>
          {optionsOf(JOB_STATUS_LABELS).map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        items={{ ALL: "All departments", ...DEPARTMENT_LABELS }}
        value={department}
        onValueChange={setDepartment}
      >
        <SelectTrigger className="w-48">
          <SelectValue placeholder="All departments" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All departments</SelectItem>
          {optionsOf(DEPARTMENT_LABELS).map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
