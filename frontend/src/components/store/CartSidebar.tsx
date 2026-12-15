import { Check, ExternalLink, Minus, Plus, ShoppingBag, Tag } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { CartItem } from "@/context/CartContext";
import type { PromoItem } from "@/data/catalog";
import { cn, formatCOP } from "@/lib/utils";

interface CartSidebarProps {
  cart: CartItem[];
  cartActionMode: "compra" | "reserva";
  onChangeMode: (mode: "compra" | "reserva") => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onClearCart: () => void;
  promoInput: string;
  onPromoInputChange: (val: string) => void;
  appliedPromo: PromoItem | null;
  onValidatePromo: () => void;
  onClearPromo: () => void;
  subtotal: number;
  discountAmount: number;
  total: number;
  isSubmitting: boolean;
  onCheckout: () => void;
}

export function CartSidebar({
  cart,
  cartActionMode,
  onChangeMode,
  onUpdateQty,
  onClearCart,
  promoInput,
  onPromoInputChange,
  appliedPromo,
  onValidatePromo,
  onClearPromo,
  subtotal,
  discountAmount,
  total,
  isSubmitting,
  onCheckout,
}: CartSidebarProps) {
  return (
    <aside className="self-start rounded-2xl border border-border bg-card p-5 panel-shadow xl:sticky xl:top-24">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <ShoppingBag className="h-5 w-5 text-plum" aria-hidden="true" />
        Tu pedido
      </h2>

      <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-lg bg-secondary/50 p-1">
        {(["compra", "reserva"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => onChangeMode(tab)}
            className={cn(
              "cursor-pointer rounded-md py-1.5 text-xs font-bold capitalize transition-colors",
              cartActionMode === tab
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab === "compra" ? "Compra directa" : "Reserva WhatsApp"}
          </button>
        ))}
      </div>

      {cart.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Tu pedido está vacío.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          <ul className="space-y-3">
            {cart.map(({ product, quantity }) => (
              <li
                key={product.id}
                className="flex items-start justify-between gap-3 border-b border-border/60 pb-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-foreground">
                    {product.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatCOP(product.price)} c/u
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Disminuir ${product.name}`}
                    className="h-7 w-7"
                    onClick={() => onUpdateQty(product.id, -1)}
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                  <span className="w-5 text-center font-semibold">
                    {quantity}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Aumentar ${product.name}`}
                    className="h-7 w-7"
                    onClick={() => onUpdateQty(product.id, 1)}
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          <div className="space-y-2 border-b border-border/70 pb-4">
            <label
              htmlFor="promo-code-input"
              className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"
            >
              <Tag className="h-3.5 w-3.5 text-plum" aria-hidden="true" />
              Validar código promocional
            </label>
            <div className="flex gap-2">
              <input
                id="promo-code-input"
                type="text"
                value={promoInput}
                onChange={(e) => onPromoInputChange(e.target.value)}
                placeholder="Ej: SENJU10"
                className="h-9 flex-1 rounded-md border border-input bg-background px-2.5 text-xs uppercase focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9"
                onClick={onValidatePromo}
              >
                Validar
              </Button>
            </div>

            {appliedPromo && (
              <div className="flex items-center justify-between rounded-md bg-secondary/70 px-2.5 py-1.5 text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-plum">
                  <Check className="h-3.5 w-3.5" />
                  {appliedPromo.code} (-{appliedPromo.discountPercent}%)
                </span>
                <button
                  type="button"
                  onClick={onClearPromo}
                  className="cursor-pointer text-muted-foreground hover:text-foreground"
                >
                  Quitar
                </button>
              </div>
            )}
          </div>

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span>{formatCOP(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between font-semibold text-plum">
                <span>Descuento ({appliedPromo?.code})</span>
                <span>-{formatCOP(discountAmount)}</span>
              </div>
            )}
            <div className="flex items-center justify-between pt-1 text-base font-bold">
              <span>Total</span>
              <span className="font-display text-lg">{formatCOP(total)}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={onCheckout}
              className="w-full"
            >
              {cartActionMode === "compra" ? (
                "Confirmar compra"
              ) : (
                <>
                  Reservar por WhatsApp
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClearCart}
            >
              Vaciar pedido
            </Button>
          </div>
        </div>
      )}
    </aside>
  );
}
