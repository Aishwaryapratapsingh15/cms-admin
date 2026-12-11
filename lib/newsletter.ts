import type { CampaignStatus, DeliveryStatus } from "./types";

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, string> = {
  DRAFT: "Draft",
  SCHEDULED: "Scheduled",
  SENDING: "Sending",
  SENT: "Sent",
  CANCELLED: "Cancelled",
};

export const CAMPAIGN_STATUS_VARIANT: Record<
  CampaignStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  DRAFT: "secondary",
  SCHEDULED: "outline",
  SENDING: "default",
  SENT: "default",
  CANCELLED: "destructive",
};

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  PENDING: "Pending",
  SENDING: "Sending",
  SENT: "Sent",
  FAILED: "Failed",
  SKIPPED: "Skipped",
};

export const DELIVERY_STATUS_VARIANT: Record<
  DeliveryStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  PENDING: "outline",
  SENDING: "outline",
  SENT: "default",
  FAILED: "destructive",
  SKIPPED: "secondary",
};
