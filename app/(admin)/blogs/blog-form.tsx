"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import type { MDXEditorMethods } from "@mdxeditor/editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createBlogAction, updateBlogAction, type ActionState } from "@/lib/actions/blogs";
import type { Blog, BlogStatus, Category, Media, Tag } from "@/lib/types";
import { FeaturedImagePicker } from "./featured-image-picker";
import { RichTextEditor } from "./rich-text-editor";
import { useIsClient } from "@/lib/use-is-client";
import { useUnsavedChangesGuard } from "../unsaved-changes-context";

const initialState: ActionState = {};

const STATUS_OPTIONS: { value: BlogStatus; label: string }[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "PUBLISHED", label: "Published" },
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "ARCHIVED", label: "Archived" },
];

function toDatetimeLocal(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

// Converted in the browser so the editor's own timezone is used. Doing this
// in the server action would interpret the picked time in the *server's*
// timezone (UTC in Docker), publishing at the wrong hour.
function localToIso(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

// A checkbox list with a search box. Non-matching rows are hidden, never
// unmounted: the checkboxes are uncontrolled, so unmounting would drop what
// was ticked and it would no longer be submitted with the form.
function SearchableCheckboxList({
  label,
  noun,
  inputName,
  options,
  selectedIds,
}: {
  label: string;
  noun: string;
  inputName: string;
  options: { id: string; name: string }[];
  selectedIds: Set<string>;
}) {
  const [query, setQuery] = useState("");
  // Prefix matching, narrowing as each letter is typed: "d" shows names with a
  // word starting with D, "de" narrows to De..., and so on. A multi-word query
  // needs every typed word to start some word of the name.
  const needles = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (name: string) => {
    if (needles.length === 0) return true;
    const words = name.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    return needles.every((needle) => words.some((word) => word.startsWith(needle)));
  };
  const visibleCount = options.filter((o) => matches(o.name)).length;

  return (
    <div className="grid content-start gap-2">
      <Label>{label}</Label>
      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        // Enter in the search box must not submit the whole blog form.
        onKeyDown={(e) => {
          if (e.key === "Enter") e.preventDefault();
        }}
        placeholder={`Search ${noun}...`}
        aria-label={`Search ${noun}`}
      />
      <div className="max-h-40 overflow-y-auto rounded-md border p-3">
        {options.length === 0 && (
          <p className="text-muted-foreground text-sm">No {noun} yet.</p>
        )}
        {options.length > 0 && visibleCount === 0 && (
          <p className="text-muted-foreground text-sm">No {noun} found.</p>
        )}
        {options.map((option) => (
          <label
            key={option.id}
            className={`items-center gap-2 py-1 text-sm ${matches(option.name) ? "flex" : "hidden"}`}
          >
            <input
              type="checkbox"
              name={inputName}
              value={option.id}
              defaultChecked={selectedIds.has(option.id)}
              className="accent-primary"
            />
            {option.name}
          </label>
        ))}
      </div>
    </div>
  );
}

export function BlogForm({
  blog,
  categories,
  tags,
  media,
  canPublish,
  canNotifySubscribers,
}: {
  blog?: Blog;
  categories: Category[];
  tags: Tag[];
  media: Media[];
  canPublish: boolean;
  canNotifySubscribers: boolean;
}) {
  const action = blog ? updateBlogAction.bind(null, blog.id) : createBlogAction;
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [status, setStatus] = useState<BlogStatus>(blog?.status ?? "DRAFT");
  const [content, setContent] = useState(blog?.content ?? "");
  // toDatetimeLocal depends on the browser's timezone, which the server render
  // can't know, so the saved value is only shown once on the client. `null`
  // means "not edited yet"; kept in state (not defaultValue) so a failed
  // submit doesn't reset it.
  const isClient = useIsClient();
  const [scheduledAtEdit, setScheduledAtEdit] = useState<string | null>(null);
  const scheduledAtLocal =
    scheduledAtEdit ?? (isClient ? toDatetimeLocal(blog?.scheduledAt ?? null) : "");
  const timeZone = isClient ? Intl.DateTimeFormat().resolvedOptions().timeZone : "";
  // Controlled (rather than defaultValue) so a failed submit (e.g. slug
  // conflict) doesn't wipe them — React resets uncontrolled form fields to
  // their defaultValue whenever a useActionState action settles, even on
  // error.
  const [title, setTitle] = useState(blog?.title ?? "");
  const [slug, setSlug] = useState(blog?.slug ?? "");
  const [excerpt, setExcerpt] = useState(blog?.excerpt ?? "");
  const [faqs, setFaqs] = useState(
    blog?.faqs.map((faq) => ({ question: faq.question, answer: faq.answer })) ?? [],
  );
  const editorRef = useRef<MDXEditorMethods>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const statusOptions = canPublish
    ? STATUS_OPTIONS
    : STATUS_OPTIONS.filter((opt) => opt.value === "DRAFT");

  const [isDirty, setIsDirty] = useState(false);
  const [pendingProceed, setPendingProceed] = useState<(() => void) | null>(null);
  const [savingToLeave, setSavingToLeave] = useState(false);
  const { setBlocker } = useUnsavedChangesGuard();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    // createBlogAction redirects on success (it can't return `success: true`
    // the way updateBlogAction does — redirect() throws before that's
    // possible), so this is the one-time "just created" toast for arriving
    // here fresh off that redirect. Stripped from the URL immediately after
    // so refreshing the page doesn't show it again.
    if (searchParams.get("created")) {
      toast.success("Blog saved");
      router.replace(`/blogs/${blog?.id}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reacts to the server action's result (an external event), so the state
  // resets below are a legitimate effect, not derivable during render.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (state.error) {
      toast.error(state.error);
      setSavingToLeave(false);
    }
    if (state.success) {
      toast.success("Blog saved");
      setIsDirty(false);
      setPendingProceed((current) => {
        if (current) {
          setSavingToLeave(false);
          current();
        }
        return null;
      });
    }
  }, [state]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    setBlocker((proceed) => {
      if (isDirty) {
        setPendingProceed(() => proceed);
      } else {
        proceed();
      }
    });
    return () => setBlocker(null);
  }, [isDirty, setBlocker]);

  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const selectedCategoryIds = new Set(blog?.categories.map((c) => c.id));
  const selectedTagIds = new Set(blog?.tags.map((t) => t.id));

  return (
    <>
    <form
      ref={formRef}
      action={formAction}
      className="grid gap-6"
      onSubmit={(e) => {
        if (status !== "SCHEDULED") return;
        const iso = localToIso(scheduledAtLocal);
        if (!iso || new Date(iso).getTime() <= Date.now()) {
          e.preventDefault();
          toast.error("Pick a scheduled time in the future.");
        }
      }}
      onChange={() => setIsDirty(true)}
      onInput={() => setIsDirty(true)}
    >
      <Tabs defaultValue="content">
        <TabsList>
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
          <TabsTrigger value="seo">SEO</TabsTrigger>
          <TabsTrigger value="cta">CTA</TabsTrigger>
          <TabsTrigger value="faqs">FAQs</TabsTrigger>
        </TabsList>

        <TabsContent value="content" className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              name="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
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
              placeholder="auto-generated if blank"
              maxLength={280}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="excerpt">Excerpt</Label>
            <Textarea
              id="excerpt"
              name="excerpt"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              rows={2}
            />
          </div>
          <div className="grid gap-2">
            <Label>Featured image</Label>
            <FeaturedImagePicker media={media} initial={blog?.featuredMedia ?? null} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="content">Content</Label>
            <input type="hidden" name="content" value={content} />
            <RichTextEditor
              ref={editorRef}
              markdown={content}
              onChange={setContent}
              placeholder="Write your post..."
            />
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <SearchableCheckboxList
              label="Categories"
              noun="categories"
              inputName="categoryIds"
              options={categories}
              selectedIds={selectedCategoryIds}
            />
            <SearchableCheckboxList
              label="Tags"
              noun="tags"
              inputName="tagIds"
              options={tags}
              selectedIds={selectedTagIds}
            />
          </div>
        </TabsContent>

        <TabsContent value="settings" className="grid gap-4">
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <div className="grid content-start gap-2">
              <Label htmlFor="status">Status</Label>
              <Select
                name="status"
                value={status}
                onValueChange={(v) => setStatus(v as BlogStatus)}
                disabled={!canPublish}
              >
                <SelectTrigger id="status" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!canPublish && (
                <p className="text-muted-foreground text-xs">
                  Your role can only save drafts — publishing is done by an editor or admin.
                </p>
              )}
            </div>
            {status === "SCHEDULED" && (
              <div className="grid content-start gap-2">
                <Label htmlFor="scheduledAt">Scheduled for</Label>
                <Input
                  id="scheduledAt"
                  type="datetime-local"
                  value={scheduledAtLocal}
                  onChange={(e) => setScheduledAtEdit(e.target.value)}
                  required
                />
                <input
                  type="hidden"
                  name="scheduledAtIso"
                  value={localToIso(scheduledAtLocal)}
                />
                <p className="text-muted-foreground text-xs">
                  Goes live automatically within about a minute of this time
                  {timeZone ? ` (${timeZone})` : ""}.
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-md border p-3">
            <div>
              <Label htmlFor="isFeatured">Featured</Label>
              <p className="text-muted-foreground text-sm">Highlight this post.</p>
            </div>
            <FeaturedSwitch defaultChecked={blog?.isFeatured ?? false} />
          </div>

          <div className="flex items-center justify-between rounded-md border p-3">
            <div>
              <Label htmlFor="allowComments">Allow comments</Label>
            </div>
            <AllowCommentsSwitch defaultChecked={blog?.allowComments ?? true} />
          </div>

          {canNotifySubscribers && (
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <Label htmlFor="notifySubscribers">Email subscribers when published</Label>
                <p className="text-muted-foreground text-sm">
                  {blog?.subscribersNotifiedAt
                    ? "Already emailed to subscribers — it will not be sent again."
                    : "Sends this post to every confirmed subscriber once it goes live (also when scheduled)."}
                </p>
              </div>
              <NotifySubscribersSwitch
                defaultChecked={blog?.notifySubscribers ?? false}
                disabled={Boolean(blog?.subscribersNotifiedAt)}
              />
            </div>
          )}
        </TabsContent>

        <TabsContent value="seo" className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="seoTitle">SEO title</Label>
            <Input id="seoTitle" name="seoTitle" defaultValue={blog?.seoTitle ?? ""} maxLength={255} />
            <p className="text-muted-foreground text-xs">Defaults to the title if left blank.</p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="seoDescription">SEO description</Label>
            <Textarea
              id="seoDescription"
              name="seoDescription"
              defaultValue={blog?.seoDescription ?? ""}
              rows={2}
            />
            <p className="text-muted-foreground text-xs">
              Defaults to the excerpt/content if left blank.
            </p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="canonicalUrl">Canonical URL</Label>
            <Input id="canonicalUrl" name="canonicalUrl" defaultValue={blog?.canonicalUrl ?? ""} />
          </div>
        </TabsContent>

        <TabsContent value="cta" className="grid gap-4">
          <p className="text-muted-foreground text-sm">
            Shown as a card after the post content. Leave any field blank to use the
            site&apos;s default copy for that field.
          </p>
          <div className="grid gap-2">
            <Label htmlFor="ctaHeading">Heading</Label>
            <Input
              id="ctaHeading"
              name="ctaHeading"
              defaultValue={blog?.ctaHeading ?? ""}
              maxLength={255}
              placeholder="See how EICE Technology implements this for enterprise clients."
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ctaDescription">Description</Label>
            <Textarea
              id="ctaDescription"
              name="ctaDescription"
              defaultValue={blog?.ctaDescription ?? ""}
              rows={2}
              placeholder="Our engineers have deployed this architecture across dozens of organizations. Schedule a working session to walk through your specific constraints."
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="ctaPrimaryText">Primary button label</Label>
              <Input
                id="ctaPrimaryText"
                name="ctaPrimaryText"
                defaultValue={blog?.ctaPrimaryText ?? ""}
                maxLength={60}
                placeholder="Request a Demo"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ctaPrimaryUrl">Primary button link</Label>
              <Input
                id="ctaPrimaryUrl"
                name="ctaPrimaryUrl"
                defaultValue={blog?.ctaPrimaryUrl ?? ""}
                maxLength={500}
                placeholder="/products/eicerise/form?product=Blog"
              />
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="ctaSecondaryText">Secondary button label</Label>
              <Input
                id="ctaSecondaryText"
                name="ctaSecondaryText"
                defaultValue={blog?.ctaSecondaryText ?? ""}
                maxLength={60}
                placeholder="Talk to Sales"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ctaSecondaryUrl">Secondary button link</Label>
              <Input
                id="ctaSecondaryUrl"
                name="ctaSecondaryUrl"
                defaultValue={blog?.ctaSecondaryUrl ?? ""}
                maxLength={500}
                placeholder="/contact"
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="faqs" className="grid gap-4">
          <input type="hidden" name="faqs" value={JSON.stringify(faqs)} />
          <p className="text-muted-foreground text-sm">
            Optional. Shown as a &quot;Frequently Asked Questions&quot; section on the post and
            included as FAQ schema for Google.
          </p>

          {faqs.map((faq, index) => (
            <div key={index} className="grid gap-2 rounded-md border p-3">
              <div className="flex items-center justify-between">
                <Label>FAQ {index + 1}</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove FAQ ${index + 1}`}
                  onClick={() =>
                    setFaqs((current) => current.filter((_, i) => i !== index))
                  }
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
              <Input
                placeholder="Question"
                maxLength={300}
                value={faq.question}
                onChange={(e) =>
                  setFaqs((current) =>
                    current.map((f, i) =>
                      i === index ? { ...f, question: e.target.value } : f,
                    ),
                  )
                }
              />
              <Textarea
                placeholder="Answer"
                rows={2}
                maxLength={1000}
                value={faq.answer}
                onChange={(e) =>
                  setFaqs((current) =>
                    current.map((f, i) => (i === index ? { ...f, answer: e.target.value } : f)),
                  )
                }
              />
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            onClick={() => setFaqs((current) => [...current, { question: "", answer: "" }])}
          >
            <Plus className="size-4" />
            Add FAQ
          </Button>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end gap-2">
        {!blog && (
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => {
              if (!formRef.current?.reportValidity()) return;
              const formData = new FormData(formRef.current);
              formData.set("status", "DRAFT");
              // Outside a <form action>, the action must run in a transition,
              // otherwise React doesn't track it and the redirect after a
              // successful create never navigates.
              startTransition(() => formAction(formData));
            }}
          >
            {isPending ? "Saving..." : "Save as Draft"}
          </Button>
        )}
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : blog ? "Save changes" : "Create blog"}
        </Button>
      </div>
    </form>

    <Dialog open={pendingProceed !== null} onOpenChange={(open) => !open && setPendingProceed(null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Unsaved changes</DialogTitle>
          <DialogDescription>
            You have unsaved changes to this blog post. Do you want to save before leaving?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            disabled={savingToLeave}
            onClick={() => {
              const proceed = pendingProceed;
              setPendingProceed(null);
              proceed?.();
            }}
          >
            Leave without saving
          </Button>
          <Button
            disabled={savingToLeave || isPending}
            onClick={() => {
              setSavingToLeave(true);
              formRef.current?.requestSubmit();
            }}
          >
            {savingToLeave || isPending ? "Saving..." : "Save and leave"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
}

function FeaturedSwitch({ defaultChecked }: { defaultChecked: boolean }) {
  const [checked, setChecked] = useState(defaultChecked);
  return (
    <>
      <Switch id="isFeatured" checked={checked} onCheckedChange={setChecked} />
      <input type="hidden" name="isFeatured" value={checked ? "on" : "off"} />
    </>
  );
}

function NotifySubscribersSwitch({
  defaultChecked,
  disabled,
}: {
  defaultChecked: boolean;
  disabled: boolean;
}) {
  const [checked, setChecked] = useState(defaultChecked);
  return (
    <>
      <Switch
        id="notifySubscribers"
        checked={checked}
        onCheckedChange={setChecked}
        disabled={disabled}
      />
      {!disabled && (
        <input type="hidden" name="notifySubscribers" value={checked ? "on" : "off"} />
      )}
    </>
  );
}

function AllowCommentsSwitch({ defaultChecked }: { defaultChecked: boolean }) {
  const [checked, setChecked] = useState(defaultChecked);
  return (
    <>
      <Switch id="allowComments" checked={checked} onCheckedChange={setChecked} />
      <input type="hidden" name="allowComments" value={checked ? "on" : "off"} />
    </>
  );
}
