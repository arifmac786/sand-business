import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "../../components/ui/Button.jsx";
import { Input } from "../../components/ui/Input.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import {
  useCreateSaleMutation,
  useGetAccountsQuery,
  useGetInventoryLotsQuery,
  useGetInventoryReportQuery,
  useGetPartiesQuery,
  useGetPurchasesQuery,
  useGetSalesQuery,
  useGetBusinessesQuery
} from "../../lib/api.js";
import { ROLE_PERMISSIONS } from "../../lib/permissions.js";
import { InvoicePreview } from "../../components/invoices/InvoicePreview.jsx";

function rupeesToPaise(value) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value ?? "").trim());
  if (!match) {
    throw new Error("Enter a valid amount with no more than 2 decimal places.");
  }
  const paise = Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"));
  if (!Number.isSafeInteger(paise)) throw new Error("Amount is too large.");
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

function initialValues() {
  return {
    saleDate: getLocalDateTime(),
    vehicleChoice: "",
    customVehicleNumber: "",
    receivedAmount: "",
    items: [
      {
        stockLotId: "",
        quantity: "1",
        baseQuantity: "",
        rateRupees: ""
      }
    ]
  };
}

export function SalesPage() {
  const [open, setOpen] = useState(false);
  const [invoice, setInvoice] = useState(null);
  const businessId = useSelector((state) => state.app.businessId);
  const businessRole = useSelector((state) => state.app.businessRole);
  const permissions = ROLE_PERMISSIONS[businessRole] || ROLE_PERMISSIONS.staff;
  const { data: salesData, isLoading } = useGetSalesQuery(businessId, {
    skip: !businessId
  });
  const { data: businessData } = useGetBusinessesQuery();
  const { data: purchaseData } = useGetPurchasesQuery(businessId, {
    skip: !businessId
  });
  const { data: partyData } = useGetPartiesQuery(businessId, {
    skip: !businessId
  });
  const { data: accountData } = useGetAccountsQuery(businessId, {
    skip: !businessId
  });
  const { data: stockData } = useGetInventoryReportQuery(businessId, {
    skip: !businessId
  });
  const {
    data: stockLotsData,
    isLoading: stockLotsLoading,
    isError: stockLotsIsError,
    error: stockLotsError
  } = useGetInventoryLotsQuery(businessId, { skip: !businessId });
  const [createSale, { isLoading: creating }] = useCreateSaleMutation();
  const customers = (partyData?.data?.parties || []).filter(
    (party) =>
      party.isActive &&
      (party.partyType === "Customer" || party.partyType === "Both")
  );
  const receiptAccounts = (accountData?.data?.accounts || []).filter(
    (account) => account.isActive && ["1001", "1002"].includes(account.code)
  );
  const stockQuantity = stockData?.data?.stock?.baseQuantity || 0;
  const stockLots = stockLotsData?.data?.stockLots || [];
  const sales = salesData?.data?.sales || [];
  const vehicleNumbers = [...new Set([
    ...(purchaseData?.data?.purchases || []).map((purchase) => purchase.vehicleNumber),
    ...sales.map((sale) => sale.vehicleNumber)
  ].map((vehicleNumber) => vehicleNumber?.trim().toUpperCase()).filter(Boolean))]
    .sort((left, right) => left.localeCompare(right));

  const {
    register,
    control,
    watch,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({ defaultValues: initialValues() });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const items = watch("items") || [];
  const vehicleChoice = watch("vehicleChoice");
  const totalPaise = items.reduce((total, item) => {
    const quantity = Number(item.quantity) || 0;
    try {
      return total + quantity * rupeesToPaise(item.rateRupees);
    } catch {
      return total;
    }
  }, 0);

  async function onSubmit(values) {
    try {
      const receivedAmount = values.receivedAmount
        ? rupeesToPaise(values.receivedAmount)
        : 0;

      const result = await createSale({
        customerId: values.customerId,
        saleDate: new Date(values.saleDate).toISOString(),
        vehicleNumber: values.vehicleChoice === "__custom__"
          ? values.customVehicleNumber.trim().toUpperCase()
          : values.vehicleChoice || undefined,
        receivedAmount,
        receiptAccountId:
          receivedAmount > 0 ? values.receiptAccountId : undefined,
        notes: values.notes || undefined,
        items: values.items.map((item) => {
          const lot = stockLots.find((stockLot) => stockLot._id === item.stockLotId);
          if (!lot) throw new Error("Selected stock invoice is no longer available. Refresh and try again.");
          return {
            description: lot.description,
            stockLotId: item.stockLotId,
            quantity: Number(item.quantity),
            unit: lot.unitCode,
            baseQuantity: Number(item.baseQuantity),
            rate: rupeesToPaise(item.rateRupees)
          };
        })
      }).unwrap();

      toast.success("Sale recorded");
      setInvoice({
        kind: "sale",
        transaction: result?.data?.sale,
        party: customers.find((customer) => customer._id === values.customerId)
      });
      reset(initialValues());
      setOpen(false);
    } catch (error) {
      toast.error(error?.data?.message || error.message || "Unable to record sale");
    }
  }

  if (!businessId) {
    return <p className="text-sm text-slate-500">Select a business first.</p>;
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Sales</h1>
          <p className="mt-1 text-sm text-slate-500">
            Invoices, customer balances, and sand stock sold.
          </p>
        </div>
        <Button onClick={() => setOpen(true)} disabled={!permissions.canCreateSale}>
          <Plus className="mr-2" size={16} />
          Add Sale
        </Button>
      </div>

      {!customers.length && (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Add an active customer before saving a sale.{" "}
          <Link className="font-semibold underline" to="/parties">
            Add customer
          </Link>
        </p>
      )}
      {stockLotsIsError ? (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          Unable to load stock items: {stockLotsError?.data?.message || "Please refresh and try again."}
        </p>
      ) : (
        <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
          Current stock: {stockQuantity} base units. Select an item and its purchase invoice when recording a sale.
        </p>
      )}

      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Invoice</th>
              <th className="px-5 py-3">Customer</th>
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3">Total</th>
              <th className="px-5 py-3">Due</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Invoice</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td className="px-5 py-6 text-slate-500" colSpan="7">Loading sales...</td></tr>}
            {!isLoading && !sales.length && (
              <tr><td className="px-5 py-10 text-center text-slate-500" colSpan="7">No sales recorded yet.</td></tr>
            )}
            {sales.map((sale) => (
              <tr key={sale._id} className="border-t border-slate-100">
                <td className="px-5 py-4 font-medium text-slate-900">{sale.invoiceNumber}</td>
                <td className="px-5 py-4 text-slate-700">{sale.customerId?.name || "-"}</td>
                <td className="px-5 py-4 text-slate-600">{new Date(sale.saleDate).toLocaleDateString("en-IN")}</td>
                <td className="px-5 py-4 font-medium text-slate-900">{formatPaise(sale.totalAmount)}</td>
                <td className="px-5 py-4 text-slate-700">{formatPaise(sale.dueAmount)}</td>
                <td className="px-5 py-4"><StatusBadge status={sale.paymentStatus}>{sale.paymentStatus}</StatusBadge></td>
                <td className="px-5 py-4">
                  <Button
                    variant="secondary"
                    onClick={() => setInvoice({
                      kind: "sale",
                      transaction: sale,
                      party: sale.customerId
                    })}
                  >
                    View invoice
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={open}
        title="Record sale"
        onClose={() => {
          if (!creating) setOpen(false);
        }}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Customer</span>
            <select className="form-control" {...register("customerId", { required: "Select a customer" })}>
              <option value="">Select customer</option>
              {customers.map((customer) => <option key={customer._id} value={customer._id}>{customer.name}</option>)}
            </select>
            {errors.customerId && <span className="mt-1 block text-xs text-red-600">{errors.customerId.message}</span>}
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Sale date & time"
              type="datetime-local"
              step="60"
              {...register("saleDate", {
                required: "Sale date and time are required"
              })}
            />
            <p className="self-center rounded-lg bg-slate-50 p-3 text-sm text-slate-600 sm:col-span-2">
              Sale invoice number is generated automatically and will be unique.
            </p>
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Vehicle / tractor number</span>
              <select className="form-control" {...register("vehicleChoice")}>
                <option value="">Select vehicle number (optional)</option>
                {vehicleNumbers.map((vehicleNumber) => (
                  <option key={vehicleNumber} value={vehicleNumber}>{vehicleNumber}</option>
                ))}
                <option value="__custom__">Add a new vehicle number</option>
              </select>
            </label>
            {vehicleChoice === "__custom__" && (
              <Input
                label="New vehicle / tractor number"
                maxLength={50}
                {...register("customVehicleNumber", {
                  validate: (value) =>
                    vehicleChoice !== "__custom__" ||
                    Boolean(value?.trim()) ||
                    "Enter the new vehicle number"
                })}
                error={errors.customVehicleNumber?.message}
              />
            )}
          </div>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800">Items</h3>
              <Button variant="secondary" onClick={() => append({ stockLotId: "", quantity: "1", baseQuantity: "", rateRupees: "" })}>
                <Plus className="mr-1.5" size={15} />Add item
              </Button>
            </div>
            <p className="text-xs text-slate-500">Choose the stock lot by its item and purchase invoice. Quantity is reserved from that invoice's available stock.</p>
            {fields.map((field, index) => (
              <div key={field.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase text-slate-500">Item {index + 1}</span>
                  {fields.length > 1 && <button type="button" onClick={() => remove(index)} aria-label={`Remove item ${index + 1}`} className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-sm font-medium text-slate-700">Stock item / purchase invoice</span>
                    <select
                      className="form-control"
                      {...register(`items.${index}.stockLotId`, {
                        required: "Select an available stock item and invoice",
                        validate: (value) =>
                          stockLots.some((lot) => lot._id === value) ||
                          "Choose an invoice with remaining stock"
                      })}
                    >
                      <option value="">
                        {stockLotsLoading
                          ? "Loading available stock..."
                          : stockLotsIsError
                            ? "Unable to load stock"
                            : "Select item and invoice"}
                      </option>
                      {stockLots.map((lot) => (
                        <option key={lot._id} value={lot._id}>
                          {lot.description} - Invoice {lot.invoiceNumber} - line {lot.sourceItemIndex + 1} - {lot.availableBaseQuantity} base units
                        </option>
                      ))}
                    </select>
                    {errors.items?.[index]?.stockLotId && (
                      <span className="mt-1 block text-xs text-red-600">
                        {errors.items[index].stockLotId.message}
                      </span>
                    )}
                  </label>
                  <p className="self-end pb-2 text-xs text-slate-500 sm:col-span-2">
                    Unit: {stockLots.find((lot) => lot._id === items[index]?.stockLotId)?.unitCode || "Select a stock lot"}
                  </p>
                  <Input label="Quantity" type="number" min="1" step="1" {...register(`items.${index}.quantity`, { required: true, min: 1, valueAsNumber: true })} />
                  <Input
                    label="Base quantity"
                    type="number"
                    min="1"
                    step="1"
                    {...register(`items.${index}.baseQuantity`, {
                      required: "Base quantity is required",
                      min: 1,
                      valueAsNumber: true,
                      validate: (value) => {
                        const selectedLot = stockLots.find(
                          (lot) => lot._id === items[index]?.stockLotId
                        );
                        const otherLinesQuantity = items.reduce(
                          (sum, line, lineIndex) =>
                            lineIndex !== index &&
                            line.stockLotId === items[index]?.stockLotId
                              ? sum + (Number(line.baseQuantity) || 0)
                              : sum,
                          0
                        );
                        return selectedLot &&
                          value + otherLinesQuantity <= selectedLot.availableBaseQuantity ||
                          "Base quantity exceeds this invoice's available stock";
                      }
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
          </section>

          <div className="rounded-lg bg-blue-50 p-3 text-sm">
            <div className="flex justify-between font-semibold text-slate-800"><span>Sale total</span><span>{formatPaise(totalPaise)}</span></div>
            <p className="mt-1 text-xs text-slate-600">Rate is entered in rupees and sent as integer paise.</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Received now (₹)"
              type="number"
              min="0"
              step="0.01"
              {...register("receivedAmount", {
                validate: (value) => {
                  if (!value) return true;
                  try {
                    return rupeesToPaise(value) <= totalPaise || "Received amount exceeds sale total";
                  } catch {
                    return "Use up to 2 decimal places";
                  }
                }
              })}
              error={errors.receivedAmount?.message}
            />
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Receive into</span>
              <select className="form-control" {...register("receiptAccountId", {
                validate: (value) => Number(watch("receivedAmount") || 0) <= 0 || Boolean(value) || "Select a cash or bank account"
              })}>
                <option value="">Select cash/bank account</option>
                {receiptAccounts.map((account) => <option key={account._id} value={account._id}>{account.code} - {account.name}</option>)}
              </select>
              {errors.receiptAccountId && <span className="mt-1 block text-xs text-red-600">{errors.receiptAccountId.message}</span>}
            </label>
          </div>
          <Input label="Notes" {...register("notes")} />
          <div className="sticky bottom-0 flex justify-end gap-2 border-t border-slate-200 bg-white py-3">
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={creating}>Cancel</Button>
            <Button type="submit" disabled={creating || stockLotsLoading || stockLotsIsError || stockLots.length === 0}>
              {creating
                ? "Saving..."
                : stockLotsLoading
                  ? "Loading stock..."
                  : stockLotsIsError
                    ? "Stock unavailable"
                  : stockLots.length === 0
                    ? "No stock available"
                    : "Save sale"}
            </Button>
          </div>
        </form>
      </Modal>
      <InvoicePreview
        open={Boolean(invoice)}
        onClose={() => setInvoice(null)}
        kind="sale"
        transaction={invoice?.transaction}
        business={(businessData?.data?.businesses || []).find(
          (business) => business._id === businessId
        )}
        party={invoice?.party}
      />
    </div>
  );
}
