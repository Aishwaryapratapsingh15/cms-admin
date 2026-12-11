"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createJobAction, updateJobAction, type ActionState } from "@/lib/actions/jobs";
import {
  DEPARTMENT_LABELS,
  EMPLOYMENT_TYPE_LABELS,
  JOB_STATUS_LABELS,
  optionsOf,
  WORK_MODE_LABELS,
} from "@/lib/jobs";
import type {
  Job,
  JobDepartment,
  JobEmploymentType,
  JobStatus,
  JobWorkMode,
} from "@/lib/types";
// A UI component only — jobs and blogs still share no data, tables or routes.
import { RichTextEditor } from "../blogs/rich-text-editor";
import { BoldTextarea } from "./bold-textarea";

const initialState: ActionState = {};

// The backend stores the closing date as the end of that day in UTC, so slicing
// the UTC date back out returns exactly the day HR picked.
function toDateInput(value: string | null): string {
  return value ? value.slice(0, 10) : "";
}

export function JobForm({ job }: { job?: Job }) {
  const action = job ? updateJobAction.bind(null, job.id) : createJobAction;
  const [state, formAction, isPending] = useActionState(action, initialState);
  const router = useRouter();
  const searchParams = useSearchParams();

  // Controlled (not defaultValue): React resets uncontrolled fields to their
  // defaults whenever a useActionState action settles, even on error, which
  // would wipe what HR typed after e.g. a slug conflict.
  const [title, setTitle] = useState(job?.title ?? "");
  const [slug, setSlug] = useState(job?.slug ?? "");
  const [department, setDepartment] = useState<JobDepartment | "">(job?.department ?? "");
  const [location, setLocation] = useState(job?.location ?? "");
  const [workMode, setWorkMode] = useState<JobWorkMode | "">(job?.workMode ?? "");
  const [employmentType, setEmploymentType] = useState<JobEmploymentType | "">(
    job?.employmentType ?? "",
  );
  const [experienceMin, setExperienceMin] = useState(String(job?.experienceMin ?? 0));
  const [experienceMax, setExperienceMax] = useState(
    job?.experienceMax === null || job?.experienceMax === undefined
      ? ""
      : String(job.experienceMax),
  );
  const [openings, setOpenings] = useState(String(job?.openings ?? 1));
  const [description, setDescription] = useState(job?.description ?? "");
  const [responsibilities, setResponsibilities] = useState(job?.responsibilities.join("\n") ?? "");
  const [requirements, setRequirements] = useState(job?.requirements.join("\n") ?? "");
  const [goodToHave, setGoodToHave] = useState(job?.goodToHave.join("\n") ?? "");
  const [note, setNote] = useState(job?.note ?? "");
  const [skills, setSkills] = useState(job?.skills.join(", ") ?? "");
  const [status, setStatus] = useState<JobStatus>(job?.status ?? "DRAFT");
  const [closingDate, setClosingDate] = useState(toDateInput(job?.closingDate ?? null));

  useEffect(() => {
    // createJobAction redirects on success, so this is the one-time "just
    // created" toast; the flag is stripped so a refresh doesn't repeat it.
    if (searchParams.get("created")) {
      toast.success("Job saved");
      router.replace(`/jobs/${job?.id}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.success) toast.success("Job saved");
  }, [state]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <form action={formAction} className="grid gap-8">
      <section className="grid gap-4">
        <h2 className="text-lg font-semibold">Basics</h2>

        <div className="grid gap-2">
          <Label htmlFor="title">Job title</Label>
          <Input
            id="title"
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Senior React Developer"
            required
            maxLength={255}
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="slug">Slug</Label>
          <Input
            id="slug"
            name="slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="auto-generated from the title if blank"
            maxLength={280}
          />
          <p className="text-muted-foreground text-xs">
            Used in the job&apos;s web address on the careers page.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="department">Department</Label>
            <Select
              name="department"
              items={DEPARTMENT_LABELS}
              value={department || null}
              onValueChange={(v) => setDepartment((v ?? "") as JobDepartment | "")}
              required
            >
              <SelectTrigger id="department" className="w-full">
                <SelectValue placeholder="Select a department" />
              </SelectTrigger>
              <SelectContent>
                {optionsOf(DEPARTMENT_LABELS).map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              name="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Lucknow, India"
              required
              maxLength={200}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="workMode">Work mode</Label>
            <Select
              name="workMode"
              items={WORK_MODE_LABELS}
              value={workMode || null}
              onValueChange={(v) => setWorkMode((v ?? "") as JobWorkMode | "")}
              required
            >
              <SelectTrigger id="workMode" className="w-full">
                <SelectValue placeholder="Onsite, hybrid or remote" />
              </SelectTrigger>
              <SelectContent>
                {optionsOf(WORK_MODE_LABELS).map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="employmentType">Employment type</Label>
            <Select
              name="employmentType"
              items={EMPLOYMENT_TYPE_LABELS}
              value={employmentType || null}
              onValueChange={(v) => setEmploymentType((v ?? "") as JobEmploymentType | "")}
              required
            >
              <SelectTrigger id="employmentType" className="w-full">
                <SelectValue placeholder="Select a type" />
              </SelectTrigger>
              <SelectContent>
                {optionsOf(EMPLOYMENT_TYPE_LABELS).map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="grid content-start gap-2">
            <Label htmlFor="experienceMin">Minimum experience (years)</Label>
            <Input
              id="experienceMin"
              name="experienceMin"
              type="number"
              min={0}
              max={50}
              step={1}
              value={experienceMin}
              onChange={(e) => setExperienceMin(e.target.value)}
              required
            />
            <p className="text-muted-foreground text-xs">0 means freshers are welcome.</p>
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="experienceMax">Maximum experience (years)</Label>
            <Input
              id="experienceMax"
              name="experienceMax"
              type="number"
              min={0}
              max={50}
              step={1}
              value={experienceMax}
              onChange={(e) => setExperienceMax(e.target.value)}
              placeholder="No upper limit"
            />
            <p className="text-muted-foreground text-xs">Leave blank for &ldquo;3+ years&rdquo;.</p>
          </div>
          <div className="grid content-start gap-2">
            <Label htmlFor="openings">Number of openings</Label>
            <Input
              id="openings"
              name="openings"
              type="number"
              min={1}
              max={1000}
              step={1}
              value={openings}
              onChange={(e) => setOpenings(e.target.value)}
              required
            />
          </div>
        </div>
      </section>

      <section className="grid gap-4">
        <h2 className="text-lg font-semibold">Description</h2>

        <div className="grid gap-2">
          <Label htmlFor="description">About the role</Label>
          <input type="hidden" name="description" value={description} />
          <RichTextEditor
            markdown={description}
            onChange={setDescription}
            placeholder="Describe the role, the team and what a great hire looks like..."
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="responsibilities">Responsibilities</Label>
          <BoldTextarea
            id="responsibilities"
            name="responsibilities"
            value={responsibilities}
            onChange={setResponsibilities}
            rows={5}
            placeholder={"One per line, e.g.\nBuild and maintain our web apps\nReview teammates' pull requests"}
          />
          <p className="text-muted-foreground text-xs">One bullet point per line.</p>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="requirements">Requirements</Label>
          <BoldTextarea
            id="requirements"
            name="requirements"
            value={requirements}
            onChange={setRequirements}
            rows={5}
            placeholder={"One per line, e.g.\n3+ years with React\nComfortable with REST APIs"}
          />
          <p className="text-muted-foreground text-xs">One bullet point per line.</p>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="goodToHave">Good to have</Label>
          <BoldTextarea
            id="goodToHave"
            name="goodToHave"
            value={goodToHave}
            onChange={setGoodToHave}
            rows={4}
            placeholder={"One per line, e.g.\nExperience with Kubernetes\nOpen-source contributions"}
          />
          <p className="text-muted-foreground text-xs">
            Nice-to-have extras that are not required. One bullet point per line.
          </p>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="note">Note for applicants</Label>
          {/* Lets the action tell "cleared a saved note" apart from "never had one". */}
          {job?.note && <input type="hidden" name="noteWasSet" value="1" />}
          <BoldTextarea
            id="note"
            name="note"
            value={note}
            onChange={setNote}
            preview="text"
            rows={3}
            maxLength={2000}
            placeholder={"e.g.\nSend your CV to **hr@company.com**\nFor queries call +91 98765 43210"}
          />
          <p className="text-muted-foreground text-xs">
            Optional. Shown to applicants in a highlighted box, e.g. where to send the CV or a
            contact number.
          </p>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="skills">Skills needed</Label>
          <Input
            id="skills"
            name="skills"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            placeholder="React, Node.js, AWS"
          />
          <p className="text-muted-foreground text-xs">Separate skills with commas.</p>
        </div>
      </section>

      <section className="grid gap-4">
        <h2 className="text-lg font-semibold">Publishing</h2>

        <div className="grid items-start gap-4 sm:grid-cols-2">
          <div className="grid content-start gap-2">
            <Label htmlFor="status">Status</Label>
            <Select
              name="status"
              items={JOB_STATUS_LABELS}
              value={status}
              onValueChange={(v) => setStatus(v as JobStatus)}
            >
              <SelectTrigger id="status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {optionsOf(JOB_STATUS_LABELS).map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-muted-foreground text-xs">
              Only published jobs appear on the careers page. Set to Closed to take a job down
              without deleting it.
            </p>
          </div>

          <div className="grid content-start gap-2">
            <Label htmlFor="closingDate">Closing date</Label>
            <Input
              id="closingDate"
              name="closingDate"
              type="date"
              value={closingDate}
              min={status === "PUBLISHED" ? today : undefined}
              onChange={(e) => setClosingDate(e.target.value)}
            />
            <p className="text-muted-foreground text-xs">
              Optional. The job closes automatically after the end of this day.
            </p>
          </div>
        </div>

        {job?.publishedAt && (
          <p className="text-muted-foreground text-sm">
            First published on {new Date(job.publishedAt).toLocaleDateString()}.
          </p>
        )}
      </section>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : job ? "Save changes" : "Create job"}
        </Button>
      </div>
    </form>
  );
}
