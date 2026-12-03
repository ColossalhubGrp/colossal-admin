/** Prose date in British English, e.g. "3 December 2026". Brand rule. */
export function proseDate(raw: string | null | undefined): string {
  if (!raw) return "";
  const d = new Date(raw.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export function readingLabel(minutes: number | null | undefined): string {
  const m = Math.max(1, Number(minutes || 0) || 1);
  return `${m} min read`;
}
