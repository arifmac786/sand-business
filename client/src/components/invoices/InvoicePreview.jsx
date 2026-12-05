import { Printer, X } from "lucide-react";
import { Modal } from "../ui/Modal.jsx";
import { Button } from "../ui/Button.jsx";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2
});

function money(paise) {
  return currency.format((Number(paise) || 0) / 100);
}

function date(value) {
  return value
    ? new Date(value).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
      })
    : "-";
}

export function InvoicePreview({
  open,
  onClose,
  kind,
  transaction,
  business,
  party
}) {
  if (!transaction) return null;

  const isSale = kind === "sale";
  const reference = isSale
    ? transaction.invoiceNumber
    : transaction.purchaseNumber;

  return (
    <Modal
      open={open}
      title={isSale ? "Sales invoice" : "Purchase bill"}
      onClose={onClose}
      className="invoice-modal"
    >
      <div className="invoice-preview">
        <div className="invoice-toolbar no-print">
          <p>Invoice preview</p>
          <div className="flex items-center gap-2">
            <Button onClick={() => window.print()} className="gap-2">
              <Printer size={16} />
              Print / Save PDF
            </Button>
            <button type="button" className="invoice-close" onClick={onClose} aria-label="Close invoice">
              <X size={18} />
            </button>
          </div>
        </div>

        <article className="invoice-print-area">
          <div className="invoice-topline" />
          <header className="invoice-heading">
            <div>
              <div className="invoice-brandmark">SM</div>
              <h1>{business?.name || "Sand Business"}</h1>
              <p>{business?.address || "Business address not provided"}</p>
              {business?.phone && <p>Phone: {business.phone}</p>}
              {business?.gstin && <p>GSTIN: {business.gstin}</p>}
            </div>
            <div className="invoice-title">
              <span>{isSale ? "SALES INVOICE" : "PURCHASE BILL"}</span>
              <strong>{reference || "-"}</strong>
              <small>{date(isSale ? transaction.saleDate : transaction.purchaseDate)}</small>
            </div>
          </header>

          <section className="invoice-parties">
            <div>
              <span>{isSale ? "BILL TO" : "SUPPLIER"}</span>
              <strong>{party?.name || "-"}</strong>
              {party?.address && <p>{party.address}</p>}
              {party?.phone && <p>Phone: {party.phone}</p>}
              {party?.gstin && <p>GSTIN: {party.gstin}</p>}
            </div>
            <div>
              <span>PAYMENT</span>
              <strong>{transaction.paymentStatus || "Unpaid"}</strong>
              <p>Paid: {money(isSale ? transaction.receivedAmount : transaction.paidAmount)}</p>
              <p>Balance due: {money(transaction.dueAmount)}</p>
            </div>
          </section>

          <div className="invoice-table-wrap">
            <table className="invoice-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Description</th>
                  <th>Qty</th>
                  <th>Unit</th>
                  <th>Rate</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {(transaction.items || []).map((item, index) => (
                  <tr key={`${item.description}-${index}`}>
                    <td>{index + 1}</td>
                    <td>{item.description || "Sand"}</td>
                    <td>{item.quantity}</td>
                    <td>{item.unit}</td>
                    <td>{money(item.rate)}</td>
                    <td>{money(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="invoice-summary">
            <div><span>Subtotal</span><strong>{money(transaction.totalAmount)}</strong></div>
            <div><span>Paid</span><strong>{money(isSale ? transaction.receivedAmount : transaction.paidAmount)}</strong></div>
            <div className="invoice-due"><span>Balance due</span><strong>{money(transaction.dueAmount)}</strong></div>
          </div>

          <section className="invoice-meta">
            {transaction.vehicleNumber && <p><strong>Vehicle:</strong> {transaction.vehicleNumber}</p>}
            {!isSale && transaction.invoiceNumber && (
              <p><strong>Supplier invoice:</strong> {transaction.invoiceNumber}</p>
            )}
            {!isSale && transaction.unloadingPlace && (
              <p><strong>Unloading place:</strong> {transaction.unloadingPlace}</p>
            )}
            {transaction.notes && <p><strong>Notes:</strong> {transaction.notes}</p>}
          </section>

          <footer className="invoice-footer">
            <span>Thank you for your business.</span>
            <div><strong>Authorized signature</strong><i /></div>
          </footer>
        </article>
      </div>
    </Modal>
  );
}
