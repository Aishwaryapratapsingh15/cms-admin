import { fetchAll } from "@/lib/fetch-all";
import { apiFetch } from "@/lib/api-client";
import { getCurrentUser } from "@/lib/session";
import { getCapabilities } from "@/lib/permissions";
import { hasPermission } from "@/lib/nav";
import type { Category, Media, PaginatedResult, Tag } from "@/lib/types";
import { BlogForm } from "../blog-form";

export default async function NewBlogPage() {
  const [categories, tags, mediaResult, currentUser] = await Promise.all([
    fetchAll<Category>("/categories?sortBy=name&sortOrder=asc"),
    fetchAll<Tag>("/tags?sortBy=name&sortOrder=asc"),
    apiFetch<PaginatedResult<Media>>("/media?limit=100"),
    getCurrentUser(),
  ]);
  const { canPublishBlogs } = getCapabilities(currentUser?.role.name);

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">New blog</h1>
      <BlogForm
        categories={categories}
        tags={tags}
        media={mediaResult.items}
        canPublish={canPublishBlogs}
        canNotifySubscribers={
          currentUser ? hasPermission(currentUser.permissions, "newsletter:send") : false
        }
      />
    </div>
  );
}
