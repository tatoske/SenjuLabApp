import type { ProductSize } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { STAFF_ROLES, requireRole } from "../lib/auth.js";
import { recordChange, sanitizeSnapshot } from "../lib/changes.js";
import { prisma } from "../lib/prisma.js";
import { saveUploadedFile } from "../lib/uploads.js";

function toUiSize(size: ProductSize): "Pequeña" | "Mediana" | "Grande" {
  return size === "Pequena" ? "Pequeña" : size;
}

function toDbSize(size: string): ProductSize {
  if (size === "Pequeña" || size === "Pequena") return "Pequena";
  if (size === "Grande") return "Grande";
  return "Mediana";
}

const productSchema = z.object({
  name: z.string().min(2),
  store: z.enum(["tienda", "cafeteria", "pinturas"]),
  category: z.string().min(1),
  type: z.string().min(1),
  size: z.string().default("Mediana"),
  material: z.string().min(1),
  finish: z.string().min(1),
  brand: z.string().trim().nullable().optional(),
  colorCode: z.string().trim().nullable().optional(),
  colorHex: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable()
    .optional(),
  description: z.string().default(""),
  price: z.number().int().min(0),
  stock: z.number().int().min(0),
  available: z.boolean().default(true),
  isExclusive: z.boolean().default(false),
  imageUrl: z.string().nullable().optional(),
});

export async function productRoutes(app: FastifyInstance) {
  app.get("/api/products", async () => {
    const rows = await prisma.product.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
    });
    return {
      products: rows.map((p) => ({ ...p, size: toUiSize(p.size) })),
    };
  });

  app.post("/api/uploads/image", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const file = await request.file();
    if (!file) {
      return reply.code(400).send({ error: "Archivo de imagen requerido." });
    }

    try {
      const saved = await saveUploadedFile(file, "products", [
        ".jpg",
        ".jpeg",
        ".png",
        ".webp",
      ]);
      await prisma.activityLog.create({
        data: {
          userId: actor.id,
          userName: actor.name,
          userRole: actor.role,
          activityType: "inventario",
          description: `Subió imagen de producto (${saved.originalName})`,
        },
      });
      return reply.code(201).send(saved);
    } catch (err) {
      return reply
        .code(400)
        .send({ error: err instanceof Error ? err.message : "Error al subir." });
    }
  });

  app.post("/api/products", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const parsed = productSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Datos de producto inválidos." });
    }

    const created = await prisma.product.create({
      data: {
        ...parsed.data,
        brand: parsed.data.brand || null,
        colorCode: parsed.data.colorCode || null,
        colorHex: parsed.data.colorHex || null,
        size: toDbSize(parsed.data.size),
        imageUrl: parsed.data.imageUrl ?? null,
      },
    });

    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "inventario",
        description: `Creó producto "${created.name}" (${created.store})`,
      },
    });

    return reply
      .code(201)
      .send({ product: { ...created, size: toUiSize(created.size) } });
  });

  app.patch("/api/products/:id", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const parsed = productSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Datos de producto inválidos." });
    }

    const before = await prisma.product.findFirst({
      where: { id, deletedAt: null },
    });
    if (!before) {
      return reply.code(404).send({ error: "Producto no encontrado." });
    }

    const updated = await prisma.product.update({
      where: { id },
      data: {
        ...parsed.data,
        brand: parsed.data.brand || null,
        colorCode: parsed.data.colorCode || null,
        colorHex: parsed.data.colorHex || null,
        size: toDbSize(parsed.data.size),
        imageUrl: parsed.data.imageUrl ?? null,
      },
    });

    await recordChange({
      entityType: "Product",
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
        activityType: "inventario",
        description: `Editó producto "${updated.name}" (${updated.store})`,
      },
    });

    return { product: { ...updated, size: toUiSize(updated.size) } };
  });

  app.patch("/api/products/:id/stock", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const body = z.object({ delta: z.number().int() }).safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ error: "Delta inválido." });
    }

    const existing = await prisma.product.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return reply.code(404).send({ error: "Producto no encontrado." });
    }

    const nextStock = Math.max(0, existing.stock + body.data.delta);
    const updated = await prisma.product.update({
      where: { id },
      data: { stock: nextStock },
    });

    await recordChange({
      entityType: "Product",
      entityId: updated.id,
      entityLabel: `${updated.name} (Stock)`,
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
        activityType: "inventario",
        description: `Ajustó stock de "${updated.name}" (${body.data.delta > 0 ? `+${body.data.delta}` : body.data.delta})`,
      },
    });

    return { product: { ...updated, size: toUiSize(updated.size) } };
  });

  app.patch("/api/products/:id/availability", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const body = z
      .object({ available: z.boolean().optional() })
      .safeParse(request.body ?? {});
    if (!body.success) {
      return reply.code(400).send({ error: "Estado inválido." });
    }

    const existing = await prisma.product.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return reply.code(404).send({ error: "Producto no encontrado." });
    }

    const nextAvailable = body.data.available ?? !existing.available;
    const updated = await prisma.product.update({
      where: { id },
      data: { available: nextAvailable },
    });

    await recordChange({
      entityType: "Product",
      entityId: updated.id,
      entityLabel: `${updated.name} (Disponibilidad)`,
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
        activityType: "inventario",
        description: `Marcó "${updated.name}" como ${nextAvailable ? "Disponible" : "No disponible"}`,
      },
    });

    return { product: { ...updated, size: toUiSize(updated.size) } };
  });

  app.delete("/api/products/:id", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const existing = await prisma.product.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return reply.code(404).send({ error: "Producto no encontrado." });
    }

    await prisma.product.update({
      where: { id },
      data: { deletedAt: new Date(), deletedBy: actor.name },
    });

    await recordChange({
      entityType: "Product",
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
        activityType: "inventario",
        description: `Eliminó producto "${existing.name}"`,
      },
    });

    return { ok: true };
  });
}
