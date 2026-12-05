import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useSelector } from "react-redux";
import { Button } from "../../components/ui/Button.jsx";
import { Input } from "../../components/ui/Input.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import {
  useGetAccountsQuery,
  useSeedAccountsMutation,
  useGetPaymentsQuery,
  useCreatePaymentMutation,
  useGetPartiesQuery,
  useGetPurchasesQuery,
  useGetSalesQuery,
  useGetExpensesQuery,
  useCreateExpenseMutation,
  useGetInventoryReportQuery,
  useGetDashboardQuery
} from "../../lib/api.js";
import { ROLE_PERMISSIONS } from "../../lib/permissions.js";

const rupees = (paise) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format((paise || 0) / 100);

function rupeesToPaise(value) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value ?? "").trim());
  if (!match) throw new Error("Enter an amount with up to 2 decimal places.");
  const paise = Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"));
  if (!Number.isSafeInteger(paise)) throw new Error("Amount is too large.");
  return paise;
}

function attachmentLink(value) {
  if (!value) return "-";

  let url;
  try {
    url = new URL(value);
  } catch {
    return "Invalid attachment URL";
  }
  if (!["http:", "https:"].includes(url.protocol)) {
    return "Unsupported attachment URL";
  }

  return (
    <a
      href={url.href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-brand-600 hover:underline"
    >
      View attachment
    </a>
  );
}

function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

function PageHeader({ title, description, action }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function AccountsPage() {
  const businessId = useSelector((state) => state.app.businessId);
  const businessRole = useSelector((state) => state.app.businessRole);
  const permissions = ROLE_PERMISSIONS[businessRole] || ROLE_PERMISSIONS.staff;
  const { data, isLoading } = useGetAccountsQuery(businessId, { skip: !businessId });
  const [seedAccounts, { isLoading: seeding }] = useSeedAccountsMutation();
  const accounts = data?.data?.accounts || [];

  async function handleSeed() {
    try {
      await seedAccounts().unwrap();
      toast.success("Default accounts seeded");
    } catch (error) {
      toast.error(error?.data?.message || "Unable to seed accounts");
    }
  }

  if (!businessId) return <p className="text-sm text-slate-500">Select a business first.</p>;

  return (
    <div>
      <PageHeader
        title="Chart of Accounts"
        description="Posted account balances are calculated from journals."
        action={<Button onClick={handleSeed} disabled={!permissions.canManageAccounts || seeding}>{seeding ? "Seeding..." : "Seed defaults"}</Button>}
      />
      <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr><th className="px-5 py-3">Code</th><th className="px-5 py-3">Name</th><th className="px-5 py-3">Type</th><th className="px-5 py-3">Status</th></tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan="4" className="px-5 py-6 text-slate-500">Loading...</td></tr>}
            {!isLoading && accounts.length === 0 && <tr><td colSpan="4" className="px-5 py-6 text-slate-500">No accounts found. Seed the defaults to begin.</td></tr>}
            {accounts.map((account) => (
              <tr key={account._id} className="border-t border-slate-100">
                <td className="px-5 py-4 font-mono text-xs text-slate-700">{account.code}</td>
                <td className="px-5 py-4 font-medium text-slate-900">{account.name}</td>
                <td className="px-5 py-4 text-slate-600">{account.type}</td>
                <td className="px-5 py-4"><StatusBadge status={account.isActive ? "active" : "inactive"}>{account.isActive ? "Active" : "Inactive"}</StatusBadge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PaymentsPage() {
  const [open, setOpen] = useState(false);
  const businessId = useSelector((state) => state.app.businessId);
  const businessRole = useSelector((state) => state.app.businessRole);
  const permissions = ROLE_PERMISSIONS[businessRole] || ROLE_PERMISSIONS.staff;
  const { data, isLoading } = useGetPaymentsQuery(businessId, { skip: !businessId });
  const { data: partyData } = useGetPartiesQuery(businessId, { skip: !businessId });
  const { data: accountData } = useGetAccountsQuery(businessId, { skip: !businessId });
  const { data: purchaseData } = useGetPurchasesQuery(businessId, { skip: !businessId });
  const { data: saleData } = useGetSalesQuery(businessId, { skip: !businessId });
  const [createPayment, { isLoading: creating }] = useCreatePaymentMutation();
  const payments = data?.data?.payments || [];
  const parties = (partyData?.data?.parties || []).filter((party) => party.isActive);
  const accounts = (accountData?.data?.accounts || []).filter(
    (account) => account.isActive && ["1001", "1002"].includes(account.code)
  );
  const purchases = purchaseData?.data?.purchases || [];
  const sales = saleData?.data?.sales || [];

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors }
  } = useForm({
    defaultValues: {
      partyType: "Supplier",
      paymentDate: today(),
      amount: "",
      allocatedAmount: ""
    }
  });
  const partyType = watch("partyType");
  const partyId = watch("partyId");
  const invoiceId = watch("invoiceId");
  const amountValue = watch("amount");
  const filteredParties = parties.filter((party) =>
    party.partyType === "Both" || party.partyType === partyType
  );
  const invoices = (partyType === "Supplier" ? purchases : sales).filter(
    (invoice) =>
      invoice.dueAmount > 0 &&
      String(partyType === "Supplier" ? invoice.supplierId?._id : invoice.customerId?._id) ===
        String(partyId || "")
  );
  const selectedInvoice = invoices.find((invoice) => invoice._id === invoiceId);
  const partyTypeRegistration = register("partyType");

  async function onSubmit(values) {
    try {
      const amount = rupeesToPaise(values.amount);
      const allocations = values.invoiceId
        ? [{
            invoiceId: values.invoiceId,
            invoiceType: values.partyType === "Supplier" ? "Purchase" : "Sale",
            amount: rupeesToPaise(values.allocatedAmount)
          }]
        : [];
      await createPayment({
        partyId: values.partyId,
        partyType: values.partyType,
        accountId: values.accountId,
        amount,
        paymentDate: values.paymentDate,
        referenceNumber: values.referenceNumber || undefined,
        note: values.note || undefined,
        allocations
      }).unwrap();
      toast.success(values.partyType === "Supplier" ? "Supplier payment recorded" : "Customer receipt recorded");
      reset({ partyType: "Supplier", paymentDate: today(), amount: "", allocatedAmount: "" });
      setOpen(false);
    } catch (error) {
      toast.error(error?.data?.message || error.message || "Unable to record payment");
    }
  }

  if (!businessId) return <p className="text-sm text-slate-500">Select a business first.</p>;
  return (
    <div>
      <PageHeader
        title="Payments"
        description="Supplier payments and customer receipts."
        action={<Button onClick={() => setOpen(true)} disabled={!permissions.canCreatePayment}>New payment</Button>}
      />
      <TransactionTable
        loading={isLoading}
        rows={payments}
        columns={[
          ["paymentNumber", "Payment"],
          ["partyId.name", "Party"],
          ["partyType", "Type"],
          ["amount", "Amount", rupees],
          ["accountId.name", "Account"],
          ["paymentDate", "Date", (value) => new Date(value).toLocaleDateString("en-IN")],
          ["referenceNumber", "Reference"],
          ["note", "Description"],
          ["allocations", "Invoice allocation", (allocations = []) =>
            allocations.length
              ? allocations
                  .map(({ invoiceType, amount }) => `${invoiceType}: ${rupees(amount)}`)
                  .join(", ")
              : "-"
          ],
          ["advanceAmount", "Advance", rupees]
        ]}
      />
      <Modal
        open={open}
        title="Record payment or receipt"
        onClose={() => {
          if (!creating) setOpen(false);
        }}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Transaction type</span>
            <select
              className="form-control"
              {...partyTypeRegistration}
              onChange={(event) => {
                partyTypeRegistration.onChange(event);
                setValue("partyId", "");
                setValue("invoiceId", "");
                setValue("allocatedAmount", "");
              }}
            >
              <option value="Supplier">Pay supplier</option>
              <option value="Customer">Receive from customer</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">
              {partyType === "Supplier" ? "Supplier" : "Customer"}
            </span>
            <select
              className="form-control"
              {...register("partyId", { required: "Select a party" })}
              onChange={(event) => {
                setValue("partyId", event.target.value, { shouldValidate: true });
                setValue("invoiceId", "");
                setValue("allocatedAmount", "");
              }}
            >
              <option value="">Select {partyType === "Supplier" ? "supplier" : "customer"}</option>
              {filteredParties.map((party) => (
                <option key={party._id} value={party._id}>{party.name}</option>
              ))}
            </select>
            {errors.partyId && <span className="mt-1 block text-xs text-red-600">{errors.partyId.message}</span>}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Cash / bank account</span>
            <select className="form-control" {...register("accountId", { required: "Select an account" })}>
              <option value="">Select account</option>
              {accounts.map((account) => (
                <option key={account._id} value={account._id}>{account.code} - {account.name}</option>
              ))}
            </select>
            {errors.accountId && <span className="mt-1 block text-xs text-red-600">{errors.accountId.message}</span>}
            {!accounts.length && <span className="mt-1 block text-xs text-amber-700">Seed the default chart of accounts first.</span>}
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Amount (₹)"
              type="number"
              min="0.01"
              step="0.01"
              {...register("amount", {
                required: "Amount is required",
                validate: (value) => {
                  try {
                    return rupeesToPaise(value) > 0 || "Amount must be greater than zero";
                  } catch {
                    return "Use up to 2 decimal places";
                  }
                }
              })}
              error={errors.amount?.message}
            />
            <Input label="Date" type="date" {...register("paymentDate", { required: "Date is required" })} />
          </div>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Allocate to invoice (optional)</span>
            <select
              className="form-control"
              {...register("invoiceId")}
              onChange={(event) => {
                setValue("invoiceId", event.target.value);
                setValue("allocatedAmount", "");
              }}
            >
              <option value="">Record as an unallocated advance</option>
              {invoices.map((invoice) => {
                const number = partyType === "Supplier"
                  ? invoice.invoiceNumber || invoice.purchaseNumber
                  : invoice.invoiceNumber;
                return (
                  <option key={invoice._id} value={invoice._id}>
                    {number} — due {rupees(invoice.dueAmount)}
                  </option>
                );
              })}
            </select>
          </label>
          {selectedInvoice && (
            <Input
              label="Amount allocated to this invoice (₹)"
              type="number"
              min="0.01"
              step="0.01"
              {...register("allocatedAmount", {
                required: "Enter the amount to allocate",
                validate: (value) => {
                  try {
                    const allocated = rupeesToPaise(value);
                    const payment = rupeesToPaise(amountValue);
                    return allocated > 0 && allocated <= selectedInvoice.dueAmount &&
                      allocated <= payment ||
                      `Allocation must not exceed the payment or invoice due (${rupees(selectedInvoice.dueAmount)})`;
                  } catch {
                    return "Enter a valid amount with up to 2 decimal places";
                  }
                }
              })}
              error={errors.allocatedAmount?.message}
            />
          )}
          {selectedInvoice && (
            <p className="text-xs text-slate-500">
              Any payment amount left after allocation is recorded as an advance.
            </p>
          )}
          <Input label="Reference number (optional)" {...register("referenceNumber")} />
          <Input label="Description / note (optional)" {...register("note")} />
          <div className="sticky bottom-0 flex justify-end gap-2 border-t border-slate-200 bg-white py-3">
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={creating}>Cancel</Button>
            <Button type="submit" disabled={creating}>{creating ? "Saving..." : "Save payment"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ExpensesPage() {
  const [open, setOpen] = useState(false);
  const businessId = useSelector((state) => state.app.businessId);
  const businessRole = useSelector((state) => state.app.businessRole);
  const permissions = ROLE_PERMISSIONS[businessRole] || ROLE_PERMISSIONS.staff;
  const { data, isLoading, isError, error } = useGetExpensesQuery(businessId, { skip: !businessId });
  const {
    data: accountData,
    isLoading: accountsLoading,
    isError: accountsIsError,
    error: accountsError
  } = useGetAccountsQuery(businessId, { skip: !businessId });
  const [createExpense, { isLoading: creating }] = useCreateExpenseMutation();
  const expenses = data?.data?.expenses || [];
  const paymentAccounts = (accountData?.data?.accounts || []).filter(
    (account) => account.isActive && ["1001", "1002"].includes(account.code)
  );
  const totalExpenses = expenses.reduce((total, expense) => total + expense.amount, 0);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({
    defaultValues: {
      category: "Transport",
      expenseDate: today(),
      amount: ""
    }
  });

  async function onSubmit(values) {
    try {
      await createExpense({
        category: values.category,
        amount: rupeesToPaise(values.amount),
        paymentAccountId: values.paymentAccountId,
        expenseDate: values.expenseDate,
        description: values.description.trim(),
        attachmentUrl: values.attachmentUrl || undefined
      }).unwrap();
      toast.success("Expense recorded");
      reset({
        category: "Transport",
        expenseDate: today(),
        amount: "",
        paymentAccountId: "",
        description: "",
        attachmentUrl: ""
      });
      setOpen(false);
    } catch (submitError) {
      toast.error(submitError?.data?.message || submitError.message || "Unable to record expense");
    }
  }

  if (!businessId) return <p className="text-sm text-slate-500">Select a business first.</p>;
  return (
    <div>
      <PageHeader
        title="Expenses"
        description="Record and review business expenses."
        action={<Button onClick={() => setOpen(true)} disabled={!permissions.canManageExpenses}>Add expense</Button>}
      />
      {isError ? (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          Unable to load expenses: {error?.data?.message || "Please refresh and try again."}
        </p>
      ) : (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total expenses</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {isLoading ? "Loading..." : rupees(totalExpenses)}
          </p>
        </div>
      )}
      {!isError && (
        <TransactionTable
          loading={isLoading}
          rows={expenses}
          columns={[
            ["expenseNumber", "Expense"],
            ["expenseDate", "Date", (value) => new Date(value).toLocaleDateString("en-IN")],
            ["category", "Category"],
            ["description", "Description"],
            ["amount", "Amount", rupees],
            ["paymentAccountId.name", "Paid from"],
            ["attachmentUrl", "Attachment", attachmentLink]
          ]}
        />
      )}
      <Modal
        open={open}
        title="Add expense"
        onClose={() => {
          if (!creating) setOpen(false);
        }}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Category</span>
            <select className="form-control" {...register("category", { required: "Select a category" })}>
              {["Transport", "Labour", "Fuel", "Loading", "Unloading", "Office", "Rent", "Maintenance", "Other"]
                .map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
            {errors.category && <span className="mt-1 block text-xs text-red-600">{errors.category.message}</span>}
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Amount (₹)"
              type="number"
              min="0.01"
              step="0.01"
              {...register("amount", {
                required: "Amount is required",
                validate: (value) => {
                  try {
                    return rupeesToPaise(value) > 0 || "Amount must be greater than zero";
                  } catch {
                    return "Use up to 2 decimal places";
                  }
                }
              })}
              error={errors.amount?.message}
            />
            <Input label="Expense date" type="date" {...register("expenseDate", { required: "Date is required" })} />
          </div>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Pay from</span>
            <select className="form-control" {...register("paymentAccountId", { required: "Select a cash or bank account" })}>
              <option value="">Select cash/bank account</option>
              {paymentAccounts.map((account) => (
                <option key={account._id} value={account._id}>{account.code} - {account.name}</option>
              ))}
            </select>
            {errors.paymentAccountId && <span className="mt-1 block text-xs text-red-600">{errors.paymentAccountId.message}</span>}
            {accountsLoading && <span className="mt-1 block text-xs text-slate-500">Loading accounts...</span>}
            {accountsIsError && <span className="mt-1 block text-xs text-red-600">{accountsError?.data?.message || "Unable to load accounts."}</span>}
            {!accountsLoading && !accountsIsError && !paymentAccounts.length && (
              <span className="mt-1 block text-xs text-amber-700">Seed the default chart of accounts first.</span>
            )}
          </label>
          <Input
            label="Description"
            {...register("description", {
              required: "Description is required",
              minLength: { value: 3, message: "Enter at least 3 characters" },
              maxLength: { value: 1000, message: "Description is too long" }
            })}
            error={errors.description?.message}
          />
          <Input
            label="Attachment URL (optional)"
            type="url"
            {...register("attachmentUrl")}
          />
          <div className="sticky bottom-0 flex justify-end gap-2 border-t border-slate-200 bg-white py-3">
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={creating}>Cancel</Button>
            <Button type="submit" disabled={creating || accountsLoading || accountsIsError || paymentAccounts.length === 0}>
              {creating ? "Saving..." : accountsLoading ? "Loading accounts..." : "Save expense"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function InventoryPage() {
  const businessId = useSelector((state) => state.app.businessId);
  const { data, isLoading } = useGetInventoryReportQuery(businessId, { skip: !businessId });
  const stock = data?.data?.stock;
  if (!businessId) return <p className="text-sm text-slate-500">Select a business first.</p>;
  return (
    <div>
      <PageHeader title="Inventory" description="Weighted-average stock valuation." />
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          ["Total stock received", `${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(stock?.totalStockReceivedQuantity || 0)} base units`],
          ["Total stock sold", `${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(stock?.totalSoldQuantity || 0)} base units`],
          ["Remaining stock", `${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(stock?.remainingStockQuantity ?? stock?.baseQuantity ?? 0)} base units`],
          ["Average cost", rupees(stock?.averageCostPaisePerBaseUnit)],
          ["Inventory value", rupees(stock?.inventoryValuePaise)]
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-xl font-bold text-slate-900">{isLoading ? "Loading..." : value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReportsPage() {
  const businessId = useSelector((state) => state.app.businessId);
  const { data, isLoading } = useGetDashboardQuery(businessId, { skip: !businessId });
  const [downloading, setDownloading] = useState(false);
  const report = data?.data?.report;
  if (!businessId) return <p className="text-sm text-slate-500">Select a business first.</p>;
  const items = [
    ["Remaining cash / bank balance", rupees(report?.remainingBalance)],
    ["Gross profit", rupees(report?.grossProfit)],
    ["Net profit", rupees(report?.netProfit)],
    ["Total expenses", rupees(report?.totalExpenses)],
    ["Accounts receivable", rupees(report?.accountsReceivable)],
    ["Accounts payable", rupees(report?.accountsPayable)]
  ];
  async function downloadReport() {
    setDownloading(true);
    try {
      const baseUrl = import.meta.env.DEV
        ? import.meta.env.VITE_API_URL || "/api/v1"
        : "/api/v1";
      const response = await fetch(`${baseUrl}/reports/dashboard/export.csv`, {
        credentials: "include",
        headers: { "x-business-id": businessId }
      });
      if (!response.ok) throw new Error("Unable to download report.");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `business-report-${today()}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Report downloaded.");
    } catch (error) {
      toast.error(error.message || "Unable to download report.");
    } finally {
      setDownloading(false);
    }
  }
  return (
    <div>
      <PageHeader
        title="Reports"
        description="Accounting summaries derived from posted records."
        action={
          <Button onClick={downloadReport} disabled={!report || downloading}>
            {downloading ? "Downloading..." : "Download CSV"}
          </Button>
        }
      />
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {items.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-xl font-bold text-slate-900">{isLoading ? "Loading..." : value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function getNested(row, path) {
  return path.split(".").reduce((value, key) => value?.[key], row);
}

function TransactionTable({ rows, columns, loading }) {
  return (
    <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-max text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
          <tr>{columns.map(([, label]) => <th key={label} className="px-5 py-3">{label}</th>)}</tr>
        </thead>
        <tbody>
          {loading && <tr><td colSpan={columns.length} className="px-5 py-6 text-slate-500">Loading...</td></tr>}
          {!loading && rows.length === 0 && <tr><td colSpan={columns.length} className="px-5 py-6 text-slate-500">No records found.</td></tr>}
          {rows.map((row, index) => (
            <tr key={row._id || index} className="border-t border-slate-100">
              {columns.map(([path, label, formatter]) => {
                const value = getNested(row, path);
                return (
                  <td key={label} className="max-w-sm whitespace-normal break-words px-5 py-4 text-slate-700">
                    {formatter ? formatter(value) : value || "-"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
