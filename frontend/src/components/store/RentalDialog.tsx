import { useState } from "react";
import { ExternalLink, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { Product } from "@/data/catalog";
import { cn } from "@/lib/utils";

interface RentalDialogProps {
  product: Product | null;
  onClose: () => void;
  onSubmit: (payload: {
    mode: "Alquilar" | "Reservar";
    start: string;
    end: string;
    qty: number;
    notes: string;
  }) => void;
}

export function RentalDialog({
  product,
  onClose,
  onSubmit,
}: RentalDialogProps) {
  const [rentalMode, setRentalMode] = useState<"Alquilar" | "Reservar">(
    "Reservar",
  );
  const [rentalStart, setRentalStart] = useState("2026-12-18");
  const [rentalEnd, setRentalEnd] = useState("2026-12-19");
  const [rentalQty, setRentalQty] = useState(1);
  const [rentalNotes, setRentalNotes] = useState("");

  if (!product) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rental-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 panel-shadow">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="section-kicker">{product.category}</p>
            <h2 id="rental-dialog-title" className="mt-1 text-2xl font-bold">
              {product.name}
            </h2>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Cerrar"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({
              mode: rentalMode,
              start: rentalStart,
              end: rentalEnd,
              qty: rentalQty,
              notes: rentalNotes,
            });
            setRentalNotes("");
          }}
          className="mt-5 space-y-4"
        >
          <div className="grid grid-cols-2 gap-2">
            {(["Reservar", "Alquilar"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setRentalMode(option)}
                className={cn(
                  "cursor-pointer rounded-md border px-3 py-2 text-sm font-semibold transition-colors",
                  rentalMode === option
                    ? "border-plum bg-plum text-plum-foreground"
                    : "border-border bg-background text-foreground hover:bg-secondary/50",
                )}
              >
                {option}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Fecha inicio
              </label>
              <input
                type="date"
                value={rentalStart}
                onChange={(e) => setRentalStart(e.target.value)}
                required
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                Fecha fin
              </label>
              <input
                type="date"
                value={rentalEnd}
                onChange={(e) => setRentalEnd(e.target.value)}
                required
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Cantidad
            </label>
            <input
              type="number"
              min={1}
              max={Math.max(1, product.stock)}
              value={rentalQty}
              onChange={(e) => setRentalQty(Number(e.target.value) || 1)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">
              Notas
            </label>
            <textarea
              rows={3}
              value={rentalNotes}
              onChange={(e) => setRentalNotes(e.target.value)}
              placeholder="Detalles de entrega o partida..."
              className="w-full rounded-md border border-input bg-background p-3 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit">
              Enviar por WhatsApp
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
