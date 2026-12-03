"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Megaphone,
  Loader2,
  ArrowLeft,
  Trash2,
  Sparkles,
  Info,
} from "lucide-react";
import { apiClient } from "@/lib/recruitment/api-client";
import { fetchIsMarketingAdmin } from "@/lib/marketing/access";
import { toast } from "@/components/ui/sonner";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { MarketingPostCard } from "@/components/marketing/post-card";
import { RunStatusPill } from "@/components/marketing/run-status-pill";
import { proseDate } from "@/lib/blog/format";
import type { MarketingPost, MarketingRun } from "@/lib/marketing/types";

export default function MarketingRunPage({ params }: { params: { name: string } }) {
  const router = useRouter();
  const runName = decodeURIComponent(params.name);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [run, setRun] = useState<MarketingRun | null>(null);
  const [posts, setPosts] = useState<MarketingPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await apiClient.apiCall<{ run: MarketingRun; posts: MarketingPost[] }>(
        "recruitment_app.api.marketing.get_run",
        { name: runName },
      );
      setRun(r.run);
      setPosts(r.posts || []);
    } catch {
      setRun(null);
    } finally {
      setLoading(false);
    }
  }, [runName]);

  useEffect(() => {
    void fetchIsMarketingAdmin().then((admin) => {
      setIsAdmin(admin);
      if (admin) void load();
      else setLoading(false);
    });
  }, [load]);

  const doDelete = async () => {
    setDeleting(true);
    try {
      await apiClient.apiCall("recruitment_app.api.marketing.delete_run", { name: runName });
      toast.success("Removed.");
      router.push("/marketing");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't remove it.");
      setDeleting(false);
    }
  };

  if (isAdmin === null || loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isAdmin || !run) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <PageHeader icon={Megaphone} crumb="Marketing" title="Not found" />
        <Link href="/marketing">
          <Button variant="outline">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to marketing
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        icon={Megaphone}
        crumb="Marketing"
        title={run.theme || "Today's posts"}
        subtitle={`${proseDate(run.run_date)} · ${run.post_count || posts.length} posts · ${
          run.generated_by || "AI Crew"
        }`}
        actions={
          <div className="flex items-center gap-2">
            <RunStatusPill status={run.status} />
            <Button variant="outline" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="mr-1.5 h-4 w-4" />
              Remove
            </Button>
          </div>
        }
      />

      <Link href="/marketing" className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        All days
      </Link>

      {run.rationale ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/30 px-4 py-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="text-sm text-muted-foreground">{run.rationale}</p>
        </div>
      ) : null}

      {run.generated_by === "Template Fallback" ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-500/30 dark:bg-amber-500/10">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="text-sm text-amber-800 dark:text-amber-200">
            These are safe starter drafts written from the brand playbook. Connect your AI writer
            to have the team craft fresh posts each day.
          </p>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        {posts.map((p) => (
          <MarketingPostCard key={p.name} post={p} onChanged={() => void load()} />
        ))}
      </div>

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Remove this day&rsquo;s posts?</DialogTitle>
            <DialogDescription>
              All {posts.length} drafts for {proseDate(run.run_date)} will be removed. This can&rsquo;t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDelete(false)} disabled={deleting}>
              Keep them
            </Button>
            <Button variant="destructive" onClick={() => void doDelete()} disabled={deleting}>
              {deleting ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Trash2 className="mr-1.5 h-4 w-4" />}
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
