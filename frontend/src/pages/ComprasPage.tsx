import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { buttonVariants } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { useMyOrdersQuery } from "@/hooks/useSenjuQueries";
import { formatCOP } from "@/lib/utils";

export function ComprasPage() {
  const { user } = useAuth();
  const isStaff = Boolean(user && ["admin", "superadmin", "trabajador"].includes(user.role));
  const { data: myOrders = [], refetch } = useMyOrdersQuery(Boolean(user) && !isStaff);
  const [adminOrders, setAdminOrders] = useState<typeof myOrders>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("Todos");
  const [searchTerm, setSearchTerm] = useState<string>("");

  useEffect(() => {
    if (!isStaff) return;
    fetch("/api/orders/all", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d) => setAdminOrders(d.orders ?? []))
      .catch(() => setAdminOrders([]));
  }, [isStaff]);

  const orders = (isStaff ? adminOrders : myOrders).filter((o) => {
    const matchesStatus =
      statusFilter === "Todos" ||
      (statusFilter === "Pendiente"
        ? o.status.toLowerCase().includes("pendiente")
        : o.status === statusFilter);
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch = !q || o.orderNumber.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  async function refreshOrders() {
    if (isStaff) {
      const r = await fetch("/api/orders/all", { credentials: "include" });
      if (r.ok) {
        const d = await r.json();
        setAdminOrders(d.orders ?? []);
      }
    } else {
      await refetch();
    }
  }

  async function handleToggleVoid(orderId: string, isVoided: boolean) {
    setBusyId(orderId);
    try {
      const endpoint = isVoided ? "revert-void" : "void";
      const res = await fetch(`/api/orders/${orderId}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({}),
      });
      if (res.ok) await refreshOrders();
    } finally {
      setBusyId(null);
    }
  }

  useEffect(() => {
    document.title = "Mis compras | Senju Lab";
  }, []);

  return (
    <WorkspaceShell area="cliente">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="section-kicker">HISTORIAL</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Mis compras y reservas
          </h1>
        </div>
        <Link to="/tienda" className={buttonVariants({ variant: "outline" })}>
          Ir a la tienda
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {["Todos", "Pagado", "Pendiente", "Anulado"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={buttonVariants({
                variant: statusFilter === st ? "default" : "outline",
                size: "sm",
              })}
            >
              {st}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Buscar por # de orden..."
          className="h-9 rounded-lg border border-border bg-background px-3 text-sm"
        />
      </div>

      {orders.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-border bg-card p-10 text-center panel-shadow">
          <ShoppingBag
            className="mx-auto h-10 w-10 text-plum"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-semibold text-muted-foreground">
            Todavía no tienes compras ni reservas registradas.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((order) => (
            <article
              key={order.id}
              className="rounded-2xl border border-border bg-card p-5 panel-shadow"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3">
                <div>
                  <span className="section-kicker">
                    {order.channel === "pos" ? "POS MOSTRADOR" : order.orderType.toUpperCase()}
                  </span>
                  <h2 className="text-lg font-bold">{order.orderNumber}</h2>
                  <p className="text-xs text-muted-foreground">
                    {new Date(order.createdAt).toLocaleString("es-CO")}
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block rounded-full bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground">
                    {order.status}
                  </span>
                  <p className="mt-1 font-display text-xl font-bold">
                    {formatCOP(order.total)}
                  </p>
                </div>
              </div>

              <ul className="mt-3 space-y-1 text-sm">
                {order.items.map((line) => (
                  <li
                    key={line.id}
                    className="flex justify-between text-muted-foreground"
                  >
                    <span>
                      {line.quantity}x {line.name}
                    </span>
                    <span>{formatCOP(line.unitPrice * line.quantity)}</span>
                  </li>
                ))}
              </ul>

              {(order.promoCode || order.rewardApplied !== "NONE") && (
                <p className="mt-3 text-xs font-semibold text-plum">
                  {order.promoCode
                    ? `Código aplicado: ${order.promoCode}`
                    : `Premio canjeado: ${order.rewardApplied}`}{" "}
                  (-{formatCOP(order.discountAmount)})
                </p>
              )}

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  disabled={busyId === order.id}
                  onClick={() => handleToggleVoid(order.id, order.status === "Anulado")}
                  className={buttonVariants({
                    variant: order.status === "Anulado" ? "outline" : "destructive",
                    size: "sm",
                  })}
                >
                  {busyId === order.id
                    ? "Procesando..."
                    : order.status === "Anulado"
                      ? "Revertir anulación"
                      : "Anular compra"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </WorkspaceShell>
  );
}
