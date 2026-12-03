import { apiClient } from "@/lib/recruitment/api-client";

/**
 * Client-safe admin check for the marketing team.
 *
 * `lib/frappe/roles.ts` is `server-only`, so client components read the
 * signed-in user's roles via the allowlisted `me.my_roles` method and compare
 * against the HR-admin set (mirrors the backend's AUTHOR_ROLES). The backend
 * re-checks every write, so this only decides what UI to show.
 */
const MARKETING_ADMIN_ROLES = [
  "HR Director",
  "HR Manager",
  "System Manager",
  "IT Admin",
];

export async function fetchIsMarketingAdmin(): Promise<boolean> {
  try {
    const r = await apiClient.apiCall<{ roles?: string[] }>(
      "recruitment_app.api.me.my_roles",
    );
    const roles = new Set(r.roles || []);
    return MARKETING_ADMIN_ROLES.some((role) => roles.has(role));
  } catch {
    return false;
  }
}
