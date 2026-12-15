import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Coffee,
  Dices,
  Gift,
  Printer,
  QrCode,
  Shield,
  Store,
  Swords,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { useEventsQuery } from "@/hooks/useSenjuQueries";
import { cn, formatLongDate } from "@/lib/utils";

const SERVICES = [
  {
    icon: Printer,
    title: "Impresión 3D",
    description:
      "Convierte tus ideas y diseños en piezas listas para jugar.",
  },
  {
    icon: Coffee,
    title: "Cafetería",
    description: "Una pausa, una bebida y buena compañía entre partidas.",
  },
  {
    icon: Dices,
    title: "Sesiones de DND",
    description:
      "Reserva mesa para tu campaña, one-shot o primera aventura.",
  },
  {
    icon: Swords,
    title: "Warhammer 40K",
    description:
      "Espacio para desplegar tu ejército y compartir la batalla.",
  },
];

export function HomePage() {
  const { data: events = [] } = useEventsQuery();

  useEffect(() => {
    document.title = "Senju Lab — Café, impresión 3D y miniaturas";
  }, []);

  return (
    <>
      <section className="hero-surface relative overflow-hidden text-primary-foreground">
        <div
          className="grid-ink animate-grid-pan absolute inset-0 opacity-45"
          aria-hidden="true"
        />
        <div
          className="animate-orb-float pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-plum/30 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 lg:grid-cols-[1.08fr_0.92fr] lg:px-8 lg:py-24">
          <div className="animate-fade-up">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-accent/35 bg-primary-foreground/8 px-4 py-2 font-display text-xs font-semibold tracking-[0.16em] text-accent">
              <Shield className="h-4 w-4" aria-hidden="true" />
              CAFÉ · IMPRESIÓN 3D · JUEGOS
            </div>

            <h1 className="max-w-3xl text-5xl font-bold leading-[0.98] tracking-[-0.035em] sm:text-6xl lg:text-7xl">
              Tu próxima aventura{" "}
              <span className="text-gradient">empieza aquí.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-primary-foreground/72 sm:text-lg">
              Miniaturas, café y mundos por explorar. Únete al club, suma
              puntos en cada visita y reserva el espacio para tu próxima
              partida.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/auth"
                className={cn(
                  buttonVariants({ variant: "hero", size: "lg" }),
                  "btn-shimmer",
                )}
              >
                Crear mi tarjeta
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/tienda"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "border border-primary-foreground/25 bg-primary-foreground/8 text-primary-foreground hover:bg-primary-foreground/15",
                )}
              >
                Explorar miniaturas
                <Store className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs font-semibold text-primary-foreground/65">
              <span className="inline-flex items-center gap-2">
                <QrCode className="h-4 w-4 text-accent" aria-hidden="true" />
                Tarjeta QR personal
              </span>
              <span className="inline-flex items-center gap-2">
                <Gift className="h-4 w-4 text-accent" aria-hidden="true" />
                Recompensas reales
              </span>
              <span className="inline-flex items-center gap-2">
                <CalendarDays
                  className="h-4 w-4 text-accent"
                  aria-hidden="true"
                />
                Reservas en línea
              </span>
            </div>
          </div>

          <div className="animate-scale-in animate-delay-100 relative mx-auto w-full max-w-md pb-20 lg:max-w-none">
            <div
              className="animate-orb-float absolute -inset-6 rounded-full bg-accent/15 blur-3xl"
              aria-hidden="true"
            />
            <div className="metal-edge relative aspect-square overflow-hidden rounded-3xl bg-card p-5 panel-shadow">
              <img
                src="/images/senju-lab-logo.jpeg"
                alt="Emblema samurái de Senju Lab"
                className="h-full w-full object-contain transition-transform duration-500 hover:scale-[1.03]"
              />
            </div>

            <div className="animate-float-soft absolute bottom-0 left-0 max-w-[240px] rounded-xl border border-accent/30 bg-card p-4 text-card-foreground panel-shadow">
              <p className="section-kicker">CLUB SENJU</p>
              <p className="mt-1 font-display text-2xl font-bold">
                1 compra = 1 punto
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Tu tarjeta siempre contigo.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
          <div>
            <p className="section-kicker">FIDELIZACIÓN SIN COMPLICACIONES</p>
            <h2 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              Juega. Comparte. <span className="text-plum">Gana.</span>
            </h2>
          </div>
          <p className="max-w-xl text-muted-foreground lg:ml-auto">
            Cada compra suma una visita y un punto. Presenta tu QR en el
            mostrador y nosotros registramos tu progreso.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <div className="metal-edge card-hover relative overflow-hidden rounded-2xl bg-card p-7 panel-shadow">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-2 -top-8 select-none font-display text-[9rem] font-bold leading-none text-secondary"
            >
              06
            </span>
            <Gift className="h-8 w-8 text-plum" aria-hidden="true" />
            <p className="section-kicker mt-8">EN TU SEXTA COMPRA</p>
            <h3 className="mt-2 text-3xl font-bold">Una miniatura gratis</h3>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
              Celebra tu sexto punto con una nueva pieza para tu colección.
            </p>
          </div>

          <div className="card-hover relative overflow-hidden rounded-2xl bg-plum p-7 text-plum-foreground panel-shadow">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-2 -top-8 select-none font-display text-[9rem] font-bold leading-none text-plum-foreground/10"
            >
              11
            </span>
            <Swords className="h-8 w-8 text-accent" aria-hidden="true" />
            <p className="mt-8 font-display text-xs font-bold uppercase tracking-[0.18em] text-accent">
              EN TU COMPRA ONCE
            </p>
            <h3 className="mt-2 text-3xl font-bold">50% de descuento</h3>
            <p className="mt-3 max-w-sm text-sm leading-6 text-plum-foreground/70">
              En miniaturas grandes, para que tu ejército siga creciendo.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-secondary/45">
        <div className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
          <p className="section-kicker">UN ESPACIO, MUCHAS HISTORIAS</p>
          <h2 className="mt-3 text-4xl font-bold tracking-tight">
            Haz del laboratorio tu base
          </h2>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="card-hover rounded-xl border border-border bg-card p-6"
              >
                <Icon className="h-7 w-7 text-plum" aria-hidden="true" />
                <h3 className="mt-5 text-xl font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <Link
              to="/reservas"
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "btn-shimmer",
              )}
            >
              Reservar el espacio
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="section-kicker">EN EL CALENDARIO</p>
            <h2 className="mt-3 text-4xl font-bold tracking-tight">
              Próximos eventos
            </h2>
          </div>
          <Link
            to="/eventos"
            className={buttonVariants({ variant: "outline", size: "default" })}
          >
            Ver todos
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {events.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-border bg-card p-8 text-center panel-shadow">
            <p className="text-sm font-semibold text-muted-foreground">
              No hay eventos programados por ahora.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {events.slice(0, 3).map((event) => (
              <article
                key={event.id}
                className="card-hover rounded-xl border border-border bg-card p-6 panel-shadow"
              >
                <p className="section-kicker">{event.category}</p>
                <h3 className="mt-3 text-xl font-bold">{event.title}</h3>
                <p className="mt-4 text-sm font-semibold text-plum first-letter:uppercase">
                  {formatLongDate(event.date)}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {event.startTime} · {event.location}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="hero-surface text-primary-foreground">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-5 py-14 lg:flex-row lg:items-center lg:px-8">
          <div>
            <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-accent">
              TU LUGAR EN LA MESA TE ESPERA
            </p>
            <h2 className="mt-2 text-3xl font-bold sm:text-4xl">
              Activa tu tarjeta Senju Lab.
            </h2>
          </div>
          <Link
            to="/auth"
            className={cn(
              buttonVariants({ variant: "hero", size: "lg" }),
              "btn-shimmer",
            )}
          >
            Unirme al club
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}
