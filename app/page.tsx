import { redirect } from "next/navigation";

/**
 * Root landing for the Colossal Hub admin console. There are only two
 * surfaces (blog newsroom + marketing); send signed-in staff to Marketing.
 * Anonymous users are pulled to /login by the middleware first.
 */
export default function RootPage(): never {
  redirect("/marketing");
}
