import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Palette, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { useMyPaintsQuery } from "@/hooks/useSenjuQueries";
import { apiFetch } from "@/lib/api";

export function PinturasPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: paints = [] } = useMyPaintsQuery(Boolean(user));

  const [brand, setBrand] = useState("Citadel");
  const [name, setName] = useState("");
  const [finish, setFinish] = useState("Base");
  const [colorHex, setColorHex] = useState("#7a2d8d");
  const [status, setStatus] = useState("En mi mesa");

  useEffect(() => {
    document.title = "Mis pinturas | Senju Lab";
  }, []);

  const addMutation = useMutation({
    mutationFn: () =>
      apiFetch("/api/paints", {
        method: "POST",
        body: JSON.stringify({
          brand,
          name: name.trim(),
          finish,
          colorHex,
          status,
        }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["paints"] });
      toast.success(`Pintura ${name} agregada.`);
      setName("");
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/paints/${id}/toggle`, { method: "PATCH" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["paints"] }),
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/paints/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["paints"] }),
  });

  return (
    <WorkspaceShell area="cliente">
      <p className="section-kicker">ESTACIÓN DE PINTURA</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Mis pinturas
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Lleva el inventario de los frascos que ya tienes en tu mesa y los que
        quieres comprar.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[340px_1fr]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            addMutation.mutate();
          }}
          className="space-y-4 self-start rounded-2xl border border-border bg-card p-5 panel-shadow"
        >
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Plus className="h-4 w-4 text-plum" aria-hidden="true" />
            Agregar pintura
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Marca
            </label>
            <select
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="Citadel">Citadel</option>
              <option value="Vallejo">Vallejo</option>
              <option value="Army Painter">Army Painter</option>
              <option value="AK Interactive">AK Interactive</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Nombre del color
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Macragge Blue"
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Acabado
              </label>
              <select
                value={finish}
                onChange={(e) => setFinish(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="Base">Base</option>
                <option value="Layer">Layer</option>
                <option value="Shade">Shade</option>
                <option value="Contrast">Contrast</option>
                <option value="Metallic">Metallic</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Tono
              </label>
              <input
                type="color"
                value={colorHex}
                onChange={(e) => setColorHex(e.target.value)}
                className="h-10 w-full cursor-pointer rounded-md border border-input bg-background p-1"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Estado
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="En mi mesa">En mi mesa</option>
              <option value="Por comprar">Por comprar</option>
            </select>
          </div>

          <Button
            type="submit"
            disabled={addMutation.isPending}
            className="w-full"
          >
            Guardar pintura
          </Button>
        </form>

        <section className="grid gap-4 sm:grid-cols-2">
          {paints.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-10 text-center sm:col-span-2">
              <Palette className="mx-auto h-8 w-8 text-plum" />
              <p className="mt-2 text-sm text-muted-foreground">
                Aún no tienes pinturas registradas.
              </p>
            </div>
          ) : (
            paints.map((paint) => (
              <article
                key={paint.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 panel-shadow"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-10 w-10 shrink-0 rounded-full border border-border"
                    style={{ backgroundColor: paint.colorHex }}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="section-kicker">{paint.brand}</p>
                    <h3 className="font-bold">{paint.name}</h3>
                    <p className="text-xs text-muted-foreground">
                      {paint.finish}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <button
                    type="button"
                    onClick={() => toggleMutation.mutate(paint.id)}
                    className="cursor-pointer rounded-full bg-secondary px-2.5 py-1 text-[11px] font-bold text-secondary-foreground hover:bg-secondary/80"
                  >
                    {paint.status}
                  </button>
                  <button
                    type="button"
                    aria-label={`Eliminar ${paint.name}`}
                    onClick={() => removeMutation.mutate(paint.id)}
                    className="cursor-pointer text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      </div>
    </WorkspaceShell>
  );
}
