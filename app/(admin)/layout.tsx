import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { WORKSPACE_COOKIE } from "@/lib/constants";
import { availableWorkspaces, isWorkspace } from "@/lib/nav";
import { getCurrentUser } from "@/lib/session";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { UnsavedChangesProvider } from "./unsaved-changes-context";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const available = availableWorkspaces(user.permissions);
  const remembered = (await cookies()).get(WORKSPACE_COOKIE)?.value;
  const preferred = isWorkspace(remembered) ? remembered : undefined;

  return (
    <UnsavedChangesProvider>
      <div className="flex min-h-svh">
        <Sidebar permissions={user.permissions} available={available} preferred={preferred} />
        <div className="flex flex-1 flex-col">
          <Topbar user={user} />
          <main className="flex-1 overflow-y-auto p-6">{children}</main>
        </div>
      </div>
    </UnsavedChangesProvider>
  );
}
