import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { STAFF_ROLES, requireRole } from "../lib/auth.js";
import {
  computeOrderTotals,
  getRewardEligibility,
  validatePromoForScope,
} from "../lib/loyalty.js";
import { prisma } from "../lib/prisma.js";

const posCheckoutSchema = z.object({
  customerId: z.string().min(1).optional(),
  paymentMethod: z.enum(["efectivo", "transferencia", "tarjeta"]),
  promoCode: z.string().nullable().optional(),
  rewardApplied: z
    .enum(["NONE", "FREE_MINI_06", "HALF_OFF_11"])
    .default("NONE"),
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

export async function posRoutes(app: FastifyInstance) {
  app.get("/api/pos/lookup", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const { q } = request.query as { q?: string };
    const term = (q || "").trim();
    if (!term) {
      return reply.code(400).send({ error: "Ingresa código QR o correo." });
    }

    const customer = await prisma.user.findFirst({
      where: {
        OR: [
          { memberCode: { equals: term.toUpperCase() } },
          { email: { equals: term.toLowerCase() } },
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
        memberCode: true,
        points: true,
        role: true,
        status: true,
      },
    });

    if (!customer) {
      return reply.code(404).send({ error: "Cliente no encontrado." });
    }

    return {
      customer,
      eligibility: getRewardEligibility(customer.points),
    };
  });

  app.post("/api/pos/checkout", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const parsed = posCheckoutSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Datos de venta POS inválidos." });
    }

    try {
      const result = await prisma.$transaction(async (tx) => {
        const customer = parsed.data.customerId
          ? await tx.user.findUnique({ where: { id: parsed.data.customerId } })
          : actor;

        if (!customer) {
          throw new Error("Cliente seleccionado no existe.");
        }

        const reward = parsed.data.rewardApplied;
        if (reward === "FREE_MINI_06" && customer.points < 6) {
          throw new Error("El cliente aún no alcanza 6 puntos para Premio 06.");
        }
        if (reward === "HALF_OFF_11" && customer.points < 11) {
          throw new Error(
            "El cliente aún no alcanza 11 puntos para Premio 11 (-50%).",
          );
        }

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
          const check = validatePromoForScope(promo, cleanCode, "pos", today);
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
          rewardApplied: reward,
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

        const orderNumber = `POS-${Date.now().toString().slice(-6)}`;
        const order = await tx.order.create({
          data: {
            orderNumber,
            userId: customer.id,
            staffId: actor.id,
            channel: "pos",
            orderType: "compra",
            paymentMethod: parsed.data.paymentMethod,
            promoCode: appliedPromoCode,
            rewardApplied: reward,
            discountAmount,
            total,
            status: "Pagado en mostrador",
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

        // Award +1 point (and deduct redeemed reward points if redeemed)
        const pointsDelta =
          reward === "FREE_MINI_06" ? -5 : reward === "HALF_OFF_11" ? -10 : 1;
        const updatedCustomer = await tx.user.update({
          where: { id: customer.id },
          data: {
            points: Math.max(0, customer.points + pointsDelta),
          },
          select: { id: true, name: true, memberCode: true, points: true },
        });

        if (parsed.data.paymentMethod === "efectivo" && total > 0) {
          await tx.pettyCashEntry.create({
            data: {
              type: "ingreso",
              concept: `Venta POS ${orderNumber} (${customer.name})`,
              category: "Ventas mostrador",
              amount: total,
              responsible: actor.name,
              orderId: order.id,
            },
          });
        }

        await tx.activityLog.create({
          data: {
            userId: actor.id,
            userName: actor.name,
            userRole: actor.role,
            activityType: "compra",
            description: `Venta POS ${orderNumber} a ${customer.name} (${customer.memberCode}) por $ ${total.toLocaleString("es-CO")} [${parsed.data.paymentMethod}]`,
          },
        });

        return { order, customer: updatedCustomer };
      });

      return reply.code(201).send(result);
    } catch (err) {
      return reply.code(400).send({
        error: err instanceof Error ? err.message : "Error en venta POS.",
      });
    }
  });
}
