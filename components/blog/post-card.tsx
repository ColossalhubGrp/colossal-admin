import Link from "next/link";
import { CalendarDays, Clock, ImageIcon } from "lucide-react";
import type { BlogPostSummary } from "@/lib/blog/types";
import { resolveImage } from "@/lib/blog/image";
import { proseDate, readingLabel } from "@/lib/blog/format";
import { cn } from "@/lib/cn";

export function PostCard({ post, href }: { post: BlogPostSummary; href: string }) {
  const cover = resolveImage(post.cover_image);
  const date = post.published_on || post.scheduled_for;
  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-ring"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            alt=""
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-muted-foreground">
            <ImageIcon className="h-10 w-10" />
          </div>
        )}
        {post.category_name && (
          <span className="absolute left-3 top-3 rounded-chip bg-card/90 px-2.5 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur">
            {post.category_name}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="text-lg font-semibold leading-snug tracking-tight text-foreground text-balance group-hover:text-foreground">
          {post.title}
        </h3>
        {post.excerpt && <p className="line-clamp-3 flex-1 text-sm text-muted-foreground">{post.excerpt}</p>}
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {date && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" />
              {proseDate(date)}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            {readingLabel(post.reading_minutes)}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function TagRow({ tags, className }: { tags: string[]; className?: string }) {
  if (!tags?.length) return null;
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {tags.map((t) => (
        <span key={t} className="rounded-chip bg-green-500/10 px-2.5 py-1 text-xs font-medium text-green-700 dark:text-green-300">
          #{t}
        </span>
      ))}
    </div>
  );
}
