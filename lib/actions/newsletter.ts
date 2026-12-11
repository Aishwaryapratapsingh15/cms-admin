"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { Campaign } from "@/lib/types";

export interface ActionState {
  error?: string;
  success?: boolean;
}

export async function deleteSubscriberAction(subscriberId: string): Promise<ActionState> {
  try {
    await apiFetch(`/newsletter/subscribers/${subscriberId}`, { method: "DELETE" });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.detail };
    throw err;
  }

  revalidatePath("/newsletter/subscribers");
  return { success: true };
}

export interface CampaignActionState extends ActionState {
  message?: string;
}

function campaignPayload(formData: FormData) {
  return {
    subject: String(formData.get("subject") ?? "").trim(),
    // Always sent (empty string clears it) so an edit can remove a preheader.
    preheader: String(formData.get("preheader") ?? "").trim(),
    content: String(formData.get("content") ?? ""),
  };
}

export async function createCampaignAction(
  _prev: CampaignActionState,
  formData: FormData,
): Promise<CampaignActionState> {
  let campaign: Campaign;
  try {
    campaign = await apiFetch<Campaign>("/newsletter/campaigns", {
      method: "POST",
      body: JSON.stringify(campaignPayload(formData)),
    });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.detail };
    throw err;
  }

  revalidatePath("/newsletter");
  redirect(`/newsletter/campaigns/${campaign.id}`);
}

export async function updateCampaignAction(
  campaignId: string,
  _prev: CampaignActionState,
  formData: FormData,
): Promise<CampaignActionState> {
  try {
    await apiFetch(`/newsletter/campaigns/${campaignId}`, {
      method: "PATCH",
      body: JSON.stringify(campaignPayload(formData)),
    });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.detail };
    throw err;
  }

  revalidatePath("/newsletter");
  revalidatePath(`/newsletter/campaigns/${campaignId}`);
  return { success: true, message: "Campaign saved" };
}

// Shared shape for the one-click actions below: call, surface the API's error,
// refresh the list and detail pages.
async function campaignCommand(
  campaignId: string,
  path: string,
  body?: unknown,
): Promise<ActionState> {
  try {
    await apiFetch(`/newsletter/campaigns/${campaignId}${path}`, {
      method: "POST",
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.detail };
    throw err;
  }

  revalidatePath("/newsletter");
  revalidatePath(`/newsletter/campaigns/${campaignId}`);
  return { success: true };
}

export async function sendTestAction(campaignId: string, email: string): Promise<ActionState> {
  return campaignCommand(campaignId, "/test", { email });
}

export async function sendCampaignAction(campaignId: string): Promise<ActionState> {
  return campaignCommand(campaignId, "/send");
}

export async function scheduleCampaignAction(
  campaignId: string,
  scheduledAtIso: string,
): Promise<ActionState> {
  return campaignCommand(campaignId, "/schedule", { scheduledAt: scheduledAtIso });
}

export async function cancelCampaignAction(campaignId: string): Promise<ActionState> {
  return campaignCommand(campaignId, "/cancel");
}

export async function deleteCampaignAction(campaignId: string): Promise<ActionState> {
  try {
    await apiFetch(`/newsletter/campaigns/${campaignId}`, { method: "DELETE" });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.detail };
    throw err;
  }

  revalidatePath("/newsletter");
  redirect("/newsletter");
}
