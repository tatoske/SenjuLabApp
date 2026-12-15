import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import type { PettyCashEntry } from "@/data/admin";
import { usePettyCashQuery } from "@/hooks/useSenjuQueries";
import { apiFetch } from "@/lib/api";
import { formatCOP } from "@/lib/utils";

export function CajaMenorPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isStaff =
    user?.role === "admin" ||
    user?.role === "trabajador" ||
    user?.role === "superadmin";
  const { data } = usePettyCashQuery(isStaff);

  const entries = data?.entries ?? [];
  const summary = data?.summary ?? { ingresos: 0, egresos: 0, balance: 0 };

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [type, setType] = useState<"ingreso" | "egreso">("egreso");
  const [concept, setConcept] = useState("");
  const [category, setCategory] = useState("Insumos café");
  const [amount, setAmount] = useState(25000);

  useEffect(() => {
    document.title = "Caja Menor | Empresa Senju Lab";
  }, []);

  const resetForm = () => {
    setEditingId(undefined);
    setType("egreso");
    setConcept("");
    setCategory("Insumos café");
    setAmount(25000);
  };

  const editEntry = (entry: PettyCashEntry) => {
    setEditingId(entry.id);
    setType(entry.type);
    setConcept(entry.concept);
    setCategory(entry.category);
    setAmount(entry.amount);
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        type,
        concept: concept.trim(),
        category,
        amount: Number(amount),
      };
      return editingId
        ? apiFetch(`/api/petty-cash/${editingId}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          })
        : apiFetch("/api/petty-cash", {
            method: "POST",
            body: JSON.stringify(payload),
          });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin", "petty-cash"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["superadmin", "changes"],
      });
      toast.success(
        editingId
          ? "Movimiento de caja actualizado."
          : "Movimiento de caja menor registrado.",
      );
      resetForm();
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Error al guardar.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/petty-cash/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin", "petty-cash"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["superadmin", "changes"],
      });
      toast.success("Movimiento ocultado de caja menor.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "No se pudo eliminar.");
    },
  });

  return (
    <WorkspaceShell area="empresa">
      <p className="section-kicker">VISTA EMPRESA</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Caja menor
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Control diario de ingresos y egresos menores del laboratorio (incluye
        ventas en efectivo del POS).
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="hero-surface rounded-2xl p-5 text-primary-foreground panel-shadow">
          <p className="text-xs font-semibold text-primary-foreground/75">
            Saldo disponible
          </p>
          <p className="mt-2 font-display text-3xl font-bold">
            {formatCOP(summary.balance)}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-xs font-semibold text-muted-foreground">
            Total ingresos
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-foreground">
            {formatCOP(summary.ingresos)}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-xs font-semibold text-muted-foreground">
            Total egresos
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-plum">
            {formatCOP(summary.egresos)}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="overflow-x-auto rounded-2xl border border-border bg-card panel-shadow">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-secondary/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="p-4">Concepto</th>
                <th className="p-4">Categoría</th>
                <th className="p-4">Responsable</th>
                <th className="p-4 text-right">Monto</th>
                <th className="p-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {entries.map((entry) => (
                <tr key={entry.id} className="hover:bg-secondary/20">
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      {entry.type === "ingreso" ? (
                        <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4 text-plum" />
                      )}
                      <div>
                        <p className="font-semibold">{entry.concept}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(entry.createdAt).toLocaleString("es-CO")}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-xs font-semibold text-muted-foreground">
                    {entry.category}
                  </td>
                  <td className="p-4 text-xs">{entry.responsible}</td>
                  <td
                    className={`p-4 text-right font-display font-bold ${
                      entry.type === "ingreso"
                        ? "text-foreground"
                        : "text-plum"
                    }`}
                  >
                    {entry.type === "ingreso" ? "+" : "-"}
                    {formatCOP(entry.amount)}
                  </td>
                  <td className="p-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label={`Editar movimiento ${entry.concept}`}
                        onClick={() => editEntry(entry)}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label={`Eliminar movimiento ${entry.concept}`}
                        disabled={deleteMutation.isPending}
                        onClick={() => deleteMutation.mutate(entry.id)}
                      >
                        <Trash2
                          className="h-3.5 w-3.5 text-destructive"
                          aria-hidden="true"
                        />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!concept.trim() || amount <= 0) return;
            saveMutation.mutate();
          }}
          className="space-y-3.5 self-start rounded-2xl border border-border bg-card p-5 panel-shadow"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Wallet className="h-4 w-4 text-plum" aria-hidden="true" />
              {editingId ? "Editar movimiento" : "Registrar movimiento"}
            </h2>
            {editingId && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={resetForm}
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Cancelar
              </Button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(["ingreso", "egreso"] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => setType(kind)}
                className={`cursor-pointer rounded-md border py-2 text-xs font-bold capitalize ${
                  type === kind
                    ? "border-plum bg-plum text-plum-foreground"
                    : "border-border bg-background"
                }`}
              >
                {kind}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Concepto
            </label>
            <input
              type="text"
              required
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              placeholder="Ej: Compra vasos desechables"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Categoría
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="Insumos café">Insumos café</option>
              <option value="Insumos 3D">Insumos 3D</option>
              <option value="Domicilios">Domicilios</option>
              <option value="Servicios">Servicios</option>
              <option value="Ventas mostrador">Ventas mostrador</option>
              <option value="Base caja">Base caja</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Monto (COP)
            </label>
            <input
              type="number"
              min={100}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value) || 0)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>

          <Button
            type="submit"
            disabled={saveMutation.isPending}
            className="w-full"
          >
            {editingId ? "Actualizar movimiento" : "Guardar movimiento"}
          </Button>
        </form>
      </div>
    </WorkspaceShell>
  );
}
