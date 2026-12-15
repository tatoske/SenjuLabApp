import type { PromoScope } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { STAFF_ROLES, optionalAuth, requireRole } from "../lib/auth.js";
import { recordChange, sanitizeSnapshot } from "../lib/changes.js";
import { normalizePromoCategory, validatePromoForScope } from "../lib/loyalty.js";
import { prisma } from "../lib/prisma.js";

function toDbScope(cat: string): PromoScope {
  if (cat === "Cafetería" || cat === "Cafeteria") return "Cafeteria";
  if (cat === "Tienda") return "Tienda";
  return "Todo";
}

const promoSchema = z.object({
  code: z.string().min(2),
  discountPercent: z.number().int().min(1).max(100),
  title: z.string().min(2),
  description: z.string().default(""),
  category: z.string().default("Todo"),
  startDate: z.string().min(8),
  validUntil: z.string().min(8),
});

export async function promoRoutes(app: FastifyInstance) {
  app.get("/api/promos", async () => {
    const rows = await prisma.promoCode.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
    });
    return {
      promos: rows.map((p) => ({
        ...p,
        category: normalizePromoCategory(p.category),
      })),
    };
  });

  app.post("/api/promos/validate", async (request, reply) => {
    const parsed = z
      .object({
        code: z.string(),
        storeScope: z
          .enum(["tienda", "cafeteria", "pinturas", "pos"])
          .default("tienda"),
      })
      .safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ ok: false, message: "Solicitud inválida." });
    }

    const clean = parsed.data.code.trim().toUpperCase();
    const promo = clean
      ? await prisma.promoCode.findFirst({
          where: { code: clean, deletedAt: null },
        })
      : null;

    const today = new Date().toISOString().slice(0, 10);
    const result = validatePromoForScope(
      promo,
      parsed.data.code,
      parsed.data.storeScope,
      today,
    );

    if (!result.ok) {
      return reply.code(400).send({ ok: false, message: result.message });
    }

    const actor = await optionalAuth(request);
    if (actor) {
      await prisma.activityLog.create({
        data: {
          userId: actor.id,
          userName: actor.name,
          userRole: actor.role,
          activityType: "promo",
          description: `Validó código promocional ${result.promo.code} (-${result.promo.discountPercent}%)`,
        },
      });
    }

    return {
      ok: true,
      message: `Código ${result.promo.code} aplicado (-${result.promo.discountPercent}%).`,
      promo: {
        ...promo,
        category: normalizePromoCategory(result.promo.category),
      },
    };
  });

  app.post("/api/promos", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const parsed = promoSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Datos de promoción inválidos." });
    }

    const created = await prisma.promoCode.create({
      data: {
        code: parsed.data.code.trim().toUpperCase(),
        discountPercent: parsed.data.discountPercent,
        title: parsed.data.title.trim(),
        description: parsed.data.description,
        category: toDbScope(parsed.data.category),
        startDate: parsed.data.startDate,
        validUntil: parsed.data.validUntil,
        active: true,
      },
    });

    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "promo",
        description: `Creó código promocional ${created.code} (-${created.discountPercent}%)`,
      },
    });

    return reply.code(201).send({
      promo: { ...created, category: normalizePromoCategory(created.category) },
    });
  });

  app.patch("/api/promos/:id/toggle", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const existing = await prisma.promoCode.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return reply.code(404).send({ error: "Promoción no encontrada." });
    }

    const updated = await prisma.promoCode.update({
      where: { id },
      data: { active: !existing.active },
    });

    await recordChange({
      entityType: "PromoCode",
      entityId: updated.id,
      entityLabel: updated.code,
      action: "UPDATE",
      beforeData: sanitizeSnapshot(existing),
      afterData: sanitizeSnapshot(updated),
      actor,
    });

    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "promo",
        description: `${updated.active ? "Activó" : "Pausó"} código promocional ${updated.code}`,
      },
    });

    return {
      promo: { ...updated, category: normalizePromoCategory(updated.category) },
    };
  });

  app.delete("/api/promos/:id", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const existing = await prisma.promoCode.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return reply.code(404).send({ error: "Promoción no encontrada." });
    }

    await prisma.promoCode.update({
      where: { id },
      data: { deletedAt: new Date(), deletedBy: actor.name, active: false },
    });

    await recordChange({
      entityType: "PromoCode",
      entityId: existing.id,
      entityLabel: existing.code,
      action: "DELETE",
      beforeData: sanitizeSnapshot(existing),
      afterData: null,
      actor,
    });

    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "promo",
        description: `Eliminó código promocional ${existing.code}`,
      },
    });
    return { ok: true };
  });
}
