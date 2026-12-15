import { useEffect, useMemo, useState } from "react";
import { Activity, Search } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { useAuth } from "@/context/AuthContext";
import { useActivityLogsQuery } from "@/hooks/useSenjuQueries";

export function ActividadLogPage() {
  const { user } = useAuth();
  const isStaff =
    user?.role === "admin" ||
    user?.role === "trabajador" ||
    user?.role === "superadmin";
  const { data: activityLogs = [] } = useActivityLogsQuery(isStaff);

  const [roleFilter, setRoleFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    document.title = "Log usuario vs actividades | Empresa Senju Lab";
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activityLogs.filter((log) => {
      if (roleFilter !== "all" && log.userRole !== roleFilter) return false;
      if (typeFilter !== "all" && log.activityType !== typeFilter) return false;
      if (q && !`${log.userName} ${log.description}`.toLowerCase().includes(q))
        return false;
      return true;
    });
  }, [activityLogs, roleFilter, typeFilter, query]);

  return (
    <WorkspaceShell area="empresa">
      <p className="section-kicker">VISTA EMPRESA · AUDITORÍA</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Log usuario vs actividades
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Trazabilidad persistente en PostgreSQL de acciones realizadas por
        clientes, trabajadores y administradores.
      </p>

      <div className="mt-6 grid gap-3 rounded-xl bg-secondary/40 p-4 sm:grid-cols-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar usuario o acción..."
            className="h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm"
          />
        </div>

        <select
          aria-label="Filtrar por rol"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="all">Todos los roles</option>
          <option value="cliente">Cliente</option>
          <option value="trabajador">Trabajador</option>
          <option value="admin">Admin</option>
          {user?.role === "superadmin" && (
            <option value="superadmin">Super Admin</option>
          )}
        </select>

        <select
          aria-label="Filtrar por tipo de actividad"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="all">Todas las actividades</option>
          <option value="auth">Sesión / Acceso</option>
          <option value="compra">Compras / POS</option>
          <option value="reserva">Reservas / Eventos</option>
          <option value="promo">Promociones</option>
          <option value="inventario">Inventario</option>
          <option value="caja">Caja menor</option>
          <option value="rol">Roles / Equipo</option>
        </select>
      </div>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-card panel-shadow">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-secondary/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-4">Fecha / Hora</th>
              <th className="p-4">Usuario</th>
              <th className="p-4">Rol</th>
              <th className="p-4">Tipo</th>
              <th className="p-4">Actividad</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {filtered.map((entry) => (
              <tr key={entry.id} className="hover:bg-secondary/20">
                <td className="whitespace-nowrap p-4 text-xs text-muted-foreground">
                  {new Date(entry.createdAt).toLocaleString("es-CO")}
                </td>
                <td className="p-4 font-bold">{entry.userName}</td>
                <td className="p-4 capitalize">{entry.userRole}</td>
                <td className="p-4">
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold uppercase text-secondary-foreground">
                    <Activity className="h-3 w-3 text-plum" />
                    {entry.activityType}
                  </span>
                </td>
                <td className="p-4 text-muted-foreground">
                  {entry.description}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </WorkspaceShell>
  );
}
