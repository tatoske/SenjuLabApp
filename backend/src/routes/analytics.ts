import type { FastifyInstance } from "fastify";
import {
  buildAnalyticsSummary,
  getMonthKey,
  type AnalyticsOrderInput,
} from "../lib/analytics.js";
import { STAFF_ROLES, requireRole } from "../lib/auth.js";
import { prisma } from "../lib/prisma.js";

export async function analyticsRoutes(app: FastifyInstance) {
  app.get("/api/analytics", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const { month } = request.query as { month?: string };
    const selectedMonth =
      month && /^\d{4}-\d{2}$/.test(month) ? month : getMonthKey(new Date());

    const [dbOrders, printOrders, reservations] = await Promise.all([
      prisma.order.findMany({
        where: {
          status: { not: "Anulado" },
          user: { deletedAt: null },
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              memberCode: true,
              points: true,
            },
          },
          items: {
            include: {
              product: {
                select: { store: true, category: true },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.printOrder.findMany({
        select: { material: true, scale: true, projectName: true },
      }),
      prisma.reservation.findMany({
        select: { gameType: true, players: true },
      }),
    ]);

    const normalizedOrders: AnalyticsOrderInput[] = dbOrders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      userId: o.user.id,
      userName: o.user.name,
      userEmail: o.user.email,
      memberCode: o.user.memberCode,
      userPoints: o.user.points,
      channel: o.channel,
      orderType: o.orderType,
      paymentMethod: o.paymentMethod,
      total: o.total,
      createdAt: o.createdAt,
      items: o.items.map((i) => ({
        productId: i.productId,
        name: i.name,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        store: i.product?.store ?? "tienda",
        category: i.product?.category ?? "General",
      })),
    }));

    return buildAnalyticsSummary({
      orders: normalizedOrders,
      selectedMonth,
      printOrders,
      reservations,
    });
  });
}
