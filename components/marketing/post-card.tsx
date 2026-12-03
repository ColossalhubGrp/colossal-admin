"use client";

import { useRef, useState } from "react";
import {
  Linkedin,
  Facebook,
  Instagram,
  Music2,
  Newspaper,
  Check,
  X,
  Pencil,
  Copy,
  Download,
  ImageDown,
  Film,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Shield,
  Loader2,
  Globe,
  CheckCircle2,
} from "lucide-react";
import { apiClient } from "@/lib/recruitment/api-client";
import { toast } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  BrandGraphic,
  downloadPng,
  downloadSvg,
} from "@/components/marketing/brand-graphic";
import type {
  BrandVerdict,
  MarketingPlatform,
  MarketingPost,
  MarketingPostStatus,
} from "@/lib/marketing/types";
import { cn } from "@/lib/cn";

const PLATFORM_META: Record<
  MarketingPlatform,
  { icon: typeof Linkedin; label: string }
> = {
  Blog: { icon: Newspaper, label: "Blog" },
  LinkedIn: { icon: Linkedin, label: "LinkedIn" },
  Facebook: { icon: Facebook, label: "Facebook" },
  Instagram: { icon: Instagram, label: "Instagram" },
  TikTok: { icon: Music2, label: "TikTok" },
};

export function MarketingPostCard({
  post,
  onChanged,
}: {
  post: MarketingPost;
  onChanged: () => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const meta = PLATFORM_META[post.platform];
  const Icon = meta.icon;
  const isBlog = post.platform === "Blog";
  const slug = `colossal-hub-${post.platform.toLowerCase()}-${post.run_date}`;

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try {
      await fn();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  };

  const setStatus = (status: MarketingPostStatus, label: string) =>
    run(status, async () => {
      await apiClient.apiCall("recruitment_app.api.marketing.set_post_status", {
        name: post.name,
        status,
      });
      toast.success(label);
      onChanged();
    });

  const copyText = () =>
    run("copy", async () => {
      const parts = [
        post.headline,
        post.body,
        (post.hashtag_list || []).join(" "),
        post.cta ? `\n${post.cta}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");
      await navigator.clipboard.writeText(parts.trim());
      toast.success("Copied — paste it straight into " + meta.label + ".");
    });

  const publishToBlog = () =>
    run("blog", async () => {
      const res = await apiClient.apiCall<{ blog_post: string }>(
        "recruitment_app.api.marketing.publish_post_to_blog",
        { name: post.name },
      );
      toast.success("Saved to the blog as a draft — open the blog to review and publish.");
      void res;
      onChanged();
    });

  const exportGraphic = (format: "png" | "svg") =>
    run(`g-${format}`, async () => {
      if (!svgRef.current) return;
      if (format === "png") await downloadPng(svgRef.current, slug);
      else downloadSvg(svgRef.current, slug);
      toast.success(`Graphic saved as ${format.toUpperCase()}.`);
    });

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* header */}
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
            <Icon className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">{meta.label}</p>
            <p className="text-xs text-muted-foreground">{post.post_type || "post"}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <BrandBadge verdict={post.brand_verdict} />
          <StatusPill status={post.status} />
        </div>
      </div>

      {/* graphic preview */}
      {post.graphic ? (
        <div className="bg-muted/40 p-4">
          <div className="mx-auto max-w-[280px] overflow-hidden rounded-xl shadow-sm">
            <BrandGraphic ref={svgRef} spec={post.graphic} platform={post.platform} />
          </div>
          <div className="mt-3 flex items-center justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void exportGraphic("png")}
              disabled={!!busy}
            >
              {busy === "g-png" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ImageDown className="h-3.5 w-3.5" />
              )}
              PNG
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void exportGraphic("svg")}
              disabled={!!busy}
            >
              <Download className="h-3.5 w-3.5" />
              SVG
            </Button>
          </div>
        </div>
      ) : null}

      {/* text */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        {post.headline ? (
          <h3 className="text-sm font-semibold leading-snug text-foreground">{post.headline}</h3>
        ) : null}
        {post.body ? (
          isBlog ? (
            <div
              className="prose prose-sm dark:prose-invert max-h-48 overflow-y-auto text-muted-foreground"
              dangerouslySetInnerHTML={{ __html: post.body }}
            />
          ) : (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {post.body}
            </p>
          )
        ) : null}

        {post.hashtag_list && post.hashtag_list.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {post.hashtag_list.map((h) => (
              <span
                key={h}
                className="rounded-chip bg-green-500/10 px-2 py-0.5 text-xs font-medium text-green-700 dark:text-green-300"
              >
                {h}
              </span>
            ))}
          </div>
        ) : null}

        {post.cta ? (
          <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-foreground">
            <span className="font-medium">Call to action:</span> {post.cta}
          </p>
        ) : null}

        {post.video_script ? (
          <details className="rounded-lg border border-border bg-muted/30 px-3 py-2">
            <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-foreground">
              <Film className="h-3.5 w-3.5" /> Video script
            </summary>
            <pre className="mt-2 whitespace-pre-wrap font-sans text-xs text-muted-foreground">
              {post.video_script}
            </pre>
          </details>
        ) : null}

        {post.brand_notes ? (
          <p className="text-xs italic text-muted-foreground">
            Brand check: {post.brand_notes}
          </p>
        ) : null}
      </div>

      {/* actions */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-border bg-muted/20 px-4 py-3">
        {post.status !== "Approved" && post.status !== "Posted" ? (
          <Button size="sm" onClick={() => setStatus("Approved", "Approved.")} disabled={!!busy}>
            {busy === "Approved" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
            Approve
          </Button>
        ) : null}
        {post.status !== "Rejected" ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setStatus("Rejected", "Set aside.")}
            disabled={!!busy}
          >
            <X className="h-3.5 w-3.5" />
            Reject
          </Button>
        ) : null}
        <Button size="sm" variant="outline" onClick={() => setEditing(true)} disabled={!!busy}>
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </Button>
        <Button size="sm" variant="ghost" onClick={() => void copyText()} disabled={!!busy}>
          {busy === "copy" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Copy className="h-3.5 w-3.5" />}
          Copy text
        </Button>

        <div className="ml-auto flex items-center gap-1.5">
          {isBlog ? (
            post.blog_post ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 dark:text-green-300">
                <CheckCircle2 className="h-3.5 w-3.5" /> On the blog
              </span>
            ) : (
              <Button size="sm" onClick={() => void publishToBlog()} disabled={!!busy}>
                {busy === "blog" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Globe className="h-3.5 w-3.5" />}
                Publish to blog
              </Button>
            )
          ) : post.status !== "Posted" ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setStatus("Posted", "Marked as posted.")}
              disabled={!!busy}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Mark posted
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5" /> Posted
            </span>
          )}
        </div>
      </div>

      <EditPostDialog
        post={post}
        open={editing}
        onOpenChange={setEditing}
        onSaved={() => {
          setEditing(false);
          onChanged();
        }}
      />
    </div>
  );
}

function EditPostDialog({
  post,
  open,
  onOpenChange,
  onSaved,
}: {
  post: MarketingPost;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSaved: () => void;
}) {
  const [headline, setHeadline] = useState(post.headline || "");
  const [body, setBody] = useState(post.body || "");
  const [hashtags, setHashtags] = useState((post.hashtag_list || []).join(" "));
  const [cta, setCta] = useState(post.cta || "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await apiClient.apiCall("recruitment_app.api.marketing.update_post", {
        name: post.name,
        headline,
        body,
        hashtags,
        cta,
      });
      toast.success("Saved.");
      onSaved();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit {post.platform} post</DialogTitle>
          <DialogDescription>
            Tweak the wording before you approve it. Brand rules still apply.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-2">
          <Field label={post.platform === "Blog" ? "Title" : "Headline"}>
            <Input value={headline} onChange={(e) => setHeadline(e.target.value)} />
          </Field>
          <Field label={post.platform === "Blog" ? "Article (HTML)" : "Post text"}>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={post.platform === "Blog" ? 12 : 6}
              className="font-mono text-xs"
            />
          </Field>
          <Field label="Hashtags">
            <Input
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
              placeholder="#ColossalHub #WorkSmarter"
            />
          </Field>
          <Field label="Call to action">
            <Input value={cta} onChange={(e) => setCta(e.target.value)} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={() => void save()} disabled={saving}>
            {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
            Save changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function StatusPill({ status }: { status: MarketingPostStatus }) {
  const map: Record<MarketingPostStatus, string> = {
    Approved: "bg-green-50 text-green-700 ring-green-200 dark:bg-green-500/10 dark:text-green-300 dark:ring-green-500/30",
    Posted: "bg-primary/10 text-primary ring-primary/20",
    Rejected: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30",
    "Needs Review": "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30",
    Draft: "bg-ash-100 text-muted-foreground ring-ash-200",
  };
  return (
    <span
      className={cn(
        "inline-flex rounded-chip px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        map[status],
      )}
    >
      {status}
    </span>
  );
}

function BrandBadge({ verdict }: { verdict?: BrandVerdict }) {
  const map: Record<BrandVerdict, { icon: typeof Shield; cls: string; label: string }> = {
    Pass: { icon: ShieldCheck, cls: "text-green-600 dark:text-green-400", label: "Brand: pass" },
    Warn: { icon: ShieldAlert, cls: "text-amber-600 dark:text-amber-400", label: "Brand: check" },
    Fail: { icon: ShieldX, cls: "text-red-600 dark:text-red-400", label: "Brand: fail" },
    Unreviewed: { icon: Shield, cls: "text-muted-foreground", label: "Brand: not checked" },
  };
  const v = map[verdict || "Unreviewed"];
  const V = v.icon;
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium", v.cls)} title={v.label}>
      <V className="h-3.5 w-3.5" />
    </span>
  );
}
