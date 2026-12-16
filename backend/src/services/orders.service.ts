import type { UserRole } from "@prisma/client";
import { computeOrderTotals, validatePromoForScope } from "../lib/loyalty.js";
import { prisma } from "../lib/prisma.js";

export interface CheckoutInput {
  orderType: "compra" | "reserva";
  storeScope: "tienda" | "cafeteria" | "pinturas";
  promoCode?: string | null;
  notes?: string;
  items: { productId: string; quantity: number }[];
}

export interface OrderActor {
  id: string;
  name: string;
  role: UserRole;
  points: number;
}

export async function getUserOrders(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getAllOrders() {
  return prisma.order.findMany({
    include: {
      items: true,
      user: { select: { id: true, name: true, email: true, memberCode: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function processCheckout(actor: OrderActor, data: CheckoutInput) {
  return prisma.$transaction(async (tx) => {
    const productIds = data.items.map((i) => i.productId);
    const dbProducts = await tx.product.findMany({
      where: { id: { in: productIds }, deletedAt: null },
    });
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    const lines = data.items.map((item) => {
      const prod = productMap.get(item.productId);
      if (!prod) {
        throw new Error(`Producto no encontrado (${item.productId}).`);
      }
      if (!prod.available) {
        throw new Error(
          `El producto "${prod.name}" no está disponible en este momento.`,
        );
      }
      if (prod.stock < item.quantity) {
        throw new Error(
          `Stock insuficiente para "${prod.name}" (disponibles: ${prod.stock}).`,
        );
      }
      return { prod, quantity: item.quantity };
    });

    let appliedPromoCode: string | null = null;
    let promoDiscountPercent = 0;

    if (data.promoCode) {
      const cleanCode = data.promoCode.trim().toUpperCase();
      const promo = await tx.promoCode.findFirst({
        where: { code: cleanCode, deletedAt: null },
      });
      const today = new Date().toISOString().slice(0, 10);
      const check = validatePromoForScope(promo, cleanCode, data.storeScope, today);
      if (!check.ok) {
        throw new Error(check.message);
      }
      if (promo && promo.maxUses != null && promo.usageCount >= promo.maxUses) {
        throw new Error(`El código "${cleanCode}" alcanzó su límite máximo de usos.`);
      }
      appliedPromoCode = check.promo.code;
      promoDiscountPercent = check.promo.discountPercent;
      await tx.promoCode.update({
        where: { code: cleanCode },
        data: { usageCount: { increment: 1 } },
      });
    }

    const { discountAmount, total } = computeOrderTotals({
      items: lines.map(({ prod, quantity }) => ({
        price: prod.price,
        quantity,
        store: prod.store,
        size: prod.size,
      })),
      promoDiscountPercent,
      rewardApplied: "NONE",
    });

    for (const { prod, quantity } of lines) {
      const dec = await tx.product.updateMany({
        where: { id: prod.id, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });
      if (dec.count === 0) {
        throw new Error(`Stock insuficiente para "${prod.name}".`);
      }
    }

    const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;
    const order = await tx.order.create({
      data: {
        orderNumber,
        userId: actor.id,
        channel: "online",
        orderType: data.orderType,
        paymentMethod: data.orderType === "compra" ? "online" : "pendiente",
        promoCode: appliedPromoCode,
        rewardApplied: "NONE",
        discountAmount,
        total,
        status: data.orderType === "compra" ? "Pagado" : "Pendiente WhatsApp",
        notes: data.notes ?? null,
        items: {
          create: lines.map(({ prod, quantity }) => ({
            productId: prod.id,
            name: prod.name,
            quantity,
            unitPrice: prod.price,
          })),
        },
      },
      include: { items: true },
    });

    let updatedPoints = actor.points;
    const hasMiniature = lines.some(({ prod }) => prod.store === "tienda");
    if (data.orderType === "compra" && hasMiniature) {
      const updatedUser = await tx.user.update({
        where: { id: actor.id },
        data: { points: { increment: 1 } },
      });
      updatedPoints = updatedUser.points;
    }

    await tx.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: data.orderType,
        description: `${data.orderType === "compra" ? "Compra" : "Reserva"} ${order.orderNumber} por ${lines.length} ítem(s)`,
      },
    });

    return { order, points: updatedPoints };
  });
}

export async function voidOrder(actor: OrderActor, orderId: string, reason?: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) throw new Error("Pedido no encontrado.");
    if (order.status === "Anulado") throw new Error("El pedido ya está anulado.");

    const previousStatus = order.status;
    const updated = await tx.order.update({
      where: { id: orderId },
      data: { status: "Anulado" },
      include: { items: true },
    });

    for (const item of order.items) {
      if (!item.productId) continue;
      await tx.product.updateMany({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      });
    }

    if (order.orderType === "compra" && order.userId) {
      await tx.user.updateMany({
        where: { id: order.userId, points: { gt: 0 } },
        data: { points: { decrement: 1 } },
      });
    }

    await tx.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "anulacion",
        description: `Anulado ${order.orderNumber} (estado anterior: ${previousStatus})${reason ? ` - Motivo: ${reason}` : ""}`,
      },
    });

    return { order: updated };
  });
}

export async function revertVoidOrder(actor: OrderActor, orderId: string) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) throw new Error("Pedido no encontrado.");
    if (order.status !== "Anulado") throw new Error("El pedido no está anulado.");

    for (const item of order.items) {
      if (!item.productId) continue;
      const dec = await tx.product.updateMany({
        where: { id: item.productId, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      });
      if (dec.count === 0) {
        throw new Error(`Stock insuficiente para revertir "${item.name}".`);
      }
    }

    const restoredStatus =
      order.orderType === "compra" ? "Pagado" : "Pendiente WhatsApp";
    const updated = await tx.order.update({
      where: { id: orderId },
      data: { status: restoredStatus },
      include: { items: true },
    });

    if (order.orderType === "compra" && order.userId) {
      await tx.user.update({
        where: { id: order.userId },
        data: { points: { increment: 1 } },
      });
    }

    await tx.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "reversion_anulacion",
        description: `Revertida anulación de ${order.orderNumber} -> ${restoredStatus}`,
      },
    });

    return { order: updated };
  });
}
