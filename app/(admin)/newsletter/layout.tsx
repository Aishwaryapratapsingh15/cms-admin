import { requirePermission } from "@/lib/guard";
import { NewsletterTabs } from "./newsletter-tabs";

const NewsletterGuard = requirePermission("newsletter:read");

export default async function NewsletterLayout({ children }: { children: React.ReactNode }) {
  return (
    <NewsletterGuard>
      <div className="grid gap-6">
        <div>
          <h1 className="text-2xl font-semibold">Newsletter</h1>
          <NewsletterTabs />
        </div>
        {children}
      </div>
    </NewsletterGuard>
  );
}
