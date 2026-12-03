"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Newspaper,
  Plus,
  Loader2,
  Pencil,
  Trash2,
  Eye,
  Globe,
  Lock,
  CalendarClock,
  FileText,
  CheckCircle2,
} from "lucide-react";
import { apiClient } from "@/lib/recruitment/api-client";
import { fetchIsBlogAuthor } from "@/lib/blog/access";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { SegmentedTabs, ProductThumb } from "@/components/stock/ui";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { PostCard } from "@/components/blog/post-card";
import { proseDate } from "@/lib/blog/format";
import type { BlogPostSummary } from "@/lib/blog/types";
import { cn } from "@/lib/cn";

type StatusFilter = "all" | "Published" | "Draft" | "Scheduled";

export default function BlogWorkspacePage() {
  const [isAuthor, setIsAuthor] = useState<boolean | null>(null);
  const [posts, setPosts] = useState<BlogPostSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [toDelete, setToDelete] = useState<BlogPostSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (author: boolean, status: StatusFilter) => {
    setLoading(true);
    try {
      if (author) {
        const r = await apiClient.apiCall<{ posts: BlogPostSummary[] }>(
          "recruitment_app.api.blog.admin_list",
          status === "all" ? {} : { status },
        );
        setPosts(r.posts || []);
      } else {
        const r = await apiClient.apiCall<{ posts: BlogPostSummary[] }>(
          "recruitment_app.api.blog.list_published",
          { limit: 50 },
        );
        setPosts(r.posts || []);
      }
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchIsBlogAuthor().then((author) => {
      setIsAuthor(author);
      void load(author, "all");
    });
  }, [load]);

  useEffect(() => {
    if (isAuthor) void load(true, filter);
  }, [filter, isAuthor, load]);

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await apiClient.apiCall("recruitment_app.api.blog.delete_post", { name: toDelete.name });
      setToDelete(null);
      await load(true, filter);
    } finally {
      setDeleting(false);
    }
  };

  if (isAuthor === null) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        icon={Newspaper}
        crumb="Blog"
        title={isAuthor ? "Blog" : "Latest posts"}
        subtitle={isAuthor ? "Write, schedule and publish posts for the public blog and your team." : "News, guides and tips for your team."}
        actions={
          isAuthor ? (
            <Link href="/newsroom/compose">
              <Button>
                <Plus className="mr-1.5 h-4 w-4" />
                Write a post
              </Button>
            </Link>
          ) : (
            <Link href="/blog" target="_blank">
              <Button variant="outline">
                <Globe className="mr-1.5 h-4 w-4" />
                View public blog
              </Button>
            </Link>
          )
        }
      />

      {isAuthor && (
        <SegmentedTabs<StatusFilter>
          value={filter}
          onChange={setFilter}
          tabs={[
            { id: "all", label: "All" },
            { id: "Published", label: "Published", icon: CheckCircle2 },
            { id: "Scheduled", label: "Scheduled", icon: CalendarClock },
            { id: "Draft", label: "Drafts", icon: FileText },
          ]}
        />
      )}

      {loading ? (
        <div className="grid min-h-[30vh] place-items-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center">
          <Newspaper className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-sm font-medium text-foreground">No posts yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAuthor ? "Write your first post to get started." : "Check back soon."}
          </p>
        </div>
      ) : isAuthor ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">Post</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Visibility</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Manage</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.name} className="border-b border-border last:border-0 transition hover:bg-muted/30">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <ProductThumb src={p.cover_image} name={p.title} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">{p.title}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {p.category_name || "Uncategorised"}
                          {p.reading_minutes ? ` · ${p.reading_minutes} min` : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2.5"><StatusBadge status={p.status} /></td>
                  <td className="px-4 py-2.5"><VisibilityBadge visibility={p.visibility} /></td>
                  <td className="px-4 py-2.5 text-muted-foreground">
                    {proseDate(p.published_on || p.scheduled_for) || "—"}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/newsroom/view/${p.slug}`}
                        className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground focus-ring"
                        title="Preview"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <Link
                        href={`/newsroom/compose?id=${encodeURIComponent(p.name)}`}
                        className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground focus-ring"
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setToDelete(p)}
                        className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-red-50 hover:text-red-600 focus-ring"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <PostCard key={p.name} post={p} href={`/newsroom/view/${p.slug}`} />
          ))}
        </div>
      )}

      <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this post?</DialogTitle>
            <DialogDescription>
              “{toDelete?.title}” will be removed for good. This can’t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)} disabled={deleting}>
              Keep it
            </Button>
            <Button variant="destructive" onClick={() => void confirmDelete()} disabled={deleting}>
              {deleting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Trash2 className="mr-1.5 h-4 w-4" />}
              Delete post
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    Published: "bg-green-50 text-green-700 ring-green-200",
    Scheduled: "bg-amber-50 text-amber-700 ring-amber-200",
    Draft: "bg-ash-100 text-muted-foreground ring-ash-200",
  };
  return (
    <span className={cn("inline-flex rounded-chip px-2 py-0.5 text-xs font-medium ring-1 ring-inset", map[status] || map.Draft)}>
      {status}
    </span>
  );
}

function VisibilityBadge({ visibility }: { visibility: string }) {
  const isPublic = visibility === "Public";
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      {isPublic ? <Globe className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
      {isPublic ? "Public" : "Internal"}
    </span>
  );
}
