import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Newspaper,
  FolderTree,
  Tags,
  Image as ImageIcon,
  Users,
  ShieldCheck,
  Briefcase,
  Mail,
} from "lucide-react";

// The admin is split into two panels. "content" is everything blog-related,
// "jobs" is the careers panel. "shared" items (user management, audit log) show
// up in whichever panel the user is in, but only if they hold the permission.
export type Workspace = "content" | "jobs";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  // The backend permission that unlocks this page. This is the same string the
  // API enforces, so what a user sees here matches what they can actually do.
  permission: string;
  workspace: Workspace | "shared";
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, permission: "dashboard:read", workspace: "content" },
  { label: "Blogs", href: "/blogs", icon: Newspaper, permission: "blogs:read", workspace: "content" },
  { label: "Categories", href: "/categories", icon: FolderTree, permission: "categories:read", workspace: "content" },
  { label: "Tags", href: "/tags", icon: Tags, permission: "tags:read", workspace: "content" },
  { label: "Media", href: "/media", icon: ImageIcon, permission: "media:read", workspace: "content" },
  { label: "Newsletter", href: "/newsletter", icon: Mail, permission: "newsletter:read", workspace: "content" },
  { label: "Jobs", href: "/jobs", icon: Briefcase, permission: "jobs:read", workspace: "jobs" },
  { label: "Users", href: "/users", icon: Users, permission: "users:read", workspace: "shared" },
  { label: "Audit Log", href: "/audit", icon: ShieldCheck, permission: "audit:read", workspace: "shared" },
];

// Holding this permission is what makes a workspace available to a user.
export const WORKSPACE_ACCESS_PERMISSION: Record<Workspace, string> = {
  content: "blogs:read",
  jobs: "jobs:read",
};

export const WORKSPACE_LABELS: Record<Workspace, { label: string; description: string }> = {
  content: { label: "Content", description: "Blogs, categories, tags and media" },
  jobs: { label: "Jobs", description: "Job postings for the careers page" },
};

const WORKSPACE_ORDER: Workspace[] = ["content", "jobs"];

export function hasPermission(permissions: string[], permission: string): boolean {
  return permissions.includes(permission);
}

export function availableWorkspaces(permissions: string[]): Workspace[] {
  return WORKSPACE_ORDER.filter((ws) =>
    hasPermission(permissions, WORKSPACE_ACCESS_PERMISSION[ws]),
  );
}

export function isWorkspace(value: string | undefined): value is Workspace {
  return value === "content" || value === "jobs";
}

// The first page of a workspace this user may open. Derived from permissions
// (not hard-coded to /dashboard) so a role without dashboard access still
// lands somewhere it is allowed to be, rather than bouncing in a redirect loop.
export function homeFor(workspace: Workspace, permissions: string[]): string {
  const first = NAV_ITEMS.find(
    (item) => item.workspace === workspace && hasPermission(permissions, item.permission),
  );
  return first?.href ?? "/";
}

function itemForPath(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
}

// Which panel the user is in right now. A page that belongs to one panel wins
// (so /blogs is always "content" even if the user last chose "jobs"); shared
// pages like /users fall back to the remembered choice.
export function activeWorkspace(
  pathname: string,
  available: Workspace[],
  preferred: Workspace | undefined,
): Workspace | undefined {
  const item = itemForPath(pathname);
  if (item && item.workspace !== "shared" && available.includes(item.workspace)) {
    return item.workspace;
  }
  if (preferred && available.includes(preferred)) return preferred;
  return available[0];
}

export function navItemsFor(permissions: string[], workspace: Workspace | undefined): NavItem[] {
  return NAV_ITEMS.filter(
    (item) =>
      hasPermission(permissions, item.permission) &&
      (item.workspace === "shared" || item.workspace === workspace),
  );
}
