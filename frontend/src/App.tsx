import { Suspense, lazy } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { FloatingChat } from "@/components/chat/FloatingChat";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { HomePage } from "@/pages/HomePage";

const AuthPage = lazy(() => import("@/pages/AuthPage").then((m) => ({ default: m.AuthPage })));
const CafeteriaPage = lazy(() => import("@/pages/CafeteriaPage").then((m) => ({ default: m.CafeteriaPage })));
const ComprasPage = lazy(() => import("@/pages/ComprasPage").then((m) => ({ default: m.ComprasPage })));
const DashboardPage = lazy(() => import("@/pages/DashboardPage").then((m) => ({ default: m.DashboardPage })));
const EventosPage = lazy(() => import("@/pages/EventosPage").then((m) => ({ default: m.EventosPage })));
const ImpresionPage = lazy(() => import("@/pages/ImpresionPage").then((m) => ({ default: m.ImpresionPage })));
const PerfilPage = lazy(() => import("@/pages/PerfilPage").then((m) => ({ default: m.PerfilPage })));
const PinturasPage = lazy(() => import("@/pages/PinturasPage").then((m) => ({ default: m.PinturasPage })));
const PromosPage = lazy(() => import("@/pages/PromosPage").then((m) => ({ default: m.PromosPage })));
const ReservasPage = lazy(() => import("@/pages/ReservasPage").then((m) => ({ default: m.ReservasPage })));
const ResetPasswordPage = lazy(() => import("@/pages/ResetPasswordPage").then((m) => ({ default: m.ResetPasswordPage })));
const TarjetaPage = lazy(() => import("@/pages/TarjetaPage").then((m) => ({ default: m.TarjetaPage })));
const TiendaPage = lazy(() => import("@/pages/TiendaPage").then((m) => ({ default: m.TiendaPage })));
const ActividadLogPage = lazy(() => import("@/pages/admin/ActividadLogPage").then((m) => ({ default: m.ActividadLogPage })));
const AnaliticaPage = lazy(() => import("@/pages/admin/AnaliticaPage").then((m) => ({ default: m.AnaliticaPage })));
const CajaMenorPage = lazy(() => import("@/pages/admin/CajaMenorPage").then((m) => ({ default: m.CajaMenorPage })));
const CambiosSuperAdminPage = lazy(() => import("@/pages/admin/CambiosSuperAdminPage").then((m) => ({ default: m.CambiosSuperAdminPage })));
const EventosAdminPage = lazy(() => import("@/pages/admin/EventosAdminPage").then((m) => ({ default: m.EventosAdminPage })));
const InventarioPage = lazy(() => import("@/pages/admin/InventarioPage").then((m) => ({ default: m.InventarioPage })));
const PosVentasPage = lazy(() => import("@/pages/admin/PosVentasPage").then((m) => ({ default: m.PosVentasPage })));
const PromocionesAdminPage = lazy(() => import("@/pages/admin/PromocionesAdminPage").then((m) => ({ default: m.PromocionesAdminPage })));
const TrabajadoresPage = lazy(() => import("@/pages/admin/TrabajadoresPage").then((m) => ({ default: m.TrabajadoresPage })));
const UsuariosRolesPage = lazy(() => import("@/pages/admin/UsuariosRolesPage").then((m) => ({ default: m.UsuariosRolesPage })));

function PageLoader() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 animate-pulse">
      <div className="h-8 w-56 rounded-xl bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-44 rounded-2xl bg-muted" />
        <div className="h-44 rounded-2xl bg-muted" />
        <div className="h-44 rounded-2xl bg-muted" />
      </div>
    </div>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

function ThemeAwareToaster() {
  const { theme } = useTheme();
  return <Toaster position="bottom-right" richColors theme={theme} />;
}

export function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <CartProvider>
            <BrowserRouter>
            <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route
                path="/"
                element={
                  <SiteLayout>
                    <HomePage />
                  </SiteLayout>
                }
              />
              <Route
                path="/tienda"
                element={
                  <SiteLayout>
                    <TiendaPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/cafeteria"
                element={
                  <SiteLayout>
                    <CafeteriaPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/eventos"
                element={
                  <SiteLayout>
                    <EventosPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/promos"
                element={
                  <SiteLayout>
                    <PromosPage />
                  </SiteLayout>
                }
              />

              {/* Vista Cliente */}
              <Route
                path="/dashboard"
                element={
                  <SiteLayout>
                    <DashboardPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/tarjeta"
                element={
                  <SiteLayout>
                    <TarjetaPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/compras"
                element={
                  <SiteLayout>
                    <ComprasPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/pinturas"
                element={
                  <SiteLayout>
                    <PinturasPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/perfil"
                element={
                  <SiteLayout>
                    <PerfilPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/reservas"
                element={
                  <SiteLayout>
                    <ReservasPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/impresion"
                element={
                  <SiteLayout>
                    <ImpresionPage />
                  </SiteLayout>
                }
              />

              {/* Vista Empresa */}
              <Route
                path="/ventas"
                element={
                  <SiteLayout>
                    <PosVentasPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/analitica"
                element={
                  <SiteLayout>
                    <AnaliticaPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/inventario"
                element={
                  <SiteLayout>
                    <InventarioPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/eventos-admin"
                element={
                  <SiteLayout>
                    <EventosAdminPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/trabajadores"
                element={
                  <SiteLayout>
                    <TrabajadoresPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/usuarios"
                element={
                  <SiteLayout>
                    <UsuariosRolesPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/promociones"
                element={
                  <SiteLayout>
                    <PromocionesAdminPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/caja"
                element={
                  <SiteLayout>
                    <CajaMenorPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/actividad"
                element={
                  <SiteLayout>
                    <ActividadLogPage />
                  </SiteLayout>
                }
              />
              <Route
                path="/cambios"
                element={
                  <SiteLayout>
                    <CambiosSuperAdminPage />
                  </SiteLayout>
                }
              />

              <Route path="/auth" element={<AuthPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
            <FloatingChat />
            <ThemeAwareToaster />
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
