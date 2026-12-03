export function StatusBadge({ status, children }) {
  const tone =
    status === "Paid" || status === "active" || status === "Sold"
      ? "bg-emerald-100 text-emerald-700"
      : status === "Partial" || status === "Partially sold"
        ? "bg-amber-100 text-amber-700"
        : status === "In stock"
          ? "bg-blue-100 text-blue-700"
        : "bg-slate-100 text-slate-700";

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>
      {children || status}
    </span>
  );
}
