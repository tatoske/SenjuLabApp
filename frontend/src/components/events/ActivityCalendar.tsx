import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { LabEvent } from "@/data/events";
import { cn, formatShortMonthYear } from "@/lib/utils";

interface ActivityCalendarProps {
  events: LabEvent[];
}

const WEEK_DAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

export function ActivityCalendar({ events }: ActivityCalendarProps) {
  const initialDate = useMemo(() => {
    if (events.length > 0) {
      const [y, m] = events[0].date.split("-").map(Number);
      return { year: y, month: m - 1 };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }, [events]);

  const [view, setView] = useState(initialDate);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, LabEvent[]>();
    for (const ev of events) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [events]);

  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(view.year, view.month, 1);
    const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
    // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const startOffset = (firstOfMonth.getDay() + 6) % 7;

    const cells: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(view.month + 1).padStart(2, "0");
      const dd = String(d).padStart(2, "0");
      cells.push({
        iso: `${view.year}-${mm}-${dd}`,
        day: d,
      });
    }
    return cells;
  }, [view]);

  const goMonth = (delta: number) => {
    setView((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const selectedEvents = selectedDate ? eventsByDate.get(selectedDate) ?? [] : [];

  return (
    <section className="border-y border-border py-6">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold capitalize sm:text-2xl">
          {formatShortMonthYear(view.year, view.month)}
        </h2>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Mes anterior"
            onClick={() => goMonth(-1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Mes siguiente"
            onClick={() => goMonth(1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-border pb-2 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground">
        {WEEK_DAYS.map((day) => (
          <div key={day}>{day}</div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {calendarDays.map((cell, index) => {
          if (!cell) {
            return (
              <div
                key={`empty-${index}`}
                className="h-16 border border-border/50 bg-muted/25 sm:h-20"
              />
            );
          }

          const dayEvents = eventsByDate.get(cell.iso) ?? [];
          const hasEvents = dayEvents.length > 0;
          const isSelected = selectedDate === cell.iso;

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() =>
                setSelectedDate((prev) => (prev === cell.iso ? null : cell.iso))
              }
              aria-label={`${cell.iso}, ${dayEvents.length} actividades`}
              className={cn(
                "flex h-16 flex-col items-start justify-between border border-border p-2 text-left transition-colors sm:h-20",
                hasEvents
                  ? "bg-card hover:bg-secondary/50 cursor-pointer"
                  : "bg-background/60 hover:bg-secondary/20 cursor-pointer",
                isSelected && "ring-2 ring-inset ring-plum bg-secondary/45",
              )}
            >
              <span className="text-xs font-semibold text-foreground sm:text-sm">
                {cell.day}
              </span>
              {hasEvents && (
                <span className="text-xs font-semibold text-plum">
                  {dayEvents.length}
                  <span className="hidden sm:inline"> activ.</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {selectedDate && (
        <div className="mt-5 space-y-2.5">
          <h3 className="text-base font-bold">{selectedDate}</h3>
          {selectedEvents.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay actividades programadas para esta fecha.
            </p>
          ) : (
            <div className="space-y-2">
              {selectedEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-plum bg-secondary/40 p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display font-bold text-plum">
                      {ev.startTime}
                    </span>
                    <span className="font-semibold text-foreground">
                      {ev.title}
                    </span>
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {ev.category}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
