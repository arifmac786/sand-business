import { useState } from "react";
import { useForm } from "react-hook-form";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import { Plus, Truck } from "lucide-react";
import { Button } from "../../components/ui/Button.jsx";
import { Input } from "../../components/ui/Input.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import {
  useCreateTractorWorkMutation,
  useGetTractorWorkQuery
} from "../../lib/api.js";
import { ROLE_PERMISSIONS } from "../../lib/permissions.js";

function rupeesToPaise(value) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value ?? "").trim());
  if (!match) {
    throw new Error("Enter an amount with up to 2 decimal places.");
  }
  const amount = Number(match[1]) * 100 +
    Number((match[2] || "").padEnd(2, "0"));
  if (!Number.isSafeInteger(amount)) {
    throw new Error("Amount is too large.");
  }
  return amount;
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

export function TractorWorkPage() {
  const [open, setOpen] = useState(false);
  const businessId = useSelector((state) => state.app.businessId);
  const businessRole = useSelector((state) => state.app.businessRole);
  const permissions = ROLE_PERMISSIONS[businessRole] || ROLE_PERMISSIONS.staff;
  const { data, isLoading, isError, error } = useGetTractorWorkQuery(
    businessId,
    { skip: !businessId }
  );
  const [createTractorWork, { isLoading: saving }] =
    useCreateTractorWorkMutation();
  const records = data?.data?.workRecords || [];
  const totals = records.reduce(
    (result, work) => ({
      trips: result.trips + work.trips,
      income: result.income + work.incomeAmount,
      expenses: result.expenses + work.dieselCost + work.driverCost,
      profit: result.profit + work.netProfit
    }),
    { trips: 0, income: 0, expenses: 0, profit: 0 }
  );
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({
    defaultValues: {
      workDate: today(),
      tractorName: "",
      description: "",
      trips: 1,
      ratePerTrip: "",
      dieselCost: "",
      driverCost: ""
    }
  });

  async function onSubmit(values) {
    try {
      await createTractorWork({
        workDate: new Date(values.workDate).toISOString(),
        tractorName: values.tractorName.trim(),
        description: values.description.trim() || undefined,
        trips: Number(values.trips),
        ratePerTrip: rupeesToPaise(values.ratePerTrip),
        dieselCost: rupeesToPaise(values.dieselCost),
        driverCost: rupeesToPaise(values.driverCost)
      }).unwrap();
      toast.success("Tractor work saved");
      reset({
        workDate: today(),
        tractorName: "",
        description: "",
        trips: 1,
        ratePerTrip: "",
        dieselCost: "",
        driverCost: ""
      });
      setOpen(false);
    } catch (submitError) {
      toast.error(
        submitError?.data?.message ||
          submitError.message ||
          "Unable to save tractor work"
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
          <h1 className="text-2xl font-bold text-slate-900">Tractor Work</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track trips, earnings, diesel and driver costs for your company tractors.
          </p>
        </div>
        <Button
          onClick={() => setOpen(true)}
          disabled={!permissions.canManageTractorWork}
        >
          <Plus className="mr-2" size={16} />
          Record work
        </Button>
      </div>

      <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
        Net profit is calculated as trips × rate per trip − diesel cost − driver cost.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Total trips" value={totals.trips.toLocaleString("en-IN")} />
        <SummaryCard label="Total earnings" value={formatPaise(totals.income)} />
        <SummaryCard label="Diesel + driver cost" value={formatPaise(totals.expenses)} />
        <SummaryCard label="Net profit" value={formatPaise(totals.profit)} />
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[1050px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Tractor</th>
              <th className="px-4 py-3">Work details</th>
              <th className="px-4 py-3">Trips</th>
              <th className="px-4 py-3">Rate / trip</th>
              <th className="px-4 py-3">Earnings</th>
              <th className="px-4 py-3">Diesel</th>
              <th className="px-4 py-3">Driver</th>
              <th className="px-4 py-3">Net profit</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr><td className="px-4 py-6 text-slate-500" colSpan="9">Loading tractor work...</td></tr>
            )}
            {isError && (
              <tr>
                <td className="px-4 py-6 text-red-600" colSpan="9">
                  Unable to load tractor work: {error?.data?.message || "Please refresh and try again."}
                </td>
              </tr>
            )}
            {!isLoading && !isError && records.length === 0 && (
              <tr>
                <td className="px-4 py-10 text-center text-slate-500" colSpan="9">
                  No tractor work recorded yet.
                </td>
              </tr>
            )}
            {records.map((work) => (
              <tr key={work._id} className="border-t border-slate-100">
                <td className="px-4 py-4 text-slate-600">
                  {new Date(work.workDate).toLocaleDateString("en-IN")}
                </td>
                <td className="px-4 py-4 font-medium text-slate-900">
                  {work.tractorName}
                </td>
                <td className="px-4 py-4 text-slate-600">
                  {work.description || "-"}
                </td>
                <td className="px-4 py-4">{work.trips}</td>
                <td className="px-4 py-4">{formatPaise(work.ratePerTrip)}</td>
                <td className="px-4 py-4">{formatPaise(work.incomeAmount)}</td>
                <td className="px-4 py-4">{formatPaise(work.dieselCost)}</td>
                <td className="px-4 py-4">{formatPaise(work.driverCost)}</td>
                <td className={`px-4 py-4 font-semibold ${work.netProfit < 0 ? "text-red-600" : "text-emerald-700"}`}>
                  {formatPaise(work.netProfit)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={open}
        title="Record tractor work"
        onClose={() => {
          if (!saving) setOpen(false);
        }}
      >
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="max-h-[75vh] space-y-4 overflow-y-auto pr-1"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Work date"
              type="date"
              {...register("workDate", { required: "Select a date" })}
              error={errors.workDate?.message}
            />
            <Input
              label="Tractor name / number"
              placeholder="e.g. Tractor 1 or registration number"
              maxLength={100}
              {...register("tractorName", { required: "Enter the tractor name or number" })}
              error={errors.tractorName?.message}
            />
            <Input
              label="Number of trips"
              type="number"
              min="1"
              step="1"
              {...register("trips", {
                required: "Enter the number of trips",
                valueAsNumber: true,
                min: { value: 1, message: "At least one trip is required" }
              })}
              error={errors.trips?.message}
            />
            <Input
              label="Rate per trip (₹)"
              type="number"
              min="0"
              step="0.01"
              {...register("ratePerTrip", { required: "Enter the rate per trip" })}
              error={errors.ratePerTrip?.message}
            />
            <Input
              label="Total diesel cost (₹)"
              type="number"
              min="0"
              step="0.01"
              {...register("dieselCost", { required: "Enter total diesel cost" })}
              error={errors.dieselCost?.message}
            />
            <Input
              label="Driver cost (₹)"
              type="number"
              min="0"
              step="0.01"
              {...register("driverCost", { required: "Enter driver cost" })}
              error={errors.driverCost?.message}
            />
          </div>
          <Input
            label="Work details (optional)"
            placeholder="e.g. Internal material shifting"
            maxLength={500}
            {...register("description")}
          />
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <Button
              variant="secondary"
              onClick={() => setOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save work"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function SummaryCard({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
