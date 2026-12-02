import "server-only";

import { cache } from "react";
import { apiFetch } from "./api-client";
import type { CurrentUser } from "./types";

// Wrapped in cache() so the several places that ask for the current user while
// rendering one request (layout, section guard, page) share a single API call.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  try {
    const user = await apiFetch<CurrentUser>("/auth/me");
    // Fail closed if talking to a backend that predates the permissions list.
    return { ...user, permissions: user.permissions ?? [] };
  } catch {
    return null;
  }
});
