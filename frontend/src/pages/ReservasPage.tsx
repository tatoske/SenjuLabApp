import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, ExternalLink, Users } from "lucide-react";
import { toast } from "sonner";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import {
  useMyReservationsQuery,
  usePublicConfigQuery,
} from "@/hooks/useSenjuQueries";
import { apiFetch } from "@/lib/api";
import { buildWhatsAppUrl, DEFAULT_WHATSAPP_NUMBER } from "@/lib/whatsapp";

export function ReservasPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: reservations = [] } = useMyReservationsQuery(Boolean(user));
  const { data: cfg } = usePublicConfigQuery();
  const whatsappNumber = cfg?.whatsappNumber || DEFAULT_WHATSAPP_NUMBER;

  const [gameType, setGameType] = useState("DND");
  const [date, setDate] = useState("2026-12-20");
  const [timeSlot, setTimeSlot] = useState("15:00 - 19:00");
  const [players, setPlayers] = useState(4);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    document.title = "Reservar espacio | Senju Lab";
  }, []);

  const createMutation = useMutation({
    mutationFn: (sentViaWhatsApp: boolean) =>
      apiFetch("/api/reservations", {
        method: "POST",
        body: JSON.stringify({
          gameType,
          date,
          timeSlot,
          players,
          notes,
          sentViaWhatsApp,
        }),
      }),
    onSuccess: async (_, sentViaWhatsApp) => {
      await queryClient.invalidateQueries({ queryKey: ["reservations"] });
      if (sentViaWhatsApp) {
        const msg = `Hola Senju Lab, quiero reservar una mesa:\n- Actividad: ${gameType}\n- Fecha: ${date}\n- Franja: ${timeSlot}\n- Jugadores: ${players}\n- Cliente: ${user?.name ?? ""}${notes ? `\n- Notas: ${notes}` : ""}`;
        window.open(buildWhatsAppUrl(whatsappNumber, msg), "_blank", "noopener");
        toast.success("Reserva guardada y abierta en WhatsApp.");
      } else {
        toast.success("Reserva de mesa registrada en tu cuenta.");
      }
      setNotes("");
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "No se pudo guardar la reserva.",
      );
    },
  });

  return (
    <WorkspaceShell area="cliente">
      <p className="section-kicker">ESPACIO SENJU</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Reservar el espacio
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Aparta tu mesa para DND, Warhammer 40K o una tarde de pintura y envíala
        directo al WhatsApp del laboratorio.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate(true);
          }}
          className="space-y-4 rounded-2xl border border-border bg-card p-6 panel-shadow"
        >
          <div>
            <label className="mb-1.5 block text-sm font-semibold">
              Actividad
            </label>
            <select
              value={gameType}
              onChange={(e) => setGameType(e.target.value)}
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="DND">DND</option>
              <option value="Warhammer 40K">Warhammer 40K</option>
              <option value="Pintura / Taller">Pintura / Taller</option>
              <option value="Café y juegos">Café y juegos</option>
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold">Fecha</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold">
                Franja horaria
              </label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="11:00 - 14:00">11:00 - 14:00</option>
                <option value="15:00 - 19:00">15:00 - 19:00</option>
                <option value="19:00 - 22:00">19:00 - 22:00</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold">
              Jugadores
            </label>
            <input
              type="number"
              min={1}
              max={16}
              value={players}
              onChange={(e) => setPlayers(Number(e.target.value) || 1)}
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold">
              Notas de mesa o escenografía
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej: necesitamos tapete de 44x60 o tablero cuadriculado"
              className="w-full rounded-md border border-input bg-background p-3 text-sm"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="submit"
              size="lg"
              disabled={createMutation.isPending}
              className="flex-1"
            >
              Reservar al WhatsApp
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={createMutation.isPending}
              onClick={() => createMutation.mutate(false)}
            >
              Solo guardar
            </Button>
          </div>
        </form>

        <section className="rounded-2xl border border-border bg-card p-6">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <CalendarDays className="h-5 w-5 text-plum" aria-hidden="true" />
            Tus reservas
          </h2>
          {reservations.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Aún no tienes reservas registradas.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {reservations.map((res) => (
                <li
                  key={res.id}
                  className="rounded-xl border border-border bg-secondary/40 p-4 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="section-kicker">{res.gameType}</p>
                    {res.sentViaWhatsApp && (
                      <span className="rounded-full bg-plum px-2 py-0.5 text-[10px] font-bold text-plum-foreground">
                        WhatsApp
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-bold text-foreground">
                    {res.date} · {res.timeSlot}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    {res.players} jugadores
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </WorkspaceShell>
  );
}
