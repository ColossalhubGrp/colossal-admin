import { apiClient } from "@/lib/recruitment/api-client";

/**
 * Client-safe author check for the blog.
 *
 * `lib/frappe/roles.ts` is `server-only`, so client components can't call
 * `getMyAccess()`. We read the signed-in user's roles via the commonly
 * allowlisted `me.my_roles` method and compare against the HR-admin set
 * (mirrors ROLE_GROUPS.HR_ADMIN and the backend's AUTHOR_ROLES). The backend
 * re-checks every write, so this only decides what UI to show.
 */
const HR_ADMIN_ROLES = ["HR Director", "HR Manager", "System Manager", "IT Admin"];

export async function fetchIsBlogAuthor(): Promise<boolean> {
  try {
    const r = await apiClient.apiCall<{ roles?: string[] }>("recruitment_app.api.me.my_roles");
    const roles = new Set(r.roles || []);
    return HR_ADMIN_ROLES.some((role) => roles.has(role));
  } catch {
    return false;
  }
}
