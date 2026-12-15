import { Link } from "react-router-dom";
import { CalendarClock, Coffee, Package, Palette, Sparkles } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/Button";
import type { Product } from "@/data/catalog";
import { cn, formatCOP } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
  isTienda: boolean;
  isAuthenticated: boolean;
  onAddToCart: (product: Product) => void;
  onOpenRental: (product: Product) => void;
}

export function ProductCard({
  product,
  isTienda,
  isAuthenticated,
  onAddToCart,
  onOpenRental,
}: ProductCardProps) {
  const isAvailable = product.available !== false && product.stock > 0;
  const statusLabel =
    product.available === false
      ? "No disponible"
      : product.stock <= 0
        ? "Agotado"
        : "Disponible";

  return (
    <article
      className={cn(
        "card-hover flex flex-col overflow-hidden rounded-xl border border-border bg-card panel-shadow",
        !isAvailable && "opacity-80",
      )}
    >
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-secondary">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        ) : product.store === "pinturas" ? (
          <Palette className="h-14 w-14 text-plum" aria-hidden="true" />
        ) : isTienda ? (
          <Package className="h-14 w-14 text-plum" aria-hidden="true" />
        ) : (
          <Coffee className="h-14 w-14 text-plum" aria-hidden="true" />
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.isExclusive && (
            <span className="inline-flex items-center gap-1 rounded-full bg-plum px-2.5 py-1 text-[11px] font-bold text-plum-foreground">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Exclusivo
            </span>
          )}
          <span
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-[11px] font-bold",
              isAvailable
                ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : "border-destructive/35 bg-destructive/15 text-destructive",
            )}
          >
            {statusLabel}
          </span>
        </div>

        <span className="absolute right-3 top-3 rounded-full border border-border bg-card/90 px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
          {product.size}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="section-kicker">{product.category}</p>
        <h2 className="mt-1.5 text-xl font-bold text-card-foreground">
          {product.name}
        </h2>
        <p className="mt-1 text-xs font-semibold text-muted-foreground">
          {product.brand ? `${product.brand} · ` : ""}
          {product.material} · {product.finish}
        </p>

        {(product.colorHex || product.colorCode) && (
          <div className="mt-2 inline-flex w-fit items-center gap-2 rounded-full border border-border bg-secondary/50 px-2.5 py-1 text-xs font-semibold text-foreground">
            {product.colorHex && (
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-full border border-border"
                style={{ backgroundColor: product.colorHex }}
                aria-hidden="true"
              />
            )}
            <span>
              {product.colorCode ? `Ref. ${product.colorCode}` : product.colorHex}
            </span>
          </div>
        )}

        <p className="mt-2.5 flex-1 text-sm leading-6 text-muted-foreground">
          {product.description}
        </p>

        <div className="mt-4 flex items-baseline justify-between border-t border-border/70 pt-3">
          <span className="font-display text-xl font-bold text-foreground">
            {formatCOP(product.price)}
          </span>
          <span className="text-xs font-semibold text-muted-foreground">
            {isAvailable ? `${product.stock} disponibles` : statusLabel}
          </span>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {isAuthenticated ? (
            <>
              <Button
                type="button"
                disabled={!isAvailable}
                onClick={() => onAddToCart(product)}
                className="w-full"
              >
                {isAvailable ? "Añadir al pedido" : statusLabel}
              </Button>
              {isTienda && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenRental(product)}
                  className="w-full"
                >
                  <CalendarClock className="h-4 w-4" aria-hidden="true" />
                  Reservar / alquilar por WhatsApp
                </Button>
              )}
            </>
          ) : (
            <Link
              to={`/auth?redirect=${encodeURIComponent(
                isTienda ? "/tienda" : "/cafeteria",
              )}`}
              className={cn(
                buttonVariants({ variant: "default", size: "default" }),
                "w-full",
              )}
            >
              Entrar para comprar
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
