"use client";

import { useCallback, useEffect, useState } from "react";
import { Truck, Loader2, Plus, Trash2, PackageCheck, PackageMinus, ClipboardList, ListChecks, RefreshCw } from "lucide-react";
import { apiClient } from "@/lib/recruitment/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Tab = "receive" | "deliver" | "requests" | "picks" | "suppliers";

type ItemRef = { name: string; item_code: string; item_name: string; stock_uom: string; standard_rate: number };
type WarehouseRef = { name: string; warehouse_name: string };
type Supplier = { name: string; supplier_name: string; phone: string | null; email: string | null; tin: string | null; disabled: 0 | 1 };
type UomOption = { uom: string; conversion_factor: number };

type Line = { item: string; qty: string; uom: string; rate: string; uoms: UomOption[] };

const TABS: Array<{ id: Tab; label: string; icon: typeof Truck }> = [
  { id: "receive", label: "Receive stock", icon: PackageCheck },
  { id: "deliver", label: "Deliver stock", icon: PackageMinus },
  { id: "requests", label: "Requests & reorder", icon: ClipboardList },
  { id: "picks", label: "Pick lists", icon: ListChecks },
  { id: "suppliers", label: "Suppliers", icon: Truck },
];

export default function StockTradePage() {
  const [tab, setTab] = useState<Tab>("receive");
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
          <Truck className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Goods in &amp; out</h1>
          <p className="text-sm text-muted-foreground">Receive from suppliers, deliver to customers, request restocks and pick orders</p>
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

      {tab === "receive" && <ReceiveTab items={items} warehouses={warehouses} />}
      {tab === "deliver" && <DeliverTab items={items} warehouses={warehouses} />}
      {tab === "requests" && <RequestsTab items={items} warehouses={warehouses} />}
      {tab === "picks" && <PicksTab items={items} warehouses={warehouses} />}
      {tab === "suppliers" && <SuppliersTab />}
    </div>
  );
}

function Spin() {
  return <div className="grid h-24 place-items-center text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>;
}

// Shared line editor: item + qty + unit (auto from item, dropdown if the item
// has bulk units) + optional rate.
function LineEditor({
  lines,
  setLines,
  items,
  withRate,
}: {
  lines: Line[];
  setLines: React.Dispatch<React.SetStateAction<Line[]>>;
  items: ItemRef[];
  withRate: boolean;
}) {
  const setLine = (i: number, patch: Partial<Line>) =>
    setLines((cur) => cur.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const pickItem = async (i: number, item: string) => {
    const it = items.find((x) => x.name === item);
    setLine(i, { item, uom: it?.stock_uom || "", rate: withRate ? String(it?.standard_rate ?? "") : "", uoms: it ? [{ uom: it.stock_uom, conversion_factor: 1 }] : [] });
    if (item) {
      try {
        const r = await apiClient.apiCall<{ uoms: UomOption[] }>("colossal_stock.api.items.item_uoms", { item });
        setLines((cur) => cur.map((l, j) => (j === i ? { ...l, uoms: r.uoms || [] } : l)));
      } catch {
        /* keep base unit only */
      }
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {lines.map((l, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2">
          <select
            value={l.item}
            onChange={(e) => pickItem(i, e.target.value)}
            className="h-9 min-w-56 flex-1 rounded-md border border-input bg-background px-2 text-sm"
          >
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
          {withRate && (
            <Input value={l.rate} onChange={(e) => setLine(i, { rate: e.target.value })} inputMode="decimal" placeholder="Rate" className="w-24 text-right" />
          )}
          <button
            type="button"
            onClick={() => setLines(lines.filter((_, j) => j !== i))}
            className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground hover:text-destructive"
            aria-label="Remove line"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => setLines([...lines, { item: "", qty: "1", uom: "", rate: "", uoms: [] }])}
        className="self-start text-sm text-primary hover:underline"
      >
        + Add a line
      </button>
    </div>
  );
}

function payloadLines(lines: Line[], withRate: boolean) {
  return lines
    .filter((l) => l.item && Number(l.qty) > 0)
    .map((l) => ({ item: l.item, qty: Number(l.qty), uom: l.uom || undefined, ...(withRate ? { rate: Number(l.rate) || 0 } : {}) }));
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

function Toast({ msg, error }: { msg: string | null; error?: boolean }) {
  if (!msg) return null;
  return <p className={`text-xs ${error ? "text-destructive" : "text-emerald-600"}`}>{msg}</p>;
}

// ── Receive stock (Purchase Receipt) ──────────────────────────────────
function ReceiveTab({ items, warehouses }: { items: ItemRef[]; warehouses: WarehouseRef[] }) {
  const [warehouse, setWarehouse] = useState("");
  const [supplier, setSupplier] = useState("");
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [lines, setLines] = useState<Line[]>([{ item: "", qty: "1", uom: "", rate: "", uoms: [] }]);
  const [list, setList] = useState<Array<{ name: string; supplier: string | null; posting_date: string; total_amount: number; docstatus: number }>>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await apiClient.apiCall<{ receipts: typeof list }>("colossal_stock.api.trade.list_purchase_receipts", {});
    setList(r.receipts || []);
  }, []);
  useEffect(() => {
    void load();
    apiClient.apiCall<{ suppliers: Supplier[] }>("colossal_stock.api.trade.list_suppliers", {}).then((r) => setSuppliers(r.suppliers || [])).catch(() => setSuppliers([]));
  }, [load]);

  const submit = async () => {
    const payload = payloadLines(lines, true);
    if (!warehouse) return setErr("Pick a warehouse to receive into.");
    if (payload.length === 0) return setErr("Add at least one item.");
    setBusy(true); setErr(null); setMsg(null);
    try {
      const r = await apiClient.apiCall<{ name: string; total_amount: number }>("colossal_stock.api.trade.create_purchase_receipt", {
        warehouse, supplier: supplier || undefined, items: JSON.stringify(payload),
      });
      setMsg(`Received — ${r.name}`);
      setLines([{ item: "", qty: "1", uom: "", rate: "", uoms: [] }]);
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't post the receipt.");
    } finally {
      setBusy(false);
    }
  };
  const cancel = async (name: string) => {
    await apiClient.apiCall("colossal_stock.api.trade.cancel_purchase_receipt", { name });
    void load();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border bg-card p-4">
        <div className="mb-3 flex flex-wrap items-end gap-3">
          <WarehousePick value={warehouse} onChange={setWarehouse} warehouses={warehouses} label="Receive into" />
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Supplier (optional)
            <select value={supplier} onChange={(e) => setSupplier(e.target.value)} className="h-9 w-56 rounded-md border border-input bg-background px-2 text-sm">
              <option value="">—</option>
              {suppliers.map((s) => (
                <option key={s.name} value={s.name}>{s.supplier_name}</option>
              ))}
            </select>
          </label>
        </div>
        <LineEditor lines={lines} setLines={setLines} items={items} withRate />
        <div className="mt-3 flex items-center gap-3">
          <Button onClick={submit} disabled={busy}>{busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}Receive stock</Button>
          <Toast msg={err} error />
          <Toast msg={msg} />
        </div>
      </div>
      <DocList rows={list.map((r) => ({ name: r.name, meta: r.supplier || "—", date: r.posting_date, amount: r.total_amount, docstatus: r.docstatus }))} onCancel={cancel} />
    </div>
  );
}

// ── Deliver stock (Delivery Note) ─────────────────────────────────────
function DeliverTab({ items, warehouses }: { items: ItemRef[]; warehouses: WarehouseRef[] }) {
  const [warehouse, setWarehouse] = useState("");
  const [customer, setCustomer] = useState("");
  const [customers, setCustomers] = useState<Array<{ name: string; customer_name: string }>>([]);
  const [lines, setLines] = useState<Line[]>([{ item: "", qty: "1", uom: "", rate: "", uoms: [] }]);
  const [list, setList] = useState<Array<{ name: string; customer_name: string | null; posting_date: string; total_amount: number; docstatus: number }>>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await apiClient.apiCall<{ notes: typeof list }>("colossal_stock.api.trade.list_delivery_notes", {});
    setList(r.notes || []);
  }, []);
  useEffect(() => {
    void load();
    apiClient.apiCall<{ customers: Array<{ name: string; customer_name: string }> }>("colossal_stock.api.pos.customers", {}).then((r) => setCustomers(r.customers || [])).catch(() => setCustomers([]));
  }, [load]);

  const submit = async () => {
    const payload = payloadLines(lines, true);
    if (!warehouse) return setErr("Pick a warehouse to deliver from.");
    if (payload.length === 0) return setErr("Add at least one item.");
    setBusy(true); setErr(null); setMsg(null);
    try {
      const r = await apiClient.apiCall<{ name: string }>("colossal_stock.api.trade.create_delivery_note", {
        warehouse, customer: customer || undefined, items: JSON.stringify(payload),
      });
      setMsg(`Delivered — ${r.name}`);
      setLines([{ item: "", qty: "1", uom: "", rate: "", uoms: [] }]);
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't post the delivery.");
    } finally {
      setBusy(false);
    }
  };
  const cancel = async (name: string) => {
    await apiClient.apiCall("colossal_stock.api.trade.cancel_delivery_note", { name });
    void load();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border bg-card p-4">
        <div className="mb-3 flex flex-wrap items-end gap-3">
          <WarehousePick value={warehouse} onChange={setWarehouse} warehouses={warehouses} label="Deliver from" />
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Customer (optional)
            <select value={customer} onChange={(e) => setCustomer(e.target.value)} className="h-9 w-56 rounded-md border border-input bg-background px-2 text-sm">
              <option value="">—</option>
              {customers.map((c) => (
                <option key={c.name} value={c.name}>{c.customer_name}</option>
              ))}
            </select>
          </label>
        </div>
        <LineEditor lines={lines} setLines={setLines} items={items} withRate />
        <div className="mt-3 flex items-center gap-3">
          <Button onClick={submit} disabled={busy}>{busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}Deliver stock</Button>
          <Toast msg={err} error />
          <Toast msg={msg} />
        </div>
      </div>
      <DocList rows={list.map((r) => ({ name: r.name, meta: r.customer_name || "—", date: r.posting_date, amount: r.total_amount, docstatus: r.docstatus }))} onCancel={cancel} />
    </div>
  );
}

// ── Requests & reorder (Material Request) ─────────────────────────────
function RequestsTab({ items, warehouses }: { items: ItemRef[]; warehouses: WarehouseRef[] }) {
  const [lines, setLines] = useState<Line[]>([{ item: "", qty: "1", uom: "", rate: "", uoms: [] }]);
  const [list, setList] = useState<Array<{ name: string; purpose: string; status: string; transaction_date: string; required_by: string | null }>>([]);
  const [shortfalls, setShortfalls] = useState<Array<{ item: string; item_name: string; uom: string; on_hand: number; reorder_level: number; suggested_qty: number }>>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  void warehouses;

  const load = useCallback(async () => {
    const r = await apiClient.apiCall<{ requests: typeof list }>("colossal_stock.api.trade.list_material_requests", {});
    setList(r.requests || []);
    const s = await apiClient.apiCall<{ shortfalls: typeof shortfalls }>("colossal_stock.api.trade.reorder_shortfalls", {});
    setShortfalls(s.shortfalls || []);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const submit = async () => {
    const payload = payloadLines(lines, false);
    if (payload.length === 0) return setErr("Add at least one item.");
    setBusy(true); setErr(null); setMsg(null);
    try {
      const r = await apiClient.apiCall<{ name: string }>("colossal_stock.api.trade.create_material_request", { items: JSON.stringify(payload), submit: 1 });
      setMsg(`Requested — ${r.name}`);
      setLines([{ item: "", qty: "1", uom: "", rate: "", uoms: [] }]);
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't create the request.");
    } finally {
      setBusy(false);
    }
  };
  const autoReorder = async () => {
    setBusy(true); setErr(null); setMsg(null);
    try {
      const r = await apiClient.apiCall<{ name: string | null; count: number }>("colossal_stock.api.trade.create_reorder_request", { submit: 1 });
      setMsg(r.name ? `Created ${r.name} for ${r.count} item(s) below reorder level.` : "Nothing is below its reorder level.");
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't build the reorder request.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {shortfalls.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-amber-800 dark:text-amber-200">{shortfalls.length} item(s) at or below reorder level</p>
            <Button size="sm" onClick={autoReorder} disabled={busy}><RefreshCw className="mr-1.5 h-4 w-4" />Create reorder request</Button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-amber-800 dark:text-amber-200">
            {shortfalls.slice(0, 8).map((s) => (
              <span key={s.item} className="rounded bg-amber-100 px-2 py-0.5 dark:bg-amber-900/50">{s.item_name}: {s.on_hand}/{s.reorder_level}</span>
            ))}
          </div>
        </div>
      )}
      <div className="rounded-xl border bg-card p-4">
        <p className="mb-3 text-sm font-medium text-foreground">New request</p>
        <LineEditor lines={lines} setLines={setLines} items={items} withRate={false} />
        <div className="mt-3 flex items-center gap-3">
          <Button onClick={submit} disabled={busy}>{busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}Submit request</Button>
          <Toast msg={err} error />
          <Toast msg={msg} />
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-2.5">Request</th>
              <th className="px-4 py-2.5">Purpose</th>
              <th className="px-4 py-2.5">Date</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">No requests yet.</td></tr>
            ) : (
              list.map((r) => (
                <tr key={r.name} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-2.5 font-medium text-foreground">{r.name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{r.purpose}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{r.transaction_date}</td>
                  <td className="px-4 py-2.5">{r.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Pick lists ────────────────────────────────────────────────────────
function PicksTab({ items, warehouses }: { items: ItemRef[]; warehouses: WarehouseRef[] }) {
  const [warehouse, setWarehouse] = useState("");
  const [lines, setLines] = useState<Line[]>([{ item: "", qty: "1", uom: "", rate: "", uoms: [] }]);
  const [list, setList] = useState<Array<{ name: string; warehouse: string | null; status: string; posting_date: string }>>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await apiClient.apiCall<{ pick_lists: typeof list }>("colossal_stock.api.trade.list_pick_lists", {});
    setList(r.pick_lists || []);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const submit = async () => {
    const payload = payloadLines(lines, false);
    if (payload.length === 0) return setErr("Add at least one item.");
    setBusy(true); setErr(null); setMsg(null);
    try {
      const r = await apiClient.apiCall<{ name: string }>("colossal_stock.api.trade.create_pick_list", { warehouse: warehouse || undefined, items: JSON.stringify(payload) });
      setMsg(`Created — ${r.name}`);
      setLines([{ item: "", qty: "1", uom: "", rate: "", uoms: [] }]);
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't create the pick list.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border bg-card p-4">
        <div className="mb-3"><WarehousePick value={warehouse} onChange={setWarehouse} warehouses={warehouses} label="Pick from" /></div>
        <LineEditor lines={lines} setLines={setLines} items={items} withRate={false} />
        <div className="mt-3 flex items-center gap-3">
          <Button onClick={submit} disabled={busy}>{busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}Create pick list</Button>
          <Toast msg={err} error />
          <Toast msg={msg} />
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-2.5">Pick list</th>
              <th className="px-4 py-2.5">Warehouse</th>
              <th className="px-4 py-2.5">Date</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">No pick lists yet.</td></tr>
            ) : (
              list.map((r) => (
                <tr key={r.name} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-2.5 font-medium text-foreground">{r.name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{r.warehouse || "—"}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{r.posting_date}</td>
                  <td className="px-4 py-2.5">{r.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Suppliers ─────────────────────────────────────────────────────────
function SuppliersTab() {
  const [list, setList] = useState<Supplier[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await apiClient.apiCall<{ suppliers: Supplier[] }>("colossal_stock.api.trade.list_suppliers", { include_disabled: 1 });
    setList(r.suppliers || []);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const create = async () => {
    if (!name.trim()) return;
    setBusy(true); setErr(null);
    try {
      await apiClient.apiCall("colossal_stock.api.trade.create_supplier", { supplier_name: name.trim(), phone: phone.trim() || undefined });
      setName(""); setPhone("");
      void load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't add the supplier.");
    } finally {
      setBusy(false);
    }
  };
  const toggle = async (s: Supplier) => {
    await apiClient.apiCall("colossal_stock.api.trade.set_supplier_disabled", { name: s.name, disabled: s.disabled ? 0 : 1 });
    void load();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-2 rounded-xl border bg-card p-4">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">Name<Input value={name} onChange={(e) => setName(e.target.value)} className="w-56" placeholder="Supplier name" /></label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">Phone<Input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-44" placeholder="optional" /></label>
        <Button onClick={create} disabled={!name.trim() || busy}>{busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}Add supplier</Button>
        <Toast msg={err} error />
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-2.5">Supplier</th>
              <th className="px-4 py-2.5">Phone</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">No suppliers yet.</td></tr>
            ) : (
              list.map((s) => (
                <tr key={s.name} className={`border-b last:border-0 hover:bg-muted/30 ${s.disabled ? "opacity-50" : ""}`}>
                  <td className="px-4 py-2.5 font-medium text-foreground">{s.supplier_name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{s.phone || "—"}</td>
                  <td className="px-4 py-2.5">{s.disabled ? "Disabled" : "Active"}</td>
                  <td className="px-4 py-2.5 text-right">
                    <Button size="sm" variant="ghost" onClick={() => toggle(s)}>{s.disabled ? "Enable" : "Disable"}</Button>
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

// Shared submitted-document list with cancel.
function DocList({
  rows,
  onCancel,
}: {
  rows: Array<{ name: string; meta: string; date: string; amount: number; docstatus: number }>;
  onCancel: (name: string) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="px-4 py-2.5">Document</th>
            <th className="px-4 py-2.5">Party</th>
            <th className="px-4 py-2.5">Date</th>
            <th className="px-4 py-2.5 text-right">Amount</th>
            <th className="px-4 py-2.5"></th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">Nothing yet.</td></tr>
          ) : (
            rows.map((r) => (
              <tr key={r.name} className={`border-b last:border-0 hover:bg-muted/30 ${r.docstatus === 2 ? "opacity-50" : ""}`}>
                <td className="px-4 py-2.5 font-medium text-foreground">{r.name}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{r.meta}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{r.date}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{Number(r.amount).toFixed(2)}</td>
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
