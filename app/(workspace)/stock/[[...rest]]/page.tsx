"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Package,
  Plus,
  Search,
  Loader2,
  X,
  ArrowLeftRight,
  ClipboardCheck,
  TriangleAlert,
  Warehouse as WarehouseIcon,
  Pencil,
  Power,
  PowerOff,
  Tags,
  Trash2,
  Layers3,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { apiClient } from "@/lib/recruitment/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProductThumb, ProductImagePicker } from "@/components/stock/ui";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

type Item = {
  name: string;
  item_code: string;
  item_name: string;
  item_group: string;
  stock_uom: string;
  standard_rate: number;
  is_stock_item: 0 | 1;
  disabled: 0 | 1;
  barcode: string | null;
  on_hand: number;
  has_batch_no: 0 | 1;
  has_serial_no: 0 | 1;
  has_variants: 0 | 1;
  variant_of: string | null;
  image: string | null;
};

type Warehouse = { name: string; warehouse_name: string; company?: string };

type Purpose = "Receipt" | "Issue" | "Transfer";

type LowStockRow = {
  item_code: string;
  item_name: string;
  stock_uom: string;
  on_hand: number;
  reorder_level: number;
  shortfall: number;
};

type ItemGroup = {
  name: string;
  item_group_name: string;
  is_group: 0 | 1;
  parent_item_group: string | null;
};

type Panel = "none" | "add" | "move" | "count" | "warehouses" | "groups" | "variants";

/**
 * Inventory — items with live on-hand (Layer 2 stock ledger). Receive,
 * issue and transfer stock; the ledger keeps running quantity and
 * valuation per item × warehouse.
 */
export default function InventoryPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [panel, setPanel] = useState<Panel>("none");
  const [lowStock, setLowStock] = useState<LowStockRow[]>([]);
  const [itemGroups, setItemGroups] = useState<ItemGroup[]>([]);

  const load = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const res = await apiClient.apiCall<{ items: Item[]; total: number }>(
        "colossal_stock.api.items.list_items",
        { search: q || undefined, limit_page_length: 100 },
      );
      setItems(res.items || []);
      setTotal(res.total || 0);
    } catch {
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadWarehouses = useCallback(async () => {
    try {
      const res = await apiClient.apiCall<Warehouse[]>(
        "colossal_stock.api.items.warehouses",
        {},
      );
      setWarehouses(res || []);
    } catch {
      setWarehouses([]);
    }
  }, []);

  const loadItemGroups = useCallback(async () => {
    try {
      const res = await apiClient.apiCall<ItemGroup[]>(
        "colossal_stock.api.items.item_groups",
        {},
      );
      setItemGroups(res || []);
    } catch {
      setItemGroups([]);
    }
  }, []);

  const loadLowStock = useCallback(async () => {
    try {
      const res = await apiClient.apiCall<{ rows: LowStockRow[] }>(
        "colossal_stock.api.stock.low_stock",
        {},
      );
      setLowStock(res.rows || []);
    } catch {
      setLowStock([]);
    }
  }, []);

  const refresh = useCallback(
    (q: string) => {
      void load(q);
      void loadLowStock();
    },
    [load, loadLowStock],
  );

  useEffect(() => {
    void load("");
    void loadWarehouses();
    void loadItemGroups();
    void loadLowStock();
  }, [load, loadWarehouses, loadItemGroups, loadLowStock]);

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-ink-800 to-ink-600 text-white shadow-sm">
            <Package className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-semibold text-foreground">Inventory</h1>
            <p className="text-sm text-muted-foreground">
              {total} item{total === 1 ? "" : "s"} · live stock levels
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={panel === "warehouses" ? "secondary" : "outline"}
            onClick={() => setPanel((p) => (p === "warehouses" ? "none" : "warehouses"))}
          >
            <WarehouseIcon className="mr-1.5 h-4 w-4" />
            Warehouses
          </Button>
          <Button
            variant={panel === "groups" ? "secondary" : "outline"}
            onClick={() => setPanel((p) => (p === "groups" ? "none" : "groups"))}
          >
            <Tags className="mr-1.5 h-4 w-4" />
            Groups
          </Button>
          <Button
            variant={panel === "variants" ? "secondary" : "outline"}
            onClick={() => setPanel((p) => (p === "variants" ? "none" : "variants"))}
          >
            <Layers3 className="mr-1.5 h-4 w-4" />
            Variants
          </Button>
          <Button
            variant={panel === "count" ? "secondary" : "outline"}
            onClick={() => setPanel((p) => (p === "count" ? "none" : "count"))}
          >
            <ClipboardCheck className="mr-1.5 h-4 w-4" />
            Count stock
          </Button>
          <Button
            variant={panel === "move" ? "secondary" : "outline"}
            onClick={() => setPanel((p) => (p === "move" ? "none" : "move"))}
          >
            <ArrowLeftRight className="mr-1.5 h-4 w-4" />
            Move stock
          </Button>
          <Button onClick={() => setPanel((p) => (p === "add" ? "none" : "add"))}>
            {panel === "add" ? <X className="mr-1.5 h-4 w-4" /> : <Plus className="mr-1.5 h-4 w-4" />}
            {panel === "add" ? "Close" : "Add item"}
          </Button>
        </div>
      </div>

      {lowStock.length > 0 && panel !== "count" && (
        <LowStockBanner rows={lowStock} onCount={() => setPanel("count")} />
      )}

      {panel === "warehouses" && (
        <MasterManager config={WAREHOUSE_MASTER} onChanged={loadWarehouses} />
      )}

      {panel === "groups" && (
        <MasterManager config={ITEM_GROUP_MASTER} onChanged={loadItemGroups} />
      )}

      {panel === "variants" && <VariantsPanel items={items} onChanged={() => refresh(search)} />}

      {panel === "add" && (
        <AddItemForm
          itemGroups={itemGroups}
          onCreated={() => {
            setPanel("none");
            refresh(search);
          }}
        />
      )}

      {panel === "move" && (
        <MoveStockForm
          items={items}
          warehouses={warehouses}
          onDone={() => {
            setPanel("none");
            refresh(search);
          }}
          onNeedWarehouse={loadWarehouses}
        />
      )}

      {panel === "count" && (
        <CountStockForm
          warehouses={warehouses}
          onDone={() => {
            setPanel("none");
            refresh(search);
          }}
          onNeedWarehouse={loadWarehouses}
        />
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void load(search);
        }}
        className="relative max-w-md"
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by code, name or barcode…"
          className="pl-9"
        />
      </form>

      <div className="overflow-x-auto rounded-2xl border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Group</th>
              <th className="px-4 py-3">Unit</th>
              <th className="px-4 py-3 text-right">Rate</th>
              <th className="px-4 py-3 text-right">On hand</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center">
                  <Package className="mx-auto h-8 w-8 text-ash-300" />
                  <p className="mt-2 text-sm text-muted-foreground">No items yet. Add your first one.</p>
                </td>
              </tr>
            ) : (
              items.map((it) => (
                <tr key={it.name} className="border-b last:border-0 transition hover:bg-muted/30">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <ItemPhotoButton item={it} onChanged={() => refresh(search)} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-medium text-foreground">{it.item_name}</span>
                          {it.disabled === 1 && (
                            <span className="rounded-chip bg-ash-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-ash-600">
                              Hidden
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">{it.item_code}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-muted-foreground">{it.item_group}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{it.stock_uom}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{fmtRate(it.standard_rate)}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">
                    <OnHand qty={it.on_hand} uom={it.stock_uom} />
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

function OnHand({ qty, uom }: { qty: number; uom: string }) {
  const v = Number(qty || 0);
  if (!v) return <span className="text-muted-foreground">—</span>;
  const positive = v > 0;
  return (
    <span className={positive ? "font-medium text-foreground" : "font-medium text-destructive"}>
      {v.toLocaleString(undefined, { maximumFractionDigits: 3 })}
      <span className="ml-1 text-xs font-normal text-muted-foreground">{uom}</span>
    </span>
  );
}

function ItemPhotoButton({ item, onChanged }: { item: Item; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const [image, setImage] = useState(item.image ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await apiClient.apiCall("colossal_stock.api.items.set_item_image", {
        item: item.name,
        image: image.trim() || undefined,
      });
      setOpen(false);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the photo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setImage(item.image ?? "");
          setError(null);
          setOpen(true);
        }}
        className="group relative shrink-0 rounded-xl focus-ring"
        title={item.image ? "Change photo" : "Add a photo"}
        aria-label={item.image ? `Change photo for ${item.item_name}` : `Add a photo for ${item.item_name}`}
      >
        <ProductThumb src={item.image} name={item.item_name} size="sm" />
        <span className="absolute inset-0 grid place-items-center rounded-xl bg-ink-900/0 opacity-0 transition group-hover:bg-ink-900/40 group-hover:opacity-100">
          <Pencil className="h-3.5 w-3.5 text-white" />
        </span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{item.item_name}</DialogTitle>
            <DialogDescription>Add a photo so staff can spot this item at a glance on the till.</DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <ProductImagePicker value={image} onChange={setImage} name={`item-image-${item.name}`} />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={() => void save()} disabled={saving}>
              {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
              Save photo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function MoveStockForm({
  items,
  warehouses,
  onDone,
  onNeedWarehouse,
}: {
  items: Item[];
  warehouses: Warehouse[];
  onDone: () => void;
  onNeedWarehouse: () => void;
}) {
  const [purpose, setPurpose] = useState<Purpose>("Receipt");
  const [item, setItem] = useState("");
  const [qty, setQty] = useState("");
  const [rate, setRate] = useState("");
  const [source, setSource] = useState("");
  const [target, setTarget] = useState("");
  const [batch, setBatch] = useState("");
  const [serials, setSerials] = useState("");
  const [uom, setUom] = useState("");
  const [uoms, setUoms] = useState<Array<{ uom: string; conversion_factor: number }>>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const needsSource = purpose === "Issue" || purpose === "Transfer";
  const needsTarget = purpose === "Receipt" || purpose === "Transfer";
  const selected = items.find((i) => i.name === item);
  const isBatch = selected?.has_batch_no === 1;
  const isSerial = selected?.has_serial_no === 1;
  const factor = uoms.find((u) => u.uom === uom)?.conversion_factor || 1;
  const serialCount = serials
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean).length;

  const pickItem = (v: string) => {
    setItem(v);
    setBatch("");
    setSerials("");
    const picked = items.find((i) => i.name === v);
    setUom(picked?.stock_uom || "");
    setUoms(picked ? [{ uom: picked.stock_uom, conversion_factor: 1 }] : []);
    if (v) {
      apiClient
        .apiCall<{ uoms: Array<{ uom: string; conversion_factor: number }> }>(
          "colossal_stock.api.items.item_uoms",
          { item: v },
        )
        .then((r) => setUoms(r.uoms || []))
        .catch(() => undefined);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOk(null);
    if (!item) return setError("Pick an item.");
    const q = Number(qty);
    if (!q || q <= 0) return setError("Enter a quantity greater than zero.");
    if (needsSource && !source) return setError("Pick a source warehouse.");
    if (needsTarget && !target) return setError("Pick a target warehouse.");
    if (purpose === "Transfer" && source === target)
      return setError("Source and target must differ.");
    if (isBatch && !batch.trim()) return setError("This item is batch-tracked — enter a batch number.");
    if (isSerial && serialCount !== q * factor)
      return setError(`Enter exactly ${q * factor} serial number(s); you have ${serialCount}.`);

    setSaving(true);
    try {
      const row: Record<string, unknown> = { item, qty: q, uom: uom || undefined };
      if (purpose === "Receipt") row.rate = rate ? Number(rate) : 0;
      if (isBatch) row.batch_no = batch.trim();
      if (isSerial) row.serial_nos = serials.trim();
      const res = await apiClient.apiCall<{ name: string }>(
        "colossal_stock.api.stock.submit_stock_entry",
        {
          purpose,
          source_warehouse: needsSource ? source : undefined,
          target_warehouse: needsTarget ? target : undefined,
          items: JSON.stringify([row]),
        },
      );
      setOk(`Posted ${res.name}.`);
      setQty("");
      setRate("");
      setTimeout(onDone, 500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't post the movement.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-xl border bg-card p-4">
      <div className="mb-3 flex gap-1.5">
        {(["Receipt", "Issue", "Transfer"] as Purpose[]).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPurpose(p)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              purpose === p
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/70"
            }`}
          >
            {p === "Receipt" ? "Receive" : p}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Item *">
          <Select value={item} onChange={pickItem}>
            <option value="">Select item…</option>
            {items.map((it) => (
              <option key={it.name} value={it.name}>
                {it.item_code} — {it.item_name}
                {it.has_batch_no ? " (batch)" : it.has_serial_no ? " (serial)" : ""}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Quantity *">
          <Input value={qty} onChange={(e) => setQty(e.target.value)} inputMode="decimal" placeholder="0" />
        </Field>
        {uoms.length > 1 && (
          <Field label="Unit">
            <Select value={uom} onChange={setUom}>
              {uoms.map((u) => (
                <option key={u.uom} value={u.uom}>
                  {u.uom}
                  {u.conversion_factor !== 1 ? ` (×${u.conversion_factor})` : ""}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {purpose === "Receipt" && (
          <Field label={uoms.length > 1 && uom !== selected?.stock_uom ? `Rate (per ${uom})` : "Rate (cost in)"}>
            <Input value={rate} onChange={(e) => setRate(e.target.value)} inputMode="decimal" placeholder="0.00" />
          </Field>
        )}
        {needsSource && (
          <Field label="From warehouse *">
            <WarehouseSelect value={source} onChange={setSource} warehouses={warehouses} onEmpty={onNeedWarehouse} />
          </Field>
        )}
        {needsTarget && (
          <Field label="To warehouse *">
            <WarehouseSelect value={target} onChange={setTarget} warehouses={warehouses} onEmpty={onNeedWarehouse} />
          </Field>
        )}
      </div>

      {isBatch && (
        <div className="mt-3">
          <Field label="Batch number *">
            <Input
              value={batch}
              onChange={(e) => setBatch(e.target.value)}
              placeholder={purpose === "Receipt" ? "New or existing batch, e.g. B-2026-01" : "Batch to draw from"}
            />
          </Field>
        </div>
      )}

      {isSerial && (
        <div className="mt-3">
          <Field label={`Serial numbers * (${serialCount}/${(Number(qty) || 0) * factor})`}>
            <textarea
              value={serials}
              onChange={(e) => setSerials(e.target.value)}
              rows={3}
              placeholder="One per line (or comma-separated)"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </Field>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
      {ok && <p className="mt-2 text-xs text-emerald-600">{ok}</p>}
      <div className="mt-3 flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
          {purpose === "Receipt" ? "Receive stock" : purpose === "Issue" ? "Issue stock" : "Transfer stock"}
        </Button>
      </div>
    </form>
  );
}

function WarehouseSelect({
  value,
  onChange,
  warehouses,
  onEmpty,
}: {
  value: string;
  onChange: (v: string) => void;
  warehouses: Warehouse[];
  onEmpty: () => void;
}) {
  useEffect(() => {
    if (warehouses.length === 0) onEmpty();
  }, [warehouses.length, onEmpty]);
  return (
    <Select value={value} onChange={onChange}>
      <option value="">Select warehouse…</option>
      {warehouses.map((w) => (
        <option key={w.name} value={w.name}>
          {w.warehouse_name}
        </option>
      ))}
    </Select>
  );
}

function Select({
  value,
  onChange,
  children,
}: {
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
    >
      {children}
    </select>
  );
}

function LowStockBanner({
  rows,
  onCount,
}: {
  rows: LowStockRow[];
  onCount: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-amber-300/60 bg-amber-50 p-3 text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <TriangleAlert className="h-4 w-4" />
          {rows.length} item{rows.length === 1 ? "" : "s"} at or below reorder level
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => setOpen((v) => !v)}>
            {open ? "Hide" : "Show"}
          </Button>
          <Button size="sm" variant="outline" onClick={onCount}>
            Count stock
          </Button>
        </div>
      </div>
      {open && (
        <ul className="mt-2 grid gap-1 text-xs sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => (
            <li key={r.item_code} className="flex justify-between gap-2 rounded-md bg-white/50 px-2 py-1 dark:bg-black/20">
              <span className="truncate">{r.item_code}</span>
              <span className="tabular-nums">
                {r.on_hand.toLocaleString(undefined, { maximumFractionDigits: 3 })} / {r.reorder_level}
                <span className="ml-1 opacity-70">{r.stock_uom}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type CountRow = {
  item: string;
  item_code: string;
  item_name: string;
  stock_uom: string;
  current_qty: number;
  counted: string;
};

function CountStockForm({
  warehouses,
  onDone,
  onNeedWarehouse,
}: {
  warehouses: Warehouse[];
  onDone: () => void;
  onNeedWarehouse: () => void;
}) {
  const [warehouse, setWarehouse] = useState("");
  const [rows, setRows] = useState<CountRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  useEffect(() => {
    if (warehouses.length === 0) onNeedWarehouse();
  }, [warehouses.length, onNeedWarehouse]);

  const loadSheet = useCallback(async (wh: string, q: string) => {
    if (!wh) {
      setRows([]);
      return;
    }
    setLoading(true);
    try {
      const res = await apiClient.apiCall<{
        items: Array<{ name: string; item_code: string; item_name: string; stock_uom: string; current_qty: number }>;
      }>("colossal_stock.api.stock.count_sheet", { warehouse: wh, search: q || undefined });
      setRows(
        (res.items || []).map((i) => ({
          item: i.name,
          item_code: i.item_code,
          item_name: i.item_name,
          stock_uom: i.stock_uom,
          current_qty: i.current_qty,
          counted: String(i.current_qty ?? 0),
        })),
      );
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const onPickWarehouse = (wh: string) => {
    setWarehouse(wh);
    setOk(null);
    setError(null);
    void loadSheet(wh, search);
  };

  const setCounted = (idx: number, v: string) =>
    setRows((rs) => rs.map((r, i) => (i === idx ? { ...r, counted: v } : r)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOk(null);
    if (!warehouse) return setError("Pick a warehouse to count.");
    const changed = rows.filter((r) => Number(r.counted) !== Number(r.current_qty));
    if (changed.length === 0) return setError("Nothing changed — counts match the system.");
    setSaving(true);
    try {
      const res = await apiClient.apiCall<{ name: string; adjusted_lines: number }>(
        "colossal_stock.api.stock.submit_stock_count",
        {
          warehouse,
          items: JSON.stringify(
            changed.map((r) => ({ item: r.item, counted_qty: Number(r.counted) })),
          ),
        },
      );
      setOk(`Posted ${res.name} — ${res.adjusted_lines} line(s) adjusted.`);
      setTimeout(onDone, 700);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't post the count.");
    } finally {
      setSaving(false);
    }
  };

  const changedCount = rows.filter((r) => Number(r.counted) !== Number(r.current_qty)).length;

  return (
    <form onSubmit={submit} className="rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-48">
          <Field label="Warehouse *">
            <Select value={warehouse} onChange={onPickWarehouse}>
              <option value="">Select warehouse…</option>
              {warehouses.map((w) => (
                <option key={w.name} value={w.name}>
                  {w.warehouse_name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {warehouse && (
          <div className="relative min-w-48 flex-1">
            <Field label="Filter items">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void loadSheet(warehouse, search);
                    }
                  }}
                  placeholder="Code or name, then Enter"
                  className="pl-9"
                />
              </div>
            </Field>
          </div>
        )}
      </div>

      {warehouse && (
        <div className="mt-3 overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2">Item</th>
                <th className="px-3 py-2 text-right">System</th>
                <th className="px-3 py-2 text-right">Counted</th>
                <th className="px-3 py-2 text-right">Diff</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-3 py-8 text-center text-muted-foreground">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-3 py-8 text-center text-muted-foreground">
                    No items to count.
                  </td>
                </tr>
              ) : (
                rows.map((r, idx) => {
                  const diff = Number(r.counted || 0) - Number(r.current_qty || 0);
                  return (
                    <tr key={r.item} className="border-b last:border-0">
                      <td className="px-3 py-1.5">
                        <span className="font-medium text-foreground">{r.item_code}</span>
                        <span className="ml-2 text-muted-foreground">{r.item_name}</span>
                      </td>
                      <td className="px-3 py-1.5 text-right tabular-nums text-muted-foreground">
                        {Number(r.current_qty).toLocaleString(undefined, { maximumFractionDigits: 3 })}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        <Input
                          value={r.counted}
                          onChange={(e) => setCounted(idx, e.target.value)}
                          inputMode="decimal"
                          className="ml-auto h-8 w-24 text-right"
                        />
                      </td>
                      <td
                        className={`px-3 py-1.5 text-right tabular-nums ${
                          diff === 0 ? "text-muted-foreground" : diff > 0 ? "text-emerald-600" : "text-destructive"
                        }`}
                      >
                        {diff > 0 ? "+" : ""}
                        {diff.toLocaleString(undefined, { maximumFractionDigits: 3 })}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
      {ok && <p className="mt-2 text-xs text-emerald-600">{ok}</p>}
      {warehouse && (
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            {changedCount} line{changedCount === 1 ? "" : "s"} changed
          </span>
          <Button type="submit" disabled={saving || changedCount === 0}>
            {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
            Post count
          </Button>
        </div>
      )}
    </form>
  );
}

/**
 * A master list you can add to, rename and switch on/off — used for both
 * warehouses and item groups. Endpoints and labels come from a config so
 * the two share one battle-tested panel.
 */
type MasterRow = {
  name: string;
  disabled: 0 | 1;
  label: string;
  subtitle?: string | null;
};

type MasterConfig = {
  noun: string; // "warehouse" | "group"
  plural: string; // "Warehouses & stores" | "Item groups"
  icon: LucideIcon;
  placeholder: string;
  createParam: string; // backend param for the name, e.g. "warehouse_name"
  listEndpoint: string;
  createEndpoint: string;
  renameEndpoint: string;
  disableEndpoint: string;
  // Map a raw backend row to the normalised shape above.
  toRow: (raw: Record<string, unknown>) => MasterRow;
};

const WAREHOUSE_MASTER: MasterConfig = {
  noun: "warehouse",
  plural: "Warehouses & stores",
  icon: WarehouseIcon,
  placeholder: "e.g. Harare Main Store",
  createParam: "warehouse_name",
  listEndpoint: "colossal_stock.api.stock.list_warehouses",
  createEndpoint: "colossal_stock.api.stock.create_warehouse",
  renameEndpoint: "colossal_stock.api.stock.rename_warehouse",
  disableEndpoint: "colossal_stock.api.stock.set_warehouse_disabled",
  toRow: (r) => ({
    name: String(r.name),
    disabled: r.disabled ? 1 : 0,
    label: String(r.warehouse_name ?? r.name),
    subtitle: (r.company as string) || null,
  }),
};

const ITEM_GROUP_MASTER: MasterConfig = {
  noun: "group",
  plural: "Item groups",
  icon: Tags,
  placeholder: "e.g. Beverages",
  createParam: "item_group_name",
  listEndpoint: "colossal_stock.api.items.list_item_groups",
  createEndpoint: "colossal_stock.api.items.create_item_group",
  renameEndpoint: "colossal_stock.api.items.rename_item_group",
  disableEndpoint: "colossal_stock.api.items.set_item_group_disabled",
  toRow: (r) => ({
    name: String(r.name),
    disabled: r.disabled ? 1 : 0,
    label: String(r.item_group_name ?? r.name),
    subtitle: r.is_group ? "Parent group" : (r.parent_item_group as string) || null,
  }),
};

function MasterManager({
  config,
  onChanged,
}: {
  config: MasterConfig;
  onChanged: () => void;
}) {
  const [rows, setRows] = useState<MasterRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.apiCall<{ rows: Record<string, unknown>[] }>(
        config.listEndpoint,
        {},
      );
      setRows((res.rows || []).map(config.toRow));
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [config]);

  useEffect(() => {
    void load();
  }, [load]);

  // Refresh this panel's full list and the parent's active-only picker.
  const refreshAll = useCallback(() => {
    void load();
    onChanged();
  }, [load, onChanged]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = name.trim();
    if (!v || saving) return;
    setSaving(true);
    setError(null);
    setOk(null);
    try {
      await apiClient.apiCall(config.createEndpoint, { [config.createParam]: v });
      setOk(`Added “${v}”.`);
      setName("");
      refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Couldn't add the ${config.noun}.`);
    } finally {
      setSaving(false);
    }
  };

  const active = rows.filter((r) => !r.disabled).length;
  const Icon = config.icon;

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="mb-3 flex items-center gap-2">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <h2 className="text-sm font-semibold text-foreground">{config.plural}</h2>
        <span className="text-xs text-muted-foreground">
          · {active} active{rows.length !== active ? `, ${rows.length - active} off` : ""}
        </span>
      </div>

      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <div className="col-span-full py-6 text-center text-muted-foreground">
            <Loader2 className="mx-auto h-5 w-5 animate-spin" />
          </div>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing here yet. Add your first {config.noun} below.
          </p>
        ) : (
          rows.map((r) => (
            <MasterRowCard
              key={r.name}
              row={r}
              config={config}
              onChanged={refreshAll}
              onNotify={(msg, bad) => {
                if (bad) setError(msg);
                else {
                  setOk(msg);
                  setError(null);
                }
              }}
            />
          ))
        )}
      </div>

      <form onSubmit={create} className="flex flex-wrap items-end gap-3 border-t pt-3">
        <div className="min-w-56 flex-1">
          <Field label={`New ${config.noun} name *`}>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={config.placeholder}
            />
          </Field>
        </div>
        <Button type="submit" disabled={!name.trim() || saving}>
          {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Plus className="mr-1.5 h-4 w-4" />}
          Add {config.noun}
        </Button>
      </form>
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
      {ok && <p className="mt-2 text-xs text-emerald-600">{ok}</p>}
    </div>
  );
}

function MasterRowCard({
  row,
  config,
  onChanged,
  onNotify,
}: {
  row: MasterRow;
  config: MasterConfig;
  onChanged: () => void;
  onNotify: (msg: string, bad?: boolean) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(row.label);
  const [busy, setBusy] = useState(false);
  const off = row.disabled === 1;
  const Icon = config.icon;

  const rename = async () => {
    const next = draft.trim();
    if (!next || next === row.label) {
      setEditing(false);
      setDraft(row.label);
      return;
    }
    setBusy(true);
    try {
      await apiClient.apiCall(config.renameEndpoint, { name: row.name, new_name: next });
      onNotify(`Renamed to “${next}”.`);
      setEditing(false);
      onChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Couldn't rename.", true);
    } finally {
      setBusy(false);
    }
  };

  const toggle = async () => {
    setBusy(true);
    try {
      await apiClient.apiCall(config.disableEndpoint, { name: row.name, disabled: off ? 0 : 1 });
      onNotify(off ? `“${row.label}” is active again.` : `“${row.label}” switched off.`);
      onChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Couldn't update.", true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${
        off ? "border-dashed bg-muted/40" : "bg-background"
      }`}
    >
      <span
        className={`grid h-7 w-7 shrink-0 place-items-center rounded-md ${
          off ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"
        }`}
      >
        <Icon className="h-3.5 w-3.5" />
      </span>

      {editing ? (
        <Input
          autoFocus
          value={draft}
          disabled={busy}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void rename();
            }
            if (e.key === "Escape") {
              setEditing(false);
              setDraft(row.label);
            }
          }}
          className="h-8 flex-1"
        />
      ) : (
        <div className="min-w-0 flex-1">
          <p className={`truncate text-sm font-medium ${off ? "text-muted-foreground line-through" : "text-foreground"}`}>
            {row.label}
            {off && <span className="ml-1.5 align-middle text-[10px] font-normal uppercase tracking-wide no-underline">off</span>}
          </p>
          {row.subtitle && <p className="truncate text-xs text-muted-foreground">{row.subtitle}</p>}
        </div>
      )}

      <div className="flex shrink-0 items-center gap-1">
        {editing ? (
          <>
            <Button size="sm" variant="ghost" className="h-7 px-2" disabled={busy} onClick={() => void rename()}>
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Save"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-muted-foreground"
              disabled={busy}
              onClick={() => {
                setEditing(false);
                setDraft(row.label);
              }}
            >
              Cancel
            </Button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setEditing(true)}
              disabled={busy}
              title="Rename"
              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void toggle()}
              disabled={busy}
              title={off ? "Switch on" : "Switch off"}
              className={`rounded-md p-1.5 hover:bg-muted disabled:opacity-50 ${
                off ? "text-emerald-600" : "text-muted-foreground hover:text-destructive"
              }`}
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : off ? (
                <Power className="h-3.5 w-3.5" />
              ) : (
                <PowerOff className="h-3.5 w-3.5" />
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function AddItemForm({
  onCreated,
  itemGroups,
}: {
  onCreated: () => void;
  itemGroups: ItemGroup[];
}) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [group, setGroup] = useState("");
  const [rate, setRate] = useState("");
  const [barcode, setBarcode] = useState("");
  const [image, setImage] = useState("");
  const [baseUom, setBaseUom] = useState("Nos");
  const [extraUoms, setExtraUoms] = useState<Array<{ uom: string; factor: string }>>([]);
  const [batchTracked, setBatchTracked] = useState(false);
  const [serialTracked, setSerialTracked] = useState(false);
  const [isTemplate, setIsTemplate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Items attach to leaf (non-group) categories only.
  const leafGroups = itemGroups.filter((g) => g.is_group === 0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || saving) return;
    setSaving(true);
    setError(null);
    const base = baseUom.trim() || "Nos";
    const cleanUoms = extraUoms
      .map((u) => ({ uom: u.uom.trim(), conversion_factor: Number(u.factor) }))
      .filter((u) => u.uom && u.uom !== base && u.conversion_factor > 0);
    for (const u of extraUoms) {
      if (u.uom.trim() && !(Number(u.factor) > 0)) {
        setError(`Set how many ${base} make one ${u.uom.trim()}.`);
        setSaving(false);
        return;
      }
    }
    try {
      await apiClient.apiCall("colossal_stock.api.items.create_item", {
        item_code: code.trim(),
        item_name: name.trim() || undefined,
        item_group: group || undefined,
        stock_uom: base,
        standard_rate: rate ? Number(rate) : 0,
        barcode: barcode.trim() || undefined,
        has_batch_no: batchTracked ? 1 : 0,
        has_serial_no: serialTracked ? 1 : 0,
        has_variants: isTemplate ? 1 : 0,
        uoms: cleanUoms.length ? JSON.stringify(cleanUoms) : undefined,
        image: image.trim() || undefined,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't create the item.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-2xl border bg-card p-4 shadow-sm">
      <div className="mb-4 flex flex-col gap-1.5 border-b pb-4">
        <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Product photo</label>
        <ProductImagePicker value={image} onChange={setImage} name="new-item-image" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Field label="Item code *">
          <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. SKU-001" />
        </Field>
        <Field label="Name">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Display name" />
        </Field>
        <Field label="Group">
          <Select value={group} onChange={setGroup}>
            <option value="">Default</option>
            {leafGroups.map((g) => (
              <option key={g.name} value={g.name}>
                {g.item_group_name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Selling rate">
          <Input value={rate} onChange={(e) => setRate(e.target.value)} inputMode="decimal" placeholder="0.00" />
        </Field>
        <Field label="Counted in">
          <Input value={baseUom} onChange={(e) => setBaseUom(e.target.value)} placeholder="e.g. Each, Kg, Litre" />
        </Field>
        <Field label="Barcode">
          <Input value={barcode} onChange={(e) => setBarcode(e.target.value)} placeholder="optional" />
        </Field>
      </div>

      <div className="mt-4 rounded-lg border bg-muted/30 p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">Bulk units</p>
            <p className="text-xs text-muted-foreground">
              Sell or receive in bigger packs — say how many {baseUom.trim() || "base units"} each pack holds.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setExtraUoms((u) => [...u, { uom: "", factor: "" }])}
          >
            Add a unit
          </Button>
        </div>
        {extraUoms.length > 0 && (
          <div className="mt-3 space-y-2">
            {extraUoms.map((u, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  value={u.uom}
                  onChange={(e) => setExtraUoms((arr) => arr.map((x, j) => (j === i ? { ...x, uom: e.target.value } : x)))}
                  placeholder="Unit name, e.g. Box"
                  className="flex-1"
                />
                <span className="text-xs text-muted-foreground">=</span>
                <Input
                  value={u.factor}
                  onChange={(e) => setExtraUoms((arr) => arr.map((x, j) => (j === i ? { ...x, factor: e.target.value } : x)))}
                  inputMode="decimal"
                  placeholder="12"
                  className="w-24 text-right tabular-nums"
                />
                <span className="w-20 shrink-0 text-xs text-muted-foreground">{baseUom.trim() || "base"}</span>
                <button
                  type="button"
                  onClick={() => setExtraUoms((arr) => arr.filter((_, j) => j !== i))}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:text-destructive"
                  aria-label="Remove unit"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-5">
        <Toggle
          checked={batchTracked}
          onChange={(v) => {
            setBatchTracked(v);
            if (v) setSerialTracked(false);
          }}
          label="Batch-tracked"
          hint="Track by batch number + expiry"
        />
        <Toggle
          checked={serialTracked}
          onChange={(v) => {
            setSerialTracked(v);
            if (v) setBatchTracked(false);
          }}
          label="Serial-tracked"
          hint="Track each unit by serial number"
        />
        <Toggle
          checked={isTemplate}
          onChange={setIsTemplate}
          label="Template (has variants)"
          hint="A parent you generate per-colour/size items from, in the Variants panel"
        />
      </div>
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
      <div className="mt-3 flex justify-end">
        <Button type="submit" disabled={!code.trim() || saving}>
          {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : null}
          Create item
        </Button>
      </div>
    </form>
  );
}

type Attribute = { name: string; attribute_name: string; values: string[] };
type Variant = { name: string; item_code: string; item_name: string; attributes: Array<{ attribute: string; attribute_value: string }> };

function VariantsPanel({ items, onChanged }: { items: Item[]; onChanged: () => void }) {
  const templates = items.filter((i) => i.has_variants === 1);
  const [attrs, setAttrs] = useState<Attribute[]>([]);
  const [template, setTemplate] = useState("");
  const [picked, setPicked] = useState<Record<string, Set<string>>>({});
  const [variants, setVariants] = useState<Variant[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // new attribute
  const [newAttr, setNewAttr] = useState("");
  const [newVals, setNewVals] = useState("");

  const loadAttrs = useCallback(async () => {
    try {
      const r = await apiClient.apiCall<{ attributes: Attribute[] }>("colossal_stock.api.items.list_item_attributes", {});
      setAttrs(r.attributes || []);
    } catch {
      setAttrs([]);
    }
  }, []);
  const loadVariants = useCallback(async (t: string) => {
    if (!t) return setVariants([]);
    try {
      const r = await apiClient.apiCall<{ variants: Variant[] }>("colossal_stock.api.items.list_variants", { template: t });
      setVariants(r.variants || []);
    } catch {
      setVariants([]);
    }
  }, []);
  useEffect(() => {
    void loadAttrs();
  }, [loadAttrs]);
  useEffect(() => {
    void loadVariants(template);
    setPicked({});
  }, [template, loadVariants]);

  const toggleVal = (attr: string, val: string) =>
    setPicked((p) => {
      const set = new Set(p[attr] ?? []);
      if (set.has(val)) set.delete(val);
      else set.add(val);
      return { ...p, [attr]: set };
    });

  const chosenSets = Object.values(picked).filter((s) => s.size > 0);
  const combos = chosenSets.length === 0 ? 0 : chosenSets.reduce((acc, s) => acc * s.size, 1);

  const saveAttr = async () => {
    const vals = newVals.split(",").map((v) => v.trim()).filter(Boolean);
    if (!newAttr.trim() || vals.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      await apiClient.apiCall("colossal_stock.api.items.save_item_attribute", { attribute_name: newAttr.trim(), values: JSON.stringify(vals) });
      setNewAttr("");
      setNewVals("");
      void loadAttrs();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save the attribute.");
    } finally {
      setBusy(false);
    }
  };

  const generate = async () => {
    if (!template) return setError("Pick a template item.");
    const selections = Object.entries(picked)
      .filter(([, s]) => s.size > 0)
      .map(([attribute, s]) => ({ attribute, values: Array.from(s) }));
    if (selections.length === 0) return setError("Pick at least one attribute value.");
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      const r = await apiClient.apiCall<{ count: number; skipped: string[] }>("colossal_stock.api.items.generate_variants", {
        template,
        selections: JSON.stringify(selections),
      });
      setMsg(`Created ${r.count} variant(s)${r.skipped.length ? `, ${r.skipped.length} already existed` : ""}.`);
      void loadVariants(template);
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't generate variants.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-xl border bg-card p-4">
        <h2 className="mb-1 text-sm font-semibold text-foreground">Attributes</h2>
        <p className="mb-3 text-xs text-muted-foreground">The dimensions variants vary by — e.g. Colour: Red, Blue.</p>
        <div className="flex flex-col gap-2">
          {attrs.map((a) => (
            <div key={a.name} className="rounded-lg border p-2 text-sm">
              <span className="font-medium text-foreground">{a.attribute_name}</span>
              <span className="ml-2 text-muted-foreground">{a.values.join(", ")}</span>
            </div>
          ))}
          {attrs.length === 0 && <p className="text-xs text-muted-foreground">No attributes yet.</p>}
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <Input value={newAttr} onChange={(e) => setNewAttr(e.target.value)} placeholder="Attribute, e.g. Colour" className="w-40" />
          <Input value={newVals} onChange={(e) => setNewVals(e.target.value)} placeholder="Values, comma-separated" className="flex-1" />
          <Button variant="outline" size="sm" onClick={saveAttr} disabled={busy || !newAttr.trim()}>Save attribute</Button>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4">
        <h2 className="mb-1 text-sm font-semibold text-foreground">Generate variants</h2>
        <p className="mb-3 text-xs text-muted-foreground">Pick a template item, choose the values, and create one item per combination.</p>
        <select value={template} onChange={(e) => setTemplate(e.target.value)} className="mb-3 h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
          <option value="">Choose a template item…</option>
          {templates.map((t) => (
            <option key={t.name} value={t.name}>{t.item_code} — {t.item_name}</option>
          ))}
        </select>
        {templates.length === 0 && <p className="mb-3 text-xs text-amber-600">No template items yet — create one with &quot;Template (has variants)&quot; ticked.</p>}
        {template && (
          <div className="flex flex-col gap-3">
            {attrs.map((a) => (
              <div key={a.name}>
                <p className="mb-1 text-xs font-medium text-muted-foreground">{a.attribute_name}</p>
                <div className="flex flex-wrap gap-1.5">
                  {a.values.map((v) => {
                    const on = picked[a.attribute_name]?.has(v);
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => toggleVal(a.attribute_name, v)}
                        className={`rounded-md border px-2 py-1 text-xs transition ${on ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:border-primary"}`}
                      >
                        {v}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="flex items-center gap-3">
              <Button onClick={generate} disabled={busy || combos === 0}>
                {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Layers3 className="mr-1.5 h-4 w-4" />}
                Generate {combos > 0 ? `${combos} ` : ""}variant{combos === 1 ? "" : "s"}
              </Button>
              {msg && <p className="text-xs text-emerald-600">{msg}</p>}
              {error && <p className="text-xs text-destructive">{error}</p>}
            </div>
            {variants.length > 0 && (
              <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border">
                {variants.map((v) => (
                  <div key={v.name} className="flex items-center justify-between border-b px-3 py-1.5 text-sm last:border-0">
                    <span className="font-medium text-foreground">{v.item_code}</span>
                    <span className="text-xs text-muted-foreground">{v.attributes.map((x) => x.attribute_value).join(" · ")}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-input accent-primary"
      />
      <span className="font-medium text-foreground">{label}</span>
      {hint && <span className="text-xs text-muted-foreground">· {hint}</span>}
    </label>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function fmtRate(n: number | null | undefined) {
  const v = Number(n || 0);
  return v
    ? v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : "—";
}
