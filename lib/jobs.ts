import type {
  JobDepartment,
  JobEmploymentType,
  JobStatus,
  JobWorkMode,
} from "./types";

// Label tables double as the option lists for the form and filters. The keys
// are the backend's fixed enum values, so a value can't drift out of sync.
export const DEPARTMENT_LABELS: Record<JobDepartment, string> = {
  AI_ML: "AI/ML",
  DEVOPS: "DevOps",
  UI_UX_DESIGN: "UI/UX Design",
  MARKETING: "Marketing",
  OPERATIONS: "Operations",
  IT_SOFTWARE_DEVELOPMENT: "IT – Software Development",
  QA_TESTING: "Quality Assurance (QA & Testing)",
  SOFTWARE_DEVELOPMENT_OTHERS: "Software Development & others",
  HUMAN_RESOURCE: "Human Resource",
};

export const WORK_MODE_LABELS: Record<JobWorkMode, string> = {
  ONSITE: "Onsite",
  HYBRID: "Hybrid",
  REMOTE: "Remote",
};

export const EMPLOYMENT_TYPE_LABELS: Record<JobEmploymentType, string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
};

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CLOSED: "Closed",
};

export function optionsOf<T extends string>(labels: Record<T, string>) {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

// "Fresher" for 0 with no cap, "3-5 years", or "3+ years" when open-ended.
export function formatExperience(min: number, max: number | null): string {
  if (max === null) return min === 0 ? "Any experience" : `${min}+ years`;
  if (min === max) return min === 0 ? "Fresher" : `${min} ${min === 1 ? "year" : "years"}`;
  return `${min}-${max} years`;
}
