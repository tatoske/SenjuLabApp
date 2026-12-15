import { Link } from "react-router-dom";
import { CalendarClock, Coffee, Package, Sparkles } from "lucide-react";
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
  return (
    <article className="card-hover flex flex-col overflow-hidden rounded-xl border border-border bg-card panel-shadow">
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-secondary">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        ) : isTienda ? (
          <Package className="h-14 w-14 text-plum" aria-hidden="true" />
        ) : (
          <Coffee className="h-14 w-14 text-plum" aria-hidden="true" />
        )}

        {product.isExclusive && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-plum px-2.5 py-1 text-[11px] font-bold text-plum-foreground">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Exclusivo
          </span>
        )}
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
          {product.material} · {product.finish}
        </p>
        <p className="mt-2.5 flex-1 text-sm leading-6 text-muted-foreground">
          {product.description}
        </p>

        <div className="mt-4 flex items-baseline justify-between border-t border-border/70 pt-3">
          <span className="font-display text-xl font-bold text-foreground">
            {formatCOP(product.price)}
          </span>
          <span className="text-xs font-semibold text-muted-foreground">
            {product.stock} disponibles
          </span>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {isAuthenticated ? (
            <>
              <Button
                type="button"
                disabled={product.stock === 0}
                onClick={() => onAddToCart(product)}
                className="w-full"
              >
                {product.stock === 0 ? "Sin stock" : "Añadir al pedido"}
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
