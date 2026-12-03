import { Navigate, Outlet } from "react-router-dom";
import { useGetCurrentUserQuery } from "../lib/api.js";

export function ProtectedRoute() {
  const { data, isLoading } = useGetCurrentUserQuery();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Loading...
      </div>
    );
  }

  if (!data?.data?.user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
