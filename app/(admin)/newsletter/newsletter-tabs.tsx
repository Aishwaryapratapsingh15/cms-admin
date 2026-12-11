"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  {
    label: "Campaigns",
    href: "/newsletter",
    match: (p: string) =>
      !p.startsWith("/newsletter/subscribers") && !p.startsWith("/newsletter/templates"),
  },
  {
    label: "Templates",
    href: "/newsletter/templates",
    match: (p: string) => p.startsWith("/newsletter/templates"),
  },
  {
    label: "Subscribers",
    href: "/newsletter/subscribers",
    match: (p: string) => p.startsWith("/newsletter/subscribers"),
  },
];

export function NewsletterTabs() {
  const pathname = usePathname();

  return (
    <nav className="mt-3 flex gap-1 border-b" aria-label="Newsletter sections">
      {TABS.map((tab) => {
        const active = tab.match(pathname);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
              active
                ? "border-primary text-foreground"
                : "text-muted-foreground hover:text-foreground border-transparent"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
