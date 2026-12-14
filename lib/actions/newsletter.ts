"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { Campaign, NewsletterTemplate } from "@/lib/types";

export interface ActionState {
  error?: string;
  success?: boolean;
}

export async function deleteSubscriberAction(subscriberId: string): Promise<ActionState> {
  try {
    await apiFetch(`/newsletter/subscribers/${subscriberId}`, {
      method: "DELETE",
    });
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

function parseJsonField<T>(formData: FormData, key: string, fallback: T): T {
  try {
    const raw = String(formData.get(key) ?? "");
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function campaignPayload(formData: FormData) {
  const designer = formData.get("mode") === "designer";
  return {
    subject: String(formData.get("subject") ?? "").trim(),
    // Always sent (empty string clears it) so an edit can remove a preheader.
    preheader: String(formData.get("preheader") ?? "").trim(),
    ...(designer
      ? {
          // Content is left untouched in designer mode, so flipping back to the
          // simple editor later still finds the old text.
          blocks: parseJsonField<unknown[]>(formData, "blocks", []),
          settings: parseJsonField<Record<string, unknown>>(formData, "settings", {}),
          // templateId is deliberately not sent: the template picker is hidden in
          // designer mode, so sending "" would silently drop a template the user
          // may still want when they switch back to the simple editor.
        }
      : {
          content: String(formData.get("content") ?? ""),
          // null switches a previously designed campaign back to markdown.
          blocks: null,
          // "" = no template (also clears one on edit).
          templateId: String(formData.get("templateId") ?? ""),
        }),
  };
}

export interface PreviewInput {
  subject?: string;
  preheader?: string;
  content?: string;
  blocks?: unknown[];
  settings?: unknown;
  templateId?: string;
}

// Renders unsaved work on the server (so the preview is exactly the sent email)
// and reports the API's validation message instead of throwing, because a
// half-filled field is normal while someone is still designing.
export async function previewCampaignAction(
  input: PreviewInput,
): Promise<{ html?: string; error?: string }> {
  try {
    const result = await apiFetch<{ html: string }>("/newsletter/campaigns/preview", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return { html: result.html };
  } catch (err) {
    if (err instanceof ApiError) return { error: err.detail };
    throw err;
  }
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
  return campaignCommand(campaignId, "/schedule", {
    scheduledAt: scheduledAtIso,
  });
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

// Every field is always sent: an empty string clears an optional value, so an
// edit can remove an image or the footer.
function templatePayload(formData: FormData) {
  const text = (key: string) => String(formData.get(key) ?? "").trim();
  return {
    name: text("name"),
    description: text("description"),
    headerImageUrl: text("headerImageUrl"),
    headerImageAlt: text("headerImageAlt"),
    headerLinkUrl: text("headerLinkUrl"),
    accentColor: text("accentColor") || "#18181b",
    contentStarter: String(formData.get("contentStarter") ?? ""),
    footerImageUrl: text("footerImageUrl"),
    footerText: text("footerText"),
    // null removes a designer layout the template had.
    ...(formData.get("useBlocks") === "on"
      ? {
          blocks: parseJsonField<unknown[]>(formData, "blocks", []),
          settings: parseJsonField<Record<string, unknown>>(formData, "settings", {}),
        }
      : { blocks: null }),
  };
}

export async function createTemplateAction(
  _prev: CampaignActionState,
  formData: FormData,
): Promise<CampaignActionState> {
  let template: NewsletterTemplate;
  try {
    template = await apiFetch<NewsletterTemplate>("/newsletter/templates", {
      method: "POST",
      body: JSON.stringify(templatePayload(formData)),
    });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.detail };
    throw err;
  }

  revalidatePath("/newsletter/templates");
  redirect(`/newsletter/templates/${template.id}`);
}

export async function updateTemplateAction(
  templateId: string,
  _prev: CampaignActionState,
  formData: FormData,
): Promise<CampaignActionState> {
  try {
    await apiFetch(`/newsletter/templates/${templateId}`, {
      method: "PATCH",
      body: JSON.stringify(templatePayload(formData)),
    });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.detail };
    throw err;
  }

  revalidatePath("/newsletter/templates");
  revalidatePath(`/newsletter/templates/${templateId}`);
  return { success: true, message: "Template saved" };
}

export async function deleteTemplateAction(templateId: string): Promise<ActionState> {
  try {
    await apiFetch(`/newsletter/templates/${templateId}`, { method: "DELETE" });
  } catch (err) {
    if (err instanceof ApiError) return { error: err.detail };
    throw err;
  }

  revalidatePath("/newsletter/templates");
  return { success: true };
}
