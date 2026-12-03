"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Clock, Loader2, Globe, Lock, Pencil } from "lucide-react";
import { apiClient } from "@/lib/recruitment/api-client";
import { fetchIsBlogAuthor } from "@/lib/blog/access";
import { PostContent } from "@/components/blog/post-content";
import { TagRow } from "@/components/blog/post-card";
import { proseDate, readingLabel } from "@/lib/blog/format";
import { resolveImage } from "@/lib/blog/image";
import { Button } from "@/components/ui/button";
import type { BlogPost } from "@/lib/blog/types";

export default function InAppPostView() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isAuthor, setIsAuthor] = useState(false);

  useEffect(() => {
    void fetchIsBlogAuthor().then(setIsAuthor);
  }, []);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    apiClient
      .apiCall<BlogPost>("recruitment_app.api.blog.get_post", { slug })
      .then((p) => setPost(p))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (notFound || !post) {
    return (
      <div className="flex flex-col items-center gap-3 p-12 text-center">
        <p className="text-base font-medium text-foreground">We couldn’t find that post</p>
        <Link href="/newsroom">
          <Button variant="outline">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to the blog
          </Button>
        </Link>
      </div>
    );
  }

  const cover = resolveImage(post.cover_image);
  const date = post.published_on || post.scheduled_for;

  return (
    <div className="p-6">
      <article className="mx-auto flex max-w-3xl flex-col gap-6">
        <div className="flex items-center justify-between">
          <Link
            href="/newsroom"
            className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-foreground focus-ring rounded-lg"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to the blog
          </Link>
          {isAuthor && (
            <Link href={`/newsroom/compose?id=${encodeURIComponent(post.name)}`}>
              <Button variant="outline" size="sm">
                <Pencil className="mr-1.5 h-4 w-4" />
                Edit
              </Button>
            </Link>
          )}
        </div>

        <header className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {post.category_name && (
              <span className="rounded-chip bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-700 dark:text-green-300">
                {post.category_name}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              {post.visibility === "Public" ? <Globe className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              {post.visibility === "Public" ? "Public" : "Internal — staff only"}
            </span>
          </div>
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-foreground text-balance">
            {post.title}
          </h1>
          {post.excerpt && <p className="text-lg text-muted-foreground">{post.excerpt}</p>}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {post.author_name && <span className="font-medium text-foreground">{post.author_name}</span>}
            {date && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4" />
                {proseDate(date)}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              {readingLabel(post.reading_minutes)}
            </span>
          </div>
        </header>

        {cover && (
          <div className="overflow-hidden rounded-2xl border border-border shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover} alt="" className="aspect-[16/9] w-full object-cover" />
          </div>
        )}

        <PostContent html={post.content} />
        <TagRow tags={post.tags} className="pt-2" />
      </article>
    </div>
  );
}
