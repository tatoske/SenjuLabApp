import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  Clock,
  DollarSign,
  KeyRound,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import type { ShiftType, StaffMember } from "@/data/admin";
import { useAdminStaffQuery } from "@/hooks/useSenjuQueries";
import { apiFetch } from "@/lib/api";
import { formatCOP } from "@/lib/utils";

export function TrabajadoresPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isStaff =
    user?.role === "admin" ||
    user?.role === "trabajador" ||
    user?.role === "superadmin";
  const { data: staff = [] } = useAdminStaffQuery(isStaff);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [shift, setShift] = useState<ShiftType | string>("Mañana");
  const [workDays, setWorkDays] = useState("Lun - Sáb");
  const [salaryCOP, setSalaryCOP] = useState(1800000);
  const [commissionPercent, setCommissionPercent] = useState(5);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [pinCode, setPinCode] = useState("");

  useEffect(() => {
    document.title = "Trabajadores | Empresa Senju Lab";
  }, []);

  const resetForm = () => {
    setEditingId(undefined);
    setName("");
    setRoleTitle("");
    setShift("Mañana");
    setWorkDays("Lun - Sáb");
    setSalaryCOP(1800000);
    setCommissionPercent(5);
    setPhone("");
    setEmail("");
    setPinCode("");
  };

  const editMember = (m: StaffMember) => {
    setEditingId(m.id);
    setName(m.name);
    setRoleTitle(m.roleTitle);
    setShift(m.shift);
    setWorkDays(m.workDays);
    setSalaryCOP(m.salaryCOP);
    setCommissionPercent(m.commissionPercent);
    setPhone(m.phone ?? "");
    setEmail(m.email);
    setPinCode("");
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: name.trim(),
        roleTitle: roleTitle.trim() || "Equipo Senju",
        shift,
        workDays,
        salaryCOP: Number(salaryCOP) || 0,
        commissionPercent: Number(commissionPercent) || 0,
        phone,
        email: email.trim(),
        pinCode: pinCode.trim() || undefined,
      };
      return editingId
        ? apiFetch(`/api/staff/${editingId}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          })
        : apiFetch("/api/staff", {
            method: "POST",
            body: JSON.stringify(payload),
          });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "staff"] });
      toast.success(
        editingId
          ? `Trabajador "${name}" actualizado.`
          : `Trabajador "${name}" registrado.`,
      );
      resetForm();
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Error al guardar.");
    },
  });

  const toggleAuthMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/staff/${id}/auth`, { method: "PATCH" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "staff"] });
      await queryClient.invalidateQueries({ queryKey: ["superadmin", "changes"] });
      toast.success("Estado de autenticación actualizado.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Solo Admin.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/staff/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "staff"] });
      await queryClient.invalidateQueries({ queryKey: ["superadmin", "changes"] });
      toast.success("Trabajador ocultado del listado.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "No se pudo eliminar.");
    },
  });

  return (
    <WorkspaceShell area="empresa">
      <p className="section-kicker">VISTA EMPRESA</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Trabajadores
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Control de turno, compensación ($), perfil operativo y autenticación
        con PIN cifrado (bcrypt).
      </p>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {staff.map((member) => (
            <article
              key={member.id}
              className="rounded-2xl border border-border bg-card p-5 panel-shadow"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-3">
                <div>
                  <p className="section-kicker">{member.roleTitle}</p>
                  <h2 className="mt-1 text-xl font-bold">{member.name}</h2>
                  <p className="text-xs text-muted-foreground">
                    {member.email} · Tel: {member.phone || "N/A"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={member.authEnabled ? "secondary" : "outline"}
                    onClick={() => toggleAuthMutation.mutate(member.id)}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {member.authEnabled ? "Autenti. activa" : "Sin acceso"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => editMember(member)}
                  >
                    Editar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label={`Eliminar a ${member.name}`}
                    disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(member.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                    Eliminar
                  </Button>
                </div>
              </div>

              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                <div className="rounded-lg bg-secondary/45 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-plum" />
                    Turno
                  </p>
                  <p className="mt-1 font-semibold">
                    {member.shift} ({member.workDays})
                  </p>
                </div>

                <div className="rounded-lg bg-secondary/45 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                    <DollarSign className="h-3.5 w-3.5 text-plum" />
                    Compensación ($)
                  </p>
                  <p className="mt-1 font-display font-bold">
                    {formatCOP(member.salaryCOP)} + {member.commissionPercent}%
                  </p>
                </div>

                <div className="rounded-lg bg-secondary/45 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                    <KeyRound className="h-3.5 w-3.5 text-plum" />
                    Autenticación
                  </p>
                  <p className="mt-1 font-semibold">
                    PIN cifrado ·{" "}
                    {member.authEnabled ? "Habilitada" : "Bloqueada"}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            saveMutation.mutate();
          }}
          className="space-y-3.5 self-start rounded-2xl border border-border bg-card p-5 panel-shadow"
        >
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Briefcase className="h-4 w-4 text-plum" aria-hidden="true" />
            {editingId ? "Editar trabajador" : "Nuevo trabajador"}
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Nombre completo
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Perfil / Cargo
            </label>
            <input
              type="text"
              required
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="Ej: Barista, Impresión 3D"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Turno
              </label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              >
                <option value="Mañana">Mañana</option>
                <option value="Tarde">Tarde</option>
                <option value="Noche">Noche</option>
                <option value="Fin de semana">Fin de semana</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Días
              </label>
              <input
                type="text"
                value={workDays}
                onChange={(e) => setWorkDays(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Salario base ($)
              </label>
              <input
                type="number"
                min={0}
                value={salaryCOP}
                onChange={(e) => setSalaryCOP(Number(e.target.value) || 0)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Comisión (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={commissionPercent}
                onChange={(e) =>
                  setCommissionPercent(Number(e.target.value) || 0)
                }
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Teléfono
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Nuevo PIN (4-8 dígitos)
              </label>
              <input
                type="password"
                maxLength={8}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder={editingId ? "Opcional" : "1234"}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Correo de autenticación
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="equipo@senjulab.co"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <Button
              type="submit"
              disabled={saveMutation.isPending}
              className="flex-1"
            >
              {editingId ? "Actualizar" : "Guardar trabajador"}
            </Button>
            {editingId && (
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancelar
              </Button>
            )}
          </div>
        </form>
      </div>
    </WorkspaceShell>
  );
}
