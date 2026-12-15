import { useEffect } from "react";
import { Storefront } from "@/components/store/Storefront";
import { useProductsQuery } from "@/hooks/useSenjuQueries";

export function TiendaPage() {
  const { data: products = [] } = useProductsQuery();
  const storeProducts = products.filter(
    (p) => p.store === "tienda" || p.store === "pinturas",
  );

  useEffect(() => {
    document.title = "Tienda, pinturas y miniaturas | Senju Lab";
  }, []);

  return <Storefront mode="tienda" products={storeProducts} />;
}
