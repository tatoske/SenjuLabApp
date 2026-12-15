import { useEffect } from "react";
import { Storefront } from "@/components/store/Storefront";
import { useProductsQuery } from "@/hooks/useSenjuQueries";

export function CafeteriaPage() {
  const { data: products = [] } = useProductsQuery();
  const cafeProducts = products.filter((p) => p.store === "cafeteria");

  useEffect(() => {
    document.title = "Cafetería | Senju Lab";
  }, []);

  return <Storefront mode="cafeteria" products={cafeProducts} />;
}
