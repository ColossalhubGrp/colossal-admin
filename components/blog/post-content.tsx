import { cn } from "@/lib/cn";

/**
 * Renders a post's rich-text body. Content is authored only by trusted staff
 * (HR admins) through the in-app editor, never by the public, so we render the
 * stored HTML directly inside a branded `prose` container.
 */
export function PostContent({ html, className }: { html: string | null | undefined; className?: string }) {
  return (
    <div
      className={cn(
        // `dark:prose-invert` flips headings/body/code/quotes for dark mode.
        "prose dark:prose-invert max-w-none",
        "prose-headings:font-semibold prose-headings:tracking-tight",
        "prose-a:text-green-600 dark:prose-a:text-green-400 prose-a:font-medium",
        "prose-img:rounded-2xl prose-img:border prose-img:border-border prose-img:shadow-sm",
        "prose-blockquote:border-l-mint-400 prose-blockquote:not-italic",
        "prose-pre:rounded-xl",
        className,
      )}
      dangerouslySetInnerHTML={{ __html: html || "" }}
    />
  );
}
