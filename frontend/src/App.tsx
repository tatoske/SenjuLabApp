import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { FloatingChat } from "@/components/chat/FloatingChat";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { AuthPage } from "@/pages/AuthPage";
import { CafeteriaPage } from "@/pages/CafeteriaPage";
import { ComprasPage } from "@/pages/ComprasPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { EventosPage } from "@/pages/EventosPage";
import { HomePage } from "@/pages/HomePage";
import { ImpresionPage } from "@/pages/ImpresionPage";
import { PerfilPage } from "@/pages/PerfilPage";
import { PinturasPage } from "@/pages/PinturasPage";
import { PromosPage } from "@/pages/PromosPage";
import { ReservasPage } from "@/pages/ReservasPage";
import { ResetPasswordPage } from "@/pages/ResetPasswordPage";
import { TarjetaPage } from "@/pages/TarjetaPage";
import { TiendaPage } from "@/pages/TiendaPage";
import { ActividadLogPage } from "@/pages/admin/ActividadLogPage";
import { AnaliticaPage } from "@/pages/admin/AnaliticaPage";
import { CajaMenorPage } from "@/pages/admin/CajaMenorPage";
import { CambiosSuperAdminPage } from "@/pages/admin/CambiosSuperAdminPage";
import { EventosAdminPage } from "@/pages/admin/EventosAdminPage";
import { InventarioPage } from "@/pages/admin/InventarioPage";
import { PosVentasPage } from "@/pages/admin/PosVentasPage";
import { PromocionesAdminPage } from "@/pages/admin/PromocionesAdminPage";
import { TrabajadoresPage } from "@/pages/admin/TrabajadoresPage";
import { UsuariosRolesPage } from "@/pages/admin/UsuariosRolesPage";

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
