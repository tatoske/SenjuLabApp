import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, CalendarDays, Check, Clock, MapPin, Users } from "lucide-react";
import { toast } from "sonner";
import { ActivityCalendar } from "@/components/events/ActivityCalendar";
import { Button, buttonVariants } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { useEventsQuery } from "@/hooks/useSenjuQueries";
import { apiFetch } from "@/lib/api";
import { formatLongDate } from "@/lib/utils";

export function EventosPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: events = [] } = useEventsQuery();

  useEffect(() => {
    document.title = "Eventos y partidas | Senju Lab";
  }, []);

  const reminderMutation = useMutation({
    mutationFn: (eventId: string) =>
      apiFetch<{ active: boolean }>(`/api/events/${eventId}/reminder`, {
        method: "POST",
      }),
    onSuccess: async (res, eventId) => {
      await queryClient.invalidateQueries({ queryKey: ["events"] });
      const ev = events.find((e) => e.id === eventId);
      toast.success(
        res.active
          ? `Recordatorio activado para ${ev?.title ?? "el evento"}.`
          : `Recordatorio desactivado para ${ev?.title ?? "el evento"}.`,
      );
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "No se pudo actualizar.",
      );
    },
  });

  return (
    <>
      <section className="hero-surface relative overflow-hidden text-primary-foreground">
        <div
          className="grid-ink absolute inset-0 opacity-40"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-7xl px-5 py-14 lg:px-8">
          <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-accent">
            LA MESA ESTÁ SERVIDA
          </p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
            Próximos eventos
          </h1>
          <p className="mt-3 max-w-xl text-base text-primary-foreground/75">
            Activa un recordatorio en tu cuenta y llega con tus dados listos.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-8 px-5 py-12 lg:px-8">
        <ActivityCalendar events={events} />

        {events.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-10 text-center panel-shadow">
            <CalendarDays
              className="mx-auto h-10 w-10 text-plum"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-semibold text-muted-foreground">
              No hay eventos próximos programados.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {events.map((event) => {
            const [, , day] = event.date.split("-");

            return (
              <article
                key={event.id}
                className="grid items-center gap-6 rounded-2xl border border-border bg-card p-6 panel-shadow md:grid-cols-[150px_1fr_auto]"
              >
                <div className="flex flex-col items-center justify-center rounded-xl bg-secondary p-4 text-center">
                  <CalendarDays
                    className="h-6 w-6 text-plum"
                    aria-hidden="true"
                  />
                  <span className="mt-2 font-display text-3xl font-bold text-foreground">
                    {day}
                  </span>
                  <span className="mt-1 text-xs font-semibold text-muted-foreground first-letter:uppercase">
                    {formatLongDate(event.date)}
                  </span>
                </div>

                <div>
                  <p className="section-kicker">{event.category}</p>
                  <h2 className="mt-1.5 text-2xl font-bold">{event.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {event.description}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-plum" aria-hidden="true" />
                      {event.startTime}–{event.endTime}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin
                        className="h-4 w-4 text-plum"
                        aria-hidden="true"
                      />
                      {event.location}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users
                        className="h-4 w-4 text-plum"
                        aria-hidden="true"
                      />
                      Cupo: {event.registeredCount ?? 0} / {event.capacity}
                    </span>
                  </div>
                </div>

                <div>
                  {user ? (
                    <Button
                      type="button"
                      disabled={reminderMutation.isPending}
                      variant={event.hasReminder ? "secondary" : "default"}
                      onClick={() => reminderMutation.mutate(event.id)}
                    >
                      {event.hasReminder ? (
                        <>
                          <Check className="h-4 w-4" aria-hidden="true" />
                          Recordatorio activo
                        </>
                      ) : (
                        <>
                          <Bell className="h-4 w-4" aria-hidden="true" />
                          Recordarme
                        </>
                      )}
                    </Button>
                  ) : (
                    <Link
                      to={`/auth?redirect=${encodeURIComponent("/eventos")}`}
                      className={buttonVariants({ variant: "default" })}
                    >
                      <Bell className="h-4 w-4" aria-hidden="true" />
                      Entrar para recordar
                    </Link>
                  )}
                </div>
              </article>
            );
            })}
          </div>
        )}
      </div>
    </>
  );
}
