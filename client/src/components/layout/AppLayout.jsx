import { Outlet, NavLink, useNavigate } from "react-router-dom";
import {
  Building2,
  LayoutDashboard,
  Package,
  ReceiptText,
  ShoppingCart,
  Users,
  WalletCards,
  LogOut,
  Moon,
  Sun,
  Landmark,
  CircleDollarSign,
  ChartNoAxesCombined,
  BadgeIndianRupee
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toggleTheme } from "../../app/appSlice.js";
import { useGetBusinessesQuery, useLogoutMutation } from "../../lib/api.js";
import { selectBusiness } from "../../app/appSlice.js";

const navigation = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/businesses", label: "Businesses", icon: Building2 },
  { to: "/parties", label: "Parties", icon: Users },
  { to: "/purchases", label: "Purchases", icon: ShoppingCart },
  { to: "/sales", label: "Sales", icon: ReceiptText },
  { to: "/inventory", label: "Inventory", icon: Package },
  { to: "/payments", label: "Payments", icon: WalletCards },
  { to: "/accounts", label: "Chart of Accounts", icon: Landmark },
  { to: "/expenses", label: "Expenses", icon: CircleDollarSign },
  { to: "/reports", label: "Reports", icon: ChartNoAxesCombined },
  { to: "/capital", label: "Capital", icon: BadgeIndianRupee }
];

export function AppLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const theme = useSelector((state) => state.app.theme);
  const businessId = useSelector((state) => state.app.businessId);
  const { data } = useGetBusinessesQuery();
  const [logout] = useLogoutMutation();

  const businesses = data?.data?.businesses || [];

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-800 bg-slate-950 text-white md:flex md:flex-col">
        <div className="border-b border-slate-800 px-5 py-6">
          <p className="font-bold tracking-tight text-white">Sand Manager</p>
          <p className="mt-1 text-xs text-slate-400">Business accounting</p>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-brand-600 text-white shadow-lg shadow-brand-950/30"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-800 p-3">
          <button
            type="button"
            onClick={() => dispatch(toggleTheme())}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      <main className="min-h-screen bg-slate-50 md:pl-64 dark:bg-slate-950">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur md:px-8 dark:border-slate-800 dark:bg-slate-900/95">
          <select
            value={businessId}
            onChange={(event) =>
              dispatch(selectBusiness(event.target.value))
            }
            className="form-control max-w-64"
          >
            <option value="">Select business</option>
            {businesses.map((business) => (
              <option key={business._id} value={business._id}>
                {business.name}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => dispatch(toggleTheme())}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 md:hidden"
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
              <span className="sr-only">{theme === "dark" ? "Light mode" : "Dark mode"}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 md:hidden"
              aria-label="Logout"
            >
              <LogOut size={17} />
            </button>
          </div>
        </header>
        <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900 md:hidden">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                  isActive
                    ? "bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-blue-200"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`
              }
            >
              <Icon size={15} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 md:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
