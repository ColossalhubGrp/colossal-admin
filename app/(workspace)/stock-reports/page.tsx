"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BarChart3, Loader2, Search, Layers, Clock, ArrowLeftRight, BookOpen, Wallet, Warehouse as WarehouseIcon, Plus, ChevronRight, ChevronDown, LayoutDashboard, CalendarClock, AlertTriangle } from "lucide-react";
import { apiClient } from "@/lib/recruitment/api-client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type Tab = "overview" | "balance" | "asat" | "valuation" | "warehouses" | "ageing" | "movements" | "ledger";

const TABS: Array<{ id: Tab; label: string; icon: typeof BarChart3 }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "balance", label: "Stock balance", icon: Layers },
  { id: "asat", label: "Balance at a date", icon: CalendarClock },
  { id: "valuation", label: "Valuation", icon: Wallet },
  { id: "warehouses", label: "Warehouses", icon: WarehouseIcon },
  { id: "ageing", label: "Ageing", icon: Clock },
  { id: "movements", label: "Movements", icon: ArrowLeftRight },
  { id: "ledger", label: "Ledger", icon: BookOpen },
];

const CUR = "US$";
const money = (n: number | null | undefined) =>
  `${CUR} ${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const num = (n: number | null | undefined) =>
  Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 3 });

export default function StockReportsPage() {
  const [tab, setTab] = useState<Tab>("overview");
  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-ink-800 to-ink-600 text-white shadow-sm">
          <BarChart3 className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Stock reports</h1>
          <p className="text-sm text-muted-foreground">Balances, valuation and movement history, straight from the ledger</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                tab === t.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "overview" && <OverviewDashboard />}
      {tab === "balance" && <BalanceReport />}
      {tab === "asat" && <BalanceAsAtReport />}
      {tab === "valuation" && <ValuationReport />}
      {tab === "warehouses" && <WarehouseTreeReport />}
      {tab === "ageing" && <AgeingReport />}
      {tab === "movements" && <MovementsReport />}
      {tab === "ledger" && <LedgerReport />}
    </div>
  );
}

function useReport<T>(endpoint: string, params: Record<string, unknown>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stableParams = useMemo(() => params, deps);
  useEffect(() => {
    let active = true;
    setLoading(true);
    apiClient
      .apiCall<T>(endpoint, stableParams)
      .then((r) => active && setData(r))
      .catch(() => active && setData(null))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [endpoint, stableParams]);
  return { data, loading };
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="overflow-x-auto rounded-xl border">{children}</div>;
}
function Spin() {
  return (
    <div className="grid h-40 place-items-center text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin" />
    </div>
  );
}

// ── Overview dashboard ────────────────────────────────────────────────
type OverviewData = {
  total_value: number;
  items_tracked: number;
  stock_lines: number;
  warehouses: number;
  low_count: number;
  out_count: number;
  low: Array<{ item: string; item_code: string; item_name: string; uom: string; on_hand: number; reorder_level: number; shortfall: number }>;
  by_warehouse: Array<{ warehouse: string; warehouse_name: string; stock_value: number; lines: number }>;
  movements: Array<{ voucher_type: string; voucher_no: string; label: string; posting_date: string; amount: number }>;
};

function StatTile({ label, value, hint, accent, warn }: { label: string; value: React.ReactNode; hint?: string; accent?: boolean; warn?: boolean }) {
  return (
    <div className={`rounded-xl border p-4 ${warn ? "border-amber-300 bg-amber-50/60" : accent ? "border-primary/30 bg-primary/5" : "bg-card"}`}>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${warn ? "text-amber-700" : accent ? "text-primary" : "text-foreground"}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function OverviewDashboard() {
  const { data, loading } = useReport<OverviewData>("colossal_stock.api.reports.overview", {}, []);
  if (loading) return <Spin />;
  if (!data) return <p className="text-sm text-muted-foreground">Couldn&apos;t load the overview.</p>;
  const maxWh = Math.max(1, ...data.by_warehouse.map((w) => w.stock_value));
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Stock value" value={money(data.total_value)} hint={`${data.items_tracked} item${data.items_tracked === 1 ? "" : "s"} · ${data.stock_lines} line${data.stock_lines === 1 ? "" : "s"}`} accent />
        <StatTile label="Warehouses holding stock" value={num(data.warehouses)} />
        <StatTile label="Needs reordering" value={num(data.low_count)} hint="At or below reorder level" warn={data.low_count > 0} />
        <StatTile label="Out of stock" value={num(data.out_count)} hint="Nothing on hand" warn={data.out_count > 0} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Needs reordering */}
        <section className="flex flex-col gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground"><AlertTriangle className="h-4 w-4 text-amber-600" />Needs reordering</h3>
          {data.low.length === 0 ? (
            <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">Everything is above its reorder level.</p>
          ) : (
            <Card>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-2.5">Item</th>
                    <th className="px-4 py-2.5 text-right">On hand</th>
                    <th className="px-4 py-2.5 text-right">Reorder at</th>
                    <th className="px-4 py-2.5 text-right">Short by</th>
                  </tr>
                </thead>
                <tbody>
                  {data.low.map((r) => (
                    <tr key={r.item} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="px-4 py-2.5"><div className="font-medium text-foreground">{r.item_name}</div><div className="text-xs text-muted-foreground">{r.item_code}</div></td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-medium text-amber-700">{num(r.on_hand)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-muted-foreground">{num(r.reorder_level)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{num(r.shortfall)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </section>

        {/* Value by warehouse */}
        <section className="flex flex-col gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground"><WarehouseIcon className="h-4 w-4 text-muted-foreground" />Value by warehouse</h3>
          <Card>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-2.5">Warehouse</th>
                  <th className="px-4 py-2.5 text-right">Lines</th>
                  <th className="px-4 py-2.5 text-right">Value</th>
                </tr>
              </thead>
              <tbody>
                {data.by_warehouse.filter((w) => w.lines > 0).map((w) => (
                  <tr key={w.warehouse} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-foreground">{w.warehouse_name}</div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${(w.stock_value / maxWh) * 100}%` }} />
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-muted-foreground">{w.lines}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums font-medium">{money(w.stock_value)}</td>
                  </tr>
                ))}
                {data.by_warehouse.filter((w) => w.lines > 0).length === 0 && (
                  <tr><td colSpan={3} className="px-4 py-8 text-center text-muted-foreground">No stock on hand anywhere yet.</td></tr>
                )}
              </tbody>
            </table>
          </Card>
        </section>
      </div>

      {/* Latest movements */}
      <section className="flex flex-col gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground"><ArrowLeftRight className="h-4 w-4 text-muted-foreground" />Latest movements</h3>
        <Card>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Document</th>
                <th className="px-4 py-2.5">What happened</th>
                <th className="px-4 py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {data.movements.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">No movements yet.</td></tr>
              ) : data.movements.map((m) => (
                <tr key={m.voucher_no} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-2.5 whitespace-nowrap text-muted-foreground">{m.posting_date}</td>
                  <td className="px-4 py-2.5 font-medium text-foreground">{m.voucher_no}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{m.label}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{money(m.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </section>
    </div>
  );
}

// ── Balance as at a past date ─────────────────────────────────────────
type AsAtRow = { item: string; item_name: string; uom: string; warehouse: string; warehouse_name: string; actual_qty: number; valuation_rate: number; stock_value: number };

function BalanceAsAtReport() {
  const today = new Date().toISOString().slice(0, 10);
  const [picked, setPicked] = useState(today);
  const [onDate, setOnDate] = useState(today);
  const { data, loading } = useReport<{ rows: AsAtRow[]; total_value: number; on_date: string }>("colossal_stock.api.reports.balance_as_at", { on_date: onDate }, [onDate]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          As at the end of
          <Input type="date" value={picked} max={today} onChange={(e) => setPicked(e.target.value)} className="w-44" />
        </label>
        <Button onClick={() => setOnDate(picked)}><CalendarClock className="mr-1.5 h-4 w-4" />Show position</Button>
        {data && <p className="ml-auto text-sm text-muted-foreground">Total value <span className="font-semibold text-foreground tabular-nums">{money(data.total_value)}</span></p>}
      </div>
      {loading ? <Spin /> : !data || data.rows.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">No stock on hand as at {onDate}.</p>
      ) : (
        <Card>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-2.5">Item</th>
                <th className="px-4 py-2.5">Warehouse</th>
                <th className="px-4 py-2.5 text-right">On hand</th>
                <th className="px-4 py-2.5 text-right">Unit cost</th>
                <th className="px-4 py-2.5 text-right">Value</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r, i) => (
                <tr key={`${r.item}-${r.warehouse}-${i}`} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-2.5"><div className="font-medium text-foreground">{r.item_name}</div><div className="text-xs text-muted-foreground">{r.item}</div></td>
                  <td className="px-4 py-2.5 text-muted-foreground">{r.warehouse_name}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{num(r.actual_qty)} {r.uom}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-muted-foreground">{money(r.valuation_rate)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-medium">{money(r.stock_value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{value}</p>
    </div>
  );
}

type BalanceRow = {
  item: string;
  item_name: string;
  uom: string | null;
  warehouse: string;
  actual_qty: number;
  valuation_rate: number;
  stock_value: number;
};

function BalanceReport() {
  const [search, setSearch] = useState("");
  const { data, loading } = useReport<{ rows: BalanceRow[]; total_value: number }>(
    "colossal_stock.api.reports.balance",
    { search: search || undefined },
    [search],
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Tile label="Lines in stock" value={String(data?.rows.length ?? 0)} />
        <Tile label="Total stock value" value={money(data?.total_value)} />
        <div className="relative sm:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter items…" className="h-full pl-9" />
        </div>
      </div>
      <Card>
        {loading ? (
          <Spin />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-2.5">Item</th>
                <th className="px-4 py-2.5">Warehouse</th>
                <th className="px-4 py-2.5 text-right">On hand</th>
                <th className="px-4 py-2.5 text-right">Rate</th>
                <th className="px-4 py-2.5 text-right">Value</th>
              </tr>
            </thead>
            <tbody>
              {(data?.rows ?? []).length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">No stock.</td></tr>
              ) : (
                data!.rows.map((r, i) => (
                  <tr key={i} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-2.5"><span className="font-medium text-foreground">{r.item}</span><span className="ml-2 text-muted-foreground">{r.item_name}</span></td>
                    <td className="px-4 py-2.5 text-muted-foreground">{r.warehouse}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{num(r.actual_qty)} <span className="text-xs text-muted-foreground">{r.uom}</span></td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-muted-foreground">{money(r.valuation_rate)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums font-medium">{money(r.stock_value)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

function ValuationReport() {
  const { data, loading } = useReport<{
    by_warehouse: Array<{ warehouse: string; stock_value: number }>;
    by_group: Array<{ item_group: string; stock_value: number }>;
    total_value: number;
  }>("colossal_stock.api.reports.valuation_summary", {}, []);
  if (loading) return <Card><Spin /></Card>;
  const max = Math.max(1, ...(data?.by_warehouse ?? []).map((r) => r.stock_value), ...(data?.by_group ?? []).map((r) => r.stock_value));
  const Bars = ({ rows, keyName }: { rows: Array<Record<string, unknown>>; keyName: string }) => (
    <div className="flex flex-col gap-2">
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No data.</p>
      ) : (
        rows.map((r, i) => (
          <div key={i} className="flex items-center gap-3 text-sm">
            <span className="w-32 shrink-0 truncate text-muted-foreground">{String(r[keyName])}</span>
            <div className="h-5 flex-1 overflow-hidden rounded bg-muted">
              <div className="h-full rounded bg-primary/70" style={{ width: `${(Number(r.stock_value) / max) * 100}%` }} />
            </div>
            <span className="w-28 shrink-0 text-right tabular-nums">{money(Number(r.stock_value))}</span>
          </div>
        ))
      )}
    </div>
  );
  return (
    <div className="flex flex-col gap-4">
      <Tile label="Total stock value" value={money(data?.total_value)} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border bg-card p-4">
          <h2 className="mb-3 text-sm font-semibold text-foreground">Value by warehouse</h2>
          <Bars rows={data?.by_warehouse ?? []} keyName="warehouse" />
        </div>
        <div className="rounded-xl border bg-card p-4">
          <h2 className="mb-3 text-sm font-semibold text-foreground">Value by item group</h2>
          <Bars rows={data?.by_group ?? []} keyName="item_group" />
        </div>
      </div>
    </div>
  );
}

type AgeRow = {
  item: string;
  item_name: string;
  warehouse: string;
  total_qty: number;
  d0_30: number;
  d31_60: number;
  d61_90: number;
  d90_plus: number;
};

function AgeingReport() {
  const { data, loading } = useReport<{ rows: AgeRow[] }>("colossal_stock.api.reports.ageing", {}, []);
  return (
    <Card>
      {loading ? (
        <Spin />
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-2.5">Item</th>
              <th className="px-4 py-2.5">Warehouse</th>
              <th className="px-4 py-2.5 text-right">0–30d</th>
              <th className="px-4 py-2.5 text-right">31–60d</th>
              <th className="px-4 py-2.5 text-right">61–90d</th>
              <th className="px-4 py-2.5 text-right">90d+</th>
            </tr>
          </thead>
          <tbody>
            {(data?.rows ?? []).length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">No stock.</td></tr>
            ) : (
              data!.rows.map((r, i) => (
                <tr key={i} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-2.5"><span className="font-medium text-foreground">{r.item}</span><span className="ml-2 text-muted-foreground">{r.item_name}</span></td>
                  <td className="px-4 py-2.5 text-muted-foreground">{r.warehouse}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{num(r.d0_30)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{num(r.d31_60)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{num(r.d61_90)}</td>
                  <td className={`px-4 py-2.5 text-right tabular-nums ${r.d90_plus > 0 ? "font-medium text-amber-600" : "text-muted-foreground"}`}>{num(r.d90_plus)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}
    </Card>
  );
}

function MovementsReport() {
  const { data, loading } = useReport<{ rows: Array<{ voucher_type: string; voucher_no: string; label: string; posting_date: string; amount: number }> }>(
    "colossal_stock.api.reports.movements",
    { limit_page_length: 80 },
    [],
  );
  return (
    <Card>
      {loading ? (
        <Spin />
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-2.5">Date</th>
              <th className="px-4 py-2.5">Type</th>
              <th className="px-4 py-2.5">Reference</th>
              <th className="px-4 py-2.5 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {(data?.rows ?? []).length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">No movements.</td></tr>
            ) : (
              data!.rows.map((r, i) => (
                <tr key={i} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-2.5 text-muted-foreground">{r.posting_date}</td>
                  <td className="px-4 py-2.5"><span className="rounded bg-muted px-2 py-0.5 text-xs">{r.label}</span></td>
                  <td className="px-4 py-2.5 font-medium text-foreground">{r.voucher_no}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{money(r.amount)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}
    </Card>
  );
}

function LedgerReport() {
  const [item, setItem] = useState("");
  const [items, setItems] = useState<Array<{ name: string; item_code: string; item_name: string }>>([]);
  useEffect(() => {
    apiClient
      .apiCall<{ items: Array<{ name: string; item_code: string; item_name: string }> }>(
        "colossal_stock.api.items.list_items",
        { limit_page_length: 500 },
      )
      .then((r) => setItems(r.items || []))
      .catch(() => setItems([]));
  }, []);
  const { data, loading } = useReport<{ rows: Array<Record<string, unknown>> }>(
    "colossal_stock.api.reports.ledger",
    { item: item || undefined },
    [item],
  );
  return (
    <div className="flex flex-col gap-4">
      <select
        value={item}
        onChange={(e) => setItem(e.target.value)}
        className="h-9 w-full max-w-sm rounded-md border border-input bg-background px-3 text-sm"
      >
        <option value="">All items (most recent)</option>
        {items.map((i) => (
          <option key={i.name} value={i.name}>
            {i.item_code} — {i.item_name}
          </option>
        ))}
      </select>
      <Card>
        {loading ? (
          <Spin />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Item</th>
                <th className="px-4 py-2.5">Reference</th>
                <th className="px-4 py-2.5 text-right">Qty</th>
                <th className="px-4 py-2.5 text-right">Balance</th>
                <th className="px-4 py-2.5 text-right">Rate</th>
                <th className="px-4 py-2.5 text-right">Value</th>
              </tr>
            </thead>
            <tbody>
              {(data?.rows ?? []).length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">No entries.</td></tr>
              ) : (
                data!.rows.map((r, i) => {
                  const qty = Number(r.actual_qty);
                  return (
                    <tr key={i} className="border-b last:border-0 hover:bg-muted/30">
                      <td className="px-4 py-2.5 text-muted-foreground">{String(r.posting_date)}</td>
                      <td className="px-4 py-2.5 text-foreground">{String(r.item)}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{String(r.voucher_no)}</td>
                      <td className={`px-4 py-2.5 text-right tabular-nums ${qty < 0 ? "text-destructive" : "text-emerald-600"}`}>{qty > 0 ? "+" : ""}{num(qty)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{num(Number(r.qty_after_transaction))}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-muted-foreground">{money(Number(r.valuation_rate))}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{money(Number(r.stock_value))}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

type WhNode = {
  name: string;
  warehouse_name: string;
  is_group: 0 | 1;
  disabled: 0 | 1;
  stock_value: number;
  children: WhNode[];
};

function WarehouseTreeReport() {
  const [tree, setTree] = useState<WhNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [name, setName] = useState("");
  const [isGroup, setIsGroup] = useState(false);
  const [parent, setParent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await apiClient.apiCall<{ tree: WhNode[] }>("colossal_stock.api.stock.warehouse_tree", {});
      setTree(r.tree || []);
    } catch {
      setTree([]);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const groups = useMemo(() => {
    const out: string[] = [];
    const walk = (nodes: WhNode[]) => {
      for (const n of nodes) {
        if (n.is_group) {
          out.push(n.name);
          walk(n.children);
        }
      }
    };
    walk(tree);
    return out;
  }, [tree]);

  const create = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiClient.apiCall("colossal_stock.api.stock.create_warehouse", {
        warehouse_name: name.trim(),
        is_group: isGroup ? 1 : 0,
        parent_warehouse: parent || undefined,
      });
      setName("");
      setParent("");
      setIsGroup(false);
      void load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't create the warehouse.");
    } finally {
      setBusy(false);
    }
  };

  const Row = ({ node, depth }: { node: WhNode; depth: number }) => {
    const expanded = open[node.name] ?? true;
    return (
      <>
        <div
          className="flex items-center gap-2 border-b py-2 pr-3 last:border-0 hover:bg-muted/30"
          style={{ paddingLeft: `${12 + depth * 20}px` }}
        >
          {node.is_group ? (
            <button type="button" onClick={() => setOpen((o) => ({ ...o, [node.name]: !expanded }))} className="text-muted-foreground">
              {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
          ) : (
            <span className="inline-block w-4" />
          )}
          <WarehouseIcon className={`h-4 w-4 ${node.is_group ? "text-primary" : "text-muted-foreground"}`} />
          <span className={`text-sm ${node.is_group ? "font-semibold text-foreground" : "text-foreground"} ${node.disabled ? "opacity-50 line-through" : ""}`}>
            {node.warehouse_name}
          </span>
          {node.is_group ? <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase text-muted-foreground">group</span> : null}
          <span className="ml-auto tabular-nums text-sm text-muted-foreground">{money(node.stock_value)}</span>
        </div>
        {node.is_group && expanded && node.children.map((c) => <Row key={c.name} node={c} depth={depth + 1} />)}
      </>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-2 rounded-xl border bg-card p-4">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          New warehouse
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="w-52" />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Inside group
          <select value={parent} onChange={(e) => setParent(e.target.value)} className="h-9 w-48 rounded-md border border-input bg-background px-2 text-sm">
            <option value="">Top level</option>
            {groups.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm text-foreground">
          <input type="checkbox" checked={isGroup} onChange={(e) => setIsGroup(e.target.checked)} className="h-4 w-4 rounded border-input accent-primary" />
          Is a group
        </label>
        <Button onClick={create} disabled={!name.trim() || busy}>
          {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}
          Add
        </Button>
        {error && <p className="w-full text-xs text-destructive">{error}</p>}
      </div>
      <div className="rounded-xl border">
        <div className="flex items-center justify-between border-b bg-muted/40 px-4 py-2 text-xs uppercase tracking-wide text-muted-foreground">
          <span>Warehouse hierarchy</span>
          <span>Stock value (rolled up)</span>
        </div>
        {loading ? (
          <Spin />
        ) : tree.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">No warehouses.</p>
        ) : (
          tree.map((n) => <Row key={n.name} node={n} depth={0} />)
        )}
      </div>
    </div>
  );
}
