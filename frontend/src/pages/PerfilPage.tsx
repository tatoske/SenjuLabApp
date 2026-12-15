import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";

export function PerfilPage() {
  const { user, isLoading, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [birthday, setBirthday] = useState(user?.birthday ?? "");
  const [favoriteGame, setFavoriteGame] = useState(
    user?.favoriteGame ?? "DND",
  );
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changingPass, setChangingPass] = useState(false);

  useEffect(() => {
    document.title = "Mi perfil | Senju Lab";
  }, []);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone ?? "");
      setBirthday(user.birthday ?? "");
      setFavoriteGame(user.favoriteGame ?? "DND");
    }
  }, [user]);

  if (!isLoading && !user) return <Navigate to="/auth" replace />;
  if (!user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ name, phone, birthday, favoriteGame });
      toast.success("Perfil actualizado correctamente.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "No se pudo actualizar el perfil.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPass(true);
    try {
      await apiFetch("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      toast.success("Contraseña actualizada.");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "No se pudo cambiar la contraseña.",
      );
    } finally {
      setChangingPass(false);
    }
  };

  return (
    <WorkspaceShell area="cliente">
      <p className="section-kicker">CUENTA PERSONAL</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Mi perfil
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Actualiza tus datos de contacto, contraseña y juego favorito del club.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-border bg-card p-6 panel-shadow"
        >
          <div>
            <label className="mb-1.5 block text-sm font-semibold">
              Nombre completo
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold">
              Correo electrónico
            </label>
            <input
              type="email"
              disabled
              value={user.email}
              className="h-11 w-full rounded-md border border-input bg-muted px-3 text-sm text-muted-foreground"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold">
                WhatsApp / Celular
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="300 000 0000"
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold">
                Fecha de cumpleaños
              </label>
              <input
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold">
              Juego o línea principal
            </label>
            <select
              value={favoriteGame}
              onChange={(e) => setFavoriteGame(e.target.value)}
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="DND">DND</option>
              <option value="Warhammer 40K">Warhammer 40K</option>
              <option value="Impresión 3D y pintura">
                Impresión 3D y pintura
              </option>
              <option value="Cafetería y juegos de mesa">
                Cafetería y juegos de mesa
              </option>
            </select>
          </div>

          <Button type="submit" size="lg" disabled={saving}>
            Guardar cambios
          </Button>
        </form>

        <form
          onSubmit={handlePasswordChange}
          className="space-y-4 self-start rounded-2xl border border-border bg-card p-6 panel-shadow"
        >
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <KeyRound className="h-4 w-4 text-plum" aria-hidden="true" />
            Cambiar contraseña
          </h2>
          <div>
            <label className="mb-1.5 block text-sm font-semibold">
              Contraseña actual
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold">
              Nueva contraseña (mínimo 4 caracteres)
            </label>
            <input
              type="password"
              required
              minLength={4}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>
          <Button type="submit" variant="outline" disabled={changingPass}>
            Actualizar contraseña
          </Button>
        </form>
      </div>
    </WorkspaceShell>
  );
}
