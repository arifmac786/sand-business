import { useState } from "react";
import { useForm } from "react-hook-form";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import { ArrowDownToLine, Plus } from "lucide-react";
import { Button } from "../../components/ui/Button.jsx";
import { Input } from "../../components/ui/Input.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import {
  useCreateCapitalMutation,
  useGetAccountsQuery,
  useGetGeneralLedgerQuery
} from "../../lib/api.js";
import { ROLE_PERMISSIONS } from "../../lib/permissions.js";

function toPaise(value) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value ?? "").trim());
  if (!match) {
    throw new Error("Enter an amount with up to 2 decimal places.");
  }
  const paise = Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"));
  if (!Number.isSafeInteger(paise) || paise <= 0) {
    throw new Error("Amount must be greater than zero and within the supported range.");
  }
  return paise;
}

function formatPaise(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format((value || 0) / 100);
}

function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

export function CapitalPage() {
  const businessId = useSelector((state) => state.app.businessId);
  const businessRole = useSelector((state) => state.app.businessRole);
  const permissions = ROLE_PERMISSIONS[businessRole] || ROLE_PERMISSIONS.staff;
  const [dialogType, setDialogType] = useState(null);
  const { data: accountsData } = useGetAccountsQuery(businessId, {
    skip: !businessId
  });
  const accounts = accountsData?.data?.accounts || [];
  const capitalAccount = accounts.find((account) => account.code === "3001");
  const drawingsAccount = accounts.find((account) => account.code === "3002");
  const cashAccounts = accounts.filter(
    (account) => account.isActive && ["1001", "1002"].includes(account.code)
  );
  const { data: capitalLedger, isLoading: loadingCapital } =
    useGetGeneralLedgerQuery(
      { businessId, accountId: capitalAccount?._id },
      { skip: !businessId || !capitalAccount }
    );
  const { data: drawingsLedger, isLoading: loadingDrawings } =
    useGetGeneralLedgerQuery(
      { businessId, accountId: drawingsAccount?._id },
      { skip: !businessId || !drawingsAccount }
    );
  const [createCapital, { isLoading: saving }] = useCreateCapitalMutation();
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: { date: today() }
  });

  const capitalBalance = Math.max(
    0,
    -(capitalLedger?.data?.ledger?.closingBalance || 0)
  );
  const drawingsBalance = Math.max(
    0,
    drawingsLedger?.data?.ledger?.closingBalance || 0
  );
  const transactions = [
    ...(capitalLedger?.data?.ledger?.transactions || []).map((row) => ({
      ...row,
      transaction: "Capital contribution"
    })),
    ...(drawingsLedger?.data?.ledger?.transactions || []).map((row) => ({
      ...row,
      transaction: "Owner withdrawal"
    }))
  ].sort((a, b) => new Date(b.date) - new Date(a.date));

  async function submit(values) {
    try {
      await createCapital({
        transactionType: dialogType,
        accountId: values.accountId,
        amount: toPaise(values.amountRupees),
        date: values.date,
        description: values.description || undefined
      }).unwrap();
      toast.success(
        dialogType === "CapitalContribution"
          ? "Capital added"
          : "Owner withdrawal recorded"
      );
      reset({ date: today() });
      setDialogType(null);
    } catch (error) {
      toast.error(error?.data?.message || error.message || "Unable to post transaction");
    }
  }

  if (!businessId) {
    return <p className="text-sm text-slate-500">Select a business first.</p>;
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Capital</h1>
          <p className="mt-1 text-sm text-slate-500">
            Add owner funds and review posted capital balances.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" disabled={!permissions.canManageCapital} onClick={() => setDialogType("OwnerDrawings")}>
            <ArrowDownToLine className="mr-2" size={16} />
            Owner withdrawal
          </Button>
          <Button disabled={!permissions.canManageCapital} onClick={() => setDialogType("CapitalContribution")}>
            <Plus className="mr-2" size={16} />
            Add capital
          </Button>
        </div>
      </div>

      <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
        Capital is an equity balance, not the available cash/bank balance. Contributions also increase the cash/bank account selected below.
      </p>

      {!capitalAccount && (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Seed the default chart of accounts before adding capital.
        </p>
      )}
      {capitalAccount && !cashAccounts.length && (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          No active cash/bank accounts found. Seed the default chart of accounts before recording capital.
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Owner Capital balance</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loadingCapital ? "Loading..." : formatPaise(capitalBalance)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Posted balance of account 3001.</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Owner Drawings balance</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loadingDrawings ? "Loading..." : formatPaise(drawingsBalance)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Posted debit balance of account 3002.</p>
        </div>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[650px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3">Entry</th>
              <th className="px-5 py-3">Description</th>
              <th className="px-5 py-3">Debit</th>
              <th className="px-5 py-3">Credit</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((row) => (
              <tr key={`${row.journalId}-${row.transaction}`} className="border-t border-slate-100">
                <td className="px-5 py-4">{new Date(row.date).toLocaleDateString("en-IN")}</td>
                <td className="px-5 py-4">{row.entryNumber}</td>
                <td className="px-5 py-4">{row.description || row.transaction}</td>
                <td className="px-5 py-4">{formatPaise(row.debit)}</td>
                <td className="px-5 py-4">{formatPaise(row.credit)}</td>
              </tr>
            ))}
            {!transactions.length && (
              <tr>
                <td className="px-5 py-8 text-center text-slate-500" colSpan="5">
                  No capital transactions recorded.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={Boolean(dialogType)}
        title={dialogType === "CapitalContribution" ? "Add owner capital" : "Record owner withdrawal"}
        onClose={() => {
          if (!saving) setDialogType(null);
        }}
      >
        <form onSubmit={handleSubmit(submit)} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Cash/bank account</span>
            <select className="form-control" {...register("accountId", { required: "Select a cash or bank account" })}>
              <option value="">Select account</option>
              {cashAccounts.map((account) => (
                <option key={account._id} value={account._id}>{account.code} - {account.name}</option>
              ))}
            </select>
            {errors.accountId && <span className="mt-1 block text-xs text-red-600">{errors.accountId.message}</span>}
          </label>
          <Input
            label="Amount (₹)"
            type="number"
            min="0.01"
            step="0.01"
            {...register("amountRupees", {
              required: "Enter an amount",
              validate: (value) => {
                try {
                  return toPaise(value) > 0 || "Amount must be greater than zero";
                } catch (error) {
                  return error.message;
                }
              }
            })}
            error={errors.amountRupees?.message}
          />
          <Input label="Date" type="date" {...register("date", { required: true })} />
          <Input label="Description" {...register("description")} />
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <Button variant="secondary" onClick={() => setDialogType(null)} disabled={saving}>Cancel</Button>
            <Button type="submit" disabled={saving || !cashAccounts.length}>
              {saving ? "Posting..." : dialogType === "CapitalContribution" ? "Add capital" : "Record withdrawal"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
