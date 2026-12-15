import { Link, NavLink } from "react-router-dom";
import {
  Briefcase,
  CalendarDays,
  LayoutDashboard,
  Store,
  UserRound,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export function Header() {
  const { user } = useAuth();
  const isStaff =
    user?.role === "admin" ||
    user?.role === "trabajador" ||
    user?.role === "superadmin";

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "inline-flex items-center gap-1.5 transition-colors hover:text-foreground",
      isActive ? "text-foreground" : "text-muted-foreground",
    );

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "transition-colors hover:text-foreground",
      isActive ? "text-foreground" : "text-muted-foreground",
    );

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
        <Link
          to="/"
          aria-label="Senju Lab, inicio"
          className="inline-flex items-center gap-3"
        >
          <img
            src="/images/senju-lab-logo.jpeg"
            alt="Logo de Senju Lab"
            className="h-11 w-11 rounded-full border border-border bg-card object-cover"
          />
          <span className="font-display text-base font-bold tracking-[0.08em] text-foreground sm:text-lg">
            SENJU <span className="text-plum">LAB</span>
          </span>
        </Link>

        <nav
          aria-label="Navegación principal"
          className="hidden items-center gap-4 text-sm font-semibold text-muted-foreground md:flex"
        >
          <NavLink to="/" end className={navLinkClass}>
            Inicio
          </NavLink>
          <NavLink to="/tienda" className={navLinkClass}>
            <Store className="h-4 w-4" aria-hidden="true" />
            Tienda
          </NavLink>
          <NavLink to="/eventos" className={navLinkClass}>
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            Eventos
          </NavLink>
          <NavLink to="/cafeteria" className={navLinkClass}>
            Cafetería
          </NavLink>
          <NavLink to="/promos" className={navLinkClass}>
            Promos
          </NavLink>
        </nav>

        <div className="flex items-center gap-2">
          {isStaff && (
            <Link
              to="/ventas"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "hidden sm:inline-flex sm:h-10 sm:px-3.5",
              )}
            >
              <Briefcase className="h-4 w-4 text-plum" aria-hidden="true" />
              Empresa / POS
            </Link>
          )}

          {user ? (
            <Link
              to="/dashboard"
              aria-label="Ir a mi cuenta"
              className={cn(
                buttonVariants({ variant: "default", size: "sm" }),
                "sm:h-10 sm:px-4",
              )}
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              <span className="sm:hidden">Cuenta</span>
              <span className="hidden sm:inline">Mi cuenta</span>
            </Link>
          ) : (
            <Link
              to="/auth"
              aria-label="Entrar o registrarme"
              className={cn(
                buttonVariants({ variant: "default", size: "sm" }),
                "sm:h-10 sm:px-4",
              )}
            >
              <UserRound className="h-4 w-4" aria-hidden="true" />
              <span className="sm:hidden">Entrar</span>
              <span className="hidden sm:inline">Entrar / registrarme</span>
            </Link>
          )}
        </div>
      </div>

      <nav
        aria-label="Navegación móvil"
        className="flex flex-wrap justify-center gap-4 border-t border-border/60 py-2 text-xs font-bold text-muted-foreground md:hidden"
      >
        <NavLink to="/tienda" className={mobileLinkClass}>
          Tienda
        </NavLink>
        <NavLink to="/eventos" className={mobileLinkClass}>
          Eventos
        </NavLink>
        <NavLink to="/cafeteria" className={mobileLinkClass}>
          Cafetería
        </NavLink>
        <NavLink to="/promos" className={mobileLinkClass}>
          Promos
        </NavLink>
        <NavLink to="/reservas" className={mobileLinkClass}>
          Reservar
        </NavLink>
        {isStaff && (
          <NavLink to="/ventas" className={mobileLinkClass}>
            Empresa
          </NavLink>
        )}
      </nav>
    </header>
  );
}
