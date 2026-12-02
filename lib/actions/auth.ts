"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  API_URL,
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE_MAX_AGE_SECONDS,
  WORKSPACE_COOKIE,
  WORKSPACE_COOKIE_MAX_AGE_SECONDS,
} from "@/lib/constants";
import { decodeAccessToken } from "@/lib/jwt";
import {
  hasPermission,
  homeFor,
  isWorkspace,
  WORKSPACE_ACCESS_PERMISSION,
  WORKSPACE_LABELS,
} from "@/lib/nav";
import type { ApiEnvelope, AuthTokens } from "@/lib/types";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export interface LoginState {
  error?: string;
}

// Ends a session the backend has just issued (or the user is leaving). Best
// effort: a failure here must never block the caller.
async function revokeSession(accessToken: string, refreshToken: string) {
  try {
    await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    });
  } catch {
    // ignored — see above
  }
}

export async function loginAction(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  // Which panel the user picked on the login page. It only decides where they
  // land and which access is required — the backend enforces permissions on
  // every request regardless.
  const picked = String(formData.get("workspace") ?? "");
  const workspace = isWorkspace(picked) ? picked : "content";

  let res: Response;
  try {
    res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });
  } catch {
    return { error: "Could not reach the server. Is the backend running?" };
  }

  const body = (await res.json().catch(() => null)) as ApiEnvelope<AuthTokens> | null;

  if (!res.ok || !body || !body.success) {
    return { error: body?.message ?? "Login failed." };
  }

  const { accessToken, refreshToken, user } = body.data;
  const permissions = user.permissions ?? [];

  // Credentials were right but this account doesn't belong to the chosen
  // panel (e.g. HR picking Content, or a blog editor picking Jobs). Don't sign
  // them in, and revoke the refresh token the backend just created. This is
  // only reached after a correct password, so it can't be used to probe which
  // accounts exist.
  if (!hasPermission(permissions, WORKSPACE_ACCESS_PERMISSION[workspace])) {
    await revokeSession(accessToken, refreshToken);
    const { label } = WORKSPACE_LABELS[workspace];
    const other = WORKSPACE_LABELS[workspace === "content" ? "jobs" : "content"].label;
    return {
      error: `This account doesn't have access to ${label}. If it belongs to ${other}, switch to ${other} above and try again.`,
    };
  }

  const payload = decodeAccessToken(accessToken);
  const accessMaxAge = payload?.exp
    ? Math.max(1, payload.exp - Math.floor(Date.now() / 1000))
    : 900;

  const cookieStore = await cookies();
  cookieStore.set(ACCESS_TOKEN_COOKIE, accessToken, {
    ...cookieOptions,
    maxAge: accessMaxAge,
  });
  cookieStore.set(REFRESH_TOKEN_COOKIE, refreshToken, {
    ...cookieOptions,
    maxAge: REFRESH_TOKEN_COOKIE_MAX_AGE_SECONDS,
  });

  // Remembered so the login page defaults to this panel next time.
  cookieStore.set(WORKSPACE_COOKIE, workspace, {
    ...cookieOptions,
    maxAge: WORKSPACE_COOKIE_MAX_AGE_SECONDS,
  });

  redirect(homeFor(workspace, permissions));
}

export async function logoutAction() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;

  if (accessToken && refreshToken) {
    await revokeSession(accessToken, refreshToken);
  }

  cookieStore.delete(ACCESS_TOKEN_COOKIE);
  cookieStore.delete(REFRESH_TOKEN_COOKIE);
  redirect("/login");
}
