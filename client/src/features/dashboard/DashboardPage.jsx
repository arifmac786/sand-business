import { IndianRupee, Package, Receipt, TrendingUp, Wallet } from "lucide-react";
import { useSelector } from "react-redux";
import { useGetDashboardQuery } from "../../lib/api.js";
import { FinancialCard } from "../../components/ui/FinancialCard.jsx";

export function DashboardPage() {
  const businessId = useSelector((state) => state.app.businessId);
  const { data, isLoading, isError } = useGetDashboardQuery(businessId, {
    skip: !businessId
  });

  if (!businessId) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
        Select or create a business to view its dashboard.
      </div>
    );
  }

  if (isLoading) {
    return <p className="text-sm text-slate-500">Loading dashboard...</p>;
  }
  if (isError) {
    return <p className="text-sm text-red-600">Unable to load dashboard.</p>;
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
      <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
    </div>
  );
}

function ShoppingIcon(props) {
  return <Wallet {...props} />;
}
