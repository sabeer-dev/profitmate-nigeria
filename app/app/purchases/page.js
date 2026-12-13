import { requireBusiness } from "@/lib/auth";
import PurchasesManager from "@/components/cloud/PurchasesManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Purchases",
  description: "Record stock purchases and update inventory.",
};

export default async function PurchasesPage() {
  const { supabase, business, role } = await requireBusiness();

  const [purchasesResult, productsResult] = await Promise.all([
    supabase
      .from("purchases")
      .select(
        "id,supplier_name,reference,purchase_date,total_cost,status,notes,created_at,purchase_items(count)",
      )
      .eq("business_id", business.id)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("products")
      .select("id,name,unit,buying_price,stock_quantity,is_active")
      .eq("business_id", business.id)
      .eq("is_active", true)
      .order("name", { ascending: true }),
  ]);

  return (
    <>
      {purchasesResult.error ? (
        <p className="cloud-alert cloud-alert-error" role="alert">
          Could not load purchases: {purchasesResult.error.message}
        </p>
      ) : null}
      {productsResult.error ? (
        <p className="cloud-alert cloud-alert-error" role="alert">
          Could not load products: {productsResult.error.message}
        </p>
      ) : null}
      <PurchasesManager
        purchases={purchasesResult.data || []}
        products={productsResult.data || []}
        canManage={role === "owner" || role === "manager"}
      />
    </>
  );
}
