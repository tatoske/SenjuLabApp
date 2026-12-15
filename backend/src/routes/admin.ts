import type { FastifyInstance } from "fastify";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { requireRole } from "../lib/auth.js";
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
    const actor = await requireRole(request, reply, ["admin", "trabajador"]);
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
    const actor = await requireRole(request, reply, ["admin", "trabajador"]);
    if (!actor) return;

    const rows = await prisma.staffProfile.findMany({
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
    const actor = await requireRole(request, reply, ["admin"]);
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
      where: { email: created.email, role: "cliente" },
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
    const actor = await requireRole(request, reply, ["admin"]);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const parsed = staffSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Datos inválidos." });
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

    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "rol",
        description: `Actualizó perfil laboral de "${updated.name}" (${updated.shift})`,
      },
    });

    return { member: updated };
  });

  app.patch("/api/staff/:id/auth", async (request, reply) => {
    const actor = await requireRole(request, reply, ["admin"]);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const existing = await prisma.staffProfile.findUnique({ where: { id } });
    if (!existing) {
      return reply.code(404).send({ error: "Trabajador no encontrado." });
    }

    const updated = await prisma.staffProfile.update({
      where: { id },
      data: { authEnabled: !existing.authEnabled },
      select: {
        id: true,
        name: true,
        email: true,
        authEnabled: true,
      },
    });

    await prisma.user.updateMany({
      where: { email: updated.email },
      data: { status: updated.authEnabled ? "activo" : "suspendido" },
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

    return { member: updated };
  });

  app.get("/api/users", async (request, reply) => {
    const actor = await requireRole(request, reply, ["admin", "trabajador"]);
    if (!actor) return;

    const users = await prisma.user.findMany({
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
    const actor = await requireRole(request, reply, ["admin"]);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const parsed = z
      .object({ role: z.enum(["cliente", "trabajador", "admin"]) })
      .safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Rol inválido." });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role: parsed.data.role },
      select: { id: true, name: true, role: true },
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

    return { user: updated };
  });

  app.patch("/api/users/:id/status", async (request, reply) => {
    const actor = await requireRole(request, reply, ["admin"]);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return reply.code(404).send({ error: "Usuario no encontrado." });
    }

    const nextStatus = existing.status === "activo" ? "suspendido" : "activo";
    const updated = await prisma.user.update({
      where: { id },
      data: { status: nextStatus },
      select: { id: true, name: true, status: true },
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

    return { user: updated };
  });

  app.get("/api/petty-cash", async (request, reply) => {
    const actor = await requireRole(request, reply, ["admin", "trabajador"]);
    if (!actor) return;

    const entries = await prisma.pettyCashEntry.findMany({
      orderBy: { createdAt: "desc" },
    });
    return {
      entries,
      summary: computePettyCashSummary(entries),
    };
  });

  app.post("/api/petty-cash", async (request, reply) => {
    const actor = await requireRole(request, reply, ["admin", "trabajador"]);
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

  app.get("/api/activity-logs", async (request, reply) => {
    const actor = await requireRole(request, reply, ["admin", "trabajador"]);
    if (!actor) return;

    const logs = await prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 150,
    });
    return { logs };
  });
}
