import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import type { UserRole } from "@/data/admin";
import {
  useAdminUsersQuery,
  usePublicConfigQuery,
} from "@/hooks/useSenjuQueries";
import { apiFetch } from "@/lib/api";

export function UsuariosRolesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isStaff =
    user?.role === "admin" ||
    user?.role === "trabajador" ||
    user?.role === "superadmin";
  const isSuperAdmin = user?.role === "superadmin";
  const { data: users = [] } = useAdminUsersQuery(isStaff);
  const { data: cfg } = usePublicConfigQuery();
  const [phoneInput, setPhoneInput] = useState(
    cfg?.whatsappNumber ?? "573001234567",
  );

  useEffect(() => {
    document.title = "Usuarios y Roles | Empresa Senju Lab";
  }, []);

  useEffect(() => {
    if (cfg?.whatsappNumber) setPhoneInput(cfg.whatsappNumber);
  }, [cfg?.whatsappNumber]);

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) =>
      apiFetch(`/api/users/${id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      toast.success("Rol actualizado.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Solo Admin.");
    },
  });

  const statusMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/users/${id}/status`, { method: "PATCH" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      await queryClient.invalidateQueries({ queryKey: ["superadmin", "changes"] });
      toast.success("Estado de usuario actualizado.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Solo Admin.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/users/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      await queryClient.invalidateQueries({ queryKey: ["superadmin", "changes"] });
      toast.success("Usuario ocultado del sistema.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "No se pudo eliminar.");
    },
  });

  const whatsappMutation = useMutation({
    mutationFn: () =>
      apiFetch("/api/config/whatsapp", {
        method: "PUT",
        body: JSON.stringify({ whatsappNumber: phoneInput }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["config", "public"] });
      toast.success("Número de WhatsApp actualizado.");
    },
  });

  return (
    <WorkspaceShell area="empresa">
      <p className="section-kicker">VISTA EMPRESA</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Usuarios y Roles
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Asigna permisos entre Cliente, Trabajador y Administrador, y configura el
        WhatsApp oficial de reservas.
      </p>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-card panel-shadow">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-secondary/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-4">Usuario</th>
              <th className="p-4">Tarjeta QR</th>
              <th className="p-4">Puntos</th>
              <th className="p-4">Rol</th>
              <th className="p-4">Estado</th>
              <th className="p-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-secondary/20">
                <td className="p-4">
                  <p className="font-bold text-foreground">{u.name}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </td>
                <td className="p-4 font-display text-xs font-bold">
                  {u.memberCode}
                </td>
                <td className="p-4 font-display font-bold">{u.points}</td>
                <td className="p-4">
                  <select
                    aria-label={`Rol de ${u.name}`}
                    value={u.role}
                    disabled={!isSuperAdmin && u.role === "superadmin"}
                    onChange={(e) =>
                      roleMutation.mutate({
                        id: u.id,
                        role: e.target.value as UserRole,
                      })
                    }
                    className="h-9 rounded-md border border-input bg-background px-2.5 text-xs font-semibold disabled:opacity-60"
                  >
                    <option value="cliente">Cliente</option>
                    <option value="trabajador">Trabajador</option>
                    <option value="admin">Admin / Empresa</option>
                    {(isSuperAdmin || u.role === "superadmin") && (
                      <option value="superadmin">Super Admin</option>
                    )}
                  </select>
                </td>
                <td className="p-4">
                  <Button
                    type="button"
                    size="sm"
                    variant={u.status === "activo" ? "secondary" : "destructive"}
                    disabled={u.id === user?.id}
                    onClick={() => statusMutation.mutate(u.id)}
                  >
                    {u.status === "activo" ? "Activo" : "Suspendido"}
                  </Button>
                </td>
                <td className="p-4 text-right">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label={`Eliminar a ${u.name}`}
                    disabled={
                      u.id === user?.id ||
                      u.role === "superadmin" ||
                      deleteMutation.isPending
                    }
                    onClick={() => deleteMutation.mutate(u.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                    Eliminar
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="mt-6 max-w-lg rounded-2xl border border-border bg-card p-5 panel-shadow">
        <h2 className="text-lg font-bold">
          WhatsApp oficial para reservas y chat
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Incluye el indicativo de país sin signos (ej. 573001234567).
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            whatsappMutation.mutate();
          }}
          className="mt-4 flex gap-2"
        >
          <input
            type="text"
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            className="h-10 flex-1 rounded-md border border-input bg-background px-3 text-sm"
          />
          <Button type="submit" disabled={whatsappMutation.isPending}>
            Guardar
          </Button>
        </form>
      </section>
    </WorkspaceShell>
  );
}
