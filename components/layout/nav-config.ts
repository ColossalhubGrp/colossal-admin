import { Newspaper, Megaphone, type LucideIcon } from "lucide-react";

import type { RoleGroup } from "@/lib/frappe/roles";

export type NavChild = {
  label: string;
  href: string;
  external?: boolean;
  /** Role bundle required to see this child item. Omit for "any signed-in
   *  user can see it" (e.g. own profile, own dashboard). */
  requires?: RoleGroup;
  /** Extra pathname prefixes that should also light up this child as
   *  active. Needed when the "canonical" href lives at a search-param
   *  variant of the parent (e.g. `/accounting?s=reports`) but deep
   *  routes under a different pathname (`/accounting/reports/*`)
   *  logically belong to the same section. */
  matchPrefixes?: string[];
  /** Hidden for tenant sessions. The nao-backed Intelligence surfaces
   *  only recognise control-site sign-ins (their pages redirect tenants
   *  to /analytics/ask), so tenants shouldn't be offered the links. */
  controlSiteOnly?: boolean;
};
export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  external?: boolean;
  children?: NavChild[];
  /** Same semantics as NavChild.requires — applies to the top-level item. */
  requires?: RoleGroup;
  /** Module is on the roadmap but not built — sidebar shows a "Soon"
   *  chip, hides children, and the route renders a coming-soon page. */
  soon?: boolean;
};

/**
 * Section groups rendered as uppercase labels in the sidebar rail.
 * Ordered — this is the top-to-bottom reading order.
 *
 * Picked for a small-org mental model: one operator typically scans the
 * sidebar left-to-right the first few days, and these labels mirror the
 * question "what am I about to do?" more cleanly than product names.
 */
export type NavGroupId =
  | "workspace"
  | "people"
  | "operations"
  | "finance"
  | "intelligence"
  | "admin";

export const NAV_GROUPS: Array<{ id: NavGroupId; label: string }> = [
  { id: "workspace",    label: "Workspace" },
  { id: "people",       label: "People" },
  { id: "operations",   label: "Operations" },
  { id: "finance",      label: "Finance" },
  { id: "intelligence", label: "Intelligence" },
  { id: "admin",        label: "Admin" },
];

/**
 * Assigns each top-level NavItem.label to a group id. Items without an
 * entry fall through to "workspace" so a new entry is never silently
 * dropped from the rail.
 */
export const GROUP_BY_ITEM: Record<string, NavGroupId> = {
  "Home": "workspace",
  "My Workspace": "workspace",
  "My Team": "workspace",
  "Blog": "workspace",
  "Marketing": "workspace",

  "Employee": "people",
  "People": "people",
  "Recruit": "people",
  "Payroll": "people",
  "Loans": "people",

  "Sales": "operations",
  "Stock": "operations",
  "Buying": "operations",
  "Manufacturing": "operations",

  "Accounting": "finance",
  "Audit": "finance",

  "Intelligence": "intelligence",
  "Data": "intelligence",

  "Platform": "admin",
  "Configuration": "admin",
};

/**
 * Top-level workspace nav. Employee, Payroll and Loans are their own products —
 * they sit alongside HR so a customer can subscribe to one without the other.
 * The `requires` field maps each entry to one of the SRS-named role bundles in
 * lib/frappe/roles.ts; the sidebar filters this list against the signed-in
 * user's roles before rendering.
 */
export const NAV: NavItem[] = [
  // Colossal Hub admin console — a vendor-only tool, separate from the
  // tenant app. It exposes exactly two surfaces: the blog newsroom and the
  // AI marketing team. Both talk to the control-plane site and are gated
  // inside their pages too.

  // Blog newsroom — write, schedule and publish posts for the public blog
  // (which readers see on colossalhub.com/blog).
  { label: "Blog", href: "/newsroom", icon: Newspaper, requires: "HR_ANY" },

  // Marketing team — AI-drafted daily social posts in an approval queue.
  { label: "Marketing", href: "/marketing", icon: Megaphone, requires: "HR_ADMIN" },
];
