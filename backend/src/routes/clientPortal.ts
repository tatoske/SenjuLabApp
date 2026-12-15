import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { requireAuth } from "../lib/auth.js";
import { prisma } from "../lib/prisma.js";
import { saveUploadedFile } from "../lib/uploads.js";

const paintSchema = z.object({
  brand: z.string().min(1),
  name: z.string().min(1),
  finish: z.string().min(1),
  colorHex: z.string().min(4),
  status: z.string().default("En mi mesa"),
});

const reservationSchema = z.object({
  gameType: z.string().min(1),
  date: z.string().min(8),
  timeSlot: z.string().min(3),
  players: z.number().int().min(1).max(16),
  notes: z.string().default(""),
  sentViaWhatsApp: z.boolean().default(false),
});

export async function clientPortalRoutes(app: FastifyInstance) {
  app.get("/api/paints", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;
    const paints = await prisma.customerPaint.findMany({
      where: { userId: actor.id },
    });
    return { paints };
  });

  app.post("/api/paints", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;
    const parsed = paintSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Datos de pintura inválidos." });
    }

    const paint = await prisma.customerPaint.create({
      data: { ...parsed.data, userId: actor.id },
    });
    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "perfil",
        description: `Agregó pintura "${paint.brand} ${paint.name}"`,
      },
    });
    return reply.code(201).send({ paint });
  });

  app.patch("/api/paints/:id/toggle", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;
    const { id } = request.params as { id: string };
    const existing = await prisma.customerPaint.findFirst({
      where: { id, userId: actor.id },
    });
    if (!existing) {
      return reply.code(404).send({ error: "Pintura no encontrada." });
    }
    const updated = await prisma.customerPaint.update({
      where: { id },
      data: {
        status: existing.status === "En mi mesa" ? "Por comprar" : "En mi mesa",
      },
    });
    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "perfil",
        description: `Cambió estado de pintura "${updated.name}" a "${updated.status}"`,
      },
    });
    return { paint: updated };
  });

  app.delete("/api/paints/:id", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;
    const { id } = request.params as { id: string };
    const existing = await prisma.customerPaint.findFirst({
      where: { id, userId: actor.id },
    });
    if (!existing) {
      return reply.code(404).send({ error: "Pintura no encontrada." });
    }
    await prisma.customerPaint.delete({ where: { id } });
    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "perfil",
        description: `Eliminó pintura "${existing.brand} ${existing.name}"`,
      },
    });
    return { ok: true };
  });

  app.get("/api/reservations", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;
    const reservations = await prisma.reservation.findMany({
      where: { userId: actor.id },
      orderBy: { createdAt: "desc" },
    });
    return { reservations };
  });

  app.post("/api/reservations", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;
    const parsed = reservationSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Datos de reserva inválidos." });
    }
    const reservation = await prisma.reservation.create({
      data: { ...parsed.data, userId: actor.id },
    });
    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "reserva",
        description: `Reservó mesa ${reservation.gameType} (${reservation.date} ${reservation.timeSlot})`,
      },
    });
    return reply.code(201).send({ reservation });
  });

  app.get("/api/print-orders", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;
    const printOrders = await prisma.printOrder.findMany({
      where: { userId: actor.id },
      orderBy: { createdAt: "desc" },
    });
    return { printOrders };
  });

  app.post("/api/print-orders", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;

    const isMultipart = request.isMultipart();
    let projectName = "";
    let material = "Resina";
    let scale = "32 mm";
    let fileLink = "";
    let notes = "";
    let uploadedFileUrl: string | null = null;
    let uploadedFileName: string | null = null;

    if (isMultipart) {
      const parts = request.parts();
      for await (const part of parts) {
        if (part.type === "file") {
          if (part.filename) {
            try {
              const saved = await saveUploadedFile(part, "models", [
                ".stl",
                ".obj",
                ".3mf",
                ".zip",
              ]);
              uploadedFileUrl = saved.url;
              uploadedFileName = saved.originalName;
            } catch (err) {
              return reply.code(400).send({
                error:
                  err instanceof Error
                    ? err.message
                    : "Archivo 3D no permitido.",
              });
            }
          } else {
            part.file.resume();
          }
        } else {
          const val = String(part.value ?? "");
          if (part.fieldname === "projectName") projectName = val;
          if (part.fieldname === "material") material = val;
          if (part.fieldname === "scale") scale = val;
          if (part.fieldname === "fileLink") fileLink = val;
          if (part.fieldname === "notes") notes = val;
        }
      }
    } else {
      const body = request.body as Record<string, unknown>;
      projectName = String(body?.projectName ?? "");
      material = String(body?.material ?? "Resina");
      scale = String(body?.scale ?? "32 mm");
      fileLink = String(body?.fileLink ?? "");
      notes = String(body?.notes ?? "");
    }

    if (!projectName.trim() || (!fileLink.trim() && !uploadedFileUrl)) {
      return reply.code(400).send({
        error: "Debes indicar el nombre del proyecto y subir un archivo o enlace.",
      });
    }

    const order = await prisma.printOrder.create({
      data: {
        userId: actor.id,
        projectName: projectName.trim(),
        material,
        scale,
        fileLink: fileLink.trim() || null,
        uploadedFileUrl,
        uploadedFileName,
        notes: notes.trim() || null,
      },
    });

    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "reserva",
        description: `Solicitó impresión 3D "${order.projectName}" (${order.material})`,
      },
    });

    return reply.code(201).send({ printOrder: order });
  });
}
