import { cookies } from "next/headers";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { WORKSPACE_COOKIE } from "@/lib/constants";
import { isWorkspace } from "@/lib/nav";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  // The panel last signed in to on this browser, so people don't have to
  // re-pick it every time. Falls back to Content, the original behaviour.
  const remembered = (await cookies()).get(WORKSPACE_COOKIE)?.value;
  const defaultWorkspace = isWorkspace(remembered) ? remembered : "content";

  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">EICE CMS Admin</CardTitle>
          <CardDescription>Choose where you&apos;re signing in, then enter your details.</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm defaultWorkspace={defaultWorkspace} />
        </CardContent>
      </Card>
    </div>
  );
}
