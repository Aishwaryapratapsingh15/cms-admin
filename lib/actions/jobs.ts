"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { Job } from "@/lib/types";

export interface ActionState {
  error?: string;
  success?: boolean;
}

function lines(value: FormDataEntryValue | null): string[] {
  return String(value ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function buildPayload(formData: FormData) {
  const getStr = (key: string) => {
    const v = formData.get(key);
    const s = v === null ? "" : String(v).trim();
    return s || undefined;
  };

  const experienceMax = getStr("experienceMax");
  const openings = getStr("openings");
  const note = getStr("note");

  return {
    title: String(formData.get("title") ?? ""),
    // Blank = leave it alone on edit / auto-generate on create.
    slug: getStr("slug"),
    department: getStr("department"),
    location: String(formData.get("location") ?? ""),
    workMode: getStr("workMode"),
    employmentType: getStr("employmentType"),
    experienceMin: Number(getStr("experienceMin") ?? 0),
    // Always sent explicitly: null means "open-ended" and clears a previously
    // set maximum, whereas omitting the key would silently keep the old one.
    experienceMax: experienceMax === undefined ? null : Number(experienceMax),
    openings: openings === undefined ? undefined : Number(openings),
    description: String(formData.get("description") ?? ""),
    // One item per line; skills may also be comma-separated.
    responsibilities: lines(formData.get("responsibilities")),
    requirements: lines(formData.get("requirements")),
    goodToHave: lines(formData.get("goodToHave")),
    // Only sent when there is something to save or a saved note to clear, so
    // ordinary saves look exactly as before. Blank lines are kept as typed.
    ...(note || formData.get("noteWasSet") ? { note: note ?? null } : {}),
    skills: String(formData.get("skills") ?? "")
      .split(/[\r\n,]+/)
      .map((skill) => skill.trim())
      .filter(Boolean),
    status: getStr("status"),
    // A date-only value (YYYY-MM-DD) — the backend treats it as the end of
    // that day. null clears it.
    closingDate: getStr("closingDate") ?? null,
  };
}

export async function createJobAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let job: Job;
  try {
    job = await apiFetch<Job>("/jobs", {
      method: "POST",
      body: JSON.stringify(buildPayload(formData)),
    });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.detail };
    throw err;
  }

  revalidatePath("/jobs");
  // redirect() throws, so carry a "just created" flag through the URL for the
  // form to toast once on arrival (same approach as blogs).
  redirect(`/jobs/${job.id}?created=1`);
}

export async function updateJobAction(
  jobId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    await apiFetch<Job>(`/jobs/${jobId}`, {
      method: "PATCH",
      body: JSON.stringify(buildPayload(formData)),
    });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.detail };
    throw err;
  }

  revalidatePath("/jobs");
  revalidatePath(`/jobs/${jobId}`);
  return { success: true };
}

export async function deleteJobAction(jobId: string): Promise<ActionState> {
  try {
    await apiFetch(`/jobs/${jobId}`, { method: "DELETE" });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.detail };
    throw err;
  }

  revalidatePath("/jobs");
  return { success: true };
}
