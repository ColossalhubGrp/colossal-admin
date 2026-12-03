/**
 * Resolve a Frappe file path (/files/…) to an absolute URL for <img>.
 * Client-safe (no server-only deps) so it can be used in both the public
 * server pages and the in-app client views.
 */
export function resolveImage(raw: string | null | undefined): string | null {
  if (!raw) return null;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  if (raw.startsWith("/")) {
    const base =
      process.env.NEXT_PUBLIC_FRAPPE_URL || process.env.FRAPPE_URL || "http://localhost:8000";
    try {
      return new URL(raw, base).toString();
    } catch {
      return null;
    }
  }
  return null;
}
