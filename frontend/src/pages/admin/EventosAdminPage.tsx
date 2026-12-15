import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarCog, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { useEventsQuery, type ApiEvent } from "@/hooks/useSenjuQueries";
import { apiFetch } from "@/lib/api";

export function EventosAdminPage() {
  const queryClient = useQueryClient();
  const { data: events = [] } = useEventsQuery();

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [category, setCategory] = useState("Comunidad");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("2026-12-26");
  const [startTime, setStartTime] = useState("16:00");
  const [endTime, setEndTime] = useState("19:00");
  const [location, setLocation] = useState("Senju Lab");
  const [capacity, setCapacity] = useState(12);

  useEffect(() => {
    document.title = "Eventos y Cupos | Empresa Senju Lab";
  }, []);

  const resetForm = () => {
    setEditingId(undefined);
    setCategory("Comunidad");
    setTitle("");
    setDescription("");
    setDate("2026-12-26");
    setStartTime("16:00");
    setEndTime("19:00");
    setLocation("Senju Lab");
    setCapacity(12);
  };

  const loadEdit = (ev: ApiEvent) => {
    setEditingId(ev.id);
    setCategory(ev.category);
    setTitle(ev.title);
    setDescription(ev.description);
    setDate(ev.date);
    setStartTime(ev.startTime);
    setEndTime(ev.endTime);
    setLocation(ev.location);
    setCapacity(ev.capacity);
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        category,
        title: title.trim(),
        description: description.trim(),
        date,
        startTime,
        endTime,
        location,
        capacity: Number(capacity) || 10,
      };
      return editingId
        ? apiFetch(`/api/events/${editingId}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          })
        : apiFetch("/api/events", {
            method: "POST",
            body: JSON.stringify(payload),
          });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["events"] });
      toast.success(editingId ? "Evento actualizado." : "Evento creado.");
      resetForm();
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Error al guardar.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/events/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["events"] });
      toast.success("Evento eliminado.");
    },
  });

  return (
    <WorkspaceShell area="empresa">
      <p className="section-kicker">VISTA EMPRESA</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Eventos y cupos
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Publica talleres o torneos en /eventos y revisa la lista de inscritos.
      </p>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {events.map((ev) => (
            <article
              key={ev.id}
              className="rounded-2xl border border-border bg-card p-5 panel-shadow"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-3">
                <div>
                  <p className="section-kicker">{ev.category}</p>
                  <h2 className="mt-1 text-xl font-bold">{ev.title}</h2>
                  <p className="text-xs text-muted-foreground">
                    {ev.date} · {ev.startTime}–{ev.endTime} · {ev.location}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => loadEdit(ev)}
                  >
                    Editar
                  </Button>
                  <button
                    type="button"
                    aria-label={`Eliminar ${ev.title}`}
                    onClick={() => deleteMutation.mutate(ev.id)}
                    className="cursor-pointer p-1.5 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="mt-3 text-sm text-muted-foreground">
                {ev.description}
              </p>

              <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-plum">
                <Users className="h-4 w-4" aria-hidden="true" />
                Inscritos: {ev.registeredCount ?? 0} / {ev.capacity}
                {ev.attendees && ev.attendees.length > 0 && (
                  <span className="text-muted-foreground">
                    ({ev.attendees.map((a) => a.name).join(", ")})
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-3.5 self-start rounded-2xl border border-border bg-card p-5 panel-shadow"
        >
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <CalendarCog className="h-4 w-4 text-plum" aria-hidden="true" />
            {editingId ? "Editar evento" : "Nuevo evento"}
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Categoría
            </label>
            <input
              type="text"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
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
              placeholder="Noche de One-Shots DND"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Fecha
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Cupo máximo
              </label>
              <input
                type="number"
                min={1}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value) || 10)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Hora inicio
              </label>
              <input
                type="text"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Hora fin
              </label>
              <input
                type="text"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Descripción
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-input bg-background p-2.5 text-sm"
            />
          </div>

          <div className="flex gap-2">
            <Button
              type="submit"
              disabled={saveMutation.isPending}
              className="flex-1"
            >
              {editingId ? "Guardar cambios" : "Publicar evento"}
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
