import type { EmailBlock, LayoutSettings } from "./newsletter-blocks";

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: string[];
}

export interface PaginatedResult<T> {
  items: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface Role {
  id: string;
  name: string;
}

export interface User {
  id: string;
  roleId: string;
  fullName: string;
  email: string;
  designation: string | null;
  shortBio: string | null;
  linkedin: string | null;
  twitter: string | null;
  avatarMediaId: string | null;
  avatarMedia: {
    id: string;
    s3Key: string;
    altText: string | null;
    width: number | null;
    height: number | null;
    url: string;
  } | null;
  isActive: boolean;
  lastLogin: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  role: Role;
  // Only present on the /users list response — the earliest-created ADMIN,
  // who cms-backend refuses to let anyone delete.
  isFirstAdmin?: boolean;
}

// What GET /auth/me returns: the user plus the permission names their role
// grants. A UI hint only — the backend re-checks every request.
export type CurrentUser = User & { permissions: string[] };

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: Omit<User, "role"> & { role: string; permissions: string[] };
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  heading: string | null;
  description: string | null;
  color: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
}

// Lightweight category/tag shape used by the duplicate-name hint and merge picker.
export interface NameOption {
  id: string;
  name: string;
  slug: string;
}

export type BlogStatus = "DRAFT" | "PUBLISHED" | "SCHEDULED" | "ARCHIVED";

export interface Blog {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  status: BlogStatus;
  isFeatured: boolean;
  allowComments: boolean;
  // Email subscribers once published; subscribersNotifiedAt is set after it went out.
  notifySubscribers: boolean;
  subscribersNotifiedAt: string | null;
  views: number;
  readingTime: number | null;
  publishedAt: string | null;
  scheduledAt: string | null;
  archivedAt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  canonicalUrl: string | null;
  ctaHeading: string | null;
  ctaDescription: string | null;
  ctaPrimaryText: string | null;
  ctaPrimaryUrl: string | null;
  ctaSecondaryText: string | null;
  ctaSecondaryUrl: string | null;
  featuredMediaId: string | null;
  featuredMedia: {
    id: string;
    s3Key: string;
    altText: string | null;
    width: number | null;
    height: number | null;
    url: string;
  } | null;
  authorId: string;
  author: { id: string; fullName: string; email: string; avatarMediaId: string | null };
  createdAt: string;
  updatedAt: string;
  categories: Category[];
  tags: Tag[];
  faqs: BlogFaq[];
}

export interface BlogFaq {
  id: string;
  question: string;
  answer: string;
  position: number;
}

export interface BlogVersion {
  id: string;
  blogId: string;
  title: string;
  excerpt: string | null;
  content: string;
  editedById: string;
  editedBy: { id: string; fullName: string; email: string };
  createdAt: string;
}

export interface Media {
  id: string;
  originalName: string;
  storedName: string;
  s3Key: string;
  mimeType: string;
  fileSize: number;
  width: number | null;
  height: number | null;
  altText: string | null;
  caption: string | null;
  uploadedById: string;
  uploadedBy: { id: string; fullName: string; email: string };
  url: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalUsers: number;
  totalBlogs: number;
  totalCategories: number;
  totalViews: number;
  blogsByStatus: Record<BlogStatus, number>;
}

export interface AuditLog {
  id: string;
  userId: string | null;
  user: { id: string; fullName: string; email: string } | null;
  action: string;
  entity: string;
  entityId: string | null;
  ipAddress: string | null;
  createdAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  unsubscribedAt: string | null;
  // Null until the owner clicks the confirmation link (double opt-in).
  confirmedAt: string | null;
  // Set by the bounce/complaint webhook; such an address is never mailed.
  suppressedAt: string | null;
  suppressionReason: "BOUNCE" | "COMPLAINT" | null;
  createdAt: string;
}

export type CampaignStatus = "DRAFT" | "SCHEDULED" | "SENDING" | "SENT" | "CANCELLED";
export type DeliveryStatus = "PENDING" | "SENDING" | "SENT" | "FAILED" | "SKIPPED";

// opened/clicked stay 0 unless the backend has NEWSLETTER_TRACKING enabled.
export type DeliveryStats = Record<DeliveryStatus, number> & {
  total: number;
  opened: number;
  clicked: number;
};

export interface Campaign {
  id: string;
  subject: string;
  preheader: string | null;
  // Not returned by the list endpoint, only by the detail one.
  content?: string;
  status: CampaignStatus;
  scheduledAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: { id: string; fullName: string } | null;
  templateId: string | null;
  template: { id: string; name: string } | null;
  // Designer layout; null/absent = the simple rich-text editor.
  // (Not returned by the list endpoint.)
  blocks?: EmailBlock[] | null;
  settings?: LayoutSettings | null;
  stats: DeliveryStats;
}

export interface NewsletterTemplate {
  id: string;
  name: string;
  description: string | null;
  headerImageUrl: string | null;
  headerImageAlt: string | null;
  headerLinkUrl: string | null;
  accentColor: string;
  // Markdown pre-filled into the editor when a campaign picks this template.
  contentStarter: string | null;
  footerImageUrl: string | null;
  footerText: string | null;
  blocks: EmailBlock[] | null;
  settings: LayoutSettings | null;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignDelivery {
  id: string;
  email: string;
  status: DeliveryStatus;
  attempts: number;
  error: string | null;
  sentAt: string | null;
  openedAt: string | null;
  openCount: number;
  clickedAt: string | null;
  clickCount: number;
}

export type JobStatus = "DRAFT" | "PUBLISHED" | "CLOSED";
export type JobDepartment =
  | "AI_ML"
  | "DEVOPS"
  | "UI_UX_DESIGN"
  | "MARKETING"
  | "OPERATIONS"
  | "IT_SOFTWARE_DEVELOPMENT"
  | "QA_TESTING"
  | "SOFTWARE_DEVELOPMENT_OTHERS"
  | "HUMAN_RESOURCE";
export type JobWorkMode = "ONSITE" | "HYBRID" | "REMOTE";
export type JobEmploymentType = "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP";

export interface Job {
  id: string;
  title: string;
  slug: string;
  department: JobDepartment;
  location: string;
  workMode: JobWorkMode;
  employmentType: JobEmploymentType;
  experienceMin: number;
  experienceMax: number | null;
  openings: number;
  description: string;
  responsibilities: string[];
  requirements: string[];
  goodToHave: string[];
  /** Free text for applicants (where to send the CV, contact number). ** marks bold. */
  note?: string | null;
  skills: string[];
  status: JobStatus;
  publishedAt: string | null;
  closingDate: string | null;
  closedAt: string | null;
  createdById: string;
  createdBy: { id: string; fullName: string; email: string };
  createdAt: string;
  updatedAt: string;
}
