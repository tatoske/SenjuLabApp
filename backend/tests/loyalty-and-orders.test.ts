import { describe, expect, it } from "vitest";
import { generateMemberCode } from "../src/lib/auth.js";
import { buildAnalyticsSummary } from "../src/lib/analytics.js";
import {
  computeOrderTotals,
  computePettyCashSummary,
  getRewardEligibility,
  isSessionIdleExpired,
  validatePromoForScope,
} from "../src/lib/loyalty.js";

describe("Reglas de fidelización, promociones y caja menor", () => {
  it("genera códigos de miembro SL-XXXXXX de 6 dígitos sin decimales", () => {
    const code = generateMemberCode("cliente@senjulab.co");
    expect(code).toMatch(/^SL-\d{6}$/);
  });

  it("valida cupones por alcance, estado activo y vigencia", () => {
    const promoTienda = {
      code: "PRIMERAPINTURA",
      discountPercent: 15,
      category: "Tienda" as const,
      validUntil: "2026-12-30",
      active: true,
    };

    const okTienda = validatePromoForScope(
      promoTienda,
      "primerapintura",
      "tienda",
      "2026-12-14",
    );
    expect(okTienda.ok).toBe(true);

    const okPinturas = validatePromoForScope(
      promoTienda,
      "primerapintura",
      "pinturas",
      "2026-12-14",
    );
    expect(okPinturas.ok).toBe(true);

    const wrongScope = validatePromoForScope(
      promoTienda,
      "PRIMERAPINTURA",
      "cafeteria",
      "2026-12-14",
    );
    expect(wrongScope.ok).toBe(false);

    const expired = validatePromoForScope(
      promoTienda,
      "PRIMERAPINTURA",
      "tienda",
      "2027-01-01",
    );
    expect(expired.ok).toBe(false);
  });

  it("calcula elegibilidad y descuentos de premios 06 y 12", () => {
    expect(getRewardEligibility(5)).toEqual({
      eligibleFreeMini06: false,
      eligibleHalfOff11: false,
    });
    expect(getRewardEligibility(6)).toEqual({
      eligibleFreeMini06: true,
      eligibleHalfOff11: false,
    });
    expect(getRewardEligibility(11)).toEqual({
      eligibleFreeMini06: true,
      eligibleHalfOff11: false,
    });
    expect(getRewardEligibility(12)).toEqual({
      eligibleFreeMini06: true,
      eligibleHalfOff11: true,
    });

    const freeMini = computeOrderTotals({
      items: [
        { price: 95000, quantity: 1, store: "tienda", size: "Pequena" },
        { price: 11500, quantity: 1, store: "cafeteria", size: "Mediana" },
      ],
      rewardApplied: "FREE_MINI_06",
    });
    expect(freeMini.discountAmount).toBe(95000);
    expect(freeMini.total).toBe(11500);

    const halfOffLarge = computeOrderTotals({
      items: [{ price: 210000, quantity: 1, store: "tienda", size: "Grande" }],
      rewardApplied: "HALF_OFF_11",
    });
    expect(halfOffLarge.discountAmount).toBe(105000);
    expect(halfOffLarge.total).toBe(105000);
  });

  it("calcula saldo de caja menor (ingresos - egresos)", () => {
    const summary = computePettyCashSummary([
      { type: "ingreso", amount: 450000 },
      { type: "egreso", amount: 68000 },
      { type: "egreso", amount: 94000 },
      { type: "ingreso", amount: 52000 },
    ]);
    expect(summary).toEqual({
      ingresos: 502000,
      egresos: 162000,
      balance: 340000,
    });
  });

  it("detecta expiración de sesión por inactividad", () => {
    const fifteenMin = 15 * 60 * 1000;
    const base = 1_700_000_000_000;
    expect(isSessionIdleExpired(base, base + 10 * 60 * 1000, fifteenMin)).toBe(
      false,
    );
    expect(isSessionIdleExpired(base, base + 16 * 60 * 1000, fifteenMin)).toBe(
      true,
    );
  });

  it("calcula analítica de productos por mes, histórico, mejores compras y top cliente", () => {
    const summary = buildAnalyticsSummary({
      selectedMonth: "2026-12",
      printOrders: [
        { material: "Resina", scale: "32 mm", projectName: "Guerrero" },
        { material: "Resina", scale: "75 mm", projectName: "Jefe" },
      ],
      reservations: [{ gameType: "DND", players: 5 }],
      orders: [
        {
          id: "o1",
          orderNumber: "ORD-001",
          userId: "u1",
          userName: "Ana",
          userEmail: "ana@test.co",
          memberCode: "SL-111111",
          userPoints: 3,
          channel: "online",
          orderType: "compra",
          paymentMethod: "online",
          total: 210000,
          createdAt: new Date("2026-12-10T15:00:00Z"),
          items: [
            {
              productId: "p1",
              name: "Beholder",
              quantity: 1,
              unitPrice: 210000,
            },
          ],
        },
        {
          id: "o2",
          orderNumber: "POS-002",
          userId: "u2",
          userName: "Luis",
          userEmail: "luis@test.co",
          memberCode: "SL-222222",
          userPoints: 2,
          channel: "pos",
          orderType: "compra",
          paymentMethod: "efectivo",
          total: 190000,
          createdAt: new Date("2026-11-12T15:00:00Z"),
          items: [
            {
              productId: "p2",
              name: "Caballero",
              quantity: 2,
              unitPrice: 95000,
            },
          ],
        },
      ],
    });

    expect(summary.overview.totalRevenueCOP).toBe(400000);
    expect(summary.overview.monthRevenueCOP).toBe(210000);
    expect(summary.topProductsMonth[0]?.name).toBe("Beholder");
    expect(summary.topProductsAllTime[0]?.name).toBe("Caballero");
    expect(summary.topCustomers[0]?.name).toBe("Ana");
    expect(summary.bestOrders[0]?.orderNumber).toBe("ORD-001");
    expect(summary.mostRequestedServices.printByMaterial[0]?.count).toBe(2);
  });
});
