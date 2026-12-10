import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "../../components/ui/Button.jsx";
import { Input } from "../../components/ui/Input.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import {
  useCreatePurchaseMutation,
  useUpdatePurchaseInvoiceNumberMutation,
  useGetAccountsQuery,
  useGetGeneralLedgerQuery,
  useGetBusinessesQuery,
  useGetInventoryLotsQuery,
  useGetPartiesQuery,
  useGetPurchasesQuery
} from "../../lib/api.js";
import { ROLE_PERMISSIONS } from "../../lib/permissions.js";
import { InvoicePreview } from "../../components/invoices/InvoicePreview.jsx";

function rupeesToPaise(value) {
  const amount = String(value ?? "").trim();
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(amount);

  if (!match) {
    throw new Error("Enter a valid amount with no more than 2 decimal places.");
  }

  const paise = Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"));
  if (!Number.isSafeInteger(paise)) {
    throw new Error("Amount is too large.");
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

function getLocalDateTime() {
  const now = new Date();
  const localDateTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return localDateTime.toISOString().slice(0, 16);
}

export function PurchasesPage() {
  const [open, setOpen] = useState(false);
  const [invoice, setInvoice] = useState(null);
  const [invoiceEditPurchase, setInvoiceEditPurchase] = useState(null);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const businessId = useSelector((state) => state.app.businessId);
  const businessRole = useSelector((state) => state.app.businessRole);
  const permissions = ROLE_PERMISSIONS[businessRole] || ROLE_PERMISSIONS.staff;
  const { data: purchaseData, isLoading } = useGetPurchasesQuery(businessId, {
    skip: !businessId
  });
  const {
    data: stockLotsData,
    isLoading: stockLotsLoading,
    isError: stockLotsIsError
  } = useGetInventoryLotsQuery(
    { businessId, includeSoldOut: true },
    { skip: !businessId }
  );
  const { data: partyData } = useGetPartiesQuery(businessId, {
    skip: !businessId
  });
  const { data: businessData } = useGetBusinessesQuery();
  const { data: accountData } = useGetAccountsQuery(businessId, {
    skip: !businessId
  });
  const ownerCapitalAccount = (accountData?.data?.accounts || []).find(
    (account) => account.code === "3001" && account.isActive
  );
  const {
    data: capitalLedgerData,
    isLoading: capitalBalanceLoading
  } = useGetGeneralLedgerQuery(
    { businessId, accountId: ownerCapitalAccount?._id },
    { skip: !businessId || !ownerCapitalAccount }
  );
  const [createPurchase, { isLoading: creating }] = useCreatePurchaseMutation();
  const [
    updatePurchaseInvoiceNumber,
    { isLoading: updatingInvoiceNumber }
  ] = useUpdatePurchaseInvoiceNumberMutation();

  const purchases = purchaseData?.data?.purchases || [];
  const stockLots = stockLotsData?.data?.stockLots || [];
  const suppliers = (partyData?.data?.parties || []).filter(
    (party) =>
      party.isActive &&
      (party.partyType === "Supplier" || party.partyType === "Both")
  );
  const paymentAccounts = (accountData?.data?.accounts || []).filter(
    (account) =>
      account.isActive &&
      ["1001", "1002"].includes(account.code)
  );
  const ownerCapitalBalancePaise = Math.max(
    0,
    -(capitalLedgerData?.data?.ledger?.closingBalance || 0)
  );
  function getPurchaseStockStatus(purchase) {
    if (stockLotsLoading) return { status: "Loading", remaining: 0, received: 0 };
    if (stockLotsIsError) return { status: "Unavailable", remaining: 0, received: 0 };

    const lots = stockLots.filter(
      (lot) =>
        lot.sourceType === "purchase" &&
        String(lot.sourceId) === String(purchase._id)
    );
    if (!lots.length) return { status: "Not tracked", remaining: 0, received: 0 };

    const received = lots.reduce((sum, lot) => sum + lot.receivedBaseQuantity, 0);
    const remaining = lots.reduce((sum, lot) => sum + lot.availableBaseQuantity, 0);
    const status = remaining <= 0
      ? "Sold"
      : remaining < received
        ? "Partially sold"
        : "In stock";
    return { status, remaining, received };
  }

  const {
    register,
    control,
    watch,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({
    defaultValues: {
      purchaseDate: getLocalDateTime(),
      unloadingPlace: "",
      paidAmount: "",
      items: [
        {
          description: "Sand",
          quantity: "1",
          unit: "TRACTOR",
          baseQuantity: "",
          rateRupees: ""
        }
      ]
    }
  });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  const watchedItems = watch("items") || [];
  const totalPaise = watchedItems.reduce((sum, item) => {
    const quantity = Number(item.quantity) || 0;
    try {
      return sum + quantity * rupeesToPaise(item.rateRupees);
    } catch {
      return sum;
    }
  }, 0);

  async function onSubmit(values) {
    try {
      const items = values.items.map((item) => ({
        description: item.description || "Sand",
        quantity: Number(item.quantity),
        unit: item.unit.trim().toUpperCase(),
        baseQuantity: Number(item.baseQuantity),
        rate: rupeesToPaise(item.rateRupees)
      }));
      const paidAmount = values.paidAmount
        ? rupeesToPaise(values.paidAmount)
        : 0;

      const result = await createPurchase({
        supplierId: values.supplierId,
        purchaseDate: new Date(values.purchaseDate).toISOString(),
        invoiceNumber: values.invoiceNumber || undefined,
        vehicleNumber: values.vehicleNumber || undefined,
        unloadingPlace: values.unloadingPlace?.trim() || undefined,
        paidAmount,
        paymentAccountId: paidAmount > 0 ? values.paymentAccountId : undefined,
        notes: values.notes || undefined,
        items
      }).unwrap();

      toast.success("Purchase recorded");
      setInvoice({
        kind: "purchase",
        transaction: result?.data?.purchase,
        party: suppliers.find((supplier) => supplier._id === values.supplierId)
      });
      reset({
        purchaseDate: getLocalDateTime(),
        unloadingPlace: "",
        paidAmount: "",
        items: [
          {
            description: "Sand",
            quantity: "1",
            unit: "TRACTOR",
            baseQuantity: "",
            rateRupees: ""
          }
        ]
      });
      setOpen(false);
    } catch (error) {
      toast.error(
        error?.data?.message ||
          error.message ||
          "Unable to record purchase"
      );
    }
  }

  function openInvoiceNumberEditor(purchase) {
    setInvoiceEditPurchase(purchase);
    setInvoiceNumber(purchase.invoiceNumber || "");
  }

  async function saveInvoiceNumber(event) {
    event.preventDefault();
    try {
      await updatePurchaseInvoiceNumber({
        purchaseId: invoiceEditPurchase._id,
        invoiceNumber: invoiceNumber.trim()
      }).unwrap();
      toast.success("Supplier invoice number updated");
      setInvoiceEditPurchase(null);
    } catch (error) {
      toast.error(
        error?.data?.message ||
          error.message ||
          "Unable to update supplier invoice number"
      );
    }
  }

  if (!businessId) {
    return <p className="text-sm text-slate-500">Select a business first.</p>;
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Purchases</h1>
          <p className="mt-1 text-sm text-slate-500">
            Purchase invoices, supplier balances, and stock received.
          </p>
        </div>
        <Button onClick={() => setOpen(true)} disabled={!permissions.canCreatePurchase || suppliers.length === 0}>
          <Plus className="mr-2" size={16} />
          New purchase
        </Button>
      </div>

      {suppliers.length === 0 && (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Add an active supplier or supplier/customer party before recording a purchase.
        </p>
      )}
      {stockLotsIsError && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          Unable to load stock sale status. Refresh the page and try again.
        </p>
      )}

      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[950px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Purchase</th>
              <th className="px-5 py-3">Invoice</th>
              <th className="px-5 py-3">Supplier</th>
              <th className="px-5 py-3">Date &amp; time</th>
              <th className="px-5 py-3">Unloading place</th>
              <th className="px-5 py-3">Total</th>
              <th className="px-5 py-3">Due</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Stock sale status</th>
              <th className="px-5 py-3">Bill</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td className="px-5 py-6 text-slate-500" colSpan="10">
                  Loading purchases...
                </td>
              </tr>
            )}
            {!isLoading && purchases.length === 0 && (
              <tr>
                <td className="px-5 py-10 text-center text-slate-500" colSpan="10">
                  No purchases yet. Use “New purchase” to record the first one.
                </td>
              </tr>
            )}
            {purchases.map((purchase) => {
              const stockStatus = getPurchaseStockStatus(purchase);
              return (
                <tr key={purchase._id} className="border-t border-slate-100">
                  <td className="px-5 py-4 font-medium text-slate-900">
                    {purchase.purchaseNumber}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    <div className="flex items-center gap-2">
                      <span>{purchase.invoiceNumber || "Not received"}</span>
                      {permissions.canCreatePurchase && (
                        <Button
                          variant="secondary"
                          className="min-h-8 px-2"
                          onClick={() => openInvoiceNumberEditor(purchase)}
                          aria-label={`Edit invoice number for ${purchase.purchaseNumber}`}
                          title="Edit supplier invoice number"
                        >
                          <Pencil size={14} />
                          <span className="ml-1">
                            {purchase.invoiceNumber ? "Edit" : "Add"}
                          </span>
                        </Button>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-700">
                    {purchase.supplierId?.name || "-"}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {new Date(purchase.purchaseDate).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short"
                    })}
                  </td>
                  <td className="px-5 py-4 text-slate-700">
                    {purchase.unloadingPlace || "-"}
                  </td>
                  <td className="px-5 py-4 font-medium text-slate-900">
                    {formatPaise(purchase.totalAmount)}
                  </td>
                  <td className="px-5 py-4 text-slate-700">
                    {formatPaise(purchase.dueAmount)}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={purchase.paymentStatus}>
                      {purchase.paymentStatus}
                    </StatusBadge>
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={stockStatus.status}>
                      {stockStatus.status}
                    </StatusBadge>
                    {stockStatus.status !== "Loading" &&
                      stockStatus.status !== "Unavailable" && (
                        <p className="mt-1 text-xs text-slate-500">
                          {stockStatus.remaining} / {stockStatus.received} base units remaining
                        </p>
                      )}
                  </td>
                  <td className="px-5 py-4">
                      <Button
                        variant="secondary"
                        onClick={() => setInvoice({
                          kind: "purchase",
                          transaction: purchase,
                          party: purchase.supplierId
                        })}
                      >
                        View bill
                      </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal
        open={open}
        title="Record purchase"
        onClose={() => {
          if (!creating) setOpen(false);
        }}
      >
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="max-h-[75vh] space-y-4 overflow-y-auto pr-1"
        >
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">
              Supplier
            </span>
            <select
              className="form-control"
              {...register("supplierId", { required: "Select a supplier" })}
            >
              <option value="">Select supplier</option>
              {suppliers.map((supplier) => (
                <option key={supplier._id} value={supplier._id}>
                  {supplier.name}
                </option>
              ))}
            </select>
            {errors.supplierId && (
              <span className="mt-1 block text-xs text-red-600">
                {errors.supplierId.message}
              </span>
            )}
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Purchase date & time"
              type="datetime-local"
              step="60"
              {...register("purchaseDate", {
                required: "Purchase date and time are required"
              })}
            />
            <Input label="Supplier invoice number" {...register("invoiceNumber")} />
            <Input label="Vehicle / tractor number" {...register("vehicleNumber")} />
            <Input
              label="Stock unloading place"
              maxLength={150}
              {...register("unloadingPlace")}
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800">Items</h3>
              <Button
                variant="secondary"
                onClick={() =>
                  append({
                    description: "Sand",
                    quantity: "1",
                    unit: "TRACTOR",
                    baseQuantity: "",
                    rateRupees: ""
                  })
                }
              >
                <Plus className="mr-1.5" size={15} />
                Add item
              </Button>
            </div>
            <p className="text-xs text-slate-500">
              Enter the actual base quantity for each item; no tractor or unit conversion is assumed.
            </p>

            {fields.map((field, index) => (
              <div
                key={field.id}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase text-slate-500">
                    Item {index + 1}
                  </span>
                  {fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      aria-label={`Remove item ${index + 1}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Description"
                    {...register(`items.${index}.description`)}
                  />
                  <Input
                    label="Unit (e.g. TRACTOR)"
                    {...register(`items.${index}.unit`, { required: true })}
                  />
                  <Input
                    label="Quantity"
                    type="number"
                    min="1"
                    step="1"
                    {...register(`items.${index}.quantity`, {
                      required: true,
                      min: 1,
                      valueAsNumber: true
                    })}
                  />
                  <Input
                    label="Base quantity"
                    type="number"
                    min="1"
                    step="1"
                    {...register(`items.${index}.baseQuantity`, {
                      required: "Base quantity is required",
                      min: 1,
                      valueAsNumber: true
                    })}
                    error={errors.items?.[index]?.baseQuantity?.message}
                  />
                  <Input
                    label="Rate per unit (₹)"
                    type="number"
                    min="0"
                    step="0.01"
                    {...register(`items.${index}.rateRupees`, {
                      required: "Rate is required",
                      validate: (value) => {
                        try {
                            return rupeesToPaise(value) > 0 || "Rate must be greater than zero";
                        } catch {
                          return "Use up to 2 decimal places";
                        }
                      }
                    })}
                    error={errors.items?.[index]?.rateRupees?.message}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg bg-blue-50 p-3 text-sm">
            <div className="flex justify-between font-semibold text-slate-800">
              <span>Purchase total</span>
              <span>{formatPaise(totalPaise)}</span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Rate is entered in rupees and sent to the server as integer paise.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Paid now (₹)"
              type="number"
              min="0"
              step="0.01"
              {...register("paidAmount", {
                validate: (value) => {
                  if (!value) return true;
                  try {
                    const paidAmount = rupeesToPaise(value);
                    if (paidAmount === 0) return true;
                    if (capitalBalanceLoading) {
                      return "Wait for the Owner Capital balance to load";
                    }
                    if (!ownerCapitalAccount) {
                      return "Seed the chart of accounts to check Owner Capital";
                    }
                    return paidAmount <= ownerCapitalBalancePaise ||
                      `Paid amount exceeds Owner Capital balance (${formatPaise(ownerCapitalBalancePaise)})`;
                  } catch {
                    return "Use up to 2 decimal places";
                  }
                }
              })}
              error={errors.paidAmount?.message}
            />
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">
                Pay from
              </span>
              <select
                className="form-control"
                {...register("paymentAccountId", {
                  validate: (value) =>
                    Number(watch("paidAmount") || 0) <= 0 ||
                    Boolean(value) ||
                    "Select a cash or bank account for this payment"
                })}
              >
                <option value="">Select cash/bank account</option>
                {paymentAccounts.map((account) => (
                  <option key={account._id} value={account._id}>
                    {account.code} - {account.name}
                  </option>
                ))}
              </select>
              {errors.paymentAccountId ? (
                <span className="mt-1 block text-xs text-red-600">
                  {errors.paymentAccountId.message}
                </span>
              ) : (
                <span className="mt-1 block text-xs text-slate-500">
                  Required only when paying an amount now.
                </span>
              )}
              {paymentAccounts.length === 0 && (
                <span className="mt-1 block text-xs text-amber-700">
                  Seed the default chart of accounts to add cash or bank accounts.
                </span>
              )}
            </label>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-slate-700">Owner Capital balance</span>
              <span className="font-semibold text-slate-900">
                {capitalBalanceLoading
                  ? "Loading..."
                  : formatPaise(ownerCapitalBalancePaise)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              The paid-now amount is checked against this posted balance. Owner Capital is an equity balance, not a cash balance.
            </p>
          </div>
          <Input label="Notes" {...register("notes")} />

          <div className="sticky bottom-0 flex justify-end gap-2 border-t border-slate-200 bg-white py-3">
            <Button
              variant="secondary"
              onClick={() => setOpen(false)}
              disabled={creating}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? "Saving..." : "Save purchase"}
            </Button>
          </div>
        </form>
      </Modal>
      <Modal
        open={Boolean(invoiceEditPurchase)}
        title="Update supplier invoice number"
        onClose={() => {
          if (!updatingInvoiceNumber) setInvoiceEditPurchase(null);
        }}
      >
        <form onSubmit={saveInvoiceNumber} className="space-y-4">
          <p className="text-sm text-slate-600">
            Enter the supplier invoice or challan number. You can leave it blank
            to clear the current number.
          </p>
          <Input
            label="Supplier invoice number"
            autoFocus
            maxLength={100}
            value={invoiceNumber}
            onChange={(event) => setInvoiceNumber(event.target.value)}
          />
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <Button
              variant="secondary"
              onClick={() => setInvoiceEditPurchase(null)}
              disabled={updatingInvoiceNumber}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={updatingInvoiceNumber}>
              {updatingInvoiceNumber ? "Saving..." : "Save invoice number"}
            </Button>
          </div>
        </form>
      </Modal>
      <InvoicePreview
        open={Boolean(invoice)}
        onClose={() => setInvoice(null)}
        kind="purchase"
        transaction={invoice?.transaction}
        business={(businessData?.data?.businesses || []).find(
          (business) => business._id === businessId
        )}
        party={invoice?.party}
      />
    </div>
  );
}
