import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  Gift,
  Mail,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { LoginSuccessOverlay } from "@/components/feedback/SuccessCelebration";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useAuth, type AuthUser } from "@/context/AuthContext";

type AuthMode = "login" | "signup" | "forgot";

export function AuthPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get("redirect");
  const idleReason = searchParams.get("reason") === "idle";

  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [birthday, setBirthday] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [celebratingUser, setCelebratingUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    document.title = "Entrar o crear tu cuenta | Senju Lab";
  }, []);

  useEffect(() => {
    if (user && !celebratingUser) {
      const target =
        redirect ||
        (user.role === "admin" ||
        user.role === "trabajador" ||
        user.role === "superadmin"
          ? "/ventas"
          : "/dashboard");
      navigate(target, { replace: true });
    }
  }, [user, celebratingUser, navigate, redirect]);

  const triggerLoginCelebration = (loggedUser: AuthUser) => {
    setCelebratingUser(loggedUser);
    const target =
      redirect ||
      (loggedUser.role === "admin" ||
      loggedUser.role === "trabajador" ||
      loggedUser.role === "superadmin"
        ? "/ventas"
        : "/dashboard");
    window.setTimeout(() => {
      navigate(target, { replace: true });
    }, 950);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "forgot") {
      toast.success(
        "Si el correo existe, recibirás un enlace de recuperación.",
      );
      setMode("login");
      return;
    }

    if (!email.trim()) {
      toast.error("Ingresa un correo electrónico válido.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "signup") {
        const created = await register({
          name: name.trim(),
          email: email.trim(),
          password,
          birthday: birthday || undefined,
        });
        toast.success("¡Tarjeta Senju Lab creada!");
        triggerLoginCelebration(created);
      } else {
        const logged = await login(email.trim(), password);
        toast.success("¡Bienvenido de vuelta a Senju Lab!");
        triggerLoginCelebration(logged);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "No se pudo iniciar sesión.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (celebratingUser) {
    return (
      <LoginSuccessOverlay
        userName={celebratingUser.name}
        role={celebratingUser.role}
      />
    );
  }

  return (
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="hero-surface relative hidden flex-col justify-between overflow-hidden p-10 text-primary-foreground lg:flex">
        <div
          className="grid-ink animate-grid-pan absolute inset-0 opacity-40"
          aria-hidden="true"
        />
        <div
          className="animate-orb-float pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-plum/35 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="animate-orb-float animate-delay-300 pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-accent/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="animate-fade-up relative">
          <Link
            to="/"
            className="inline-flex items-center self-start rounded-xl bg-white/95 px-3.5 py-2 shadow-sm transition-transform duration-200 hover:scale-[1.02]"
          >
            <img
              src="/images/senju-logo-horizontal.png"
              alt="Senju Laboratorio Creativo"
              className="h-10 w-auto object-contain"
            />
          </Link>
        </div>

        <div className="animate-fade-up animate-delay-100 relative max-w-md space-y-6">
          <div className="inline-flex rounded-2xl border border-accent/35 bg-primary-foreground/8 p-3.5 shadow-lg">
            <QrCode className="h-10 w-10 text-accent" aria-hidden="true" />
          </div>
          <h1 className="text-4xl font-bold leading-tight">
            Tu colección también tiene recompensas.
          </h1>
          <p className="text-base leading-7 text-primary-foreground/75">
            Una cuenta para tus puntos, tu tarjeta QR, tus partidas y todo lo
            que quieres crear.
          </p>

          <ul className="space-y-3 pt-2 text-sm text-primary-foreground/85">
            <li className="flex items-center gap-3">
              <Gift
                className="h-5 w-5 shrink-0 text-accent"
                aria-hidden="true"
              />
              Miniatura gratis en tu sexta compra
            </li>
            <li className="flex items-center gap-3">
              <ShieldCheck
                className="h-5 w-5 shrink-0 text-accent"
                aria-hidden="true"
              />
              50% en miniaturas grandes en la compra once
            </li>
          </ul>
        </div>

        <p className="relative font-display text-xs font-semibold tracking-[0.18em] text-primary-foreground/60">
          DND · WARHAMMER 40K · IMPRESIÓN 3D · CAFÉ
        </p>
      </aside>

      <main className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div
          key={mode}
          className="animate-fade-up mx-auto w-full max-w-md"
        >
          <div className="flex items-center justify-between gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Volver al inicio
            </Link>
            <ThemeToggle />
          </div>

          <div className="mt-6 flex items-center gap-4">
            <div className="inline-flex shrink-0 overflow-hidden rounded-2xl border border-border bg-white p-1.5 shadow-sm">
              <img
                src="/images/senju-logo-vertical.jpg"
                alt="Logo Senju Laboratorio Creativo"
                className="h-20 w-auto object-contain"
              />
            </div>
            <div>
              <p className="section-kicker">
                {mode === "login" && "QUÉ BUENO VERTE"}
                {mode === "signup" && "BIENVENIDO AL CLUB"}
                {mode === "forgot" && "RECUPERA TU ACCESO"}
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">
                {mode === "login" && "Entra a Senju Lab"}
                {mode === "signup" && "Crea tu cuenta"}
                {mode === "forgot" && "Recuperar contraseña"}
              </h2>
            </div>
          </div>

          {idleReason && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-plum/30 bg-secondary/70 p-3.5 text-xs font-semibold text-foreground"
            >
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-plum" aria-hidden="true" />
              Tu sesión se cerró por inactividad. Ingresa tus credenciales para continuar.
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "signup" && (
              <>
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1.5 block text-sm font-semibold"
                  >
                    Nombre completo
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Tu nombre"
                    className="h-11 w-full rounded-md border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-birthday"
                    className="mb-1.5 block text-sm font-semibold"
                  >
                    Fecha de cumpleaños
                  </label>
                  <input
                    id="auth-birthday"
                    type="date"
                    value={birthday}
                    onChange={(e) => setBirthday(e.target.value)}
                    className="h-11 w-full rounded-md border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-sm font-semibold"
              >
                Correo electrónico
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tucorreo@ejemplo.com"
                  className="h-11 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            {mode !== "forgot" && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="text-sm font-semibold"
                  >
                    Contraseña
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => setMode("forgot")}
                      className="cursor-pointer text-xs font-semibold text-plum hover:underline"
                    >
                      ¿La olvidaste?
                    </button>
                  )}
                </div>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-md border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              disabled={submitting}
              className="btn-shimmer w-full"
            >
              {mode === "login" && "Entrar"}
              {mode === "signup" && "Crear mi tarjeta"}
              {mode === "forgot" && "Enviar enlace"}
            </Button>
          </form>

          {mode === "signup" && (
            <p className="mt-4 text-xs leading-5 text-muted-foreground">
              La primera cuenta del sistema será la del encargado inicial. Las
              siguientes cuentas se crean como clientes.
            </p>
          )}

          <p className="mt-4 text-center text-[11px] text-muted-foreground">
            La sesión expira tras 15 minutos sin actividad o al cerrar el navegador.
          </p>

          <div className="mt-4 text-center text-sm text-muted-foreground">
            {mode === "login" && (
              <>
                ¿Aún no eres miembro?{" "}
                <button
                  type="button"
                  onClick={() => setMode("signup")}
                  className="cursor-pointer font-bold text-plum hover:underline"
                >
                  Regístrate
                </button>
              </>
            )}
            {mode === "signup" && (
              <>
                ¿Ya tienes cuenta?{" "}
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="cursor-pointer font-bold text-plum hover:underline"
                >
                  Entrar
                </button>
              </>
            )}
            {mode === "forgot" && (
              <button
                type="button"
                onClick={() => setMode("login")}
                className="cursor-pointer font-bold text-plum hover:underline"
              >
                Volver a entrar
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
