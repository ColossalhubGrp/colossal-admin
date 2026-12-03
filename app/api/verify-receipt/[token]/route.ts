import { NextResponse } from "next/server";
import { frappeCall, FrappeRequestError } from "@/lib/frappe/client";

/**
 * GET /api/verify-receipt/<token>
 *
 * PUBLIC endpoint — no session required. Backend method is whitelisted with
 * allow_guest=True; the token printed on the receipt is the authorisation
 * (~160 bits of entropy). Uses the Next.js server's service key and sends no
 * user auth, so anonymous browser visitors (a customer scanning the QR on
 * their receipt) succeed.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  if (!token) {
    return NextResponse.json({ error: "token is required." }, { status: 400 });
  }
  try {
    const data = await frappeCall({
      method: "colossal_stock.api.receipt_verify.verify",
      verb: "GET",
      args: { token },
      as: "guest",
    });
    return NextResponse.json(data);
  } catch (err) {
    if (err instanceof FrappeRequestError) {
      return NextResponse.json({ error: err.message }, { status: err.status || 500 });
    }
    console.error("[verify-receipt] failed:", err);
    return NextResponse.json({ error: "Server error." }, { status: 500 });
  }
}
