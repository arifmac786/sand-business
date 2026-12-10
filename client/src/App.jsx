import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./routes/ProtectedRoute.jsx";
import { AppLayout } from "./components/layout/AppLayout.jsx";
import { LoginPage } from "./features/auth/LoginPage.jsx";
import { RegisterPage } from "./features/auth/RegisterPage.jsx";
import { DashboardPage } from "./features/dashboard/DashboardPage.jsx";
import { BusinessesPage } from "./features/businesses/BusinessesPage.jsx";
import { PartiesPage } from "./features/parties/PartiesPage.jsx";
import {
  AccountsPage,
  PaymentsPage,
  ExpensesPage,
  InventoryPage,
  ReportsPage
} from "./features/common/DataPages.jsx";
import { PurchasesPage } from "./features/purchases/PurchasesPage.jsx";
import { SalesPage } from "./features/sales/SalesPage.jsx";
import { CapitalPage } from "./features/capital/CapitalPage.jsx";
import { TractorWorkPage } from "./features/tractor-work/TractorWorkPage.jsx";
import { ProfilePage } from "./features/profile/ProfilePage.jsx";
import { useSelector } from "react-redux";

function Placeholder({ title }) {
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
        This feature is ready for implementation in the frontend feature phase.
      </div>
    </div>
  );
}

export default function App() {
  const theme = useSelector((state) => state.app.theme);

  return (
    <div className={theme === "dark" ? "app-theme dark" : "app-theme"}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/businesses" element={<BusinessesPage />} />
            <Route path="/parties" element={<PartiesPage />} />
            <Route path="/purchases" element={<PurchasesPage />} />
            <Route path="/sales" element={<SalesPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/payments" element={<PaymentsPage />} />
            <Route path="/accounts" element={<AccountsPage />} />
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/capital" element={<CapitalPage />} />
            <Route path="/tractor-work" element={<TractorWorkPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </div>
  );
}
