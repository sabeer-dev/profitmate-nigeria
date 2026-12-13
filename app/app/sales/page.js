import { requireBusiness } from "@/lib/auth";
import SalesManager from "@/components/cloud/SalesManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sales",
  description: "Record sales and see revenue, cost and profit.",
};

export default async function SalesPage() {
  const { supabase, business, role } = await requireBusiness();

  const [salesResult, productsResult] = await Promise.all([
    supabase
      .from("sales")
      .select(
        "id,customer_name,reference,sale_date,payment_method,status,total_revenue,total_cost,additional_expenses,net_profit,notes,created_at,sale_items(count)",
      )
      .eq("business_id", business.id)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("products")
      .select(
        "id,name,unit,buying_price,selling_price,stock_quantity,is_active",
      )
      .eq("business_id", business.id)
      .eq("is_active", true)
      .order("name", { ascending: true }),
  ]);

  return (
    <>
      {salesResult.error ? (
        <p className="cloud-alert cloud-alert-error" role="alert">
          Could not load sales: {salesResult.error.message}
        </p>
      ) : null}
      {productsResult.error ? (
        <p className="cloud-alert cloud-alert-error" role="alert">
          Could not load products: {productsResult.error.message}
        </p>
      ) : null}
      <SalesManager
        sales={salesResult.data || []}
        products={productsResult.data || []}
        canManage={role === "owner" || role === "manager"}
      />
    </>
  );
}
