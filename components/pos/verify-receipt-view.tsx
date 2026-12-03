"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, ShieldX, Loader2, RotateCcw } from "lucide-react";

type VerifiedReceipt = {
  found: true;
  receipt_no: string;
  company: string;
  posting_date: string;
  posting_time: string;
  currency: string;
  is_return: boolean;
  total_qty: number;
  grand_total: number;
  tax_amount: number;
  net_total: number;
  fiscal_receipt_no: string | null;
  items: Array<{ item_name: string; qty: number; uom: string; rate: number; amount: number }>;
};
type Result = VerifiedReceipt | { found: false };

export function VerifyReceiptView({ token }: { token: string }) {
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/verify-receipt/${encodeURIComponent(token)}`, { cache: "no-store" });
        const data = await res.json();
        if (active) setResult(data);
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [token]);

  const money = (n: number, cur: string) =>
    `${cur} ${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="min-h-screen bg-muted/30 px-4 py-10">
      <div className="mx-auto max-w-md">
        <div className="mb-6 text-center">
          <h1 className="text-lg font-semibold text-foreground">Receipt check</h1>
          <p className="text-sm text-muted-foreground">Confirm a Colossal Hub receipt is genuine</p>
        </div>

        {loading ? (
          <div className="grid h-48 place-items-center rounded-2xl border bg-card text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : error || !result ? (
          <StatusCard tone="bad" icon={<ShieldX className="h-7 w-7" />} title="Couldn't check this receipt" body="Something went wrong. Please try again." />
        ) : !result.found ? (
          <StatusCard tone="bad" icon={<ShieldX className="h-7 w-7" />} title="Not a recognised receipt" body="This code doesn't match any receipt. It may be mistyped, or the receipt may have been voided." />
        ) : (
          <div className="overflow-hidden rounded-2xl border bg-card">
            <div className={`flex items-center gap-3 px-5 py-4 ${result.is_return ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}>
              {result.is_return ? <RotateCcw className="h-7 w-7" /> : <BadgeCheck className="h-7 w-7" />}
              <div>
                <p className="text-sm font-semibold">{result.is_return ? "Genuine refund" : "Genuine receipt"}</p>
                <p className="text-xs opacity-80">Issued by {result.company}</p>
              </div>
            </div>
            <div className="space-y-3 px-5 py-4">
              <Row label="Receipt" value={result.receipt_no} />
              <Row label="Date" value={`${result.posting_date}${result.posting_time ? ` · ${result.posting_time.slice(0, 5)}` : ""}`} />
              {result.fiscal_receipt_no && <Row label="Fiscal number" value={result.fiscal_receipt_no} />}
              <div className="border-t pt-3">
                <ul className="space-y-1.5">
                  {result.items.map((it, i) => (
                    <li key={i} className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="min-w-0 flex-1 truncate text-foreground">{it.item_name}</span>
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{it.qty} {it.uom} × {money(it.rate, result.currency)}</span>
                      <span className="shrink-0 w-24 text-right tabular-nums">{money(it.amount, result.currency)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1 border-t pt-3 text-sm">
                <Row label="Subtotal" value={money(result.net_total, result.currency)} subtle />
                {result.tax_amount > 0 && <Row label="Tax" value={money(result.tax_amount, result.currency)} subtle />}
                <div className="flex items-baseline justify-between pt-1">
                  <span className="text-sm font-semibold text-foreground">{result.is_return ? "Refunded" : "Total"}</span>
                  <span className="text-lg font-semibold tabular-nums text-foreground">{money(result.grand_total, result.currency)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-xs text-muted-foreground">Colossal Hub · receipt verification</p>
      </div>
    </div>
  );
}

function Row({ label, value, subtle }: { label: string; value: string; subtle?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`text-sm tabular-nums ${subtle ? "text-muted-foreground" : "font-medium text-foreground"}`}>{value}</span>
    </div>
  );
}

function StatusCard({ tone, icon, title, body }: { tone: "bad"; icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-2xl border bg-card p-6 text-center">
      <div className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${tone === "bad" ? "bg-red-50 text-red-600" : ""}`}>{icon}</div>
      <h2 className="mt-4 text-base font-semibold text-foreground">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
