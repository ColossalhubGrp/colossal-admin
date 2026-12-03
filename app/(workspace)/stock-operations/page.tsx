"use client";

import { useCallback, useEffect, useState } from "react";
import { Boxes, Loader2, Plus, Trash2, Repeat2, Coins, ClipboardCheck, MapPin, RefreshCw } from "lucide-react";
import { apiClient } from "@/lib/recruitment/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Tab = "repack" | "landed" | "quality" | "putaway";

type ItemRef = { name: string; item_code: string; item_name: string; stock_uom: string; standard_rate: number };
type WarehouseRef = { name: string; warehouse_name: string };
type UomOption = { uom: string; conversion_factor: number };

const TABS: Array<{ id: Tab; label: string; icon: typeof Boxes }> = [
  { id: "repack", label: "Repack & assemble", icon: Repeat2 },
  { id: "landed", label: "Add delivery costs", icon: Coins },
  { id: "quality", label: "Quality checks", icon: ClipboardCheck },
  { id: "putaway", label: "Storage rules", icon: MapPin },
];

export default function StockOperationsPage() {
  const [tab, setTab] = useState<Tab>("repack");
  const [items, setItems] = useState<ItemRef[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseRef[]>([]);

  useEffect(() => {
    apiClient
      .apiCall<{ items: ItemRef[] }>("colossal_stock.api.items.list_items", { limit_page_length: 500 })
      .then((r) => setItems(r.items || []))
      .catch(() => setItems([]));
    apiClient
      .apiCall<{ warehouses: WarehouseRef[] }>("colossal_stock.api.stock.list_warehouses", { include_disabled: 0 })
      .then((r) => setWarehouses(r.warehouses || []))
      .catch(() => setWarehouses([]));
  }, []);

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-ink-800 to-ink-600 text-white shadow-sm">
          <Boxes className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Warehouse operations</h1>
          <p className="text-sm text-muted-foreground">Repack and assemble goods, fold in delivery costs, record quality checks and set storage rules</p>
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

      {tab === "repack" && <RepackTab items={items} warehouses={warehouses} />}
      {tab === "landed" && <LandedTab />}
      {tab === "quality" && <QualityTab items={items} />}
      {tab === "putaway" && <PutawayTab items={items} warehouses={warehouses} />}
    </div>
  );
}

function Spin() {
  return <div className="grid h-24 place-items-center text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>;
}

function Toast({ msg, error }: { msg: string | null; error?: boolean }) {
  if (!msg) return null;
  return <p className={`text-xs ${error ? "text-destructive" : "text-emerald-600"}`}>{msg}</p>;
}

function WarehousePick({ value, onChange, warehouses, label }: { value: string; onChange: (v: string) => void; warehouses: WarehouseRef[]; label: string }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-56 rounded-md border border-input bg-background px-2 text-sm">
        <option value="">Choose…</option>
        {warehouses.map((w) => (
          <option key={w.name} value={w.name}>{w.warehouse_name}</option>
        ))}
      </select>
    </label>
  );
}

// ── Repack & assemble ─────────────────────────────────────────────────
type RepackLine = { entry_type: "Consumed" | "Produced"; item: string; qty: string; uom: string; uoms: UomOption[] };

function RepackTab({ items, warehouses }: { items: ItemRef[]; warehouses: WarehouseRef[] }) {
  const [source, setSource] = useState("");
  const [target, setTarget] = useState("");
  const [lines, setLines] = useState<RepackLine[]>([
    { entry_type: "Consumed", item: "", qty: "1", uom: "", uoms: [] },
    { entry_type: "Produced", item: "", qty: "1", uom: "", uoms: [] },
  ]);
  const [list, setList] = useState<Array<{ name: string; posting_date: string; source_warehouse: string; target_warehouse: string; produced_value: number; docstatus: number }>>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await apiClient.apiCall<{ repacks: typeof list }>("colossal_stock.api.operations.list_repacks", {});
    setList(r.repacks || []);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const setLine = (i: number, patch: Partial<RepackLine>) => setLines((cur) => cur.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const pickItem = async (i: number, item: string) => {
    const it = items.find((x) => x.name === item);
    setLine(i, { item, uom: it?.stock_uom || "", uoms: it ? [{ uom: it.stock_uom, conversion_factor: 1 }] : [] });
    if (item) {
      try {
        const r = await apiClient.apiCall<{ uoms: UomOption[] }>("colossal_stock.api.items.item_uoms", { item });
        setLines((cur) => cur.map((l, j) => (j === i ? { ...l, uoms: r.uoms || [] } : l)));
      } catch { /* keep base unit */ }
    }
  };

  const submit = async () => {
    const payload = lines
      .filter((l) => l.item && Number(l.qty) > 0)
      .map((l) => ({ entry_type: l.entry_type, item: l.item, qty: Number(l.qty), uom: l.uom || undefined }));
    if (!source || !target) return setErr("Pick where goods come from and where they go.");
    if (!payload.some((l) => l.entry_type === "Consumed") || !payload.some((l) => l.entry_type === "Produced"))
      return setErr("Add at least one item used up and one item made.");
    setBusy(true); setErr(null); setMsg(null);
    try {
      const r = await apiClient.apiCall<{ name: string; consumed_value: number; produced_value: number }>("colossal_stock.api.operations.create_repack", {
        source_warehouse: source, target_warehouse: target, items: JSON.stringify(payload),
      });
      setMsg(`Done — ${r.name} (value moved: ${Number(r.produced_value).toFixed(2)})`);
      setLines([
        { entry_type: "Consumed", item: "", qty: "1", uom: "", uoms: [] },
        { entry_type: "Produced", item: "", qty: "1", uom: "", uoms: [] },
      ]);
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't post the repack.");
    } finally {
      setBusy(false);
    }
  };
  const cancel = async (name: string) => {
    await apiClient.apiCall("colossal_stock.api.operations.cancel_repack", { name });
    void load();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border bg-card p-4">
        <p className="mb-3 text-sm text-muted-foreground">Turn one stocked item into another — break a bulk sack into retail packs, or assemble parts into a kit. The value of what&apos;s used up carries over to what&apos;s made.</p>
        <div className="mb-3 flex flex-wrap items-end gap-3">
          <WarehousePick value={source} onChange={setSource} warehouses={warehouses} label="Take from" />
          <WarehousePick value={target} onChange={setTarget} warehouses={warehouses} label="Put into" />
        </div>
        <div className="flex flex-col gap-2">
          {lines.map((l, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <select
                value={l.entry_type}
                onChange={(e) => setLine(i, { entry_type: e.target.value as RepackLine["entry_type"] })}
                className="h-9 w-32 rounded-md border border-input bg-background px-2 text-sm"
              >
                <option value="Consumed">Used up</option>
                <option value="Produced">Made</option>
              </select>
              <select value={l.item} onChange={(e) => pickItem(i, e.target.value)} className="h-9 min-w-56 flex-1 rounded-md border border-input bg-background px-2 text-sm">
                <option value="">Choose an item…</option>
                {items.map((it) => (
                  <option key={it.name} value={it.name}>{it.item_code} — {it.item_name}</option>
                ))}
              </select>
              <Input value={l.qty} onChange={(e) => setLine(i, { qty: e.target.value })} inputMode="decimal" placeholder="Qty" className="w-20 text-right" />
              {l.uoms.length > 1 ? (
                <select value={l.uom} onChange={(e) => setLine(i, { uom: e.target.value })} className="h-9 w-24 rounded-md border border-input bg-background px-1.5 text-sm">
                  {l.uoms.map((u) => (
                    <option key={u.uom} value={u.uom}>{u.uom}{u.conversion_factor !== 1 ? ` (×${u.conversion_factor})` : ""}</option>
                  ))}
                </select>
              ) : (
                <span className="w-16 text-xs text-muted-foreground">{l.uom || "unit"}</span>
              )}
              <button type="button" onClick={() => setLines(lines.filter((_, j) => j !== i))} className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:text-destructive" aria-label="Remove line">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button type="button" onClick={() => setLines([...lines, { entry_type: "Produced", item: "", qty: "1", uom: "", uoms: [] }])} className="self-start text-sm text-primary hover:underline">
            + Add a line
          </button>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <Button onClick={submit} disabled={busy}>{busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}Repack</Button>
          <Toast msg={err} error />
          <Toast msg={msg} />
        </div>
      </div>
      <SimpleList
        head={["Document", "From", "To", "Value", ""]}
        rows={list.map((r) => ({ name: r.name, cells: [r.source_warehouse, r.target_warehouse, Number(r.produced_value).toFixed(2)], docstatus: r.docstatus }))}
        onCancel={cancel}
      />
    </div>
  );
}

// ── Add delivery costs (landed cost) ──────────────────────────────────
type Charge = { description: string; amount: string };

function LandedTab() {
  const [receipts, setReceipts] = useState<Array<{ name: string; supplier: string | null; posting_date: string; total_amount: number; docstatus: number }>>([]);
  const [receipt, setReceipt] = useState("");
  const [distributeBy, setDistributeBy] = useState<"By Amount" | "By Qty">("By Amount");
  const [charges, setCharges] = useState<Charge[]>([{ description: "Freight", amount: "" }]);
  const [list, setList] = useState<Array<{ name: string; purchase_receipt: string; posting_date: string; total_charges: number; docstatus: number }>>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await apiClient.apiCall<{ landed_costs: typeof list }>("colossal_stock.api.operations.list_landed_costs", {});
    setList(r.landed_costs || []);
  }, []);
  useEffect(() => {
    void load();
    apiClient.apiCall<{ receipts: typeof receipts }>("colossal_stock.api.trade.list_purchase_receipts", {})
      .then((r) => setReceipts((r.receipts || []).filter((x) => x.docstatus === 1)))
      .catch(() => setReceipts([]));
  }, [load]);

  const submit = async () => {
    const payload = charges.filter((c) => c.description && Number(c.amount) > 0).map((c) => ({ description: c.description, amount: Number(c.amount) }));
    if (!receipt) return setErr("Pick the goods receipt these costs belong to.");
    if (payload.length === 0) return setErr("Add at least one cost.");
    setBusy(true); setErr(null); setMsg(null);
    try {
      const r = await apiClient.apiCall<{ name: string; total_charges: number }>("colossal_stock.api.operations.create_landed_cost", {
        purchase_receipt: receipt, distribute_by: distributeBy, charges: JSON.stringify(payload),
      });
      setMsg(`Added — ${r.name} (${Number(r.total_charges).toFixed(2)} spread over the goods)`);
      setCharges([{ description: "Freight", amount: "" }]);
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't add the costs.");
    } finally {
      setBusy(false);
    }
  };
  const cancel = async (name: string) => {
    await apiClient.apiCall("colossal_stock.api.operations.cancel_landed_cost", { name });
    void load();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border bg-card p-4">
        <p className="mb-3 text-sm text-muted-foreground">Freight, duty and handling raise what your stock really cost. Add them against a goods receipt and they&apos;re spread across the items received, so each item&apos;s value is right.</p>
        <div className="mb-3 flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Goods receipt
            <select value={receipt} onChange={(e) => setReceipt(e.target.value)} className="h-9 w-72 rounded-md border border-input bg-background px-2 text-sm">
              <option value="">Choose a receipt…</option>
              {receipts.map((r) => (
                <option key={r.name} value={r.name}>{r.name} — {r.supplier || "no supplier"} ({r.posting_date})</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Spread the cost
            <select value={distributeBy} onChange={(e) => setDistributeBy(e.target.value as "By Amount" | "By Qty")} className="h-9 w-48 rounded-md border border-input bg-background px-2 text-sm">
              <option value="By Amount">By item value</option>
              <option value="By Qty">By quantity</option>
            </select>
          </label>
        </div>
        <div className="flex flex-col gap-2">
          {charges.map((c, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <Input value={c.description} onChange={(e) => setCharges((cur) => cur.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} placeholder="What for (e.g. freight)" className="min-w-56 flex-1" />
              <Input value={c.amount} onChange={(e) => setCharges((cur) => cur.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)))} inputMode="decimal" placeholder="Amount" className="w-28 text-right" />
              <button type="button" onClick={() => setCharges(charges.filter((_, j) => j !== i))} className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:text-destructive" aria-label="Remove cost">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button type="button" onClick={() => setCharges([...charges, { description: "", amount: "" }])} className="self-start text-sm text-primary hover:underline">
            + Add a cost
          </button>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <Button onClick={submit} disabled={busy}>{busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}Add costs</Button>
          <Toast msg={err} error />
          <Toast msg={msg} />
        </div>
      </div>
      <SimpleList
        head={["Document", "Goods receipt", "Date", "Total", ""]}
        rows={list.map((r) => ({ name: r.name, cells: [r.purchase_receipt, r.posting_date, Number(r.total_charges).toFixed(2)], docstatus: r.docstatus }))}
        onCancel={cancel}
      />
    </div>
  );
}

// ── Quality checks ────────────────────────────────────────────────────
type Reading = { parameter: string; acceptance_criteria: string; reading: string; result: "Accepted" | "Rejected" };

function QualityTab({ items }: { items: ItemRef[] }) {
  const [item, setItem] = useState("");
  const [status, setStatus] = useState<"Accepted" | "Rejected">("Accepted");
  const [remarks, setRemarks] = useState("");
  const [readings, setReadings] = useState<Reading[]>([{ parameter: "", acceptance_criteria: "", reading: "", result: "Accepted" }]);
  const [list, setList] = useState<Array<{ name: string; item: string; item_name: string; status: string; inspection_date: string; docstatus: number }>>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await apiClient.apiCall<{ inspections: typeof list }>("colossal_stock.api.operations.list_quality_inspections", {});
    setList(r.inspections || []);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const anyRejected = readings.some((r) => r.result === "Rejected");
  const effectiveStatus = anyRejected ? "Rejected" : status;

  const submit = async () => {
    if (!item) return setErr("Pick the item you checked.");
    const payload = readings.filter((r) => r.parameter).map((r) => ({ parameter: r.parameter, acceptance_criteria: r.acceptance_criteria || undefined, reading: r.reading || undefined, result: r.result }));
    setBusy(true); setErr(null); setMsg(null);
    try {
      const r = await apiClient.apiCall<{ name: string; status: string }>("colossal_stock.api.operations.create_quality_inspection", {
        item, status: effectiveStatus, remarks: remarks || undefined, readings: JSON.stringify(payload), submit: 1,
      });
      setMsg(`Recorded — ${r.name} (${r.status === "Accepted" ? "passed" : "failed"})`);
      setItem(""); setStatus("Accepted"); setRemarks("");
      setReadings([{ parameter: "", acceptance_criteria: "", reading: "", result: "Accepted" }]);
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't record the check.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border bg-card p-4">
        <p className="mb-3 text-sm text-muted-foreground">Record what you checked on an item and whether it passed. If any single check fails, the whole inspection is marked failed.</p>
        <div className="mb-3 flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Item checked
            <select value={item} onChange={(e) => setItem(e.target.value)} className="h-9 w-72 rounded-md border border-input bg-background px-2 text-sm">
              <option value="">Choose an item…</option>
              {items.map((it) => (
                <option key={it.name} value={it.name}>{it.item_code} — {it.item_name}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Overall result
            <select value={effectiveStatus} disabled={anyRejected} onChange={(e) => setStatus(e.target.value as "Accepted" | "Rejected")} className="h-9 w-40 rounded-md border border-input bg-background px-2 text-sm disabled:opacity-60">
              <option value="Accepted">Passed</option>
              <option value="Rejected">Failed</option>
            </select>
          </label>
        </div>
        {anyRejected && <p className="mb-2 text-xs text-amber-600">A check below failed, so the whole inspection is marked failed.</p>}
        <div className="flex flex-col gap-2">
          {readings.map((r, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <Input value={r.parameter} onChange={(e) => setReadings((cur) => cur.map((x, j) => (j === i ? { ...x, parameter: e.target.value } : x)))} placeholder="What you checked (e.g. weight)" className="min-w-44 flex-1" />
              <Input value={r.acceptance_criteria} onChange={(e) => setReadings((cur) => cur.map((x, j) => (j === i ? { ...x, acceptance_criteria: e.target.value } : x)))} placeholder="Expected" className="w-32" />
              <Input value={r.reading} onChange={(e) => setReadings((cur) => cur.map((x, j) => (j === i ? { ...x, reading: e.target.value } : x)))} placeholder="Found" className="w-28" />
              <select value={r.result} onChange={(e) => setReadings((cur) => cur.map((x, j) => (j === i ? { ...x, result: e.target.value as Reading["result"] } : x)))} className="h-9 w-28 rounded-md border border-input bg-background px-1.5 text-sm">
                <option value="Accepted">Pass</option>
                <option value="Rejected">Fail</option>
              </select>
              <button type="button" onClick={() => setReadings(readings.filter((_, j) => j !== i))} className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:text-destructive" aria-label="Remove check">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button type="button" onClick={() => setReadings([...readings, { parameter: "", acceptance_criteria: "", reading: "", result: "Accepted" }])} className="self-start text-sm text-primary hover:underline">
            + Add a check
          </button>
        </div>
        <Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Notes (optional)" className="mt-3" />
        <div className="mt-3 flex items-center gap-3">
          <Button onClick={submit} disabled={busy}>{busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}Record check</Button>
          <Toast msg={err} error />
          <Toast msg={msg} />
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-2.5">Document</th>
              <th className="px-4 py-2.5">Item</th>
              <th className="px-4 py-2.5">Date</th>
              <th className="px-4 py-2.5">Result</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">Nothing yet.</td></tr>
            ) : (
              list.map((r) => (
                <tr key={r.name} className={`border-b last:border-0 hover:bg-muted/30 ${r.docstatus === 2 ? "opacity-50" : ""}`}>
                  <td className="px-4 py-2.5 font-medium text-foreground">{r.name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{r.item_name || r.item}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{r.inspection_date}</td>
                  <td className="px-4 py-2.5">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${r.status === "Accepted" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                      {r.status === "Accepted" ? "Passed" : "Failed"}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Storage rules (putaway) ───────────────────────────────────────────
function PutawayTab({ items, warehouses }: { items: ItemRef[]; warehouses: WarehouseRef[] }) {
  const [rules, setRules] = useState<Array<{ name: string; item: string; warehouse: string; capacity: number; priority: number; disabled: 0 | 1 }>>([]);
  const [item, setItem] = useState("");
  const [warehouse, setWarehouse] = useState("");
  const [capacity, setCapacity] = useState("");
  const [priority, setPriority] = useState("1");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Suggestion preview
  const [sugItem, setSugItem] = useState("");
  const [sugQty, setSugQty] = useState("");
  const [sug, setSug] = useState<{ suggestions: Array<{ warehouse: string; qty: number; free_capacity: number }>; unplaced: number } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await apiClient.apiCall<{ rules: typeof rules }>("colossal_stock.api.operations.list_putaway_rules", {});
    setRules(r.rules || []);
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const whName = (w: string) => warehouses.find((x) => x.name === w)?.warehouse_name || w;
  const itName = (it: string) => { const x = items.find((y) => y.name === it); return x ? x.item_name : it; };

  const save = async () => {
    if (!item || !warehouse || !(Number(capacity) > 0)) return setErr("Pick an item, a warehouse and how much it can hold.");
    setBusy(true); setErr(null);
    try {
      await apiClient.apiCall("colossal_stock.api.operations.save_putaway_rule", {
        item, warehouse, capacity: Number(capacity), priority: Number(priority) || 1,
      });
      setItem(""); setWarehouse(""); setCapacity(""); setPriority("1");
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't save the rule.");
    } finally {
      setBusy(false);
    }
  };
  const remove = async (name: string) => {
    await apiClient.apiCall("colossal_stock.api.operations.delete_putaway_rule", { name });
    void load();
  };
  const preview = async () => {
    if (!sugItem || !(Number(sugQty) > 0)) return;
    const r = await apiClient.apiCall<typeof sug>("colossal_stock.api.operations.suggest_putaway", { item: sugItem, qty: Number(sugQty) });
    setSug(r);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border bg-card p-4">
        <p className="mb-3 text-sm text-muted-foreground">Say how much of an item each warehouse can hold and in what order to fill them. When stock arrives, we&apos;ll suggest where to put it.</p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Item
            <select value={item} onChange={(e) => setItem(e.target.value)} className="h-9 w-56 rounded-md border border-input bg-background px-2 text-sm">
              <option value="">Choose an item…</option>
              {items.map((it) => (
                <option key={it.name} value={it.name}>{it.item_code} — {it.item_name}</option>
              ))}
            </select>
          </label>
          <WarehousePick value={warehouse} onChange={setWarehouse} warehouses={warehouses} label="Store in" />
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Can hold
            <Input value={capacity} onChange={(e) => setCapacity(e.target.value)} inputMode="decimal" placeholder="e.g. 500" className="w-28" />
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Fill order
            <Input value={priority} onChange={(e) => setPriority(e.target.value)} inputMode="numeric" className="w-20" />
          </label>
          <Button onClick={save} disabled={busy}>{busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}Save rule</Button>
        </div>
        <Toast msg={err} error />
      </div>

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-2.5">Item</th>
              <th className="px-4 py-2.5">Warehouse</th>
              <th className="px-4 py-2.5 text-right">Can hold</th>
              <th className="px-4 py-2.5 text-right">Fill order</th>
              <th className="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5}><Spin /></td></tr>
            ) : rules.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">No rules yet.</td></tr>
            ) : (
              rules.map((r) => (
                <tr key={r.name} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-2.5 font-medium text-foreground">{itName(r.item)}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{whName(r.warehouse)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{Number(r.capacity).toFixed(0)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{r.priority}</td>
                  <td className="px-4 py-2.5 text-right">
                    <button type="button" onClick={() => remove(r.name)} className="text-xs text-destructive hover:underline">Remove</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border bg-card p-4">
        <h3 className="mb-2 text-sm font-semibold text-foreground">Where would this go?</h3>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Item arriving
            <select value={sugItem} onChange={(e) => setSugItem(e.target.value)} className="h-9 w-56 rounded-md border border-input bg-background px-2 text-sm">
              <option value="">Choose an item…</option>
              {items.map((it) => (
                <option key={it.name} value={it.name}>{it.item_code} — {it.item_name}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            How much
            <Input value={sugQty} onChange={(e) => setSugQty(e.target.value)} inputMode="decimal" placeholder="Qty" className="w-28" />
          </label>
          <Button variant="outline" onClick={preview}><RefreshCw className="mr-1.5 h-4 w-4" />Suggest</Button>
        </div>
        {sug && (
          <div className="mt-3 flex flex-col gap-1.5 text-sm">
            {sug.suggestions.length === 0 ? (
              <p className="text-muted-foreground">No room anywhere under the current rules.</p>
            ) : (
              sug.suggestions.map((s, i) => (
                <div key={i} className="flex items-center justify-between rounded-md bg-muted/40 px-3 py-1.5">
                  <span className="text-foreground">{whName(s.warehouse)}</span>
                  <span className="tabular-nums text-muted-foreground">put <b className="text-foreground">{Number(s.qty).toFixed(0)}</b> · {Number(s.free_capacity).toFixed(0)} free</span>
                </div>
              ))
            )}
            {sug.unplaced > 0 && <p className="text-xs text-amber-600">{Number(sug.unplaced).toFixed(0)} wouldn&apos;t fit anywhere.</p>}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Shared cancellable document list ──────────────────────────────────
function SimpleList({ head, rows, onCancel }: { head: string[]; rows: Array<{ name: string; cells: Array<string | number>; docstatus: number }>; onCancel: (name: string) => void }) {
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
            {head.map((h, i) => (
              <th key={i} className={`px-4 py-2.5 ${i === head.length - 2 ? "text-right" : ""}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={head.length} className="px-4 py-10 text-center text-muted-foreground">Nothing yet.</td></tr>
          ) : (
            rows.map((r) => (
              <tr key={r.name} className={`border-b last:border-0 hover:bg-muted/30 ${r.docstatus === 2 ? "opacity-50" : ""}`}>
                <td className="px-4 py-2.5 font-medium text-foreground">{r.name}</td>
                {r.cells.map((c, i) => (
                  <td key={i} className={`px-4 py-2.5 text-muted-foreground ${i === r.cells.length - 1 ? "text-right tabular-nums" : ""}`}>{c}</td>
                ))}
                <td className="px-4 py-2.5 text-right">
                  {r.docstatus === 1 && (
                    <button type="button" onClick={() => onCancel(r.name)} className="text-xs text-destructive hover:underline">Cancel</button>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
