import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { requireAuth } from "../lib/auth.js";
import { computeOrderTotals, validatePromoForScope } from "../lib/loyalty.js";
import { prisma } from "../lib/prisma.js";

const checkoutSchema = z.object({
  orderType: z.enum(["compra", "reserva"]),
  storeScope: z.enum(["tienda", "cafeteria", "pinturas"]).default("tienda"),
  promoCode: z.string().nullable().optional(),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1),
      }),
    )
    .min(1),
});

export async function orderRoutes(app: FastifyInstance) {
  app.get("/api/orders/mine", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;

    const orders = await prisma.order.findMany({
      where: { userId: actor.id },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });

    return { orders };
  });

  app.post("/api/orders/checkout", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;

    const parsed = checkoutSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Datos del pedido inválidos." });
    }

    try {
      const result = await prisma.$transaction(async (tx) => {
        const productIds = parsed.data.items.map((i) => i.productId);
        const dbProducts = await tx.product.findMany({
          where: { id: { in: productIds }, deletedAt: null },
        });
        const productMap = new Map(dbProducts.map((p) => [p.id, p]));

        const lines = parsed.data.items.map((item) => {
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

        if (parsed.data.promoCode) {
          const cleanCode = parsed.data.promoCode.trim().toUpperCase();
          const promo = await tx.promoCode.findFirst({
            where: { code: cleanCode, deletedAt: null },
          });
          const today = new Date().toISOString().slice(0, 10);
          const check = validatePromoForScope(
            promo,
            cleanCode,
            parsed.data.storeScope,
            today,
          );
          if (!check.ok) {
            throw new Error(check.message);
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
            orderType: parsed.data.orderType,
            paymentMethod:
              parsed.data.orderType === "compra" ? "online" : "pendiente",
            promoCode: appliedPromoCode,
            rewardApplied: "NONE",
            discountAmount,
            total,
            status:
              parsed.data.orderType === "compra"
                ? "Pagado"
                : "Pendiente WhatsApp",
            notes: parsed.data.notes ?? null,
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
        if (parsed.data.orderType === "compra") {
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
            activityType: parsed.data.orderType,
            description: `${parsed.data.orderType === "compra" ? "Compra" : "Reserva"} ${order.orderNumber} por ${lines.length} ítem(s)`,
          },
        });

        return { order, points: updatedPoints };
      });

      return reply.code(201).send(result);
    } catch (err) {
      return reply.code(400).send({
        error: err instanceof Error ? err.message : "No se pudo procesar.",
      });
    }
  });
}
