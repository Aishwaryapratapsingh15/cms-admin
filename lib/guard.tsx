import "server-only";

import { redirect } from "next/navigation";
import { getCurrentUser } from "./session";
import { hasPermission } from "./nav";

// Builds a section layout that only renders for users holding `permission`;
// anyone else is sent back to "/", which routes them to their own workspace.
//
// This lives in per-section layouts on purpose: the shared (admin) layout does
// not re-render on client navigation, so a check there would go stale. Entering
// a section mounts its layout fresh, and a typed-in URL renders every layout.
// It is a UX guard — the API still enforces the permission on every call.
export function requirePermission(permission: string) {
  return async function PermissionGuardLayout({ children }: { children: React.ReactNode }) {
    const user = await getCurrentUser();
    if (!user) redirect("/login");
    if (!hasPermission(user.permissions, permission)) redirect("/");
    return <>{children}</>;
  };
}
