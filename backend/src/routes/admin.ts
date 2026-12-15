import type { FastifyInstance } from "fastify";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ADMIN_ROLES, STAFF_ROLES, requireRole } from "../lib/auth.js";
import { recordChange, sanitizeSnapshot } from "../lib/changes.js";
import { computePettyCashSummary } from "../lib/loyalty.js";
import { prisma } from "../lib/prisma.js";

const staffSchema = z.object({
  name: z.string().min(2),
  roleTitle: z.string().min(2),
  shift: z.string().min(2),
  workDays: z.string().min(2),
  salaryCOP: z.number().int().min(0),
  commissionPercent: z.number().int().min(0).max(100),
  phone: z.string().optional(),
  email: z.string().email(),
  pinCode: z.string().min(4).max(8).optional(),
});

const pettyCashSchema = z.object({
  type: z.enum(["ingreso", "egreso"]),
  concept: z.string().min(2),
  category: z.string().min(2),
  amount: z.number().int().min(1),
});

export async function adminRoutes(app: FastifyInstance) {
  app.get("/api/config/public", async () => {
    const cfg = await prisma.storeConfig.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default", whatsappNumber: "573001234567" },
    });
    return { whatsappNumber: cfg.whatsappNumber };
  });

  app.put("/api/config/whatsapp", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const parsed = z
      .object({ whatsappNumber: z.string().min(7) })
      .safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Número inválido." });
    }

    const updated = await prisma.storeConfig.upsert({
      where: { id: "default" },
      update: { whatsappNumber: parsed.data.whatsappNumber.trim() },
      create: {
        id: "default",
        whatsappNumber: parsed.data.whatsappNumber.trim(),
      },
    });

    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "perfil",
        description: `Actualizó WhatsApp oficial a ${updated.whatsappNumber}`,
      },
    });

    return { whatsappNumber: updated.whatsappNumber };
  });

  app.get("/api/staff", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const rows = await prisma.staffProfile.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        roleTitle: true,
        shift: true,
        workDays: true,
        salaryCOP: true,
        commissionPercent: true,
        phone: true,
        email: true,
        authEnabled: true,
        active: true,
      },
    });
    return { staff: rows };
  });

  app.post("/api/staff", async (request, reply) => {
    const actor = await requireRole(request, reply, ADMIN_ROLES);
    if (!actor) return;

    const parsed = staffSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Datos de trabajador inválidos." });
    }

    const pinHash = await bcrypt.hash(parsed.data.pinCode || "1234", 8);
    const created = await prisma.staffProfile.create({
      data: {
        name: parsed.data.name.trim(),
        roleTitle: parsed.data.roleTitle.trim(),
        shift: parsed.data.shift,
        workDays: parsed.data.workDays,
        salaryCOP: parsed.data.salaryCOP,
        commissionPercent: parsed.data.commissionPercent,
        phone: parsed.data.phone ?? null,
        email: parsed.data.email.trim().toLowerCase(),
        pinHash,
        authEnabled: true,
        active: true,
      },
      select: {
        id: true,
        name: true,
        roleTitle: true,
        shift: true,
        workDays: true,
        salaryCOP: true,
        commissionPercent: true,
        phone: true,
        email: true,
        authEnabled: true,
        active: true,
      },
    });

    await prisma.user.updateMany({
      where: { email: created.email, role: "cliente", deletedAt: null },
      data: { role: "trabajador" },
    });

    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "rol",
        description: `Registró trabajador "${created.name}" (${created.shift})`,
      },
    });

    return reply.code(201).send({ member: created });
  });

  app.patch("/api/staff/:id", async (request, reply) => {
    const actor = await requireRole(request, reply, ADMIN_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const parsed = staffSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Datos inválidos." });
    }

    const before = await prisma.staffProfile.findFirst({
      where: { id, deletedAt: null },
    });
    if (!before) {
      return reply.code(404).send({ error: "Trabajador no encontrado." });
    }

    const data: Record<string, unknown> = {
      name: parsed.data.name.trim(),
      roleTitle: parsed.data.roleTitle.trim(),
      shift: parsed.data.shift,
      workDays: parsed.data.workDays,
      salaryCOP: parsed.data.salaryCOP,
      commissionPercent: parsed.data.commissionPercent,
      phone: parsed.data.phone ?? null,
      email: parsed.data.email.trim().toLowerCase(),
    };
    if (parsed.data.pinCode) {
      data.pinHash = await bcrypt.hash(parsed.data.pinCode, 8);
    }

    const updated = await prisma.staffProfile.update({
      where: { id },
      data,
    });

    await recordChange({
      entityType: "StaffProfile",
      entityId: updated.id,
      entityLabel: updated.name,
      action: "UPDATE",
      beforeData: sanitizeSnapshot(before),
      afterData: sanitizeSnapshot(updated),
      actor,
    });

    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "rol",
        description: `Actualizó perfil laboral de "${updated.name}" (${updated.shift})`,
      },
    });

    return {
      member: sanitizeSnapshot(updated),
    };
  });

  app.patch("/api/staff/:id/auth", async (request, reply) => {
    const actor = await requireRole(request, reply, ADMIN_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const existing = await prisma.staffProfile.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return reply.code(404).send({ error: "Trabajador no encontrado." });
    }

    const updated = await prisma.staffProfile.update({
      where: { id },
      data: { authEnabled: !existing.authEnabled },
    });

    await prisma.user.updateMany({
      where: { email: updated.email, deletedAt: null },
      data: { status: updated.authEnabled ? "activo" : "suspendido" },
    });

    await recordChange({
      entityType: "StaffProfile",
      entityId: updated.id,
      entityLabel: `${updated.name} (Acceso)`,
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
        activityType: "auth",
        description: `${updated.authEnabled ? "Habilitó" : "Deshabilitó"} acceso de ${updated.name}`,
      },
    });

    return {
      member: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        authEnabled: updated.authEnabled,
      },
    };
  });

  app.delete("/api/staff/:id", async (request, reply) => {
    const actor = await requireRole(request, reply, ADMIN_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const existing = await prisma.staffProfile.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return reply.code(404).send({ error: "Trabajador no encontrado." });
    }

    await prisma.staffProfile.update({
      where: { id },
      data: { deletedAt: new Date(), deletedBy: actor.name, authEnabled: false },
    });

    await prisma.user.updateMany({
      where: { email: existing.email, role: { not: "superadmin" } },
      data: { status: "suspendido" },
    });

    await recordChange({
      entityType: "StaffProfile",
      entityId: existing.id,
      entityLabel: existing.name,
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
        activityType: "rol",
        description: `Eliminó trabajador "${existing.name}"`,
      },
    });

    return { ok: true };
  });

  app.get("/api/users", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const users = await prisma.user.findMany({
      where: {
        deletedAt: null,
        ...(actor.role !== "superadmin"
          ? { role: { not: "superadmin" } }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        memberCode: true,
        points: true,
        status: true,
        lastLogin: true,
      },
    });
    return { users };
  });

  app.patch("/api/users/:id/role", async (request, reply) => {
    const actor = await requireRole(request, reply, ADMIN_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const parsed = z
      .object({
        role: z.enum(["cliente", "trabajador", "admin", "superadmin"]),
      })
      .safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Rol inválido." });
    }

    const before = await prisma.user.findFirst({
      where: { id, deletedAt: null },
    });
    if (!before) {
      return reply.code(404).send({ error: "Usuario no encontrado." });
    }

    if (
      (before.role === "superadmin" || parsed.data.role === "superadmin") &&
      actor.role !== "superadmin"
    ) {
      return reply.code(403).send({
        error: "Solo un Super Admin puede gestionar el rol Super Admin.",
      });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role: parsed.data.role },
    });

    await recordChange({
      entityType: "User",
      entityId: updated.id,
      entityLabel: `${updated.name} (Rol)`,
      action: "UPDATE",
      beforeData: sanitizeSnapshot(before),
      afterData: sanitizeSnapshot(updated),
      actor,
    });

    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "rol",
        description: `Cambió rol de ${updated.name} a ${updated.role}`,
      },
    });

    return {
      user: { id: updated.id, name: updated.name, role: updated.role },
    };
  });

  app.patch("/api/users/:id/status", async (request, reply) => {
    const actor = await requireRole(request, reply, ADMIN_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const existing = await prisma.user.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return reply.code(404).send({ error: "Usuario no encontrado." });
    }
    if (existing.role === "superadmin" && actor.role !== "superadmin") {
      return reply.code(403).send({
        error: "No puedes suspender a un Super Admin.",
      });
    }

    const nextStatus = existing.status === "activo" ? "suspendido" : "activo";
    const updated = await prisma.user.update({
      where: { id },
      data: { status: nextStatus },
    });

    await recordChange({
      entityType: "User",
      entityId: updated.id,
      entityLabel: `${updated.name} (Estado)`,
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
        activityType: "rol",
        description: `Cambió estado de ${updated.name} a ${updated.status}`,
      },
    });

    return {
      user: { id: updated.id, name: updated.name, status: updated.status },
    };
  });

  app.delete("/api/users/:id", async (request, reply) => {
    const actor = await requireRole(request, reply, ADMIN_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const existing = await prisma.user.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return reply.code(404).send({ error: "Usuario no encontrado." });
    }
    if (existing.role === "superadmin") {
      return reply.code(403).send({
        error: "No se puede eliminar la cuenta Super Admin.",
      });
    }

    await prisma.user.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        deletedBy: actor.name,
        status: "suspendido",
      },
    });

    await recordChange({
      entityType: "User",
      entityId: existing.id,
      entityLabel: `${existing.name} (${existing.email})`,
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
        activityType: "rol",
        description: `Eliminó usuario "${existing.name}"`,
      },
    });

    return { ok: true };
  });

  app.get("/api/petty-cash", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const entries = await prisma.pettyCashEntry.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
    });
    return {
      entries,
      summary: computePettyCashSummary(entries),
    };
  });

  app.post("/api/petty-cash", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const parsed = pettyCashSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Movimiento inválido." });
    }

    const entry = await prisma.pettyCashEntry.create({
      data: {
        ...parsed.data,
        responsible: actor.name,
      },
    });

    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "caja",
        description: `Registró ${entry.type} en caja menor: ${entry.concept} ($ ${entry.amount.toLocaleString("es-CO")})`,
      },
    });

    return reply.code(201).send({ entry });
  });

  app.patch("/api/petty-cash/:id", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const parsed = pettyCashSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Movimiento inválido." });
    }

    const before = await prisma.pettyCashEntry.findFirst({
      where: { id, deletedAt: null },
    });
    if (!before) {
      return reply.code(404).send({ error: "Movimiento no encontrado." });
    }

    const updated = await prisma.pettyCashEntry.update({
      where: { id },
      data: parsed.data,
    });

    await recordChange({
      entityType: "PettyCashEntry",
      entityId: updated.id,
      entityLabel: updated.concept,
      action: "UPDATE",
      beforeData: sanitizeSnapshot(before),
      afterData: sanitizeSnapshot(updated),
      actor,
    });

    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "caja",
        description: `Editó movimiento de caja menor: ${updated.concept}`,
      },
    });

    return { entry: updated };
  });

  app.delete("/api/petty-cash/:id", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const existing = await prisma.pettyCashEntry.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return reply.code(404).send({ error: "Movimiento no encontrado." });
    }

    await prisma.pettyCashEntry.update({
      where: { id },
      data: { deletedAt: new Date(), deletedBy: actor.name },
    });

    await recordChange({
      entityType: "PettyCashEntry",
      entityId: existing.id,
      entityLabel: existing.concept,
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
        activityType: "caja",
        description: `Eliminó movimiento de caja menor: ${existing.concept}`,
      },
    });

    return { ok: true };
  });

  app.get("/api/activity-logs", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const logs = await prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 150,
    });
    return { logs };
  });
}
