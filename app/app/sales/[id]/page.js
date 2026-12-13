import Link from "next/link";
import { notFound } from "next/navigation";
import { requireBusiness } from "@/lib/auth";
import { formatNaira, toNumber } from "@/lib/format";
import {
  formatDate,
  formatDateTime,
  formatQuantity,
  paymentMethodLabel,
  statusLabel,
} from "@/lib/cloud";
import { ArrowRightIcon, ReceiptIcon } from "@/components/Icons";
import PrintButton from "@/components/cloud/PrintButton";
import DeleteSaleButton from "@/components/cloud/DeleteSaleButton";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sale details",
  description: "View a sale, its items and automatic profit calculation.",
};

export default async function SaleDetailPage({ params }) {
  const { id } = await params;
  const { supabase, business, role } = await requireBusiness();

  const { data: sale, error } = await supabase
    .from("sales")
    .select(
      "id,customer_name,reference,sale_date,payment_method,status,total_revenue,total_cost,additional_expenses,net_profit,notes,created_at,updated_at,sale_items(*)",
    )
    .eq("id", id)
    .eq("business_id", business.id)
    .maybeSingle();

  if (error) {
    return (
      <p className="cloud-alert cloud-alert-error" role="alert">
        Could not load this sale: {error.message}
      </p>
    );
  }

  if (!sale) {
    notFound();
  }

  const margin =
    toNumber(sale.total_revenue) > 0
      ? (toNumber(sale.net_profit) / toNumber(sale.total_revenue)) * 100
      : 0;
  const canManage = role === "owner" || role === "manager";

  return (
    <div className="cloud-detail">
      <div className="cloud-detail-head">
        <div>
          <Link href="/app/sales" className="cloud-back-link">
            <ArrowRightIcon /> Back to sales
          </Link>
          <span className="eyebrow"><ReceiptIcon /> Sale record</span>
          <h1>{sale.customer_name || "Walk-in customer"}</h1>
          <p>
            {formatDate(sale.sale_date)} · {paymentMethodLabel(sale.payment_method)} ·{" "}
            <span className={`cloud-badge cloud-badge-${sale.status}`}>
              {statusLabel(sale.status)}
            </span>
          </p>
        </div>
        <div className="cloud-detail-actions">
          <PrintButton />
          {canManage ? (
            <DeleteSaleButton saleId={sale.id} customerName={sale.customer_name} />
          ) : null}
        </div>
      </div>

      <div className="cloud-detail-stats">
        <div>
          <span>Revenue</span>
          <strong>{formatNaira(sale.total_revenue)}</strong>
        </div>
        <div>
          <span>Cost of goods</span>
          <strong>{formatNaira(sale.total_cost)}</strong>
        </div>
        <div>
          <span>Additional expenses</span>
          <strong>{formatNaira(sale.additional_expenses)}</strong>
        </div>
        <div>
          <span>Net profit</span>
          <strong className={toNumber(sale.net_profit) < 0 ? "is-negative" : "is-positive"}>
            {formatNaira(sale.net_profit)}
          </strong>
          <small>{margin.toFixed(1)}% of revenue</small>
        </div>
      </div>

      <section className="cloud-panel">
        <div className="cloud-panel-head">
          <div>
            <h2>Items sold</h2>
            <p>{sale.sale_items?.length || 0} line item{sale.sale_items?.length === 1 ? "" : "s"}</p>
          </div>
        </div>

        <div className="cloud-table-wrap">
          <table className="cloud-table">
            <thead>
              <tr>
                <th>Product</th>
                <th className="is-numeric">Qty</th>
                <th className="is-numeric">Unit price</th>
                <th className="is-numeric">Unit cost</th>
                <th className="is-numeric">Revenue</th>
                <th className="is-numeric">Line profit</th>
              </tr>
            </thead>
            <tbody>
              {(sale.sale_items || []).map((item) => {
                const lineProfit =
                  toNumber(item.line_revenue) - toNumber(item.line_cost);
                return (
                  <tr key={item.id}>
                    <td>{item.product_name}</td>
                    <td className="is-numeric">{formatQuantity(item.quantity)}</td>
                    <td className="is-numeric">{formatNaira(item.unit_price)}</td>
                    <td className="is-numeric">{formatNaira(item.unit_cost)}</td>
                    <td className="is-numeric">{formatNaira(item.line_revenue)}</td>
                    <td className={`is-numeric ${lineProfit < 0 ? "is-negative" : "is-positive"}`}>
                      {formatNaira(lineProfit)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="cloud-detail-grid">
        <section className="cloud-panel">
          <h2>Sale details</h2>
          <dl className="cloud-detail-list">
            <div>
              <dt>Reference</dt>
              <dd>{sale.reference || "—"}</dd>
            </div>
            <div>
              <dt>Payment method</dt>
              <dd>{paymentMethodLabel(sale.payment_method)}</dd>
            </div>
            <div>
              <dt>Recorded</dt>
              <dd>{formatDateTime(sale.created_at)}</dd>
            </div>
            <div>
              <dt>Last updated</dt>
              <dd>{formatDateTime(sale.updated_at)}</dd>
            </div>
          </dl>
        </section>

        <section className="cloud-panel">
          <h2>Notes</h2>
          <p className="cloud-detail-notes">
            {sale.notes || "No notes were added to this sale."}
          </p>
          <p className="cloud-note">
            Deleting a sale restores its stock and keeps an audit entry. The
            original inventory movement stays in the history for accountability.
          </p>
        </section>
      </div>
    </div>
  );
}
