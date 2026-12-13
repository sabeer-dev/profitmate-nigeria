import Link from "next/link";
import { notFound } from "next/navigation";
import { requireBusiness } from "@/lib/auth";
import { formatNaira, toNumber } from "@/lib/format";
import {
  formatDate,
  formatDateTime,
  formatQuantity,
  statusLabel,
} from "@/lib/cloud";
import { ArrowRightIcon } from "@/components/Icons";
import PrintButton from "@/components/cloud/PrintButton";
import DeletePurchaseButton from "@/components/cloud/DeletePurchaseButton";
import { TruckIcon } from "@/components/cloud/CloudIcons";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Purchase details",
  description: "View a stock purchase and its line items.",
};

export default async function PurchaseDetailPage({ params }) {
  const { id } = await params;
  const { supabase, business, role } = await requireBusiness();

  const { data: purchase, error } = await supabase
    .from("purchases")
    .select(
      "id,supplier_name,reference,purchase_date,total_cost,status,notes,created_at,updated_at,purchase_items(*)",
    )
    .eq("id", id)
    .eq("business_id", business.id)
    .maybeSingle();

  if (error) {
    return (
      <p className="cloud-alert cloud-alert-error" role="alert">
        Could not load this purchase: {error.message}
      </p>
    );
  }

  if (!purchase) {
    notFound();
  }

  const canManage = role === "owner" || role === "manager";

  return (
    <div className="cloud-detail">
      <div className="cloud-detail-head">
        <div>
          <Link href="/app/purchases" className="cloud-back-link">
            <ArrowRightIcon /> Back to purchases
          </Link>
          <span className="eyebrow"><TruckIcon /> Purchase record</span>
          <h1>{purchase.supplier_name || "Supplier purchase"}</h1>
          <p>
            {formatDate(purchase.purchase_date)} ·{" "}
            <span className={`cloud-badge cloud-badge-${purchase.status}`}>
              {statusLabel(purchase.status)}
            </span>
          </p>
        </div>
        <div className="cloud-detail-actions">
          <PrintButton />
          {canManage ? (
            <DeletePurchaseButton
              purchaseId={purchase.id}
              supplierName={purchase.supplier_name}
            />
          ) : null}
        </div>
      </div>

      <div className="cloud-detail-stats">
        <div>
          <span>Total cost</span>
          <strong>{formatNaira(purchase.total_cost)}</strong>
        </div>
        <div>
          <span>Items</span>
          <strong>{purchase.purchase_items?.length || 0}</strong>
        </div>
        <div>
          <span>Status</span>
          <strong>{statusLabel(purchase.status)}</strong>
        </div>
        <div>
          <span>Recorded</span>
          <strong className="cloud-detail-date">{formatDate(purchase.purchase_date)}</strong>
        </div>
      </div>

      <section className="cloud-panel">
        <div className="cloud-panel-head">
          <div>
            <h2>Items received</h2>
            <p>Stock added by this purchase</p>
          </div>
        </div>

        <div className="cloud-table-wrap">
          <table className="cloud-table">
            <thead>
              <tr>
                <th>Product</th>
                <th className="is-numeric">Qty</th>
                <th className="is-numeric">Unit cost</th>
                <th className="is-numeric">Line total</th>
              </tr>
            </thead>
            <tbody>
              {(purchase.purchase_items || []).map((item) => (
                <tr key={item.id}>
                  <td>{item.product_name}</td>
                  <td className="is-numeric">{formatQuantity(item.quantity)}</td>
                  <td className="is-numeric">{formatNaira(item.unit_cost)}</td>
                  <td className="is-numeric">{formatNaira(item.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="cloud-detail-grid">
        <section className="cloud-panel">
          <h2>Purchase details</h2>
          <dl className="cloud-detail-list">
            <div>
              <dt>Reference</dt>
              <dd>{purchase.reference || "—"}</dd>
            </div>
            <div>
              <dt>Recorded</dt>
              <dd>{formatDateTime(purchase.created_at)}</dd>
            </div>
            <div>
              <dt>Last updated</dt>
              <dd>{formatDateTime(purchase.updated_at)}</dd>
            </div>
            <div>
              <dt>Total</dt>
              <dd>{formatNaira(purchase.total_cost)}</dd>
            </div>
          </dl>
        </section>

        <section className="cloud-panel">
          <h2>Notes</h2>
          <p className="cloud-detail-notes">
            {purchase.notes || "No notes were added to this purchase."}
          </p>
          <p className="cloud-note">
            Deleting a purchase is blocked if its stock has already been sold.
            This protects your inventory and profit records.
          </p>
        </section>
      </div>
    </div>
  );
}
