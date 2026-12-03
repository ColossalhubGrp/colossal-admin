"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Megaphone,
  Loader2,
  ArrowLeft,
  Linkedin,
  Facebook,
  Instagram,
  Music2,
  Newspaper,
  Lock,
} from "lucide-react";
import { apiClient } from "@/lib/recruitment/api-client";
import { fetchIsMarketingAdmin } from "@/lib/marketing/access";
import { toast } from "@/components/ui/sonner";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { MarketingSettings } from "@/lib/marketing/types";
import { cn } from "@/lib/cn";

const PLATFORMS = [
  { key: "enable_blog", label: "Blog", icon: Newspaper },
  { key: "enable_linkedin", label: "LinkedIn", icon: Linkedin },
  { key: "enable_facebook", label: "Facebook", icon: Facebook },
  { key: "enable_instagram", label: "Instagram", icon: Instagram },
  { key: "enable_tiktok", label: "TikTok", icon: Music2 },
] as const;

export default function MarketingSettingsPage() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [s, setS] = useState<MarketingSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetchIsMarketingAdmin().then(async (admin) => {
      setIsAdmin(admin);
      if (admin) {
        try {
          const res = await apiClient.apiCall<MarketingSettings>(
            "recruitment_app.api.marketing.get_settings",
          );
          setS(res);
        } catch {
          setS(null);
        }
      }
      setLoading(false);
    });
  }, []);

  const set = <K extends keyof MarketingSettings>(k: K, v: MarketingSettings[K]) =>
    setS((cur) => (cur ? { ...cur, [k]: v } : cur));

  const toggle = (k: keyof MarketingSettings) =>
    setS((cur) => (cur ? { ...cur, [k]: cur[k] ? 0 : 1 } : cur));

  const save = async () => {
    if (!s) return;
    setSaving(true);
    try {
      const res = await apiClient.apiCall<MarketingSettings>(
        "recruitment_app.api.marketing.save_settings",
        {
          enabled: s.enabled,
          auto_generate_daily: s.auto_generate_daily,
          generate_images: s.generate_images,
          image_provider: s.image_provider,
          llm_model: s.llm_model || "",
          enable_blog: s.enable_blog,
          enable_linkedin: s.enable_linkedin,
          enable_facebook: s.enable_facebook,
          enable_instagram: s.enable_instagram,
          enable_tiktok: s.enable_tiktok,
          product_context: s.product_context || "",
          brand_voice: s.brand_voice || "",
          posting_time: s.posting_time || "",
        },
      );
      setS(res);
      toast.success("Settings saved.");
      // Return to the marketing dashboard so saving clearly "finishes"
      // rather than leaving the person stranded on the settings page.
      router.push("/marketing");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save.");
    } finally {
      setSaving(false);
    }
  };

  if (isAdmin === null || loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isAdmin || !s) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <PageHeader icon={Megaphone} crumb="Marketing" title="Settings" />
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center">
          <Lock className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-sm font-medium text-foreground">This is for your marketing admins</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        icon={Megaphone}
        crumb="Marketing · Settings"
        title="Marketing settings"
        subtitle="Decide what the team makes, which platforms it covers and the voice it uses."
        actions={
          <Button onClick={() => void save()} disabled={saving}>
            {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
            Save settings
          </Button>
        }
      />

      <Link href="/marketing" className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Back to marketing
      </Link>

      <Section title="The team" desc="Turn the whole team on or off, and let it work on its own.">
        <ToggleRow
          label="Marketing team is on"
          desc="When off, no posts are drafted."
          on={!!s.enabled}
          onClick={() => toggle("enabled")}
        />
        <ToggleRow
          label="Draft a set every morning"
          desc="A fresh set waits for you to review each day."
          on={!!s.auto_generate_daily}
          onClick={() => toggle("auto_generate_daily")}
        />
        <Field label="When to draft each day">
          <Input
            type="time"
            className="max-w-[160px]"
            value={(s.posting_time || "08:00:00").slice(0, 5)}
            onChange={(e) => set("posting_time", `${e.target.value}:00`)}
          />
        </Field>
      </Section>

      <Section title="Platforms" desc="Pick where the team creates posts.">
        <div className="grid gap-2.5 sm:grid-cols-2">
          {PLATFORMS.map((p) => {
            const PIcon = p.icon;
            const on = !!s[p.key];
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => toggle(p.key)}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition focus-ring",
                  on
                    ? "border-primary/40 bg-primary/5"
                    : "border-border bg-card hover:bg-muted/40",
                )}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      "grid h-8 w-8 place-items-center rounded-lg",
                      on ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
                    )}
                  >
                    <PIcon className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-medium text-foreground">{p.label}</span>
                </span>
                <Pill on={on} />
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Pictures" desc="Every post comes with a brand-locked graphic. You can also let the team draft an extra AI picture for the brief (needs an image key).">
        <ToggleRow
          label="Also draft an AI picture"
          desc="Optional — a photo-style image alongside the brand graphic."
          on={!!s.generate_images}
          onClick={() => toggle("generate_images")}
        />
      </Section>

      <Section title="Voice & product" desc="Tell the team what you offer and how you want to sound. The brand rules are always applied on top of this.">
        <Field label="What Colossal Hub is (for context)">
          <Textarea
            rows={5}
            value={s.product_context || ""}
            onChange={(e) => set("product_context", e.target.value)}
            placeholder="Colossal Hub helps busy teams run their people and their business in one place…"
          />
        </Field>
        <Field label="Voice notes (optional)">
          <Textarea
            rows={3}
            value={s.brand_voice || ""}
            onChange={(e) => set("brand_voice", e.target.value)}
            placeholder="Warm, plain-spoken, confident. Speak to the person, not the system."
          />
        </Field>
      </Section>

      <div className="flex justify-end">
        <Button onClick={() => void save()} disabled={saving}>
          {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
          Save settings
        </Button>
      </div>
    </div>
  );
}

function Section({
  title,
  desc,
  children,
}: {
  title: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      <p className="mt-0.5 text-sm text-muted-foreground">{desc}</p>
      <div className="mt-4 flex flex-col gap-4">{children}</div>
    </section>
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

function ToggleRow({
  label,
  desc,
  on,
  onClick,
}: {
  label: string;
  desc: string;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={onClick}
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition focus-ring",
          on ? "bg-primary" : "bg-ash-300 dark:bg-muted",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition",
            on ? "left-[22px]" : "left-0.5",
          )}
        />
      </button>
    </div>
  );
}

function Pill({ on }: { on: boolean }) {
  return (
    <span
      className={cn(
        "rounded-chip px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        on
          ? "bg-primary/10 text-primary ring-primary/20"
          : "bg-ash-100 text-muted-foreground ring-ash-200",
      )}
    >
      {on ? "On" : "Off"}
    </span>
  );
}
