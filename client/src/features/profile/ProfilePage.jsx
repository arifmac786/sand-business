import { useSelector } from "react-redux";
import { Building2, Mail, ShieldCheck, UserCircle } from "lucide-react";
import {
  useGetBusinessesQuery,
  useGetBusinessMembersQuery,
  useGetCurrentUserQuery
} from "../../lib/api.js";
import { ROLE_PERMISSIONS } from "../../lib/permissions.js";

export function ProfilePage() {
  const businessId = useSelector((state) => state.app.businessId);
  const { data: userData } = useGetCurrentUserQuery();
  const { data: businessData } = useGetBusinessesQuery();
  const { data: memberData, isLoading: membersLoading } =
    useGetBusinessMembersQuery(businessId, { skip: !businessId });

  const user = userData?.data?.user;
  const businesses = businessData?.data?.businesses || [];
  const members = memberData?.data?.members || [];
  const selectedBusiness = businesses.find((business) => business._id === businessId);
  const permissions =
    ROLE_PERMISSIONS[selectedBusiness?.role] || ROLE_PERMISSIONS.staff;

  return (
    <div>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">Account</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">My profile</h1>
        <p className="mt-1 text-sm text-slate-500">Your account and business access details.</p>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[320px_1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="grid h-20 w-20 place-items-center rounded-2xl bg-brand-600 text-3xl font-bold text-white">
            {(user?.name || "U").charAt(0).toUpperCase()}
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900">{user?.name || "User"}</h2>
          <div className="mt-4 space-y-3 text-sm">
            <p className="flex items-center gap-2 text-slate-600"><Mail size={16} />{user?.email || "-"}</p>
            <p className="flex items-center gap-2 text-slate-600"><UserCircle size={16} />Registered member</p>
            {selectedBusiness && (
              <p className="flex items-center gap-2 text-slate-600"><Building2 size={16} />{selectedBusiness.name}</p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <ShieldCheck size={20} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Selected business role</p>
              <h2 className="mt-1 text-lg font-bold text-slate-900">{permissions.label}</h2>
              <p className="mt-1 text-sm text-slate-500">{permissions.description}</p>
            </div>
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {[
              ["Business settings", permissions.canManageBusiness],
              ["Team members", permissions.canManageMembers],
              ["Parties", permissions.canManageParties],
              ["Purchases", permissions.canCreatePurchase],
              ["Sales", permissions.canCreateSale],
              ["Payments", permissions.canCreatePayment],
              ["Expenses", permissions.canManageExpenses],
              ["Inventory", permissions.canManageInventory],
              ["Accounts", permissions.canManageAccounts],
              ["Capital", permissions.canManageCapital]
            ].map(([label, allowed]) => (
              <div key={label} className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 text-sm">
                <span className="font-semibold text-slate-700">{label}</span>
                <span className={allowed ? "font-bold text-emerald-700" : "font-bold text-slate-400"}>
                  {allowed ? "Allowed" : "View only"}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-bold text-slate-900">My businesses</h2>
        </div>
        <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
          {businesses.map((business) => (
            <div key={business._id} className="rounded-xl border border-slate-200 p-4">
              <p className="font-bold text-slate-900">{business.name}</p>
              <p className="mt-1 text-xs font-bold uppercase text-brand-600">{business.role}</p>
            </div>
          ))}
          {businesses.length === 0 && <p className="p-2 text-sm text-slate-500">No businesses assigned.</p>}
        </div>
      </section>

      {selectedBusiness && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-bold text-slate-900">Team members</h2>
            <p className="mt-1 text-sm text-slate-500">{selectedBusiness.name}</p>
          </div>
          <div className="divide-y divide-slate-100">
            {membersLoading && <p className="p-5 text-sm text-slate-500">Loading team...</p>}
            {!membersLoading && members.map((member) => (
              <div key={member._id} className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">{member.userId?.name || "Unknown user"}</p>
                  <p className="truncate text-sm text-slate-500">{member.userId?.email || "-"}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold uppercase text-brand-600">{member.role}</p>
                  <p className="mt-1 text-xs capitalize text-slate-500">{member.status}</p>
                </div>
              </div>
            ))}
            {!membersLoading && members.length === 0 && (
              <p className="p-5 text-sm text-slate-500">No team members found.</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
