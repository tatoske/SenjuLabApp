import { useEffect } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatCOP } from "@/lib/utils";

const SPARKS = [
  { tx: "-56px", ty: "-42px", color: "bg-accent" },
  { tx: "58px", ty: "-38px", color: "bg-plum" },
  { tx: "-68px", ty: "12px", color: "bg-plum" },
  { tx: "68px", ty: "16px", color: "bg-accent" },
  { tx: "-28px", ty: "-66px", color: "bg-accent" },
  { tx: "32px", ty: "-64px", color: "bg-plum" },
  { tx: "-40px", ty: "48px", color: "bg-accent" },
  { tx: "42px", ty: "46px", color: "bg-plum" },
];

export function LoginSuccessOverlay({
  userName,
  role,
}: {
  userName: string;
  role: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="hero-surface fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-primary-foreground"
    >
      <div className="grid-ink animate-grid-pan absolute inset-0 opacity-45" />
      <div className="animate-scale-in relative flex flex-col items-center text-center">
        <div className="relative flex h-28 w-28 items-center justify-center">
          <span className="animate-ring-burst absolute inset-0 rounded-full border-2 border-accent" />
          <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-accent/70 bg-primary shadow-xl">
            <img
              src="/images/senju-logo-badge.jpg"
              alt="Senju Lab"
              className="h-full w-full rounded-full object-cover"
            />
          </div>
          <span className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-md">
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="3">
              <path
                d="M5 13l4 4L19 7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-check-draw"
              />
            </svg>
          </span>
        </div>

        <p className="mt-6 font-display text-xs font-bold uppercase tracking-[0.22em] text-accent">
          ACCESO CONCEDIDO · {role.toUpperCase()}
        </p>
        <h2 className="mt-2 text-3xl font-bold sm:text-4xl">
          Bienvenido, {userName}
        </h2>
        <p className="mt-2 text-sm text-primary-foreground/75">
          Cargando tu espacio en Senju Lab...
        </p>
      </div>
    </div>
  );
}

interface PaymentSuccessModalProps {
  open: boolean;
  orderNumber: string;
  total: number;
  pointsEarned?: number;
  subtitle?: string;
  onClose: () => void;
}

export function PaymentSuccessModal({
  open,
  orderNumber,
  total,
  pointsEarned = 1,
  subtitle,
  onClose,
}: PaymentSuccessModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-success-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/55 p-4 backdrop-blur-sm"
    >
      <div className="animate-scale-in relative w-full max-w-sm overflow-hidden rounded-3xl border border-accent/40 bg-card p-7 text-center panel-shadow">
        <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
          <span className="animate-ring-burst absolute inset-0 rounded-full border-2 border-accent" />
          <span className="animate-ring-burst animate-delay-100 absolute inset-0 rounded-full border-2 border-plum" />

          {SPARKS.map((sp, i) => (
            <span
              key={i}
              aria-hidden="true"
              className={`animate-spark-pop absolute h-2.5 w-2.5 rounded-full ${sp.color}`}
              style={
                {
                  "--tx": sp.tx,
                  "--ty": sp.ty,
                } as React.CSSProperties
              }
            />
          ))}

          <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-plum text-plum-foreground shadow-lg">
            <svg
              viewBox="0 0 24 24"
              className="h-10 w-10 fill-none stroke-current"
              strokeWidth="2.8"
            >
              <path
                d="M5 13l4 4L19 7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-check-draw"
              />
            </svg>
          </div>
        </div>

        <p className="section-kicker mt-5">PAGO CONFIRMADO</p>
        <h2 id="payment-success-title" className="mt-1.5 text-2xl font-bold">
          {orderNumber}
        </h2>
        <p className="mt-2 font-display text-3xl font-bold text-plum">
          {formatCOP(total)}
        </p>

        {pointsEarned > 0 && (
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 py-1.5 text-xs font-bold text-secondary-foreground">
            <Sparkles className="h-3.5 w-3.5 text-plum" aria-hidden="true" />+
            {pointsEarned} punto sumado a la tarjeta
          </div>
        )}

        {subtitle && (
          <p className="mt-3 text-xs text-muted-foreground">{subtitle}</p>
        )}

        <Button type="button" onClick={onClose} className="btn-shimmer mt-6 w-full">
          Continuar
        </Button>
      </div>
    </div>
  );
}
