import "server-only";

import type { BlogCategory, BlogPost, BlogPostSummary } from "./types";

/**
 * Server-side reads for the PUBLIC marketing/training blog.
 *
 * The blog is a single, global product blog (not per-tenant), so these calls
 * go straight to the canonical backend and send no auth — hitting only the
 * `allow_guest=True` read methods. Keeping them off the tenant-aware client
 * means a signed-in tenant visiting /blog still sees the one real blog, not
 * their own (empty) site.
 */
const BACKEND = process.env.FRAPPE_URL || process.env.NEXT_PUBLIC_FRAPPE_URL || "http://localhost:8000";

async function callPublic<T>(method: string, args: Record<string, string | number | undefined>): Promise<T> {
  const url = new URL(`/api/method/${method}`, BACKEND);
  for (const [k, v] of Object.entries(args)) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    // Refresh often enough that a newly published (or newly due scheduled)
    // post appears quickly, without re-rendering on every single visit.
    next: { revalidate: 60 },
  });
  if (!res.ok) {
    throw new Error(`blog backend ${method} failed (${res.status})`);
  }
  const json = (await res.json()) as { message: T };
  return json.message;
}

export async function fetchPublishedPosts(opts: {
  category?: string;
  tag?: string;
  q?: string;
  limit?: number;
  start?: number;
} = {}): Promise<{ posts: BlogPostSummary[]; total: number }> {
  return callPublic("recruitment_app.api.blog.list_published", {
    category: opts.category,
    tag: opts.tag,
    q: opts.q,
    limit: opts.limit ?? 12,
    start: opts.start ?? 0,
  });
}

export async function fetchPost(slug: string): Promise<BlogPost | null> {
  try {
    return await callPublic<BlogPost>("recruitment_app.api.blog.get_post", { slug });
  } catch {
    return null;
  }
}

export async function fetchCategories(): Promise<BlogCategory[]> {
  try {
    const out = await callPublic<{ categories: BlogCategory[] }>(
      "recruitment_app.api.blog.list_categories",
      {},
    );
    return out.categories ?? [];
  } catch {
    return [];
  }
}
