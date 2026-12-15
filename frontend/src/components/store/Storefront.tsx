import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { toast } from "sonner";
import { PaymentSuccessModal } from "@/components/feedback/SuccessCelebration";
import { buttonVariants } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import type { Product, PromoItem } from "@/data/catalog";
import { usePublicConfigQuery } from "@/hooks/useSenjuQueries";
import { apiFetch } from "@/lib/api";
import { formatCOP } from "@/lib/utils";
import { buildWhatsAppUrl, DEFAULT_WHATSAPP_NUMBER } from "@/lib/whatsapp";
import { CartSidebar } from "./CartSidebar";
import { ProductCard } from "./ProductCard";
import { RentalDialog } from "./RentalDialog";
import { StoreFilters } from "./StoreFilters";

interface StorefrontProps {
  mode: "tienda" | "cafeteria";
  products: Product[];
}

export function Storefront({ mode, products }: StorefrontProps) {
  const isTienda = mode === "tienda";
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const {
    cart,
    appliedPromo,
    addToCart,
    updateCartQuantity,
    clearCart,
    setAppliedPromo,
  } = useCart();
  const { data: cfg } = usePublicConfigQuery();
  const whatsappNumber = cfg?.whatsappNumber || DEFAULT_WHATSAPP_NUMBER;

  const [query, setQuery] = useState("");
  const [storeSubTab, setStoreSubTab] = useState<"all" | "tienda" | "pinturas">(
    "all",
  );
  const [category, setCategory] = useState("all");
  const [material, setMaterial] = useState("all");
  const [sizeFilter, setSizeFilter] = useState("all");
  const [minStock, setMinStock] = useState(0);
  const [productType, setProductType] = useState("all");
  const [onlyExisting, setOnlyExisting] = useState(false);
  const [promoInput, setPromoInput] = useState(appliedPromo?.code ?? "");
  const [cartActionMode, setCartActionMode] = useState<"compra" | "reserva">(
    "compra",
  );
  const [rentalProduct, setRentalProduct] = useState<Product | null>(null);
  const [paidSummary, setPaidSummary] = useState<{
    orderNumber: string;
    total: number;
    pointsEarned: number;
    subtitle: string;
  } | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))),
    [products],
  );
  const materials = useMemo(
    () => Array.from(new Set(products.map((p) => p.material))),
    [products],
  );

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((item) => {
      if (isTienda && storeSubTab !== "all" && item.store !== storeSubTab) {
        return false;
      }
      if (q) {
        const matchText =
          `${item.name} ${item.description} ${item.category} ${item.material} ${item.brand ?? ""} ${item.colorCode ?? ""}`
            .toLowerCase()
            .includes(q);
        if (!matchText) return false;
      }
      if (category !== "all" && item.category !== category) return false;
      if (material !== "all" && item.material !== material) return false;
      if (sizeFilter !== "all" && item.size !== sizeFilter) return false;
      if (onlyExisting && (item.available === false || item.stock <= 0))
        return false;
      if (item.stock < minStock) return false;
      if (isTienda && productType !== "all" && item.type !== productType)
        return false;
      return true;
    });
  }, [
    products,
    storeSubTab,
    query,
    category,
    material,
    sizeFilter,
    onlyExisting,
    minStock,
    productType,
    isTienda,
  ]);

  const subtotal = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const discountAmount = appliedPromo
    ? Math.round((subtotal * appliedPromo.discountPercent) / 100)
    : 0;
  const cartTotal = Math.max(0, subtotal - discountAmount);

  const checkoutMutation = useMutation({
    mutationFn: () =>
      apiFetch<{
        order: { orderNumber: string; total: number };
        points: number;
      }>("/api/orders/checkout", {
        method: "POST",
        body: JSON.stringify({
          orderType: cartActionMode,
          storeScope: mode,
          promoCode: appliedPromo?.code ?? null,
          items: cart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
          })),
        }),
      }),
    onSuccess: async (res) => {
      const itemsCopy = [...cart];
      clearCart();
      setPromoInput("");
      await queryClient.invalidateQueries({ queryKey: ["products"] });
      await queryClient.invalidateQueries({ queryKey: ["orders", "mine"] });
      await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      await queryClient.invalidateQueries({ queryKey: ["promos"] });
      await queryClient.invalidateQueries({ queryKey: ["admin"] });

      if (cartActionMode === "reserva") {
        const lines = itemsCopy
          .map((i) => `- ${i.quantity}x ${i.product.name}`)
          .join("\n");
        const msg = `Hola Senju Lab, quiero reservar estos productos (${res.order.orderNumber}):\n${lines}\nTotal estimado: ${formatCOP(res.order.total)}\nCliente: ${user?.name ?? ""}`;
        window.open(buildWhatsAppUrl(whatsappNumber, msg), "_blank", "noopener");
        toast.success(
          `Reserva ${res.order.orderNumber} registrada y enviada a WhatsApp.`,
        );
      } else {
        setPaidSummary({
          orderNumber: res.order.orderNumber,
          total: res.order.total,
          pointsEarned: 1,
          subtitle: `Tus puntos actuales: ${res.points}.`,
        });
      }
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Error al procesar pedido.",
      );
    },
  });

  const handleValidatePromo = async () => {
    try {
      const res = await apiFetch<{
        ok: boolean;
        message: string;
        promo: PromoItem;
      }>("/api/promos/validate", {
        method: "POST",
        body: JSON.stringify({ code: promoInput, storeScope: mode }),
      });
      setAppliedPromo(res.promo);
      toast.success(res.message);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Código promocional inválido.",
      );
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="section-kicker">
            {isTienda ? "CATÁLOGO SENJU LAB" : "CARTA DE COMIDA Y CAFÉ"}
          </p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
            {isTienda ? "Tienda Senju" : "Cafetería Senju"}
          </h1>
        </div>

        <div className="flex flex-wrap gap-3">
          {isTienda && (
            <Link
              to="/impresion"
              className={buttonVariants({ variant: "outline", size: "default" })}
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Encargar impresión 3D
            </Link>
          )}
          <Link
            to="/promos"
            className={buttonVariants({ variant: "outline", size: "default" })}
          >
            Promociones
          </Link>
        </div>
      </div>

      <div className="mt-8 grid gap-8 xl:grid-cols-[1fr_340px]">
        <div>
          {isTienda && (
            <div className="mb-4 flex flex-wrap gap-2">
              {(
                [
                  { id: "all", label: "Todo Tienda" },
                  { id: "tienda", label: "Miniaturas y 3D" },
                  { id: "pinturas", label: "Pinturas e Insumos" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStoreSubTab(tab.id)}
                  className={`cursor-pointer rounded-full border px-4 py-1.5 text-xs font-bold transition-colors ${
                    storeSubTab === tab.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          <StoreFilters
            isTienda={isTienda}
            query={query}
            onQueryChange={setQuery}
            category={category}
            onCategoryChange={setCategory}
            categories={categories}
            material={material}
            onMaterialChange={setMaterial}
            materials={materials}
            sizeFilter={sizeFilter}
            onSizeFilterChange={setSizeFilter}
            minStock={minStock}
            onMinStockChange={setMinStock}
            productType={productType}
            onProductTypeChange={setProductType}
            onlyExisting={onlyExisting}
            onOnlyExistingChange={setOnlyExisting}
          />

          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {filteredProducts.length} productos
          </p>

          {filteredProducts.length === 0 ? (
            <div className="mt-6 rounded-xl border border-border bg-card p-10 text-center">
              <p className="text-sm font-semibold text-muted-foreground">
                No hay productos con estos filtros.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-2">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isTienda={isTienda}
                  isAuthenticated={Boolean(user)}
                  onAddToCart={(p) => {
                    addToCart(p);
                    toast.success(`${p.name} añadido al pedido.`);
                  }}
                  onOpenRental={(p) => setRentalProduct(p)}
                />
              ))}
            </div>
          )}
        </div>

        <CartSidebar
          cart={cart}
          cartActionMode={cartActionMode}
          onChangeMode={setCartActionMode}
          onUpdateQty={updateCartQuantity}
          onClearCart={clearCart}
          promoInput={promoInput}
          onPromoInputChange={setPromoInput}
          appliedPromo={appliedPromo}
          onValidatePromo={handleValidatePromo}
          onClearPromo={() => {
            setAppliedPromo(null);
            setPromoInput("");
          }}
          subtotal={subtotal}
          discountAmount={discountAmount}
          total={cartTotal}
          isSubmitting={checkoutMutation.isPending}
          onCheckout={() => checkoutMutation.mutate()}
        />
      </div>

      <RentalDialog
        product={rentalProduct}
        onClose={() => setRentalProduct(null)}
        onSubmit={({ mode: rMode, start, end, qty, notes }) => {
          if (!rentalProduct) return;
          const msg = `Hola Senju Lab, quiero ${rMode.toLowerCase()} "${rentalProduct.name}" (${qty} u.) del ${start} al ${end}.${notes ? ` Notas: ${notes}` : ""}`;
          window.open(
            buildWhatsAppUrl(whatsappNumber, msg),
            "_blank",
            "noopener",
          );
          toast.success(
            `${rMode} registrada para ${rentalProduct.name} y abierta en WhatsApp.`,
          );
          setRentalProduct(null);
        }}
      />

      <PaymentSuccessModal
        open={Boolean(paidSummary)}
        orderNumber={paidSummary?.orderNumber ?? ""}
        total={paidSummary?.total ?? 0}
        pointsEarned={paidSummary?.pointsEarned ?? 1}
        subtitle={paidSummary?.subtitle}
        onClose={() => setPaidSummary(null)}
      />
    </div>
  );
}
