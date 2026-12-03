import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  useCreateBusinessMutation,
  useGetBusinessesQuery
} from "../../lib/api.js";
import { Button } from "../../components/ui/Button.jsx";
import { Input } from "../../components/ui/Input.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";

export function BusinessesPage() {
  const [open, setOpen] = useState(false);
  const { data, isLoading } = useGetBusinessesQuery();
  const [createBusiness, { isLoading: creating }] =
    useCreateBusinessMutation();
  const { register, handleSubmit, reset } = useForm();

  const businesses = data?.data?.businesses || [];

  async function onSubmit(values) {
    try {
      await createBusiness(values).unwrap();
      toast.success("Business created");
      reset();
      setOpen(false);
    } catch (error) {
      toast.error(error?.data?.message || "Unable to create business");
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Businesses</h1>
          <p className="mt-1 text-sm text-slate-500">Manage your business profiles.</p>
        </div>
        <Button onClick={() => setOpen(true)}>Create business</Button>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {isLoading && <p className="text-sm text-slate-500">Loading...</p>}
        {!isLoading && businesses.length === 0 && (
          <div className="col-span-full rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No businesses yet.
          </div>
        )}
        {businesses.map((business) => (
          <div key={business._id} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-semibold text-slate-900">{business.name}</h2>
                <p className="mt-1 text-sm text-slate-500">{business.address || "No address"}</p>
              </div>
              <StatusBadge status={business.isActive ? "active" : "inactive"}>
                {business.isActive ? "Active" : "Inactive"}
              </StatusBadge>
            </div>
            <p className="mt-4 text-xs font-medium uppercase text-slate-400">{business.role}</p>
          </div>
        ))}
      </div>

      <Modal open={open} title="Create business" onClose={() => setOpen(false)}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Business name" {...register("name", { required: true })} />
          <Input label="Phone" {...register("phone")} />
          <Input label="Address" {...register("address")} />
          <Input label="GSTIN" {...register("gstin")} />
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
