"use client";

import { Suspense, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  Image as ImageIcon,
  Upload,
  X,
  Plus,
  Globe,
  Lock,
  Save,
  Send,
  CalendarClock,
} from "lucide-react";
import { apiClient } from "@/lib/recruitment/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PostEditor } from "@/components/blog/post-editor";
import { ProductThumb } from "@/components/stock/ui";
import { uploadBlogImage } from "@/app/(workspace)/newsroom/upload-actions";
import type { BlogCategory, BlogPost } from "@/lib/blog/types";
import { cn } from "@/lib/cn";

type WhenMode = "draft" | "now" | "schedule";

function ComposeInner() {
  const router = useRouter();
  const search = useSearchParams();
  const editId = search.get("id");

  const [loading, setLoading] = useState(!!editId);
  const [saving, startSave] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState<string | null>(editId);
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [cover, setCover] = useState("");
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState("");
  const [visibility, setVisibility] = useState<"Public" | "Internal">("Public");
  const [metaDescription, setMetaDescription] = useState("");
  const [when, setWhen] = useState<WhenMode>("draft");
  const [scheduledFor, setScheduledFor] = useState("");

  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [newCategory, setNewCategory] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      const r = await apiClient.apiCall<{ categories: BlogCategory[] }>(
        "recruitment_app.api.blog.list_categories",
      );
      setCategories(r.categories || []);
    } catch {
      setCategories([]);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    if (!editId) return;
    setLoading(true);
    apiClient
      .apiCall<BlogPost>("recruitment_app.api.blog.get_for_edit", { name: editId })
      .then((p) => {
        setTitle(p.title || "");
        setExcerpt(p.excerpt || "");
        setContent(p.content || "");
        setCover(p.cover_image || "");
        setCategory(p.category || "");
        setTags((p.tags || []).join(", "));
        setVisibility(p.visibility === "Internal" ? "Internal" : "Public");
        setMetaDescription(p.meta_description || "");
        if (p.status === "Published") setWhen("now");
        else if (p.status === "Scheduled") {
          setWhen("schedule");
          setScheduledFor((p.scheduled_for || "").slice(0, 16).replace(" ", "T"));
        } else setWhen("draft");
      })
      .catch(() => setError("We couldn’t open that post."))
      .finally(() => setLoading(false));
  }, [editId]);

  const addCategory = async () => {
    const nm = newCategory.trim();
    if (!nm) return;
    setAddingCategory(true);
    try {
      const r = await apiClient.apiCall<{ name: string }>("recruitment_app.api.blog.save_category", {
        category_name: nm,
      });
      setNewCategory("");
      await loadCategories();
      setCategory(r.name);
    } finally {
      setAddingCategory(false);
    }
  };

  const save = () => {
    setError(null);
    if (!title.trim()) {
      setError("Give your post a title first.");
      return;
    }
    const status = when === "draft" ? "Draft" : when === "schedule" ? "Scheduled" : "Published";
    if (status === "Scheduled" && !scheduledFor) {
      setError("Pick a date and time to schedule the post.");
      return;
    }
    const scheduled =
      status === "Scheduled" ? scheduledFor.replace("T", " ") + ":00" : undefined;

    startSave(async () => {
      try {
        const r = await apiClient.apiCall<{ name: string; slug: string }>(
          "recruitment_app.api.blog.save_post",
          {
            name: name || undefined,
            title: title.trim(),
            content,
            excerpt: excerpt.trim() || undefined,
            cover_image: cover || undefined,
            category: category || undefined,
            tags: tags.trim() || undefined,
            status,
            visibility,
            scheduled_for: scheduled,
            meta_description: metaDescription.trim() || undefined,
          },
        );
        setName(r.name);
        router.push("/newsroom");
      } catch (err) {
        setError(err instanceof Error ? err.message : "We couldn’t save the post.");
      }
    });
  };

  if (loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const primaryLabel = when === "draft" ? "Save draft" : when === "schedule" ? "Schedule post" : "Publish now";
  const PrimaryIcon = when === "draft" ? Save : when === "schedule" ? CalendarClock : Send;

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/newsroom"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-foreground focus-ring rounded-lg"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to posts
        </Link>
        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <PrimaryIcon className="mr-1.5 h-4 w-4" />}
          {primaryLabel}
        </Button>
      </div>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Main column */}
        <div className="flex flex-col gap-4">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Post title"
            className="w-full bg-transparent text-3xl font-bold tracking-tight text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <textarea
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="A short summary shown on cards and in search results (optional)."
            rows={2}
            className="w-full resize-none rounded-xl border border-border bg-card px-3 py-2 text-sm text-muted-foreground placeholder:text-muted-foreground focus-ring"
          />
          <PostEditor value={content} onChange={setContent} />
        </div>

        {/* Settings rail */}
        <aside className="flex flex-col gap-5">
          <Panel title="Cover image">
            <CoverField value={cover} onChange={setCover} title={title} />
          </Panel>

          <Panel title="Publishing">
            <div className="flex flex-col gap-3">
              <WhenOption active={when === "draft"} onClick={() => setWhen("draft")} icon={Save} label="Save as draft" hint="Only you can see it" />
              <WhenOption active={when === "now"} onClick={() => setWhen("now")} icon={Send} label="Publish now" hint="Goes live immediately" />
              <WhenOption active={when === "schedule"} onClick={() => setWhen("schedule")} icon={CalendarClock} label="Schedule" hint="Goes live at a set time" />
              {when === "schedule" && (
                <input
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus-ring"
                />
              )}
            </div>
          </Panel>

          <Panel title="Who can see it">
            <div className="grid grid-cols-2 gap-2">
              <VisibilityOption active={visibility === "Public"} onClick={() => setVisibility("Public")} icon={Globe} label="Public" hint="Anyone online" />
              <VisibilityOption active={visibility === "Internal"} onClick={() => setVisibility("Internal")} icon={Lock} label="Internal" hint="Staff only" />
            </div>
          </Panel>

          <Panel title="Category">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus-ring"
            >
              <option value="">Uncategorised</option>
              {categories.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.category_name}
                </option>
              ))}
            </select>
            <div className="mt-2 flex items-center gap-1.5">
              <Input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") { e.preventDefault(); void addCategory(); }
                }}
                placeholder="New category…"
                className="h-8 text-sm"
              />
              <button
                type="button"
                onClick={() => void addCategory()}
                disabled={addingCategory || !newCategory.trim()}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink-800 text-white transition hover:bg-ink-700 disabled:opacity-40 focus-ring"
                title="Add category"
              >
                {addingCategory ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              </button>
            </div>
          </Panel>

          <Panel title="Tags">
            <Input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="onboarding, payroll, tips"
            />
            <p className="mt-1.5 text-[11px] text-muted-foreground">Separate tags with commas.</p>
          </Panel>

          <Panel title="Search preview">
            <textarea
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              placeholder="How this post reads in search results (defaults to the summary)."
              rows={3}
              className="w-full resize-none rounded-lg border border-border bg-card px-3 py-2 text-sm text-muted-foreground placeholder:text-muted-foreground focus-ring"
            />
          </Panel>
        </aside>
      </div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

function WhenOption({
  active,
  onClick,
  icon: Icon,
  label,
  hint,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof Save;
  label: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 rounded-xl border px-3 py-2 text-left transition focus-ring",
        active ? "border-primary/50 bg-primary/10 ring-1 ring-primary/30" : "border-border bg-card hover:bg-muted/50",
      )}
    >
      <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg", active ? "bg-ink-800 text-white" : "bg-muted text-muted-foreground")}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-foreground">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
    </button>
  );
}

function VisibilityOption({
  active,
  onClick,
  icon: Icon,
  label,
  hint,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof Globe;
  label: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-col items-start gap-0.5 rounded-xl border px-3 py-2.5 text-left transition focus-ring",
        active ? "border-primary/50 bg-primary/10 ring-1 ring-primary/30" : "border-border bg-card hover:bg-muted/50",
      )}
    >
      <Icon className={cn("h-4 w-4", active ? "text-foreground" : "text-muted-foreground")} />
      <span className="text-sm font-medium text-foreground">{label}</span>
      <span className="text-[11px] text-muted-foreground">{hint}</span>
    </button>
  );
}

function CoverField({ value, onChange, title }: { value: string; onChange: (v: string) => void; title: string }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handle = (file: File) => {
    setErr(null);
    const fd = new FormData();
    fd.append("file", file);
    start(async () => {
      const r = await uploadBlogImage(fd);
      if (r.error) return setErr(r.error);
      if (r.url) onChange(r.url);
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-dashed border-border bg-muted/40 transition hover:border-muted-foreground/40 focus-ring"
      >
        {value ? (
          <ProductThumb src={value} name={title} size="xl" rounded="rounded-xl" />
        ) : (
          <span className="grid h-full w-full place-items-center text-muted-foreground">
            <ImageIcon className="h-7 w-7" />
          </span>
        )}
        {pending && (
          <span className="absolute inset-0 grid place-items-center bg-ink-900/40">
            <Loader2 className="h-5 w-5 animate-spin text-white" />
          </span>
        )}
      </button>
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={pending}
          className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-chip bg-ink-800 px-3 text-xs font-semibold text-white transition hover:bg-ink-700 disabled:opacity-60 focus-ring"
        >
          <Upload className="h-3.5 w-3.5" />
          {value ? "Replace" : "Upload"}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="inline-flex h-8 items-center gap-1.5 rounded-chip border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition hover:bg-muted focus-ring"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>
      {err && <p className="text-[11px] text-red-600">{err}</p>}
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) handle(f);
        }}
      />
    </div>
  );
}

export default function ComposePage() {
  return (
    <Suspense fallback={<div className="grid min-h-[60vh] place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>}>
      <ComposeInner />
    </Suspense>
  );
}
