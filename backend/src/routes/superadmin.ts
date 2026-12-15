import type {
  PettyCashType,
  ProductSize,
  PromoScope,
  StoreScope,
  UserRole,
  UserStatus,
} from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { requireRole } from "../lib/auth.js";
import { prisma } from "../lib/prisma.js";

export async function superadminRoutes(app: FastifyInstance) {
  app.get("/api/superadmin/changes", async (request, reply) => {
    const actor = await requireRole(request, reply, ["superadmin"]);
    if (!actor) return;

    const { status, entityType, action } = request.query as {
      status?: string;
      entityType?: string;
      action?: string;
    };

    const where: Record<string, unknown> = {};
    if (status && status !== "ALL") where.status = status;
    if (entityType && entityType !== "ALL") where.entityType = entityType;
    if (action && action !== "ALL") where.action = action;

    const changes = await prisma.changeRecord.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    const pendingCount = await prisma.changeRecord.count({
      where: { status: "PENDING" },
    });

    return { changes, pendingCount };
  });

  app.post("/api/superadmin/changes/:id/restore", async (request, reply) => {
    const actor = await requireRole(request, reply, ["superadmin"]);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const record = await prisma.changeRecord.findUnique({ where: { id } });
    if (!record) {
      return reply.code(404).send({ error: "Registro de cambio no encontrado." });
    }
    if (record.status !== "PENDING") {
      return reply
        .code(400)
        .send({ error: "Este cambio ya fue resuelto anteriormente." });
    }

    const before = (record.beforeData ?? {}) as Record<string, unknown>;

    await prisma.$transaction(async (tx) => {
      if (record.action === "DELETE") {
        switch (record.entityType) {
          case "Product":
            await tx.product.update({
              where: { id: record.entityId },
              data: { deletedAt: null, deletedBy: null },
            });
            break;
          case "CatalogCategory":
            await tx.catalogCategory.update({
              where: { id: record.entityId },
              data: { deletedAt: null, deletedBy: null },
            });
            break;
          case "PromoCode":
            await tx.promoCode.update({
              where: { id: record.entityId },
              data: { deletedAt: null, deletedBy: null },
            });
            break;
          case "Event":
            await tx.event.update({
              where: { id: record.entityId },
              data: { deletedAt: null, deletedBy: null },
            });
            break;
          case "StaffProfile":
            await tx.staffProfile.update({
              where: { id: record.entityId },
              data: { deletedAt: null, deletedBy: null },
            });
            if (typeof before.email === "string") {
              await tx.user.updateMany({
                where: { email: before.email },
                data: { status: "activo" },
              });
            }
            break;
          case "PettyCashEntry":
            await tx.pettyCashEntry.update({
              where: { id: record.entityId },
              data: { deletedAt: null, deletedBy: null },
            });
            break;
          case "User":
            await tx.user.update({
              where: { id: record.entityId },
              data: { deletedAt: null, deletedBy: null, status: "activo" },
            });
            break;
        }
      } else if (record.action === "UPDATE") {
        switch (record.entityType) {
          case "Product":
            await tx.product.update({
              where: { id: record.entityId },
              data: {
                name: String(before.name),
                store: before.store as StoreScope,
                category: String(before.category),
                type: String(before.type),
                size: before.size as ProductSize,
                material: String(before.material),
                finish: String(before.finish),
                brand: typeof before.brand === "string" ? before.brand : null,
                colorCode:
                  typeof before.colorCode === "string" ? before.colorCode : null,
                colorHex:
                  typeof before.colorHex === "string" ? before.colorHex : null,
                description: String(before.description ?? ""),
                price: Number(before.price),
                stock: Number(before.stock),
                available:
                  typeof before.available === "boolean"
                    ? before.available
                    : true,
                isExclusive: Boolean(before.isExclusive),
                imageUrl:
                  typeof before.imageUrl === "string" ? before.imageUrl : null,
              },
            });
            break;
          case "PromoCode":
            await tx.promoCode.update({
              where: { id: record.entityId },
              data: {
                code: String(before.code),
                discountPercent: Number(before.discountPercent),
                title: String(before.title),
                description: String(before.description ?? ""),
                category: before.category as PromoScope,
                startDate: String(before.startDate),
                validUntil: String(before.validUntil),
                active: Boolean(before.active),
              },
            });
            break;
          case "Event":
            await tx.event.update({
              where: { id: record.entityId },
              data: {
                category: String(before.category),
                title: String(before.title),
                description: String(before.description ?? ""),
                date: String(before.date),
                startTime: String(before.startTime),
                endTime: String(before.endTime),
                location: String(before.location ?? "Senju Lab"),
                capacity: Number(before.capacity),
              },
            });
            break;
          case "StaffProfile":
            await tx.staffProfile.update({
              where: { id: record.entityId },
              data: {
                name: String(before.name),
                roleTitle: String(before.roleTitle),
                shift: String(before.shift),
                workDays: String(before.workDays),
                salaryCOP: Number(before.salaryCOP),
                commissionPercent: Number(before.commissionPercent),
                phone: typeof before.phone === "string" ? before.phone : null,
                email: String(before.email),
                authEnabled: Boolean(before.authEnabled),
              },
            });
            if (typeof before.email === "string") {
              await tx.user.updateMany({
                where: { email: before.email },
                data: {
                  status: before.authEnabled ? "activo" : "suspendido",
                },
              });
            }
            break;
          case "PettyCashEntry":
            await tx.pettyCashEntry.update({
              where: { id: record.entityId },
              data: {
                type: before.type as PettyCashType,
                concept: String(before.concept),
                category: String(before.category),
                amount: Number(before.amount),
              },
            });
            break;
          case "User":
            await tx.user.update({
              where: { id: record.entityId },
              data: {
                role: before.role as UserRole,
                status: before.status as UserStatus,
              },
            });
            break;
        }
      }

      await tx.changeRecord.update({
        where: { id: record.id },
        data: {
          status: "RESTORED",
          resolvedAt: new Date(),
          resolvedByName: actor.name,
        },
      });

      await tx.activityLog.create({
        data: {
          userId: actor.id,
          userName: actor.name,
          userRole: actor.role,
          activityType: "superadmin",
          description: `${record.action === "DELETE" ? "Restauró" : "Revirtió cambio en"} ${record.entityType} "${record.entityLabel}"`,
        },
      });
    });

    return { ok: true };
  });

  app.post("/api/superadmin/changes/:id/purge", async (request, reply) => {
    const actor = await requireRole(request, reply, ["superadmin"]);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const record = await prisma.changeRecord.findUnique({ where: { id } });
    if (!record) {
      return reply.code(404).send({ error: "Registro de cambio no encontrado." });
    }
    if (record.status !== "PENDING") {
      return reply
        .code(400)
        .send({ error: "Este cambio ya fue resuelto anteriormente." });
    }

    await prisma.$transaction(async (tx) => {
      if (record.action === "DELETE") {
        switch (record.entityType) {
          case "Product":
            await tx.product.deleteMany({ where: { id: record.entityId } });
            break;
          case "CatalogCategory":
            await tx.catalogCategory.deleteMany({
              where: { id: record.entityId },
            });
            break;
          case "PromoCode":
            await tx.promoCode.deleteMany({ where: { id: record.entityId } });
            break;
          case "Event":
            await tx.event.deleteMany({ where: { id: record.entityId } });
            break;
          case "StaffProfile":
            await tx.staffProfile.deleteMany({ where: { id: record.entityId } });
            break;
          case "PettyCashEntry":
            await tx.pettyCashEntry.deleteMany({
              where: { id: record.entityId },
            });
            break;
          case "User":
            // Prevent deleting the superadmin themselves
            await tx.user.deleteMany({
              where: { id: record.entityId, role: { not: "superadmin" } },
            });
            break;
        }
      }

      await tx.changeRecord.update({
        where: { id: record.id },
        data: {
          status: record.action === "DELETE" ? "PURGED" : "CONFIRMED",
          resolvedAt: new Date(),
          resolvedByName: actor.name,
        },
      });

      await tx.activityLog.create({
        data: {
          userId: actor.id,
          userName: actor.name,
          userRole: actor.role,
          activityType: "superadmin",
          description: `${record.action === "DELETE" ? "Eliminó permanentemente" : "Confirmó cambio de"} ${record.entityType} "${record.entityLabel}"`,
        },
      });
    });

    return { ok: true };
  });
}
