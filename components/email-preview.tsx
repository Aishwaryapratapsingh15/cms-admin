"use client";

// The HTML is produced by the backend from admin-entered content, but it is still
// rendered in a fully sandboxed iframe (no scripts, no same-origin access, links
// can't navigate away): a preview must never be able to touch the admin session.
export function EmailPreview({ html, title = "Email preview" }: { html: string; title?: string }) {
  return (
    <iframe
      title={title}
      sandbox=""
      srcDoc={html}
      className="h-[640px] w-full rounded-md border bg-white"
    />
  );
}
