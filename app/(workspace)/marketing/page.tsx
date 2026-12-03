"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Megaphone,
  Sparkles,
  Loader2,
  Settings as SettingsIcon,
  ChevronRight,
  CalendarDays,
  Lock,
} from "lucide-react";
import { apiClient } from "@/lib/recruitment/api-client";
import { fetchIsMarketingAdmin } from "@/lib/marketing/access";
import { toast } from "@/components/ui/sonner";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { proseDate } from "@/lib/blog/format";
import { RunStatusPill } from "@/components/marketing/run-status-pill";
import type { MarketingRun } from "@/lib/marketing/types";
import { cn } from "@/lib/cn";

export default function MarketingPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [runs, setRuns] = useState<MarketingRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await apiClient.apiCall<{ runs: MarketingRun[] }>(
        "recruitment_app.api.marketing.list_runs",
        { limit: 40 },
      );
      setRuns(r.runs || []);
    } catch {
      setRuns([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchIsMarketingAdmin().then((admin) => {
      setIsAdmin(admin);
      if (admin) void load();
      else setLoading(false);
    });
  }, [load]);

  const generateToday = async () => {
    setGenerating(true);
    try {
      const res = await apiClient.apiCall<{ run: string; posts: number; generated_by: string }>(
        "recruitment_app.api.marketing.generate_run",
        { run_date: today, trigger: "Manual" },
      );
      toast.success(`Today's ${res.posts} posts are ready to review.`);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "The team couldn't finish this run.");
    } finally {
      setGenerating(false);
    }
  };

  if (isAdmin === null) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <PageHeader icon={Megaphone} crumb="Marketing" title="Marketing" />
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center">
          <Lock className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-sm font-medium text-foreground">This is for your marketing admins</p>
          <p className="mt-1 text-sm text-muted-foreground">Ask an administrator for access.</p>
        </div>
      </div>
    );
  }

  const todaysRun = runs.find((r) => r.run_date === today);

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        icon={Megaphone}
        crumb="Marketing"
        title="Marketing team"
        subtitle="Your AI team drafts a daily set of posts for every platform. Review, tweak and post them from here."
        actions={
          <div className="flex items-center gap-2">
            <Link href="/marketing/settings">
              <Button variant="outline">
                <SettingsIcon className="mr-1.5 h-4 w-4" />
                Settings
              </Button>
            </Link>
            <Button onClick={() => void generateToday()} disabled={generating}>
              {generating ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="mr-1.5 h-4 w-4" />
              )}
              Generate today&rsquo;s posts
            </Button>
          </div>
        }
      />

      {todaysRun ? (
        <Link
          href={`/marketing/run/${encodeURIComponent(todaysRun.name)}`}
          className="group flex items-center justify-between gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-5 transition hover:border-primary/50"
        >
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-primary">Today</p>
            <p className="mt-1 truncate text-base font-semibold text-foreground">
              {todaysRun.theme || "Today's posts"}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {todaysRun.post_count || 0} posts · {todaysRun.generated_by || "AI Crew"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <RunStatusPill status={todaysRun.status} />
            <ChevronRight className="h-5 w-5 text-muted-foreground transition group-hover:translate-x-0.5" />
          </div>
        </Link>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-8 text-center">
          <Sparkles className="mx-auto h-7 w-7 text-muted-foreground" />
          <p className="mt-2 text-sm font-medium text-foreground">No posts for today yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Generate today&rsquo;s set, or let the team create it automatically each morning.
          </p>
        </div>
      )}

      <div>
        <h2 className="mb-3 text-sm font-semibold text-foreground">Recent days</h2>
        {loading ? (
          <div className="grid min-h-[20vh] place-items-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : runs.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing yet.</p>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            {runs.map((r) => (
              <Link
                key={r.name}
                href={`/marketing/run/${encodeURIComponent(r.name)}`}
                className={cn(
                  "flex items-center justify-between gap-4 border-b border-border px-4 py-3 transition last:border-0 hover:bg-muted/30",
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                    <CalendarDays className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {r.theme || "Posts"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {proseDate(r.run_date)} · {r.post_count || 0} posts
                      {r.trigger === "Scheduled" ? " · automatic" : ""}
                    </p>
                  </div>
                </div>
                <RunStatusPill status={r.status} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
