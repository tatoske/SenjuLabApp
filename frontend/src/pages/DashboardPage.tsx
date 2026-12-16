import { useEffect } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  CalendarDays,
  Gift,
  LogOut,
  Palette,
  Printer,
  QrCode,
  ShoppingBag,
  Swords,
} from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button, buttonVariants } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import {
  useEventsQuery,
  useMyOrdersQuery,
  useMyPaintsQuery,
  useMyPrintOrdersQuery,
  useMyReservationsQuery,
} from "@/hooks/useSenjuQueries";

export function DashboardPage() {
  const { user, isLoading, logout } = useAuth();
  const enabled = Boolean(user);
  const { data: orders = [] } = useMyOrdersQuery(enabled);
  const { data: paints = [] } = useMyPaintsQuery(enabled);
  const { data: reservations = [] } = useMyReservationsQuery(enabled);
  const { data: printOrders = [] } = useMyPrintOrdersQuery(enabled);
  const { data: events = [] } = useEventsQuery();

  useEffect(() => {
    document.title = "Mi cuenta | Senju Lab";
  }, []);

  if (!isLoading && !user) return <Navigate to="/auth" replace />;
  if (!user) return null;

  const remindersCount = events.filter((e) => e.hasReminder).length;
  const progressToFreeMini = Math.min(user.points, 6);
  const progressToHalfOff = Math.min(user.points, 12);

  return (
    <WorkspaceShell area="cliente">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="section-kicker">MIEMBRO DEL CLUB</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Hola, {user.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>
        </div>

        <Button type="button" variant="outline" onClick={() => logout()}>
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Cerrar sesión
        </Button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="hero-surface relative overflow-hidden rounded-2xl p-6 text-primary-foreground panel-shadow">
          <div
            className="grid-ink absolute inset-0 opacity-35"
            aria-hidden="true"
          />
          <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-accent">
                MI TARJETA QR
              </p>
              <p className="mt-2 font-display text-4xl font-bold">
                {user.points} {user.points === 1 ? "punto" : "puntos"}
              </p>
              <p className="mt-1 text-xs text-primary-foreground/75">
                Código: {user.memberCode}
              </p>
              <Link
                to="/tarjeta"
                className={buttonVariants({
                  variant: "hero",
                  size: "sm",
                  className: "mt-4",
                })}
              >
                Ver tarjeta y sellos
              </Link>
            </div>

            <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-2xl bg-card p-2 text-foreground">
              <QrCode className="h-20 w-20 text-primary" aria-hidden="true" />
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="metal-edge rounded-2xl bg-card p-5 panel-shadow">
            <Gift className="h-6 w-6 text-plum" aria-hidden="true" />
            <p className="section-kicker mt-3">META 06</p>
            <h2 className="mt-1 text-lg font-bold">Miniatura gratis</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {progressToFreeMini} / 6 compras
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full bg-plum transition-all"
                style={{ width: `${(progressToFreeMini / 6) * 100}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-plum p-5 text-plum-foreground panel-shadow">
            <Swords className="h-6 w-6 text-accent" aria-hidden="true" />
            <p className="mt-3 font-display text-xs font-bold uppercase tracking-[0.18em] text-accent">
              META 12
            </p>
            <h2 className="mt-1 text-lg font-bold">50% de descuento</h2>
            <p className="mt-1 text-xs text-plum-foreground/75">
              {progressToHalfOff} / 12 compras
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-plum-foreground/20">
              <div
                className="h-full bg-accent transition-all"
                style={{ width: `${(progressToHalfOff / 12) * 100}%` }}
              />
            </div>
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-5">
          <ShoppingBag className="h-5 w-5 text-plum" aria-hidden="true" />
          <p className="mt-3 font-display text-2xl font-bold">
            {orders.length}
          </p>
          <p className="text-sm text-muted-foreground">Mis compras</p>
          <Link
            to="/compras"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "mt-4",
            })}
          >
            Ver historial
          </Link>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <Palette className="h-5 w-5 text-plum" aria-hidden="true" />
          <p className="mt-3 font-display text-2xl font-bold">
            {paints.length}
          </p>
          <p className="text-sm text-muted-foreground">Mis pinturas</p>
          <Link
            to="/pinturas"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "mt-4",
            })}
          >
            Ver catálogo
          </Link>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <CalendarDays className="h-5 w-5 text-plum" aria-hidden="true" />
          <p className="mt-3 font-display text-2xl font-bold">
            {reservations.length + remindersCount}
          </p>
          <p className="text-sm text-muted-foreground">Reservas y eventos</p>
          <Link
            to="/reservas"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "mt-4",
            })}
          >
            Reservar mesa
          </Link>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <Printer className="h-5 w-5 text-plum" aria-hidden="true" />
          <p className="mt-3 font-display text-2xl font-bold">
            {printOrders.length}
          </p>
          <p className="text-sm text-muted-foreground">Encargos 3D</p>
          <Link
            to="/impresion"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "mt-4",
            })}
          >
            Encargar 3D
          </Link>
        </div>
      </div>
    </WorkspaceShell>
  );
}
