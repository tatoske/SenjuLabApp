import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import type { ChangeRecordItem, ChangeStatus } from "@/data/admin";
import { useSuperAdminChangesQuery } from "@/hooks/useSenjuQueries";
import { apiFetch } from "@/lib/api";

const ENTITY_LABELS: Record<string, string> = {
  Product: "Producto",
  CatalogCategory: "Categoría",
  User: "Usuario",
  StaffProfile: "Trabajador",
  PromoCode: "Código Promo",
  Event: "Evento",
  PettyCashEntry: "Caja Menor",
};

const STATUS_META: Record<
  ChangeStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: "Pendiente de revisión",
    className:
      "bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300",
  },
  RESTORED: {
    label: "Restaurado / Revertido",
    className:
      "bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300",
  },
  PURGED: {
    label: "Eliminado permanente",
    className: "bg-destructive/15 text-destructive border-destructive/30",
  },
  CONFIRMED: {
    label: "Cambio confirmado",
    className: "bg-secondary text-muted-foreground border-border",
  },
};

function formatValue(val: unknown): string {
  if (val === null || val === undefined || val === "") return "—";
  if (typeof val === "boolean") return val ? "Sí" : "No";
  if (typeof val === "object") return JSON.stringify(val);
  return String(val);
}

function SnapshotBox({
  title,
  data,
  tone,
}: {
  title: string;
  data?: Record<string, unknown> | null;
  tone: "before" | "after";
}) {
  if (!data) return null;
  const entries = Object.entries(data).filter(
    ([k]) => !["id", "createdAt", "updatedAt"].includes(k),
  );
  if (entries.length === 0) return null;

  return (
    <div
      className={`rounded-xl border p-3 text-xs ${
        tone === "before"
          ? "border-border bg-secondary/35"
          : "border-plum/30 bg-plum/5"
      }`}
    >
      <p className="mb-2 font-bold uppercase tracking-wider text-muted-foreground">
        {title}
      </p>
      <dl className="grid gap-1.5 sm:grid-cols-2">
        {entries.map(([key, value]) => (
          <div key={key} className="min-w-0">
            <dt className="font-semibold text-muted-foreground">{key}</dt>
            <dd className="truncate font-medium text-foreground">
              {formatValue(value)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function CambiosSuperAdminPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isSuperAdmin = user?.role === "superadmin";

  const [statusFilter, setStatusFilter] = useState("all");
  const [entityFilter, setEntityFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");

  useEffect(() => {
    document.title = "Control de Cambios | Super Admin Senju Lab";
  }, []);

  const { data, isLoading } = useSuperAdminChangesQuery(
    {
      status: statusFilter !== "all" ? statusFilter : undefined,
      entityType: entityFilter !== "all" ? entityFilter : undefined,
      action: actionFilter !== "all" ? actionFilter : undefined,
    },
    isSuperAdmin,
  );

  const changes = data?.changes ?? [];
  const pendingCount = data?.pendingCount ?? 0;

  const invalidateEverything = async () => {
    await queryClient.invalidateQueries();
  };

  const restoreMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/superadmin/changes/${id}/restore`, { method: "POST" }),
    onSuccess: async () => {
      await invalidateEverything();
      toast.success("Registro restaurado / cambio revertido.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "No se pudo restaurar.");
    },
  });

  const purgeMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/superadmin/changes/${id}/purge`, { method: "POST" }),
    onSuccess: async () => {
      await invalidateEverything();
      toast.success("Resolución definitiva aplicada.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "No se pudo confirmar.");
    },
  });

  return (
    <WorkspaceShell area="superadmin">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="section-kicker flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            SOLO SUPER ADMIN · AUDITORÍA Y PAPELERA
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Control de Cambios y Eliminaciones
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Los registros eliminados se ocultan para clientes, trabajadores y
            administradores. Aquí ves quién modificó o eliminó cada elemento,
            con fecha y hora exacta, para restaurarlo o eliminarlo
            definitivamente.
          </p>
        </div>

        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-3 text-right">
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            Pendientes por revisar
          </p>
          <p className="mt-0.5 font-display text-3xl font-bold text-foreground">
            {pendingCount}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-3 rounded-xl bg-secondary/40 p-4 sm:grid-cols-3">
        <select
          aria-label="Filtrar por estado"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="all">Todos los estados</option>
          <option value="PENDING">Pendientes de revisión</option>
          <option value="RESTORED">Restaurados / Revertidos</option>
          <option value="PURGED">Eliminados permanentemente</option>
          <option value="CONFIRMED">Cambios confirmados</option>
        </select>

        <select
          aria-label="Filtrar por módulo"
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="all">Todos los módulos</option>
          <option value="Product">Productos</option>
          <option value="CatalogCategory">Categorías</option>
          <option value="User">Usuarios</option>
          <option value="StaffProfile">Trabajadores</option>
          <option value="PromoCode">Códigos Promos</option>
          <option value="Event">Eventos</option>
          <option value="PettyCashEntry">Caja Menor</option>
        </select>

        <select
          aria-label="Filtrar por acción"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="h-10 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="all">Eliminaciones y cambios</option>
          <option value="DELETE">Solo eliminaciones ocultas</option>
          <option value="UPDATE">Solo modificaciones</option>
        </select>
      </div>

      <div className="mt-6 space-y-4">
        {isLoading ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Cargando historial de cambios...
          </div>
        ) : changes.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            No hay cambios registrados con los filtros actuales.
          </div>
        ) : (
          changes.map((item: ChangeRecordItem) => {
            const statusMeta = STATUS_META[item.status] ?? STATUS_META.PENDING;
            const isDelete = item.action === "DELETE";
            const isPending = item.status === "PENDING";

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-border bg-card p-5 panel-shadow"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold text-foreground">
                        {ENTITY_LABELS[item.entityType] ?? item.entityType}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          isDelete
                            ? "bg-destructive/15 text-destructive"
                            : "bg-plum/15 text-plum"
                        }`}
                      >
                        {isDelete ? "Eliminación oculta" : "Modificación"}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    <h2 className="mt-2 text-lg font-bold text-foreground">
                      {item.entityLabel}
                    </h2>

                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <UserCheck className="h-3.5 w-3.5 text-plum" />
                        Hecho por{" "}
                        <strong className="text-foreground">
                          {item.actorName}
                        </strong>{" "}
                        ({item.actorRole})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-plum" />
                        {new Date(item.createdAt).toLocaleString("es-CO", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                    </div>
                  </div>

                  {isPending && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={
                          restoreMutation.isPending || purgeMutation.isPending
                        }
                        onClick={() => restoreMutation.mutate(item.id)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        {isDelete ? "Restaurar registro" : "Revertir cambio"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={isDelete ? "destructive" : "outline"}
                        disabled={
                          restoreMutation.isPending || purgeMutation.isPending
                        }
                        onClick={() => purgeMutation.mutate(item.id)}
                      >
                        {isDelete ? (
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        )}
                        {isDelete
                          ? "Eliminar permanentemente"
                          : "Confirmar cambio"}
                      </Button>
                    </div>
                  )}
                </div>

                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <SnapshotBox
                    title="Estado anterior"
                    data={item.beforeData}
                    tone="before"
                  />
                  <SnapshotBox
                    title={isDelete ? "Estado actual" : "Nuevo estado"}
                    data={item.afterData}
                    tone="after"
                  />
                </div>

                {!isPending && item.resolvedAt && (
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <ShieldAlert className="h-3.5 w-3.5 text-plum" />
                    Resuelto por{" "}
                    <strong className="text-foreground">
                      {item.resolvedByName ?? "Super Admin"}
                    </strong>{" "}
                    el{" "}
                    {new Date(item.resolvedAt).toLocaleString("es-CO", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                )}
              </article>
            );
          })
        )}
      </div>
    </WorkspaceShell>
  );
}
