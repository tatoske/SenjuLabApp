import { useEffect, useState } from "react";
import {
  Award,
  BarChart3,
  Crown,
  Flame,
  Printer,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { useAuth } from "@/context/AuthContext";
import { useAnalyticsQuery } from "@/hooks/useSenjuQueries";
import { formatCOP } from "@/lib/utils";

function currentMonthIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function AnaliticaPage() {
  const { user } = useAuth();
  const isStaff =
    user?.role === "admin" ||
    user?.role === "trabajador" ||
    user?.role === "superadmin";
  const [selectedMonth, setSelectedMonth] = useState(currentMonthIso);
  const { data, isLoading } = useAnalyticsQuery(selectedMonth, isStaff);

  useEffect(() => {
    document.title = "Analítica de Ventas | Empresa Senju Lab";
  }, []);

  const maxMonthlyRevenue = Math.max(
    1,
    ...(data?.monthlySeries.map((m) => m.revenueCOP) ?? [1]),
  );
  const maxMonthProdUnits = Math.max(
    1,
    ...(data?.topProductsMonth.map((p) => p.unitsSold) ?? [1]),
  );
  const maxAllTimeProdUnits = Math.max(
    1,
    ...(data?.topProductsAllTime.map((p) => p.unitsSold) ?? [1]),
  );

  const topCustomer = data?.topCustomers[0] ?? null;

  return (
    <WorkspaceShell area="empresa">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="section-kicker">VISTA EMPRESA · INTELIGENCIA</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Analítica de ventas y clientes
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Rendimiento mensual e histórico de productos, mejores compras,
            encargos y clientes estrella.
          </p>
        </div>

        <div>
          <label
            htmlFor="analytics-month"
            className="mb-1 block text-xs font-semibold text-muted-foreground"
          >
            Mes analizado
          </label>
          <select
            id="analytics-month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="h-10 rounded-md border border-input bg-card px-3 text-sm font-semibold"
          >
            {(data?.availableMonths ?? [selectedMonth]).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading || !data ? (
        <div className="mt-8 rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          Cargando analítica...
        </div>
      ) : (
        <div className="mt-6 space-y-8">
          {/* Resumen general */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="hero-surface card-hover rounded-2xl p-5 text-primary-foreground panel-shadow">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-primary-foreground/75">
                  Ventas del mes ({data.selectedMonth})
                </p>
                <span className="rounded-full bg-accent/20 px-2 py-0.5 font-display text-[11px] font-bold text-accent">
                  {data.overview.monthGrowthPercent >= 0 ? "+" : ""}
                  {data.overview.monthGrowthPercent}% vs ant.
                </span>
              </div>
              <p className="mt-2 font-display text-3xl font-bold">
                {formatCOP(data.overview.monthRevenueCOP)}
              </p>
              <p className="mt-1 text-xs text-primary-foreground/70">
                {data.overview.monthOrdersCount} órdenes en el mes
              </p>
            </div>

            <div className="card-hover rounded-2xl border border-border bg-card p-5 panel-shadow">
              <p className="text-xs font-semibold text-muted-foreground">
                Ingresos desde siempre
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-foreground">
                {formatCOP(data.overview.totalRevenueCOP)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {data.overview.totalOrders} órdenes totales
              </p>
            </div>

            <div className="card-hover rounded-2xl border border-border bg-card p-5 panel-shadow">
              <p className="text-xs font-semibold text-muted-foreground">
                Ticket promedio
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-plum">
                {formatCOP(data.overview.avgTicketCOP)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Online: {data.byChannel.online} · POS: {data.byChannel.pos}
              </p>
            </div>

            <div className="card-hover rounded-2xl border border-border bg-card p-5 panel-shadow">
              <p className="text-xs font-semibold text-muted-foreground">
                Encargos 3D y Reservas
              </p>
              <p className="mt-2 font-display text-3xl font-bold">
                {data.overview.totalPrintOrders} /{" "}
                {data.overview.totalReservations}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Solicitudes 3D / mesas reservadas
              </p>
            </div>
          </section>

          {/* Tendencia mensual + métodos de pago */}
          <section className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
            <div className="rounded-2xl border border-border bg-card p-6 panel-shadow">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <BarChart3 className="h-5 w-5 text-plum" aria-hidden="true" />
                Tendencia de ventas (últimos 6 meses)
              </h2>

              <div className="mt-6 grid h-52 grid-cols-6 items-end gap-3 border-b border-border pb-3">
                {data.monthlySeries.map((pt) => {
                  const pct = Math.max(
                    6,
                    Math.round((pt.revenueCOP / maxMonthlyRevenue) * 100),
                  );
                  const isCurrent = pt.month === data.selectedMonth;
                  return (
                    <div
                      key={pt.month}
                      className="flex h-full flex-col items-center justify-end gap-1.5"
                    >
                      <span className="text-[10px] font-bold text-muted-foreground">
                        {pt.ordersCount}
                      </span>
                      <div className="flex h-36 w-full items-end justify-center">
                        <div
                          title={`${pt.month}: ${formatCOP(pt.revenueCOP)}`}
                          className={`animate-bar-y w-full max-w-[44px] rounded-t-lg ${
                            isCurrent ? "bg-plum" : "bg-primary/80"
                          }`}
                          style={{
                            height: `${pt.revenueCOP === 0 ? 4 : pct}%`,
                          }}
                        />
                      </div>
                      <span className="font-display text-[11px] font-bold text-foreground">
                        {pt.month.slice(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Número superior = órdenes por mes. Mes seleccionado resaltado en
                ciruela.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 panel-shadow">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <TrendingUp className="h-5 w-5 text-plum" aria-hidden="true" />
                Métodos de pago
              </h2>
              {data.byPaymentMethod.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  Aún no hay ventas registradas.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {data.byPaymentMethod.map((pm) => (
                    <li
                      key={pm.method}
                      className="flex items-center justify-between rounded-xl bg-secondary/45 p-3 text-sm"
                    >
                      <div>
                        <p className="font-bold capitalize">{pm.method}</p>
                        <p className="text-xs text-muted-foreground">
                          {pm.count} transacciones
                        </p>
                      </div>
                      <span className="font-display font-bold text-plum">
                        {formatCOP(pm.totalCOP)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Productos más vendidos: Mes vs Desde siempre */}
          <section className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-6 panel-shadow">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Flame className="h-5 w-5 text-plum" aria-hidden="true" />
                Más vendidos este mes ({data.selectedMonth})
              </h2>
              {data.topProductsMonth.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  Sin ventas registradas en {data.selectedMonth}.
                </p>
              ) : (
                <ul className="mt-4 space-y-3.5">
                  {data.topProductsMonth.map((prod, idx) => (
                    <li key={prod.key} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-bold">
                          #{idx + 1} {prod.name}
                        </span>
                        <span className="font-display text-xs font-bold text-plum">
                          {prod.unitsSold} u. · {formatCOP(prod.revenueCOP)}
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="animate-bar-x h-full rounded-full bg-plum"
                          style={{
                            width: `${(prod.unitsSold / maxMonthProdUnits) * 100}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 panel-shadow">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Award className="h-5 w-5 text-plum" aria-hidden="true" />
                Más vendidos desde siempre
              </h2>
              {data.topProductsAllTime.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  Todavía no hay historial de ventas.
                </p>
              ) : (
                <ul className="mt-4 space-y-3.5">
                  {data.topProductsAllTime.map((prod, idx) => (
                    <li key={prod.key} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-bold">
                          #{idx + 1} {prod.name}
                        </span>
                        <span className="font-display text-xs font-bold text-primary">
                          {prod.unitsSold} u. · {formatCOP(prod.revenueCOP)}
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="animate-bar-x h-full rounded-full bg-primary"
                          style={{
                            width: `${(prod.unitsSold / maxAllTimeProdUnits) * 100}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Cliente que más compra */}
          <section className="rounded-2xl border border-border bg-card p-6 panel-shadow">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <Crown className="h-5 w-5 text-plum" aria-hidden="true" />
              Cliente que más compra
            </h2>

            {!topCustomer ? (
              <p className="mt-4 text-sm text-muted-foreground">
                Aún no hay compras asociadas a clientes.
              </p>
            ) : (
              <div className="mt-4 space-y-5">
                <div className="hero-surface flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 text-primary-foreground">
                  <div>
                    <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-accent">
                      CLIENTE #1 HISTÓRICO · {topCustomer.memberCode}
                    </p>
                    <p className="mt-1 text-2xl font-bold">{topCustomer.name}</p>
                    <p className="text-xs text-primary-foreground/75">
                      {topCustomer.email} · {topCustomer.points} puntos actuales
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-3xl font-bold text-accent">
                      {formatCOP(topCustomer.totalSpentCOP)}
                    </p>
                    <p className="text-xs text-primary-foreground/80">
                      {topCustomer.ordersCount} compras · Promedio{" "}
                      {formatCOP(topCustomer.avgTicketCOP)}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="py-2.5 pr-4">#</th>
                        <th className="py-2.5 pr-4">Cliente</th>
                        <th className="py-2.5 pr-4">Compras</th>
                        <th className="py-2.5 pr-4">Este mes</th>
                        <th className="py-2.5 pr-4">Ticket prom.</th>
                        <th className="py-2.5 text-right">Total histórico</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {data.topCustomers.map((c, idx) => (
                        <tr key={c.userId}>
                          <td className="py-3 pr-4 font-display font-bold">
                            {idx + 1}
                          </td>
                          <td className="py-3 pr-4">
                            <p className="font-bold">{c.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {c.memberCode} · {c.points} pts
                            </p>
                          </td>
                          <td className="py-3 pr-4">{c.ordersCount}</td>
                          <td className="py-3 pr-4">
                            {formatCOP(c.monthSpentCOP)}
                          </td>
                          <td className="py-3 pr-4">
                            {formatCOP(c.avgTicketCOP)}
                          </td>
                          <td className="py-3 text-right font-display font-bold text-plum">
                            {formatCOP(c.totalSpentCOP)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* Mejores compras + Lo que más encargan */}
          <section className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
            <div className="rounded-2xl border border-border bg-card p-6 panel-shadow">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <ShoppingBag className="h-5 w-5 text-plum" aria-hidden="true" />
                Mejores compras (Top órdenes)
              </h2>
              {data.bestOrders.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  No hay compras registradas aún.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {data.bestOrders.map((ord) => (
                    <li
                      key={ord.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary/35 p-3.5 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="section-kicker">
                          {ord.orderNumber} · {ord.channel.toUpperCase()}
                        </p>
                        <p className="font-bold">{ord.customerName}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {ord.itemsSummary}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-lg font-bold text-plum">
                          {formatCOP(ord.total)}
                        </p>
                        <p className="text-[11px] capitalize text-muted-foreground">
                          {ord.paymentMethod}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 panel-shadow">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Printer className="h-5 w-5 text-plum" aria-hidden="true" />
                Lo que más encargan y reservan
              </h2>

              <div className="mt-4 space-y-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Impresión 3D por material
                  </p>
                  {data.mostRequestedServices.printByMaterial.length === 0 ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Sin encargos 3D aún.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {data.mostRequestedServices.printByMaterial.map((m) => (
                        <li
                          key={m.label}
                          className="flex justify-between rounded-lg bg-secondary/45 px-3 py-2 text-sm"
                        >
                          <span className="font-semibold">{m.label}</span>
                          <span className="font-display font-bold text-plum">
                            {m.count}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Mesas reservadas por juego
                  </p>
                  {data.mostRequestedServices.reservationByGame.length === 0 ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Sin reservas de mesas aún.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {data.mostRequestedServices.reservationByGame.map((g) => (
                        <li
                          key={g.label}
                          className="flex justify-between rounded-lg bg-secondary/45 px-3 py-2 text-sm"
                        >
                          <span className="font-semibold">{g.label}</span>
                          <span className="font-display font-bold text-plum">
                            {g.count}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}
    </WorkspaceShell>
  );
}
