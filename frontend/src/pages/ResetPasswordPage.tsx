import { useEffect } from "react";
import { Link } from "react-router-dom";
import { buttonVariants } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export function ResetPasswordPage() {
  useEffect(() => {
    document.title = "Nueva contraseña | Senju Lab";
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 py-12 text-foreground">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 panel-shadow">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center rounded-xl bg-white p-1.5 shadow-sm"
          >
            <img
              src="/images/senju-logo-horizontal.png"
              alt="Senju Laboratorio Creativo"
              className="h-9 w-auto object-contain"
            />
          </Link>
          <ThemeToggle />
        </div>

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
