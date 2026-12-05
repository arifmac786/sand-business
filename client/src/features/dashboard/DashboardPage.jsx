import { IndianRupee, Package, Receipt, TrendingUp, Wallet, ArrowUpRight, CalendarDays, CreditCard, ShoppingCart, Users } from "lucide-react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useGetDashboardQuery } from "../../lib/api.js";
import { FinancialCard } from "../../components/ui/FinancialCard.jsx";

export function DashboardPage() {
  const businessId = useSelector((state) => state.app.businessId);
  const navigate = useNavigate();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const { data, isLoading, isError } = useGetDashboardQuery({ businessId, from, to }, {
    skip: !businessId
  });

  if (!businessId) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm" style={{ backgroundColor: "#ffffff", color: "#64748b" }}>
        Select or create a business to view its dashboard.
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Loading dashboard">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
          <div key={item} className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
        ))}
      </div>
    );
  }
  if (isError) {
    return (
      <div className="rounded-xl border border-red-200 p-6" style={{ backgroundColor: "#fff", color: "#b91c1c" }}>
        <p className="font-semibold">Unable to load dashboard.</p>
        <p className="mt-1 text-sm">Check your connection and refresh the page.</p>
      </div>
    );
  }

  const report = data?.data?.report || {};
  const rupees = (paise) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    }).format((paise || 0) / 100);
  const quantity = (amount) =>
    `${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(amount || 0)} base units`;

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em]" style={{ color: "#2563eb" }}>Command center</p>
          <h1 className="mt-1 text-2xl font-bold" style={{ color: "var(--app-heading, #0f172a)" }}>Business overview</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--app-muted, #64748b)" }}>Real-time financial and operational performance.</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs font-semibold text-slate-500">
            From
            <span className="mt-1 flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2">
              <CalendarDays size={14} />
              <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="!h-9 !border-0 !p-0 !shadow-none" />
            </span>
          </label>
          <label className="text-xs font-semibold text-slate-500">
            To
            <span className="mt-1 flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2">
              <CalendarDays size={14} />
              <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="!h-9 !border-0 !p-0 !shadow-none" />
            </span>
          </label>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <FinancialCard label="Total sales" value={rupees(report.totalSales)} icon={TrendingUp} tone="emerald" />
        <FinancialCard label="Total purchases" value={rupees(report.totalPurchases)} icon={ShoppingIcon} tone="blue" />
        <FinancialCard label="Remaining balance (cash + bank)" value={rupees(report.remainingBalance)} icon={Wallet} tone="blue" />
        <FinancialCard label="Customer balance due" value={rupees(report.accountsReceivable)} icon={Wallet} tone="slate" />
        <FinancialCard label="Total expenses" value={rupees(report.totalExpenses)} icon={Receipt} tone="amber" />
        <FinancialCard label="Total stock received" value={quantity(report.totalStockReceivedQuantity)} icon={Package} tone="blue" />
        <FinancialCard label="Total stock sold" value={quantity(report.totalSoldQuantity)} icon={TrendingUp} tone="emerald" />
        <FinancialCard label="Remaining stock" value={quantity(report.remainingStockQuantity)} icon={Package} tone="slate" />
        <FinancialCard
          label="Gross profit"
          value={rupees(report.grossProfit)}
          description="Sales minus stock cost; operating expenses are not deducted."
          icon={IndianRupee}
          tone="emerald"
        />
        <FinancialCard label="Net profit" value={rupees(report.netProfit)} icon={IndianRupee} tone="amber" />
        <FinancialCard label="Inventory value" value={rupees(report.inventoryValuePaise)} icon={Package} tone="slate" />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[1fr_320px]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-slate-900">Financial performance</p>
              <p className="mt-1 text-xs text-slate-500">Sales, expenses and net profit</p>
            </div>
            <button type="button" onClick={() => navigate("/reports")} className="flex items-center gap-1 text-xs font-bold text-brand-600">
              Open reports <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-3">
            {[
              ["Sales", report.totalSales, "bg-emerald-500"],
              ["Expenses", report.totalExpenses, "bg-amber-500"],
              ["Net profit", report.netProfit, "bg-blue-500"]
            ].map(([label, value, tone]) => {
              const max = Math.max(report.totalSales || 0, report.totalExpenses || 0, report.netProfit || 0, 1);
              const height = Math.max(12, Math.round((Math.abs(value || 0) / max) * 100));
              return (
                <div key={label} className="flex h-44 flex-col items-center justify-end rounded-xl bg-slate-50 px-3 pb-3">
                  <span className="mb-2 text-[11px] font-bold text-slate-600">{rupees(value)}</span>
                  <div className={`w-full max-w-16 rounded-t-lg ${tone}`} style={{ height: `${height}%`, minHeight: "12px" }} />
                  <span className="mt-2 text-xs font-semibold text-slate-500">{label}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-bold text-slate-900">Quick actions</p>
          <p className="mt-1 text-xs text-slate-500">Create a new transaction</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {[
              ["New sale", "/sales", Receipt],
              ["New purchase", "/purchases", ShoppingCart],
              ["Add payment", "/payments", CreditCard],
              ["Add party", "/parties", Users]
            ].map(([label, path, Icon]) => (
              <button key={label} type="button" onClick={() => navigate(path)} className="group flex min-h-24 flex-col items-start justify-between rounded-xl border border-slate-200 p-3 text-left transition hover:border-brand-300 hover:bg-brand-50">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-slate-600 group-hover:bg-white group-hover:text-brand-600"><Icon size={16} /></span>
                <span className="text-xs font-bold text-slate-700">{label}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function ShoppingIcon(props) {
  return <Wallet {...props} />;
}
