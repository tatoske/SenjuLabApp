export type RewardType = "NONE" | "FREE_MINI_06" | "HALF_OFF_11";

export interface PromoLike {
  code: string;
  discountPercent: number;
  category: "Tienda" | "Cafeteria" | "Cafetería" | "Todo";
  validUntil: string;
  active: boolean;
}

export interface OrderLineInput {
  price: number;
  quantity: number;
  store: "tienda" | "cafeteria" | "pinturas";
  size: "Pequeña" | "Pequena" | "Mediana" | "Grande";
}

export function normalizePromoCategory(
  cat: string,
): "Tienda" | "Cafetería" | "Todo" {
  if (cat === "Cafeteria" || cat === "Cafetería") return "Cafetería";
  if (cat === "Tienda") return "Tienda";
  return "Todo";
}

export function validatePromoForScope(
  promo: PromoLike | null | undefined,
  rawCode: string,
  storeScope: "tienda" | "cafeteria" | "pinturas" | "pos",
  todayIso: string,
): { ok: true; promo: PromoLike } | { ok: false; message: string } {
  const clean = rawCode.trim().toUpperCase();
  if (!clean) {
    return { ok: false, message: "Ingresa un código promocional." };
  }
  if (!promo) {
    return { ok: false, message: `El código "${clean}" no existe.` };
  }
  if (!promo.active) {
    return { ok: false, message: `El código "${clean}" está inactivo.` };
  }
  if (promo.validUntil < todayIso) {
    return {
      ok: false,
      message: `El código "${clean}" venció el ${promo.validUntil}.`,
    };
  }
  const normalizedCat = normalizePromoCategory(promo.category);
  if (storeScope !== "pos" && normalizedCat !== "Todo") {
    if (
      ((storeScope === "tienda" || storeScope === "pinturas") &&
        normalizedCat !== "Tienda") ||
      (storeScope === "cafeteria" && normalizedCat !== "Cafetería")
    ) {
      return {
        ok: false,
        message: `El código "${clean}" solo aplica en ${normalizedCat}.`,
      };
    }
  }
  return { ok: true, promo };
}

export function getRewardEligibility(points: number) {
  return {
    eligibleFreeMini06: points >= 6,
    eligibleHalfOff11: points >= 11,
  };
}

export function computeOrderTotals(params: {
  items: OrderLineInput[];
  promoDiscountPercent?: number;
  rewardApplied?: RewardType;
}): { subtotal: number; discountAmount: number; total: number } {
  const subtotal = params.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  let rewardDiscount = 0;
  if (params.rewardApplied === "FREE_MINI_06") {
    // 1 standard/small or medium store miniature free (capped at lowest priced eligible tienda item up to 130.000 COP)
    const eligible = params.items
      .filter((i) => i.store === "tienda" && i.size !== "Grande")
      .map((i) => i.price);
    if (eligible.length > 0) {
      rewardDiscount = Math.min(Math.min(...eligible), 130000);
    }
  } else if (params.rewardApplied === "HALF_OFF_11") {
    const largeMinis = params.items
      .filter((i) => i.store === "tienda" && i.size === "Grande")
      .map((i) => i.price);
    if (largeMinis.length > 0) {
      rewardDiscount = Math.round(Math.max(...largeMinis) * 0.5);
    }
  }

  const remainingAfterReward = Math.max(0, subtotal - rewardDiscount);
  const promoDiscount = params.promoDiscountPercent
    ? Math.round((remainingAfterReward * params.promoDiscountPercent) / 100)
    : 0;

  const discountAmount = Math.min(subtotal, rewardDiscount + promoDiscount);
  const total = Math.max(0, subtotal - discountAmount);

  return { subtotal, discountAmount, total };
}

export function computePettyCashSummary(
  entries: Array<{ type: "ingreso" | "egreso"; amount: number }>,
) {
  const ingresos = entries
    .filter((e) => e.type === "ingreso")
    .reduce((sum, e) => sum + e.amount, 0);
  const egresos = entries
    .filter((e) => e.type === "egreso")
    .reduce((sum, e) => sum + e.amount, 0);
  return {
    ingresos,
    egresos,
    balance: ingresos - egresos,
  };
}

export function isSessionIdleExpired(
  lastActivityMs: number,
  nowMs: number,
  idleTimeoutMs: number,
): boolean {
  return nowMs - lastActivityMs > idleTimeoutMs;
}
