import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  useCreateBusinessMutation,
  useGetBusinessesQuery,
  useGetBusinessMembersQuery,
  useAddBusinessMemberMutation,
  useUpdateBusinessMemberMutation,
  useRemoveBusinessMemberMutation
} from "../../lib/api.js";
import { useSelector } from "react-redux";
import { Button } from "../../components/ui/Button.jsx";
import { Input } from "../../components/ui/Input.jsx";
import { Modal } from "../../components/ui/Modal.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { ROLE_PERMISSIONS } from "../../lib/permissions.js";

export function BusinessesPage() {
  const [open, setOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const currentBusinessId = useSelector((state) => state.app.businessId);
  const { data, isLoading } = useGetBusinessesQuery();
  const [createBusiness, { isLoading: creating }] =
    useCreateBusinessMutation();
  const [addMember, { isLoading: addingMember }] = useAddBusinessMemberMutation();
  const [updateMember, { isLoading: updatingMember }] = useUpdateBusinessMemberMutation();
  const [removeMember, { isLoading: removingMember }] = useRemoveBusinessMemberMutation();
  const { register, handleSubmit, reset } = useForm();
  const memberForm = useForm({
    defaultValues: { role: "staff", status: "active" }
  });

  const businesses = data?.data?.businesses || [];
  const managedBusiness =
    selectedBusiness ||
    businesses.find((business) => business._id === currentBusinessId) ||
    businesses[0];
  const { data: memberData, isLoading: membersLoading } =
    useGetBusinessMembersQuery(managedBusiness?._id, {
      skip: !managedBusiness?._id
    });
  const members = memberData?.data?.members || [];
  const canManageMembers =
    managedBusiness?.role === "owner" || managedBusiness?.role === "admin";
  const currentPermissions =
    ROLE_PERMISSIONS[managedBusiness?.role] || ROLE_PERMISSIONS.staff;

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

  async function onAddMember(values) {
    try {
      await addMember({
        businessId: managedBusiness._id,
        email: values.email,
        role: values.role,
        status: values.status
      }).unwrap();
      toast.success("Team member added");
      memberForm.reset({ role: "staff", status: "active" });
      setMemberOpen(false);
    } catch (error) {
      toast.error(error?.data?.message || "Unable to add team member");
    }
  }

  async function changeMember(member, data) {
    try {
      await updateMember({
        businessId: managedBusiness._id,
        memberId: member._id,
        ...data
      }).unwrap();
      toast.success("Team member updated");
    } catch (error) {
      toast.error(error?.data?.message || "Unable to update team member");
    }
  }

  async function deleteMember(member) {
    if (!window.confirm(`Remove ${member.userId?.name || "this member"} from the business?`)) return;
    try {
      await removeMember({
        businessId: managedBusiness._id,
        memberId: member._id
      }).unwrap();
      toast.success("Team member removed");
    } catch (error) {
      toast.error(error?.data?.message || "Unable to remove team member");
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
          <button
            type="button"
            key={business._id}
            onClick={() => setSelectedBusiness(business)}
            className={`rounded-xl border p-5 text-left transition ${
              managedBusiness?._id === business._id
                ? "border-brand-500 bg-brand-50 ring-2 ring-brand-100"
                : "border-slate-200 bg-white hover:border-brand-300"
            }`}
          >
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
          </button>
        ))}
      </div>

      {managedBusiness && (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="font-bold text-slate-900">Team members</h2>
              <p className="mt-1 text-sm text-slate-500">
                People who can access {managedBusiness.name}.
              </p>
            </div>
            <div className="border-b border-slate-100 px-5 py-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Role access</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {currentPermissions.label}: {currentPermissions.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  ["Business", currentPermissions.canManageBusiness],
                  ["Members", currentPermissions.canManageMembers],
                  ["Parties", currentPermissions.canManageParties],
                  ["Purchases", currentPermissions.canCreatePurchase],
                  ["Sales", currentPermissions.canCreateSale],
                  ["Payments", currentPermissions.canCreatePayment],
                  ["Expenses", currentPermissions.canManageExpenses],
                  ["Inventory", currentPermissions.canManageInventory],
                  ["Accounts", currentPermissions.canManageAccounts],
                  ["Capital", currentPermissions.canManageCapital]
                ].map(([label, allowed]) => (
                  <span
                    key={label}
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                      allowed
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {allowed ? "Can " : "No "}{label}
                  </span>
                ))}
              </div>
            </div>
            {canManageMembers && (
              <Button onClick={() => setMemberOpen(true)}>Add team member</Button>
            )}
          </div>
          <div className="divide-y divide-slate-100">
            {membersLoading && <p className="p-5 text-sm text-slate-500">Loading members...</p>}
            {!membersLoading && members.length === 0 && (
              <p className="p-5 text-sm text-slate-500">No team members found.</p>
            )}
            {members.map((member) => (
              <div key={member._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-slate-900">{member.userId?.name || "Unknown user"}</p>
                  <p className="mt-0.5 text-sm text-slate-500">{member.userId?.email || "-"}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {canManageMembers ? (
                    <>
                      <select
                        value={member.role}
                        disabled={updatingMember}
                        onChange={(event) => changeMember(member, { role: event.target.value })}
                        className="form-control !w-32"
                        aria-label="Member role"
                      >
                        {["owner", "admin", "accountant", "manager", "staff"].map((role) => (
                          <option key={role} value={role}>{role}</option>
                        ))}
                      </select>
                      <select
                        value={member.status}
                        disabled={updatingMember}
                        onChange={(event) => changeMember(member, { status: event.target.value })}
                        className="form-control !w-28"
                        aria-label="Member status"
                      >
                        {["active", "inactive", "invited"].map((status) => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                      <Button
                        variant="danger"
                        disabled={removingMember}
                        onClick={() => deleteMember(member)}
                      >
                        Remove
                      </Button>
                    </>
                  ) : (
                    <>
                      <StatusBadge status={member.status}>{member.status}</StatusBadge>
                      <span className="text-xs font-bold uppercase text-slate-500">{member.role}</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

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

      <Modal open={memberOpen} title="Add team member" onClose={() => setMemberOpen(false)}>
        <form onSubmit={memberForm.handleSubmit(onAddMember)} className="space-y-4">
          <Input
            label="Registered account email"
            type="email"
            placeholder="member@example.com"
            {...memberForm.register("email", { required: true })}
          />
          <label className="block text-sm font-medium text-slate-700">
            Role
            <select
              {...memberForm.register("role", { required: true })}
              className="form-control mt-1"
            >
              <option value="staff">Staff</option>
              <option value="manager">Manager</option>
              <option value="accountant">Accountant</option>
              <option value="admin">Admin</option>
              <option value="owner">Owner</option>
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Status
            <select
              {...memberForm.register("status")}
              className="form-control mt-1"
            >
              <option value="active">Active</option>
              <option value="invited">Invited</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setMemberOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={addingMember}>
              {addingMember ? "Adding..." : "Add member"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
