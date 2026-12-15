import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import type { PromoItem } from "@/data/catalog";
import { usePromosQuery } from "@/hooks/useSenjuQueries";
import { apiFetch } from "@/lib/api";

export function PromocionesAdminPage() {
  const queryClient = useQueryClient();
  const { data: promos = [] } = usePromosQuery();

  const [code, setCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState(15);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<PromoItem["category"]>("Todo");
  const [startDate, setStartDate] = useState("2026-12-14");
  const [validUntil, setValidUntil] = useState("2027-12-31");

  useEffect(() => {
    document.title = "Códigos promocionales vigentes | Empresa Senju Lab";
  }, []);

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch("/api/promos", {
        method: "POST",
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          discountPercent: Math.min(
            100,
            Math.max(1, Number(discountPercent) || 10),
          ),
          title: title.trim(),
          description:
            description.trim() ||
            "Descuento promocional vigente en Senju Lab.",
          category,
          startDate,
          validUntil,
        }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["promos"] });
      toast.success(`Código ${code.trim().toUpperCase()} creado.`);
      setCode("");
      setTitle("");
      setDescription("");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Error al crear.");
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/promos/${id}/toggle`, { method: "PATCH" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["promos"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/promos/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["promos"] });
      toast.success("Código eliminado.");
    },
  });

  return (
    <WorkspaceShell area="empresa">
      <p className="section-kicker">VISTA EMPRESA</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Códigos promocionales vigentes
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Administra los cupones activos que los clientes validan en el carrito y
        en /promos.
      </p>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {promos.map((promo) => (
            <article
              key={promo.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 panel-shadow"
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="rounded-md bg-secondary px-2.5 py-1 font-display text-sm font-bold tracking-wider text-foreground">
                    {promo.code}
                  </span>
                  <span className="font-display text-lg font-bold text-plum">
                    -{promo.discountPercent}%
                  </span>
                  <span className="text-xs font-semibold text-muted-foreground">
                    {promo.category}
                  </span>
                </div>
                <h2 className="mt-2 font-bold">{promo.title}</h2>
                <p className="text-xs text-muted-foreground">
                  Vigencia: {promo.startDate} al {promo.validUntil} · Usos:{" "}
                  {promo.usageCount}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={promo.active ? "secondary" : "outline"}
                  onClick={() => toggleMutation.mutate(promo.id)}
                >
                  {promo.active ? "Vigente" : "Pausado"}
                </Button>
                <button
                  type="button"
                  aria-label={`Eliminar ${promo.code}`}
                  onClick={() => deleteMutation.mutate(promo.id)}
                  className="cursor-pointer p-2 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!code.trim() || !title.trim()) return;
            createMutation.mutate();
          }}
          className="space-y-3.5 self-start rounded-2xl border border-border bg-card p-5 panel-shadow"
        >
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Tag className="h-4 w-4 text-plum" aria-hidden="true" />
            Crear código promocional
          </h2>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Código
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="DND20"
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Descuento (%)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={discountPercent}
                onChange={(e) =>
                  setDiscountPercent(Number(e.target.value) || 10)
                }
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Título
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="20% Noche de DND"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Aplica en
            </label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as PromoItem["category"])
              }
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="Todo">Todo</option>
              <option value="Tienda">Tienda</option>
              <option value="Cafetería">Cafetería</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Desde
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Hasta
              </label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Descripción
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-input bg-background p-2.5 text-sm"
            />
          </div>

          <Button
            type="submit"
            disabled={createMutation.isPending}
            className="w-full"
          >
            Publicar código
          </Button>
        </form>
      </div>
    </WorkspaceShell>
  );
}
