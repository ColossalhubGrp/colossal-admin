"use client";

import { useCallback, useEffect, useState } from "react";
import { Settings2, Loader2, Check, Wand2 } from "lucide-react";
import { apiClient } from "@/lib/recruitment/api-client";
import { Button } from "@/components/ui/button";

type Settings = {
  default_valuation_method: string;
  allow_negative_stock: 0 | 1 | boolean;
  auto_create_uom: 0 | 1 | boolean;
  default_warehouse: string | null;
  perpetual_inventory: 0 | 1 | boolean;
  company: string | null;
  cost_center: string | null;
  stock_account: string | null;
  stock_received_account: string | null;
  cogs_account: string | null;
  stock_adjustment_account: string | null;
};
type WarehouseRef = { name: string; warehouse_name: string };
type Company = { name: string; company_name: string; default_currency: string };
type Account = { name: string; account_name: string; root_type: string; account_type: string };

const ACCOUNT_FIELDS: Array<{ key: keyof Settings; label: string; hint: string }> = [
  { key: "stock_account", label: "Stock on hand (asset)", hint: "What your stock is worth sits here." },
  { key: "stock_received_account", label: "Goods received, not yet billed", hint: "Holds goods you've received but not yet been invoiced for." },
  { key: "cogs_account", label: "Cost of goods sold", hint: "Where the cost of items you sell or issue lands." },
  { key: "stock_adjustment_account", label: "Stock adjustment", hint: "Counts, write-offs and opening balances post here." },
];

export default function StockSettingsPage() {
  const [s, setS] = useState<Settings | null>(null);
  const [warehouses, setWarehouses] = useState<WarehouseRef[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [costCenters, setCostCenters] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [settingUp, setSettingUp] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadScoped = useCallback(async (company: string | null) => {
    if (!company) { setAccounts([]); setCostCenters([]); return; }
    const [a, c] = await Promise.all([
      apiClient.apiCall<{ accounts: Account[] }>("colossal_stock.api.settings.accounts", { company }),
      apiClient.apiCall<{ cost_centers: Array<{ name: string }> }>("colossal_stock.api.settings.cost_centers", { company }),
    ]);
    setAccounts(a.accounts || []);
    setCostCenters((c.cost_centers || []).map((x) => x.name));
  }, []);

  useEffect(() => {
    apiClient.apiCall<Settings>("colossal_stock.api.settings.get_settings", {}).then((r) => {
      setS(r);
      if (r.company) void loadScoped(r.company);
    });
    apiClient.apiCall<{ warehouses: WarehouseRef[] }>("colossal_stock.api.stock.list_warehouses", { include_disabled: 0 }).then((r) => setWarehouses(r.warehouses || []));
    apiClient.apiCall<{ companies: Company[] }>("colossal_stock.api.settings.companies", {}).then((r) => setCompanies(r.companies || []));
  }, [loadScoped]);

  const set = (patch: Partial<Settings>) => setS((cur) => (cur ? { ...cur, ...patch } : cur));
  const bool = (v: unknown) => v === 1 || v === true;

  const save = async () => {
    if (!s) return;
    setBusy(true); setErr(null); setMsg(null);
    try {
      const payload = {
        default_valuation_method: s.default_valuation_method,
        allow_negative_stock: bool(s.allow_negative_stock) ? 1 : 0,
        auto_create_uom: bool(s.auto_create_uom) ? 1 : 0,
        default_warehouse: s.default_warehouse || "",
        perpetual_inventory: bool(s.perpetual_inventory) ? 1 : 0,
        company: s.company || "",
        cost_center: s.cost_center || "",
        stock_account: s.stock_account || "",
        stock_received_account: s.stock_received_account || "",
        cogs_account: s.cogs_account || "",
        stock_adjustment_account: s.stock_adjustment_account || "",
      };
      const r = await apiClient.apiCall<Settings>("colossal_stock.api.settings.save_settings", payload);
      setS(r);
      setMsg("Saved.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't save the settings.");
    } finally {
      setBusy(false);
    }
  };

  const autoSetup = async () => {
    if (!s?.company) return setErr("Choose a company first.");
    setSettingUp(true); setErr(null); setMsg(null);
    try {
      const r = await apiClient.apiCall<Settings>("colossal_stock.api.settings.setup_stock_accounts", { company: s.company });
      setS(r);
      await loadScoped(r.company);
      setMsg("Accounts set up and linked. Review them, then turn posting on and save.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't set up the accounts.");
    } finally {
      setSettingUp(false);
    }
  };

  if (!s) {
    return <div className="grid h-64 place-items-center text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  }

  const perpetual = bool(s.perpetual_inventory);

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-ink-800 to-ink-600 text-white shadow-sm">
          <Settings2 className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Stock settings</h1>
          <p className="text-sm text-muted-foreground">How stock is costed, whether it can go below zero, and keeping your accounts in step</p>
        </div>
      </div>

      {/* Operational */}
      <section className="rounded-xl border bg-card p-5">
        <h2 className="mb-4 text-sm font-semibold text-foreground">How stock behaves</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Default costing method
            <select value={s.default_valuation_method || "FIFO"} onChange={(e) => set({ default_valuation_method: e.target.value })} className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground">
              <option value="FIFO">FIFO — oldest cost first</option>
              <option value="Moving Average">Moving Average — blended cost</option>
            </select>
            <span className="text-[11px]">Used for items that don&apos;t set their own.</span>
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Default warehouse
            <select value={s.default_warehouse || ""} onChange={(e) => set({ default_warehouse: e.target.value || null })} className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground">
              <option value="">—</option>
              {warehouses.map((w) => (<option key={w.name} value={w.name}>{w.warehouse_name}</option>))}
            </select>
          </label>
        </div>
        <div className="mt-5 flex flex-col gap-3">
          <Toggle checked={bool(s.allow_negative_stock)} onChange={(v) => set({ allow_negative_stock: v ? 1 : 0 })}
            label="Allow stock to go below zero"
            hint="Off (recommended): a sale or issue is blocked when there isn't enough on hand." />
          <Toggle checked={bool(s.auto_create_uom)} onChange={(v) => set({ auto_create_uom: v ? 1 : 0 })}
            label="Create new units automatically"
            hint="Typing a new unit name (e.g. “Crate”) creates it on the spot." />
        </div>
      </section>

      {/* Accounting */}
      <section className="rounded-xl border bg-card p-5">
        <div className="mb-1 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-foreground">Keep accounts in step with stock</h2>
        </div>
        <p className="mb-4 text-xs text-muted-foreground">When on, every stock movement also posts to your accounts, so the value of stock on your books always matches what&apos;s on the shelf.</p>
        <Toggle checked={perpetual} onChange={(v) => set({ perpetual_inventory: v ? 1 : 0 })} label="Post stock movements to the accounts" hint="" />

        {perpetual && (
          <div className="mt-5 flex flex-col gap-5 border-t pt-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                Company
                <select value={s.company || ""} onChange={(e) => { const c = e.target.value || null; set({ company: c }); void loadScoped(c); }} className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground">
                  <option value="">Choose a company…</option>
                  {companies.map((c) => (<option key={c.name} value={c.name}>{c.company_name}</option>))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                Cost centre
                <select value={s.cost_center || ""} onChange={(e) => set({ cost_center: e.target.value || null })} className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground">
                  <option value="">Choose…</option>
                  {costCenters.map((c) => (<option key={c} value={c}>{c}</option>))}
                </select>
              </label>
            </div>

            <div className="rounded-lg border border-dashed bg-muted/30 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">New to this? Let us create the four accounts below and link them for you.</p>
                <Button variant="outline" size="sm" onClick={autoSetup} disabled={settingUp || !s.company}>
                  {settingUp ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Wand2 className="mr-1.5 h-4 w-4" />}Set up accounts for me
                </Button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {ACCOUNT_FIELDS.map((f) => (
                <label key={f.key} className="flex flex-col gap-1 text-xs text-muted-foreground">
                  {f.label}
                  <select value={(s[f.key] as string) || ""} onChange={(e) => set({ [f.key]: e.target.value || null } as Partial<Settings>)} className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground">
                    <option value="">Choose an account…</option>
                    {accounts.map((a) => (<option key={a.name} value={a.name}>{a.name}</option>))}
                  </select>
                  <span className="text-[11px]">{f.hint}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </section>

      <div className="flex items-center gap-3">
        <Button onClick={save} disabled={busy}>{busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Check className="mr-1.5 h-4 w-4" />}Save settings</Button>
        {err && <p className="text-xs text-destructive">{err}</p>}
        {msg && <p className="text-xs text-emerald-600">{msg}</p>}
      </div>
    </div>
  );
}

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex items-start gap-3 text-left">
      <span className={`mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition ${checked ? "border-primary bg-primary" : "border-input bg-muted"}`}>
        <span className={`inline-block h-4 w-4 rounded-full bg-background shadow transition ${checked ? "translate-x-4" : "translate-x-0.5"}`} />
      </span>
      <span className="flex flex-col">
        <span className="text-sm font-medium text-foreground">{label}</span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </span>
    </button>
  );
}
