"use client";

import { useRef, useState, useTransition } from "react";
import type { LucideIcon } from "lucide-react";
import { Image as ImageIcon, Upload, X, Loader2 } from "lucide-react";
import { publicEnv } from "@/lib/env";
import { cn } from "@/lib/cn";
import { uploadProductImage } from "@/app/(workspace)/stock/upload-actions";

/* ──────────────────────────────────────────────────────────────────────
 * Shared visual language for the Stock + POS surfaces. Brand tokens only:
 * ink (navy) primary, mint accent, ash neutrals, rounded-card / rounded-chip.
 * ────────────────────────────────────────────────────────────────────── */

/** Turn a Frappe file path (/files/…) into an absolute URL the browser can load. */
export function resolveFrappeUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  if (raw.startsWith("/")) {
    try {
      return new URL(raw, publicEnv.NEXT_PUBLIC_FRAPPE_URL).toString();
    } catch {
      return null;
    }
  }
  return null;
}

function initials(name: string): string {
  return (name || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

/** A product thumbnail that degrades to a tasteful initial tile. */
export function ProductThumb({
  src,
  name,
  size = "md",
  className,
  rounded = "rounded-xl",
}: {
  src?: string | null;
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  rounded?: string;
}) {
  const [broken, setBroken] = useState(false);
  const url = broken ? null : resolveFrappeUrl(src);
  const dims = { sm: "h-9 w-9", md: "h-12 w-12", lg: "h-16 w-16", xl: "h-full w-full" }[size];
  const text = { sm: "text-xs", md: "text-sm", lg: "text-base", xl: "text-2xl" }[size];
  return (
    <div className={cn("relative shrink-0 overflow-hidden bg-ink-50", rounded, dims, className)}>
      {url ? (
        // Frappe-hosted image; trusted the same way the rest of the app trusts file_urls.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" onError={() => setBroken(true)} />
      ) : (
        <div className="grid h-full w-full place-items-center bg-gradient-to-br from-ink-50 to-mint-50 text-ink-700">
          {name ? <span className={cn("font-semibold", text)}>{initials(name)}</span> : <ImageIcon className="h-1/2 w-1/2 text-ash-400" />}
        </div>
      )}
    </div>
  );
}

/** A contained segmented tab control — one rounded track, active segment lifted. */
export function SegmentedTabs<T extends string>({
  tabs,
  value,
  onChange,
  size = "md",
}: {
  tabs: Array<{ id: T; label: string; icon?: LucideIcon }>;
  value: T;
  onChange: (id: T) => void;
  size?: "sm" | "md";
}) {
  const pad = size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-sm";
  return (
    <div className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-border bg-muted/50 p-1">
      {tabs.map((t) => {
        const Icon = t.icon;
        const active = value === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            aria-pressed={active}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg font-medium transition focus-ring",
              pad,
              active
                ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                : "text-muted-foreground hover:text-foreground hover:bg-card/60",
            )}
          >
            {Icon && <Icon className="h-4 w-4" />}
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

/** Headline KPI tile. */
export function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: LucideIcon;
  tone?: "default" | "accent" | "warn" | "danger";
}) {
  const tones = {
    default: "border-border bg-card",
    accent: "border-mint-200 bg-mint-50/50",
    warn: "border-amber-200 bg-amber-50/60",
    danger: "border-red-200 bg-red-50/50",
  }[tone];
  const valTone = {
    default: "text-foreground",
    accent: "text-ink-800",
    warn: "text-amber-700",
    danger: "text-red-700",
  }[tone];
  const iconTone = {
    default: "bg-ink-50 text-ink-700",
    accent: "bg-mint-100 text-green-700",
    warn: "bg-amber-100 text-amber-700",
    danger: "bg-red-100 text-red-700",
  }[tone];
  return (
    <div className={cn("flex items-start gap-3 rounded-2xl border p-4", tones)}>
      {Icon && (
        <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", iconTone)}>
          <Icon className="h-4 w-4" />
        </span>
      )}
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className={cn("mt-0.5 truncate text-xl font-bold tabular-nums", valTone)}>{value}</p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}

/** Soft section card with an optional titled header. */
export function Panel({
  title,
  icon: Icon,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode;
  icon?: LucideIcon;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-2xl border border-border bg-card", className)}>
      {(title || action) && (
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          {Icon && <Icon className="h-4 w-4 text-ink-600" />}
          {title && <h3 className="text-sm font-semibold text-foreground">{title}</h3>}
          {action && <div className="ml-auto">{action}</div>}
        </div>
      )}
      <div className={cn(bodyClassName)}>{children}</div>
    </section>
  );
}

/** Compact product-image uploader for item forms. Writes a file_url string. */
export function ProductImagePicker({
  value,
  onChange,
  name,
}: {
  value: string;
  onChange: (url: string) => void;
  name: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    setError(null);
    const fd = new FormData();
    fd.append("file", file);
    start(async () => {
      const r = await uploadProductImage(fd);
      if (r.error) return setError(r.error);
      if (r.url) onChange(r.url);
    });
  };

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="group relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-dashed border-border bg-ink-50/40 transition hover:border-ink-300 focus-ring"
        aria-label={value ? "Replace product photo" : "Add product photo"}
      >
        <ProductThumb src={value} name={name} size="xl" rounded="rounded-xl" />
        {pending && (
          <span className="absolute inset-0 grid place-items-center bg-ink-900/40">
            <Loader2 className="h-4 w-4 animate-spin text-white" />
          </span>
        )}
        {!value && !pending && (
          <span className="absolute inset-0 grid place-items-center text-ash-400">
            <Upload className="h-5 w-5" />
          </span>
        )}
      </button>
      <div className="flex flex-col gap-1">
        <div className="flex gap-1.5">
          <button type="button" onClick={() => fileRef.current?.click()} disabled={pending}
            className="inline-flex h-8 items-center gap-1.5 rounded-chip bg-ink-800 px-3 text-xs font-semibold text-white transition hover:bg-ink-700 disabled:opacity-60 focus-ring">
            <Upload className="h-3.5 w-3.5" />{value ? "Replace" : "Add photo"}
          </button>
          {value && !pending && (
            <button type="button" onClick={() => onChange("")}
              className="inline-flex h-8 items-center gap-1.5 rounded-chip border border-border bg-card px-2.5 text-xs font-medium text-ash-700 transition hover:bg-muted focus-ring">
              <X className="h-3.5 w-3.5" />Clear
            </button>
          )}
        </div>
        <p className="text-[11px] text-ash-500">JPEG, PNG or WebP, up to 5MB.</p>
        {error && <p className="text-[11px] text-red-600">{error}</p>}
      </div>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) handleFile(f); }} tabIndex={-1} aria-hidden />
      <input type="hidden" id={name} name={name} value={value} readOnly />
    </div>
  );
}
