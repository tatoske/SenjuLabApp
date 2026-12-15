import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Copy, Gift } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/Button";
import { usePromosQuery } from "@/hooks/useSenjuQueries";

export function PromosPage() {
  const { data: promos = [] } = usePromosQuery();
  const activePromos = promos.filter((p) => p.active);

  useEffect(() => {
    document.title = "Promociones | Senju Lab";
  }, []);

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Código ${code} copiado. Valídalo en Tu pedido.`);
    } catch {
      toast.success(`Usa el código ${code} en Tu pedido.`);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
      <div>
        <p className="section-kicker">CLUB SENJU</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
          Promociones Senju
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Copia un código vigente y valídalo directamente en el carrito de
          Tienda o Cafetería.
        </p>
      </div>

      {activePromos.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-border bg-card p-10 text-center panel-shadow">
          <Gift
            className="mx-auto h-10 w-10 text-plum"
            aria-hidden="true"
          />
          <p className="mt-3 text-base font-semibold text-muted-foreground">
            No hay promociones vigentes.
          </p>
          <div className="mt-6">
            <Link
              to="/tienda"
              className={buttonVariants({ variant: "outline" })}
            >
              Ver tienda
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {activePromos.map((promo) => (
            <article
              key={promo.id}
              className="flex flex-col rounded-2xl border border-border bg-card p-6 panel-shadow"
            >
              <div className="flex items-center justify-between">
                <Gift className="h-7 w-7 text-plum" aria-hidden="true" />
                <span className="font-display text-3xl font-bold text-plum">
                  -{promo.discountPercent}%
                </span>
              </div>

              <div className="mt-4 inline-flex items-center justify-between rounded-lg border border-dashed border-plum/50 bg-secondary/50 px-3 py-2">
                <span className="font-display text-sm font-bold tracking-wider text-foreground">
                  {promo.code}
                </span>
                <button
                  type="button"
                  onClick={() => copyCode(promo.code)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-plum hover:underline"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copiar
                </button>
              </div>

              <h2 className="mt-4 text-xl font-bold">{promo.title}</h2>
              <p className="mt-2 flex-1 text-sm text-muted-foreground">
                {promo.description}
              </p>
              <p className="mt-4 text-xs font-semibold text-muted-foreground">
                Aplica en: {promo.category} · Vigente hasta {promo.validUntil}
              </p>

              <div className="mt-4 flex gap-2">
                <Link
                  to={promo.category === "Cafetería" ? "/cafeteria" : "/tienda"}
                  className={buttonVariants({
                    variant: "default",
                    className: "flex-1",
                  })}
                >
                  Ver productos
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => copyCode(promo.code)}
                >
                  Usar código
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
