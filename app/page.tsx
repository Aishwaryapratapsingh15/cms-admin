import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WORKSPACE_COOKIE } from "@/lib/constants";
import { logoutAction } from "@/lib/actions/auth";
import { availableWorkspaces, homeFor, isWorkspace } from "@/lib/nav";
import { getCurrentUser } from "@/lib/session";

// Everything lands here and is routed by what the user may access. Each account
// belongs to one panel (content or jobs), so that is where they go. If an
// account was ever given both, the panel they last signed in to wins.
export default async function RootPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const available = availableWorkspaces(user.permissions);

  if (available.length === 0) {
    return (
      <main className="flex min-h-svh items-center justify-center p-6">
        <div className="grid max-w-sm gap-4 text-center">
          <h1 className="text-xl font-semibold">No access yet</h1>
          <p className="text-muted-foreground text-sm">
            Your account ({user.role.name}) isn&apos;t allowed to use any part of the CMS. Ask an
            administrator to update your role.
          </p>
          <form action={logoutAction}>
            <Button type="submit" variant="outline">
              <LogOut className="size-4" />
              Log out
            </Button>
          </form>
        </div>
      </main>
    );
  }

  if (available.length === 1) {
    redirect(homeFor(available[0], user.permissions));
  }

  const remembered = (await cookies()).get(WORKSPACE_COOKIE)?.value;
  if (isWorkspace(remembered) && available.includes(remembered)) {
    redirect(homeFor(remembered, user.permissions));
  }

  redirect(homeFor(available[0], user.permissions));
}
