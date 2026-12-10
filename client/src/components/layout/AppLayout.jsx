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
  BadgeIndianRupee,
  Bell,
  ChevronLeft,
  Search,
  X,
  User,
  Ellipsis,
  Truck
} from "lucide-react";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setBusinessRole, toggleTheme } from "../../app/appSlice.js";
import { useGetBusinessesQuery, useGetCurrentUserQuery, useLogoutMutation } from "../../lib/api.js";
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
  { to: "/capital", label: "Capital", icon: BadgeIndianRupee },
  { to: "/tractor-work", label: "Tractor Work", icon: Truck }
];

const mobileNavigation = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/sales", label: "Sales", icon: ReceiptText },
  { to: "/purchases", label: "Purchases", icon: ShoppingCart },
  { to: "/inventory", label: "Inventory", icon: Package },
  { to: "/reports", label: "Reports", icon: ChartNoAxesCombined }
];

export function AppLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const theme = useSelector((state) => state.app.theme);
  const businessId = useSelector((state) => state.app.businessId);
  const { data } = useGetBusinessesQuery();
  const [logout] = useLogoutMutation();
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const { data: currentUserData } = useGetCurrentUserQuery();
  const currentUser = currentUserData?.data?.user;

  const businesses = data?.data?.businesses || [];
  useEffect(() => {
    const selected = businesses.find((business) => business._id === businessId);
    dispatch(setBusinessRole(selected?.role || ""));
  }, [businessId, businesses, dispatch]);
  const selectedBusiness = businesses.find((business) => business._id === businessId);
  const searchResults = navigation.filter(({ label }) =>
    label.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="min-h-screen">
      <aside className={`enterprise-sidebar fixed inset-y-0 left-0 hidden border-r md:flex md:flex-col ${collapsed ? "w-[76px]" : "w-64"}`}>
        <div className="flex h-16 items-center justify-between border-b px-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-600 text-sm font-bold text-white shadow-lg shadow-blue-950/20">SM</div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">Sand Manager</p>
                <p className="text-[11px] opacity-60">Enterprise suite</p>
              </div>
            )}
          </div>
          <button type="button" onClick={() => setCollapsed((value) => !value)} className="sidebar-icon-button" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            <ChevronLeft className={`transition-transform ${collapsed ? "rotate-180" : ""}`} size={16} />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `sidebar-nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "active"
                    : ""
                }`
              }
            >
              <Icon size={18} className="shrink-0" />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="border-t p-3">
          <button
            type="button"
            onClick={() => navigate("/profile")}
            title={collapsed ? "Profile" : undefined}
            className="sidebar-nav-item flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm"
          >
            <User size={18} />
            {!collapsed && "My profile"}
          </button>
          <button
            type="button"
            onClick={() => dispatch(toggleTheme())}
            title={collapsed ? "Theme" : undefined}
            className="sidebar-nav-item flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm"
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            {!collapsed && (theme === "dark" ? "Light mode" : "Dark mode")}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? "Logout" : undefined}
            className="sidebar-nav-item flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm"
          >
            <LogOut size={18} />
            {!collapsed && "Logout"}
          </button>
        </div>
      </aside>

      <main className={`enterprise-main min-h-screen ${collapsed ? "sidebar-collapsed" : ""}`}>
        <header className="enterprise-header sticky top-0 z-20 flex h-16 items-center justify-between border-b px-4 md:px-8">
          <div className="flex items-center gap-3">
            <select
              value={businessId}
              onChange={(event) => dispatch(selectBusiness(event.target.value))}
              className="mobile-business-select md:hidden"
              aria-label="Selected business"
            >
              <option value="">Business</option>
              {businesses.map((business) => (
                <option key={business._id} value={business._id}>{business.name}</option>
              ))}
            </select>
            <div className="hidden min-w-52 md:block">
              <select
                value={businessId}
                onChange={(event) => dispatch(selectBusiness(event.target.value))}
                className="form-control"
                aria-label="Selected business"
              >
                <option value="">Select business</option>
                {businesses.map((business) => (
                  <option key={business._id} value={business._id}>{business.name}</option>
                ))}
              </select>
            </div>
            {selectedBusiness && (
              <div className="hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium md:flex">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {selectedBusiness.name}
              </div>
            )}
          </div>
          <div className="relative flex items-center gap-2">
            <button type="button" onClick={() => setSearchOpen(true)} className="header-search" aria-label="Search">
              <Search size={16} />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden sm:inline">Ctrl K</kbd>
            </button>
            <button
              type="button"
              onClick={() => navigate("/profile")}
              className="header-profile-button"
              aria-label="Open profile"
              title="Profile"
            >
              <span className="header-avatar">
                {(currentUser?.name || "U").charAt(0).toUpperCase()}
              </span>
              <span className="hidden text-left lg:block">
                <strong className="block max-w-28 truncate text-xs">{currentUser?.name || "User"}</strong>
                <small className="block text-[10px] text-slate-500">View profile</small>
              </span>
            </button>
            <button type="button" onClick={() => setNotificationsOpen((value) => !value)} className="header-icon-button" aria-label="Notifications">
              <Bell size={18} />
              <span className="notification-dot" />
            </button>
            <button
              type="button"
              onClick={() => dispatch(toggleTheme())}
              className="header-icon-button md:hidden"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="header-icon-button text-red-600 md:hidden"
              aria-label="Logout"
              title="Logout"
            >
              <LogOut size={17} />
            </button>
            {notificationsOpen && (
              <div className="notification-panel">
                <div className="flex items-center justify-between border-b px-4 py-3">
                  <p className="text-sm font-bold">Notifications</p>
                  <span className="rounded-full bg-blue-50 px-2 py-1 text-[11px] font-bold text-blue-700">2 new</span>
                </div>
                <div className="space-y-1 p-2">
                  <button type="button" onClick={() => navigate("/reports")} className="notification-item">
                    <span className="notification-icon bg-blue-50 text-blue-700">R</span>
                    <span><strong>Monthly report ready</strong><small>Review your latest business summary.</small></span>
                  </button>
                  <button type="button" onClick={() => navigate("/payments")} className="notification-item">
                    <span className="notification-icon bg-amber-50 text-amber-700">P</span>
                    <span><strong>Payment activity</strong><small>Recent transactions are available.</small></span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>
        <nav className="mobile-bottom-nav md:hidden" aria-label="Mobile navigation">
          {mobileNavigation.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `mobile-bottom-nav-item ${
                  isActive
                    ? "active"
                    : ""
                }`
              }
            >
              <Icon size={19} />
              <span>{label === "Chart of Accounts" ? "Accounts" : label}</span>
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="mobile-bottom-nav-item"
            aria-label="More navigation"
          >
            <Ellipsis size={20} />
            <span>More</span>
          </button>
        </nav>
        <div className="p-4 md:p-8">
          <Outlet />
        </div>
      </main>
      {moreOpen && (
        <div className="mobile-more-overlay md:hidden" role="dialog" aria-modal="true" aria-label="More menu">
          <button type="button" className="mobile-more-backdrop" onClick={() => setMoreOpen(false)} aria-label="Close menu" />
          <div className="mobile-more-sheet">
            <div className="mobile-more-grabber" />
            <div className="flex items-center justify-between px-4 pb-3">
              <div>
                <p className="text-base font-bold">All features</p>
                <p className="mt-0.5 text-xs text-slate-500">Open any workspace module</p>
              </div>
              <button type="button" onClick={() => setMoreOpen(false)} className="header-icon-button" aria-label="Close menu">
                <X size={17} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 px-3 pb-5">
              {navigation.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMoreOpen(false)}
                  className={({ isActive }) =>
                    `mobile-more-item ${isActive ? "active" : ""}`
                  }
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </NavLink>
              ))}
              <NavLink
                to="/profile"
                onClick={() => setMoreOpen(false)}
                className={({ isActive }) => `mobile-more-item ${isActive ? "active" : ""}`}
              >
                <User size={18} />
                <span>Profile</span>
              </NavLink>
            </div>
          </div>
        </div>
      )}
      {searchOpen && (
        <div className="command-overlay" role="dialog" aria-modal="true" aria-label="Search navigation">
          <div className="command-panel">
            <div className="flex items-center gap-3 border-b px-4">
              <Search size={18} className="text-slate-400" />
              <input
                autoFocus
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search pages..."
                className="!mb-0 !border-0 !shadow-none"
              />
              <button type="button" onClick={() => setSearchOpen(false)} className="header-icon-button" aria-label="Close search">
                <X size={16} />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {searchResults.map(({ to, label, icon: Icon }) => (
                <button
                  key={to}
                  type="button"
                  onClick={() => { navigate(to); setSearchOpen(false); setSearch(""); }}
                  className="command-result"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-100"><Icon size={17} /></span>
                  <span>{label}</span>
                </button>
              ))}
              {searchResults.length === 0 && <p className="px-4 py-8 text-center text-sm text-slate-500">No pages found.</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
