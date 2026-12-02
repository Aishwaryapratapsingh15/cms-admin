"use client";

import { useActionState, useState } from "react";
import { Briefcase, Newspaper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { loginAction, type LoginState } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";
import type { Workspace } from "@/lib/nav";

const initialState: LoginState = {};

const OPTIONS: {
  value: Workspace;
  label: string;
  hint: string;
  icon: typeof Newspaper;
}[] = [
  {
    value: "content",
    label: "Content",
    hint: "Blogs, categories, tags and media — for admins, editors and authors.",
    icon: Newspaper,
  },
  {
    value: "jobs",
    label: "Jobs",
    hint: "Job postings for the careers page — for HR.",
    icon: Briefcase,
  },
];

export function LoginForm({ defaultWorkspace }: { defaultWorkspace: Workspace }) {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);
  // Controlled so a failed sign-in (wrong password, wrong panel) keeps the
  // choice — React resets uncontrolled fields after an action settles.
  const [workspace, setWorkspace] = useState<Workspace>(defaultWorkspace);
  const selected = OPTIONS.find((option) => option.value === workspace)!;

  return (
    <form action={formAction} className="grid gap-4">
      <div className="grid gap-2">
        <Label id="workspace-label">Sign in to</Label>
        <input type="hidden" name="workspace" value={workspace} />
        <div
          role="radiogroup"
          aria-labelledby="workspace-label"
          className="bg-muted/60 grid grid-cols-2 gap-1 rounded-lg border p-1"
        >
          {OPTIONS.map((option) => {
            const Icon = option.icon;
            const active = option.value === workspace;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setWorkspace(option.value)}
                className={cn(
                  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-4" />
                {option.label}
              </button>
            );
          })}
        </div>
        <p className="text-muted-foreground text-xs">{selected.hint}</p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@eicetech.com"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">Password</Label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          required
          minLength={8}
        />
      </div>
      {state.error && (
        <p className="text-destructive text-sm" role="alert">
          {state.error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? "Signing in..." : `Sign in to ${selected.label}`}
      </Button>
    </form>
  );
}
