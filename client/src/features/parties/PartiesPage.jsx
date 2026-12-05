import { useState } from "react";
import { useForm } from "react-hook-form";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import {
  useCreatePartyMutation,
  useGetPartiesQuery
} from "../../lib/api.js";
import { Button } from "../../components/ui/Button.jsx";
import { Input } from "../../components/ui/Input.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { ROLE_PERMISSIONS } from "../../lib/permissions.js";

export function PartiesPage() {
  const [open, setOpen] = useState(false);
  const businessId = useSelector((state) => state.app.businessId);
  const businessRole = useSelector((state) => state.app.businessRole);
  const permissions = ROLE_PERMISSIONS[businessRole] || ROLE_PERMISSIONS.staff;
  const { data, isLoading } = useGetPartiesQuery(businessId, { skip: !businessId });
  const [createParty, { isLoading: creating }] = useCreatePartyMutation();
  const { register, handleSubmit, reset } = useForm({
    defaultValues: { partyType: "Supplier", balanceType: "Debit" }
  });

  const parties = data?.data?.parties || [];

  async function onSubmit(values) {
    try {
      await createParty({
        ...values,
        openingBalance: Number(values.openingBalance || 0)
      }).unwrap();
      toast.success("Party created");
      reset();
      setOpen(false);
    } catch (error) {
      toast.error(error?.data?.message || "Unable to create party");
    }
  }

  if (!businessId) {
    return <p className="text-sm text-slate-500">Select a business to view parties.</p>;
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Parties</h1>
          <p className="mt-1 text-sm text-slate-500">Suppliers and customers.</p>
        </div>
        <Button onClick={() => setOpen(true)} disabled={!permissions.canManageParties}>Add party</Button>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Name</th>
              <th className="px-5 py-3">Type</th>
              <th className="px-5 py-3">Phone</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr><td className="px-5 py-6 text-slate-500" colSpan="4">Loading...</td></tr>
            )}
            {!isLoading && parties.length === 0 && (
              <tr><td className="px-5 py-6 text-slate-500" colSpan="4">No parties found.</td></tr>
            )}
            {parties.map((party) => (
              <tr key={party._id} className="border-t border-slate-100">
                <td className="px-5 py-4 font-medium text-slate-900">{party.name}</td>
                <td className="px-5 py-4 text-slate-600">{party.partyType}</td>
                <td className="px-5 py-4 text-slate-600">{party.phone || "-"}</td>
                <td className="px-5 py-4">
                  <StatusBadge status={party.isActive ? "active" : "inactive"}>
                    {party.isActive ? "Active" : "Inactive"}
                  </StatusBadge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={open} title="Add party" onClose={() => setOpen(false)}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Name" {...register("name", { required: true })} />
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Party type</span>
            <select className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" {...register("partyType")}>
              <option value="Supplier">Supplier</option>
              <option value="Customer">Customer</option>
              <option value="Both">Both</option>
            </select>
          </label>
          <Input label="Phone" {...register("phone")} />
          <Input label="Email" type="email" {...register("email")} />
          <Input label="Opening balance (paise)" type="number" {...register("openingBalance")} />
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Balance type</span>
            <select className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" {...register("balanceType")}>
              <option value="Debit">Debit</option>
              <option value="Credit">Credit</option>
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={creating}>
              {creating ? "Creating..." : "Create"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
