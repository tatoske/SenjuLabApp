import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { requireAuth, requireRole, STAFF_ROLES } from "../lib/auth.js";
import { getAllOrders, getUserOrders, processCheckout, voidOrder, revertVoidOrder } from "../services/orders.service.js";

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

    const orders = await getUserOrders(actor.id);
    return { orders };
  });

  app.get("/api/orders/all", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const orders = await getAllOrders();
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
      const result = await processCheckout(actor, parsed.data);
      return reply.code(201).send(result);
    } catch (err) {
      return reply.code(400).send({
        error: err instanceof Error ? err.message : "No se pudo procesar.",
      });
    }
  });

  app.post("/api/orders/:id/void", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;
    const { id } = request.params as { id: string };
    const body = (request.body as { reason?: string } | undefined) ?? {};
    try {
      return await voidOrder(actor, id, body.reason);
    } catch (err) {
      return reply.code(400).send({
        error: err instanceof Error ? err.message : "No se pudo anular.",
      });
    }
  });

  app.post("/api/orders/:id/revert-void", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;
    const { id } = request.params as { id: string };
    try {
      return await revertVoidOrder(actor, id);
    } catch (err) {
      return reply.code(400).send({
        error: err instanceof Error ? err.message : "No se pudo revertir.",
      });
    }
  });
}
