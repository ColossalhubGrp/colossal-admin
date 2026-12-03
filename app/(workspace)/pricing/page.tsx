"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Tag, Loader2, Plus, Trash2, Power, PowerOff } from "lucide-react";
import { apiClient } from "@/lib/recruitment/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Tab = "lists" | "prices" | "promos";

type PriceList = { name: string; price_list_name: string; enabled: 0 | 1; selling: 0 | 1; buying: 0 | 1; currency: string };
type ItemPrice = { name: string; item: string; item_name: string; price_list: string; uom: string | null; rate: number; valid_from: string | null; valid_upto: string | null };
type Rule = {
  name: string; title: string; enabled: 0 | 1; priority: number; apply_on: "Item" | "Item Group";
  item: string | null; item_group: string | null; price_list: string | null; customer: string | null;
  min_qty: number; max_qty: number; valid_from: string | null; valid_upto: string | null;
  rate_or_discount: "Discount Percentage" | "Discount Amount" | "Rate"; discount_percentage: number; discount_amount: number; rate: number;
};
type ItemRef = { name: string; item_code: string; item_name: string };
type GroupRef = { name: string; item_group_name: string; is_group: 0 | 1 };

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "lists", label: "Price lists" },
  { id: "prices", label: "Item prices" },
  { id: "promos", label: "Promotions" },
];

export default function PricingPage() {
  const [tab, setTab] = useState<Tab>("lists");
  const [lists, setLists] = useState<PriceList[]>([]);
  const [items, setItems] = useState<ItemRef[]>([]);
  const [groups, setGroups] = useState<GroupRef[]>([]);

  const loadLists = useCallback(async () => {
    try {
      const r = await apiClient.apiCall<{ price_lists: PriceList[] }>("colossal_stock.api.pricing.list_price_lists", {});
      setLists(r.price_lists || []);
    } catch {
      setLists([]);
    }
  }, []);

  useEffect(() => {
    void loadLists();
    apiClient
      .apiCall<{ items: ItemRef[] }>("colossal_stock.api.items.list_items", { limit_page_length: 500 })
      .then((r) => setItems(r.items || []))
      .catch(() => setItems([]));
    apiClient
      .apiCall<{ item_groups: GroupRef[] }>("colossal_stock.api.items.list_item_groups", {})
      .then((r) => setGroups(r.item_groups || []))
      .catch(() => setGroups([]));
  }, [loadLists]);

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-ink-800 to-ink-600 text-white shadow-sm">
          <Tag className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Pricing</h1>
          <p className="text-sm text-muted-foreground">Price lists, catalogue prices and promotions the till applies</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              tab === t.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "lists" && <PriceLists lists={lists} onChange={loadLists} />}
      {tab === "prices" && <ItemPrices lists={lists} items={items} />}
      {tab === "promos" && <Promotions lists={lists} items={items} groups={groups} />}
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="overflow-x-auto rounded-xl border">{children}</div>;
}
function Spin() {
  return (
    <div className="grid h-32 place-items-center text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin" />
    </div>
  );
}

// ── price lists ──────────────────────────────────────────────────────
function PriceLists({ lists, onChange }: { lists: PriceList[]; onChange: () => void }) {
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("US$");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiClient.apiCall("colossal_stock.api.pricing.create_price_list", {
        price_list_name: name.trim(),
        selling: 1,
        currency: currency.trim() || "US$",
      });
      setName("");
      onChange();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't create the price list.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (l: PriceList) => {
    await apiClient.apiCall("colossal_stock.api.pricing.set_price_list_enabled", { name: l.name, enabled: l.enabled ? 0 : 1 });
    onChange();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-2 rounded-xl border bg-card p-4">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Name
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Retail, Wholesale" className="w-56" />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Currency
          <Input value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-28" />
        </label>
        <Button onClick={create} disabled={!name.trim() || busy}>
          {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}
          Add price list
        </Button>
        {error && <p className="w-full text-xs text-destructive">{error}</p>}
      </div>
      <Card>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Currency</th>
              <th className="px-4 py-2.5">Used for</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody>
            {lists.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">No price lists yet.</td></tr>
            ) : (
              lists.map((l) => (
                <tr key={l.name} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-2.5 font-medium text-foreground">{l.price_list_name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{l.currency}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{[l.selling ? "Selling" : null, l.buying ? "Buying" : null].filter(Boolean).join(" · ") || "—"}</td>
                  <td className="px-4 py-2.5">
                    <span className={l.enabled ? "text-emerald-600" : "text-muted-foreground"}>{l.enabled ? "Active" : "Disabled"}</span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Button size="sm" variant="ghost" onClick={() => toggle(l)}>
                      {l.enabled ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ── item prices ──────────────────────────────────────────────────────
function ItemPrices({ lists, items }: { lists: PriceList[]; items: ItemRef[] }) {
  const [priceList, setPriceList] = useState("");
  const [rows, setRows] = useState<ItemPrice[]>([]);
  const [loading, setLoading] = useState(false);
  const [item, setItem] = useState("");
  const [uom, setUom] = useState("");
  const [rate, setRate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!priceList && lists.length) setPriceList(lists[0].name);
  }, [lists, priceList]);

  const load = useCallback(async (pl: string) => {
    if (!pl) return;
    setLoading(true);
    try {
      const r = await apiClient.apiCall<{ item_prices: ItemPrice[] }>("colossal_stock.api.pricing.list_item_prices", { price_list: pl });
      setRows(r.item_prices || []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (priceList) void load(priceList);
  }, [priceList, load]);

  const save = async () => {
    if (!item || !priceList || !rate || busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiClient.apiCall("colossal_stock.api.pricing.save_item_price", {
        item,
        price_list: priceList,
        rate: Number(rate),
        uom: uom.trim() || undefined,
      });
      setItem("");
      setUom("");
      setRate("");
      void load(priceList);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save the price.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (name: string) => {
    await apiClient.apiCall("colossal_stock.api.pricing.delete_item_price", { name });
    void load(priceList);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-2 rounded-xl border bg-card p-4">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Price list
          <select value={priceList} onChange={(e) => setPriceList(e.target.value)} className="h-9 w-48 rounded-md border border-input bg-background px-2 text-sm">
            {lists.map((l) => (
              <option key={l.name} value={l.name}>{l.price_list_name}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Item
          <select value={item} onChange={(e) => setItem(e.target.value)} className="h-9 w-56 rounded-md border border-input bg-background px-2 text-sm">
            <option value="">Choose an item…</option>
            {items.map((i) => (
              <option key={i.name} value={i.name}>{i.item_code} — {i.item_name}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Unit (optional)
          <Input value={uom} onChange={(e) => setUom(e.target.value)} placeholder="base" className="w-24" />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Rate
          <Input value={rate} onChange={(e) => setRate(e.target.value)} inputMode="decimal" placeholder="0.00" className="w-28 text-right" />
        </label>
        <Button onClick={save} disabled={!item || !rate || busy}>
          {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}
          Set price
        </Button>
        {error && <p className="w-full text-xs text-destructive">{error}</p>}
      </div>
      <Card>
        {loading ? (
          <Spin />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-2.5">Item</th>
                <th className="px-4 py-2.5">Unit</th>
                <th className="px-4 py-2.5 text-right">Rate</th>
                <th className="px-4 py-2.5"></th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">No prices on this list.</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.name} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-2.5"><span className="font-medium text-foreground">{r.item}</span><span className="ml-2 text-muted-foreground">{r.item_name}</span></td>
                    <td className="px-4 py-2.5 text-muted-foreground">{r.uom || "base"}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{Number(r.rate).toFixed(2)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button type="button" onClick={() => remove(r.name)} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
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

// ── promotions ────────────────────────────────────────────────────────
const BLANK_RULE = {
  title: "",
  apply_on: "Item" as "Item" | "Item Group",
  item: "",
  item_group: "",
  price_list: "",
  min_qty: "",
  rate_or_discount: "Discount Percentage" as Rule["rate_or_discount"],
  discount_percentage: "",
  discount_amount: "",
  rate: "",
  priority: "1",
};

function Promotions({ lists, items, groups }: { lists: PriceList[]; items: ItemRef[]; groups: GroupRef[] }) {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ ...BLANK_RULE });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const leafGroups = useMemo(() => groups.filter((g) => g.is_group === 0), [groups]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await apiClient.apiCall<{ rules: Rule[] }>("colossal_stock.api.pricing.list_pricing_rules", {});
      setRules(r.rules || []);
    } catch {
      setRules([]);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    if (!form.title.trim() || busy) return;
    if (form.apply_on === "Item" && !form.item) return setError("Pick an item.");
    if (form.apply_on === "Item Group" && !form.item_group) return setError("Pick an item group.");
    setBusy(true);
    setError(null);
    try {
      await apiClient.apiCall("colossal_stock.api.pricing.save_pricing_rule", {
        title: form.title.trim(),
        apply_on: form.apply_on,
        item: form.apply_on === "Item" ? form.item : undefined,
        item_group: form.apply_on === "Item Group" ? form.item_group : undefined,
        price_list: form.price_list || undefined,
        min_qty: form.min_qty ? Number(form.min_qty) : 0,
        rate_or_discount: form.rate_or_discount,
        discount_percentage: form.discount_percentage ? Number(form.discount_percentage) : 0,
        discount_amount: form.discount_amount ? Number(form.discount_amount) : 0,
        rate: form.rate ? Number(form.rate) : 0,
        priority: form.priority ? Number(form.priority) : 1,
      });
      setForm({ ...BLANK_RULE });
      void load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save the promotion.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (r: Rule) => {
    await apiClient.apiCall("colossal_stock.api.pricing.set_pricing_rule_enabled", { name: r.name, enabled: r.enabled ? 0 : 1 });
    void load();
  };
  const remove = async (name: string) => {
    await apiClient.apiCall("colossal_stock.api.pricing.delete_pricing_rule", { name });
    void load();
  };

  const describe = (r: Rule) => {
    if (r.rate_or_discount === "Rate") return `fixed ${Number(r.rate).toFixed(2)}`;
    if (r.rate_or_discount === "Discount Amount") return `−${Number(r.discount_amount).toFixed(2)} off`;
    return `−${Number(r.discount_percentage).toFixed(0)}%`;
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Name
            <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Bulk 10% off" />
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Applies to
            <select value={form.apply_on} onChange={(e) => setForm((f) => ({ ...f, apply_on: e.target.value as "Item" | "Item Group" }))} className="h-9 rounded-md border border-input bg-background px-2 text-sm">
              <option>Item</option>
              <option>Item Group</option>
            </select>
          </label>
          {form.apply_on === "Item" ? (
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              Item
              <select value={form.item} onChange={(e) => setForm((f) => ({ ...f, item: e.target.value }))} className="h-9 rounded-md border border-input bg-background px-2 text-sm">
                <option value="">Choose…</option>
                {items.map((i) => (
                  <option key={i.name} value={i.name}>{i.item_code}</option>
                ))}
              </select>
            </label>
          ) : (
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              Item group
              <select value={form.item_group} onChange={(e) => setForm((f) => ({ ...f, item_group: e.target.value }))} className="h-9 rounded-md border border-input bg-background px-2 text-sm">
                <option value="">Choose…</option>
                {leafGroups.map((g) => (
                  <option key={g.name} value={g.name}>{g.item_group_name}</option>
                ))}
              </select>
            </label>
          )}
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Only on list (optional)
            <select value={form.price_list} onChange={(e) => setForm((f) => ({ ...f, price_list: e.target.value }))} className="h-9 rounded-md border border-input bg-background px-2 text-sm">
              <option value="">Any list</option>
              {lists.map((l) => (
                <option key={l.name} value={l.name}>{l.price_list_name}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Minimum qty (base units)
            <Input value={form.min_qty} onChange={(e) => setForm((f) => ({ ...f, min_qty: e.target.value }))} inputMode="decimal" placeholder="0" />
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Type
            <select value={form.rate_or_discount} onChange={(e) => setForm((f) => ({ ...f, rate_or_discount: e.target.value as Rule["rate_or_discount"] }))} className="h-9 rounded-md border border-input bg-background px-2 text-sm">
              <option>Discount Percentage</option>
              <option>Discount Amount</option>
              <option>Rate</option>
            </select>
          </label>
          {form.rate_or_discount === "Discount Percentage" && (
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              Discount %
              <Input value={form.discount_percentage} onChange={(e) => setForm((f) => ({ ...f, discount_percentage: e.target.value }))} inputMode="decimal" placeholder="10" />
            </label>
          )}
          {form.rate_or_discount === "Discount Amount" && (
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              Amount off (per base unit)
              <Input value={form.discount_amount} onChange={(e) => setForm((f) => ({ ...f, discount_amount: e.target.value }))} inputMode="decimal" placeholder="1.00" />
            </label>
          )}
          {form.rate_or_discount === "Rate" && (
            <label className="flex flex-col gap-1 text-xs text-muted-foreground">
              Fixed rate (per base unit)
              <Input value={form.rate} onChange={(e) => setForm((f) => ({ ...f, rate: e.target.value }))} inputMode="decimal" placeholder="0.00" />
            </label>
          )}
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Priority
            <Input value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))} inputMode="numeric" placeholder="1" />
          </label>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <Button onClick={save} disabled={!form.title.trim() || busy}>
            {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}
            Add promotion
          </Button>
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
      </div>
      <Card>
        {loading ? (
          <Spin />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-2.5">Promotion</th>
                <th className="px-4 py-2.5">Applies to</th>
                <th className="px-4 py-2.5">When</th>
                <th className="px-4 py-2.5">Effect</th>
                <th className="px-4 py-2.5 text-right">Priority</th>
                <th className="px-4 py-2.5"></th>
              </tr>
            </thead>
            <tbody>
              {rules.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">No promotions yet.</td></tr>
              ) : (
                rules.map((r) => (
                  <tr key={r.name} className={`border-b last:border-0 hover:bg-muted/30 ${r.enabled ? "" : "opacity-50"}`}>
                    <td className="px-4 py-2.5 font-medium text-foreground">{r.title}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{r.apply_on === "Item" ? r.item : `Group: ${r.item_group}`}{r.price_list ? ` · ${r.price_list}` : ""}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{r.min_qty ? `qty ≥ ${r.min_qty}` : "always"}</td>
                    <td className="px-4 py-2.5 tabular-nums">{describe(r)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-muted-foreground">{r.priority}</td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex justify-end gap-1">
                        <button type="button" onClick={() => toggle(r)} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:text-foreground">
                          {r.enabled ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
                        </button>
                        <button type="button" onClick={() => remove(r.name)} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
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
