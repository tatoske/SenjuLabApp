import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  STAFF_ROLES,
  optionalAuth,
  requireAuth,
  requireRole,
} from "../lib/auth.js";
import { recordChange, sanitizeSnapshot } from "../lib/changes.js";
import { prisma } from "../lib/prisma.js";

const eventSchema = z.object({
  category: z.string().min(2),
  title: z.string().min(2),
  description: z.string().min(2),
  date: z.string().min(8),
  startTime: z.string().min(4),
  endTime: z.string().min(4),
  location: z.string().default("Senju Lab"),
  capacity: z.number().int().min(1),
});

export async function eventRoutes(app: FastifyInstance) {
  app.get("/api/events", async (request) => {
    const actor = await optionalAuth(request);
    const events = await prisma.event.findMany({
      where: { deletedAt: null },
      include: {
        reminders: {
          select: {
            userId: true,
            user: { select: { name: true, email: true } },
          },
        },
      },
      orderBy: [{ date: "asc" }, { startTime: "asc" }],
    });

    const isStaff = actor && STAFF_ROLES.includes(actor.role);

    return {
      events: events.map((ev) => ({
        id: ev.id,
        category: ev.category,
        title: ev.title,
        description: ev.description,
        date: ev.date,
        startTime: ev.startTime,
        endTime: ev.endTime,
        location: ev.location,
        capacity: ev.capacity,
        videoUrl: ev.videoUrl,
        registeredCount: ev.reminders.length,
        hasReminder: actor
          ? ev.reminders.some((r) => r.userId === actor.id)
          : false,
        attendees: isStaff ? ev.reminders.map((r) => r.user) : undefined,
      })),
    };
  });

  app.post("/api/events", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const parsed = eventSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Datos del evento inválidos." });
    }

    const created = await prisma.event.create({ data: parsed.data });
    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "reserva",
        description: `Creó evento "${created.title}" (${created.date})`,
      },
    });
    return reply.code(201).send({ event: created });
  });

  app.patch("/api/events/:id", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const parsed = eventSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Datos del evento inválidos." });
    }

    const before = await prisma.event.findFirst({
      where: { id, deletedAt: null },
    });
    if (!before) {
      return reply.code(404).send({ error: "Evento no encontrado." });
    }

    const updated = await prisma.event.update({
      where: { id },
      data: parsed.data,
    });

    await recordChange({
      entityType: "Event",
      entityId: updated.id,
      entityLabel: updated.title,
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
        activityType: "reserva",
        description: `Editó evento "${updated.title}" (${updated.date})`,
      },
    });
    return { event: updated };
  });

  app.delete("/api/events/:id", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const existing = await prisma.event.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return reply.code(404).send({ error: "Evento no encontrado." });
    }

    await prisma.event.update({
      where: { id },
      data: { deletedAt: new Date(), deletedBy: actor.name },
    });

    await recordChange({
      entityType: "Event",
      entityId: existing.id,
      entityLabel: existing.title,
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
        activityType: "reserva",
        description: `Eliminó evento "${existing.title}"`,
      },
    });
    return { ok: true };
  });

  app.post("/api/events/:id/reminder", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const event = await prisma.event.findFirst({
      where: { id, deletedAt: null },
      include: { _count: { select: { reminders: true } } },
    });
    if (!event) {
      return reply.code(404).send({ error: "Evento no encontrado." });
    }

    const existing = await prisma.eventReminder.findUnique({
      where: { eventId_userId: { eventId: id, userId: actor.id } },
    });

    if (existing) {
      await prisma.eventReminder.delete({ where: { id: existing.id } });
      await prisma.activityLog.create({
        data: {
          userId: actor.id,
          userName: actor.name,
          userRole: actor.role,
          activityType: "reserva",
          description: `Desactivó recordatorio para evento "${event.title}"`,
        },
      });
      return { active: false };
    }

    if (event._count.reminders >= event.capacity) {
      return reply
        .code(409)
        .send({ error: "Este evento ya alcanzó su cupo máximo." });
    }

    await prisma.eventReminder.create({
      data: { eventId: id, userId: actor.id },
    });
    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "reserva",
        description: `Activó recordatorio para evento "${event.title}"`,
      },
    });
    return { active: true };
  });
}
