import { requireBusiness } from "@/lib/auth";
import ProductsManager from "@/components/cloud/ProductsManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Products & inventory",
  description: "Manage your products, prices and stock levels.",
};

export default async function ProductsPage() {
  const { supabase, business, role } = await requireBusiness();
  const { data: products, error } = await supabase
    .from("products")
    .select(
      "id,name,sku,category,unit,buying_price,selling_price,stock_quantity,reorder_level,is_active,created_at",
    )
    .eq("business_id", business.id)
    .order("is_active", { ascending: false })
    .order("name", { ascending: true });

  return (
    <>
      {error ? (
        <p className="cloud-alert cloud-alert-error" role="alert">
          Could not load products: {error.message}
        </p>
      ) : null}
      <ProductsManager
        products={products || []}
        canManage={role === "owner" || role === "manager"}
      />
    </>
  );
}
