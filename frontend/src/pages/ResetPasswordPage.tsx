import { useEffect } from "react";
import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/Button";

export function ResetPasswordPage() {
  useEffect(() => {
    document.title = "Nueva contraseña | Senju Lab";
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 py-12 text-foreground">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 panel-shadow">
        <Link to="/" className="inline-flex items-center gap-3">
          <img
            src="/images/senju-lab-logo.jpeg"
            alt="Logo de Senju Lab"
            className="h-11 w-11 rounded-full border border-border bg-card object-cover"
          />
          <span className="font-display text-base font-bold tracking-[0.08em] text-foreground">
            SENJU <span className="text-plum">LAB</span>
          </span>
        </Link>

        <h1 className="mt-6 text-3xl font-bold tracking-tight">
          Nueva contraseña
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Este enlace no es válido o ya fue utilizado. Solicita uno nuevo desde
          la página de acceso.
        </p>

        <div className="mt-6">
          <Link
            to="/auth"
            className={buttonVariants({ variant: "default", className: "w-full" })}
          >
            Volver al acceso
          </Link>
        </div>
      </div>
    </div>
  );
}
