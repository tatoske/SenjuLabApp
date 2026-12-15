import { useEffect, useMemo } from "react";
import { Navigate } from "react-router-dom";
import { Check, Gift, Swords } from "lucide-react";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

function DeterministicQr({ code }: { code: string }) {
  const cells = useMemo(() => {
    const size = 9;
    const grid: boolean[] = [];
    let seed = code
      .split("")
      .reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 3), 17);
    for (let i = 0; i < size * size; i++) {
      const r = Math.floor(i / size);
      const c = i % size;
      const inCorner =
        (r < 3 && c < 3) ||
        (r < 3 && c >= size - 3) ||
        (r >= size - 3 && c < 3);
      if (inCorner) {
        const edge =
          r === 0 ||
          r === 2 ||
          r === size - 1 ||
          r === size - 3 ||
          c === 0 ||
          c === 2 ||
          c === size - 1 ||
          c === size - 3;
        const center =
          (r === 1 && c === 1) ||
          (r === 1 && c === size - 2) ||
          (r === size - 2 && c === 1);
        grid.push(edge || center);
      } else {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        grid.push(seed % 2 === 0);
      }
    }
    return grid;
  }, [code]);

  return (
    <svg
      viewBox="0 0 90 90"
      className="h-36 w-36 rounded-xl bg-white p-2"
      role="img"
      aria-label={`Código QR ${code}`}
    >
      {cells.map((filled, idx) => {
        if (!filled) return null;
        const x = (idx % 9) * 10;
        const y = Math.floor(idx / 9) * 10;
        return (
          <rect
            key={idx}
            x={x + 1}
            y={y + 1}
            width="8"
            height="8"
            rx="1.2"
            fill="#14183d"
          />
        );
      })}
    </svg>
  );
}

export function TarjetaPage() {
  const { user, isLoading } = useAuth();

  useEffect(() => {
    document.title = "Mi tarjeta QR | Senju Lab";
  }, []);

  if (!isLoading && !user) return <Navigate to="/auth" replace />;
  if (!user) return null;

  const stamps = Array.from({ length: 11 }, (_, idx) => idx + 1);

  return (
    <WorkspaceShell area="cliente">
      <p className="section-kicker">CLUB SENJU</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Mi tarjeta
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Presenta este código QR en caja para acumular puntos en cada compra.
      </p>

      <div className="hero-surface relative mt-6 overflow-hidden rounded-3xl p-7 text-primary-foreground panel-shadow">
        <div
          className="grid-ink absolute inset-0 opacity-35"
          aria-hidden="true"
        />
        <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/images/senju-logo-badge.jpg"
                alt="Emblema Senju Lab"
                className="h-10 w-10 rounded-full border border-accent/45 object-cover shadow-sm"
              />
              <span className="inline-block rounded-full border border-accent/40 bg-primary-foreground/10 px-3 py-1 font-display text-xs font-bold tracking-[0.16em] text-accent">
                {user.memberCode}
              </span>
            </div>
            <h2 className="mt-3 text-3xl font-bold">{user.name}</h2>
            <p className="mt-1 text-sm text-primary-foreground/75">
              Puntos actuales:{" "}
              <strong className="text-accent">{user.points}</strong>
            </p>
            <p className="mt-4 max-w-md text-xs leading-5 text-primary-foreground/70">
              1 compra = 1 punto. Al llegar a 6 puntos obtienes una miniatura
              gratis; al llegar a 11, un 50% de descuento en miniaturas grandes.
            </p>
          </div>

          <DeterministicQr code={user.memberCode} />
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-border bg-card p-6 panel-shadow">
        <h2 className="text-xl font-bold">Progreso de sellos (1 a 11)</h2>
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-11">
          {stamps.map((step) => {
            const achieved = user.points >= step;
            const isGift = step === 6;
            const isHalf = step === 11;

            return (
              <div
                key={step}
                className={cn(
                  "flex flex-col items-center justify-center rounded-xl border p-3 text-center",
                  achieved
                    ? "border-plum bg-plum text-plum-foreground"
                    : "border-border bg-secondary/40 text-muted-foreground",
                )}
              >
                {achieved ? (
                  <Check className="h-5 w-5" aria-hidden="true" />
                ) : isGift ? (
                  <Gift className="h-5 w-5 text-plum" aria-hidden="true" />
                ) : isHalf ? (
                  <Swords className="h-5 w-5 text-plum" aria-hidden="true" />
                ) : (
                  <span className="font-display text-sm font-bold">{step}</span>
                )}
                <span className="mt-1 text-[10px] font-bold uppercase">
                  {isGift ? "06 Gratis" : isHalf ? "11 -50%" : `#${step}`}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </WorkspaceShell>
  );
}
