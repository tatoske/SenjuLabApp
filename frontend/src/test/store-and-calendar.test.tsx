import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { ActivityCalendar } from "@/components/events/ActivityCalendar";
import { Storefront } from "@/components/store/Storefront";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { STORE_PRODUCTS } from "@/data/catalog";
import { LAB_EVENTS } from "@/data/events";
import { formatCOP } from "@/lib/utils";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

vi.stubGlobal(
  "fetch",
  vi.fn(() =>
    Promise.resolve(
      new Response(JSON.stringify({ user: null, whatsappNumber: "573001234567" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    ),
  ),
);

function renderWithProviders(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <CartProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </CartProvider>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe("Utilidades, Storefront y ActivityCalendar", () => {
  it("formatea moneda COP y enlaces de WhatsApp correctamente", () => {
    expect(formatCOP(95000)).toContain("95.000");
    const url = buildWhatsAppUrl("+57 300 123 4567", "Hola Senju Lab");
    expect(url).toBe("https://wa.me/573001234567?text=Hola%20Senju%20Lab");
  });

  it("filtra productos en Storefront por Tamaño y Categoría", () => {
    renderWithProviders(<Storefront mode="tienda" products={STORE_PRODUCTS} />);
    expect(screen.getByText("6 productos")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Tamaño"), {
      target: { value: "Grande" },
    });
    expect(screen.getByText("2 productos")).toBeInTheDocument();
    expect(screen.getByText("Beholder, Tirano del Ojo")).toBeInTheDocument();
    expect(screen.getByText("Dragón de Bronce")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Tamaño"), {
      target: { value: "all" },
    });
    fireEvent.change(screen.getByLabelText("Categoría"), {
      target: { value: "Warhammer 40K" },
    });
    expect(screen.getByText("1 productos")).toBeInTheDocument();
    expect(screen.getByText("Intercessor del Alba")).toBeInTheDocument();
  });

  it("muestra eventos al hacer clic en un día del ActivityCalendar", () => {
    render(<ActivityCalendar events={LAB_EVENTS} />);
    fireEvent.click(screen.getByLabelText("2026-12-18, 1 actividades"));
    expect(screen.getByText("Taller: Tu primera miniatura")).toBeInTheDocument();
  });

  it("alterna modo claro y oscuro con ThemeToggle", () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );
    const btn = screen.getByRole("button", { name: "Cambiar a modo oscuro" });
    fireEvent.click(btn);
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    const lightBtn = screen.getByRole("button", { name: "Cambiar a modo claro" });
    fireEvent.click(lightBtn);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("filtra por disponibilidad y muestra código de color en pinturas", () => {
    const mixed = [
      {
        id: "paint-val-1",
        name: "Azul Ultramar",
        category: "Pinturas Acrílicas",
        material: "Acrílico",
        finish: "Mate",
        brand: "Vallejo",
        colorCode: "VAL-70.839",
        colorHex: "#1d4ed8",
        type: "Pinturas",
        size: "Pequeña" as const,
        available: true,
        description: "Pintura acrílica de alta cobertura.",
        price: 18000,
        stock: 6,
        store: "pinturas" as const,
      },
      {
        id: "paint-paused-2",
        name: "Removedor Acrílico",
        category: "Removedores y Solventes",
        material: "Solvente suave",
        finish: "Líquido",
        brand: "AK Interactive",
        type: "Removedores",
        size: "Mediana" as const,
        available: false,
        description: "Para limpiar miniaturas.",
        price: 32000,
        stock: 4,
        store: "pinturas" as const,
      },
    ];

    renderWithProviders(<Storefront mode="tienda" products={mixed} />);
    expect(screen.getByText("Ref. VAL-70.839")).toBeInTheDocument();
    expect(screen.getAllByText("No disponible").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByLabelText("Solo disponibles"));
    expect(screen.getByText("1 productos")).toBeInTheDocument();
    expect(screen.getByText("Azul Ultramar")).toBeInTheDocument();
    expect(screen.queryByText("Removedor Acrílico")).not.toBeInTheDocument();
  });
});
