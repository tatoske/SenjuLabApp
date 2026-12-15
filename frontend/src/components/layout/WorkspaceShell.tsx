import type { ReactNode } from "react";
import { NavLink, Navigate } from "react-router-dom";
import {
  Activity,
  BarChart3,
  Briefcase,
  CalendarCog,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  Package,
  Palette,
  Printer,
  QrCode,
  ScanLine,
  ShieldCheck,
  ShoppingBag,
  Tag,
  UserCog,
  UserRound,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

interface WorkspaceShellProps {
  children: ReactNode;
  area?: "cliente" | "empresa" | "superadmin";
}

const CLIENT_LINKS = [
  { to: "/dashboard", label: "Resumen", icon: LayoutDashboard },
  { to: "/tarjeta", label: "Mi tarjeta", icon: QrCode },
  { to: "/compras", label: "Mis compras", icon: ShoppingBag },
  { to: "/pinturas", label: "Mis pinturas", icon: Palette },
  { to: "/reservas", label: "Reservas", icon: CalendarDays },
  { to: "/impresion", label: "Impresión 3D", icon: Printer },
  { to: "/perfil", label: "Mi perfil", icon: UserRound },
];

const EMPRESA_LINKS = [
  { to: "/ventas", label: "POS Mostrador", icon: ScanLine },
  { to: "/analitica", label: "Analítica Ventas", icon: BarChart3 },
  { to: "/inventario", label: "Inventario Total", icon: Package },
  { to: "/eventos-admin", label: "Eventos y Cupos", icon: CalendarCog },
  { to: "/trabajadores", label: "Trabajadores", icon: Briefcase },
  { to: "/usuarios", label: "Usuarios y Roles", icon: UserCog },
  { to: "/promociones", label: "Códigos Promos", icon: Tag },
  { to: "/caja", label: "Caja Menor", icon: Wallet },
  { to: "/actividad", label: "Log Actividades", icon: Activity },
];

export function WorkspaceShell({
  children,
  area = "cliente",
}: WorkspaceShellProps) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-16 text-sm text-muted-foreground lg:px-8">
        Cargando sesión...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const isStaff =
    user.role === "admin" ||
    user.role === "trabajador" ||
    user.role === "superadmin";
  const isSuperAdmin = user.role === "superadmin";

  if (area === "superadmin" && !isSuperAdmin) {
    return <Navigate to={isStaff ? "/ventas" : "/dashboard"} replace />;
  }

  if (area === "empresa" && !isStaff) {
    return <Navigate to="/dashboard" replace />;
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
      isActive
        ? "bg-primary text-primary-foreground"
        : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
    );

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-6 self-start rounded-2xl border border-border bg-card p-4 panel-shadow lg:sticky lg:top-24">
          <div className="border-b border-border pb-3">
            <p className="section-kicker">
              {user.role === "superadmin"
                ? "SUPER ADMIN"
                : user.role === "admin"
                  ? "EMPRESA · ADMIN"
                  : user.role === "trabajador"
                    ? "EMPRESA · EQUIPO"
                    : "VISTA CLIENTE"}
            </p>
            <p className="mt-1 truncate font-display text-base font-bold">
              {user.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {user.email}
            </p>
          </div>

          <div>
            <p className="mb-2 flex items-center gap-1.5 px-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              <CreditCard className="h-3.5 w-3.5 text-plum" />
              Vista Cliente
            </p>
            <nav className="space-y-1" aria-label="Menú cliente">
              {CLIENT_LINKS.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} className={linkClass}>
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>

          {isStaff && (
            <div className="border-t border-border pt-4">
              <p className="mb-2 flex items-center gap-1.5 px-2 text-[11px] font-bold uppercase tracking-wider text-plum">
                <Briefcase className="h-3.5 w-3.5" />
                Vista Empresa
              </p>
              <nav className="space-y-1" aria-label="Menú empresa">
                {EMPRESA_LINKS.map(({ to, label, icon: Icon }) => (
                  <NavLink key={to} to={to} className={linkClass}>
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {label}
                  </NavLink>
                ))}
              </nav>
            </div>
          )}

          {isSuperAdmin && (
            <div className="border-t border-border pt-4">
              <p className="mb-2 flex items-center gap-1.5 px-2 text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                Super Admin
              </p>
              <nav className="space-y-1" aria-label="Menú super admin">
                <NavLink to="/cambios" className={linkClass}>
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Control de Cambios
                </NavLink>
              </nav>
            </div>
          )}
        </aside>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
