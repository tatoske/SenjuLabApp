import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { STAFF_ROLES, requireRole } from "../lib/auth.js";
import { recordChange, sanitizeSnapshot } from "../lib/changes.js";
import { prisma } from "../lib/prisma.js";

const DEFAULT_CATEGORIES: Array<{
  name: string;
  store: "tienda" | "cafeteria" | "pinturas";
  supportsColor: boolean;
}> = [
  { name: "DND", store: "tienda", supportsColor: false },
  { name: "Impresión 3D", store: "tienda", supportsColor: false },
  { name: "Warhammer 40K", store: "tienda", supportsColor: false },
  { name: "Pinturas Acrílicas", store: "pinturas", supportsColor: true },
  { name: "Primers y Tintas", store: "pinturas", supportsColor: true },
  { name: "Removedores y Solventes", store: "pinturas", supportsColor: false },
  { name: "Pinceles y Herramientas", store: "pinturas", supportsColor: false },
  { name: "Bebidas calientes", store: "cafeteria", supportsColor: false },
  { name: "Bebidas frías", store: "cafeteria", supportsColor: false },
  { name: "Comida y snacks", store: "cafeteria", supportsColor: false },
];

const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  store: z.enum(["tienda", "cafeteria", "pinturas"]),
  supportsColor: z.boolean().default(false),
});

export async function categoryRoutes(app: FastifyInstance) {
  app.get("/api/categories", async () => {
    const dbCount = await prisma.catalogCategory.count();
    if (dbCount === 0) {
      await prisma.catalogCategory.createMany({
        data: DEFAULT_CATEGORIES,
        skipDuplicates: true,
      });
    }

    const categories = await prisma.catalogCategory.findMany({
      where: { deletedAt: null },
      orderBy: [{ store: "asc" }, { name: "asc" }],
    });

    return { categories };
  });

  app.post("/api/categories", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const parsed = categorySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply
        .code(400)
        .send({ error: "Nombre o módulo de categoría inválido." });
    }

    const existing = await prisma.catalogCategory.findUnique({
      where: {
        name_store: {
          name: parsed.data.name,
          store: parsed.data.store,
        },
      },
    });

    let category;
    if (existing) {
      if (!existing.deletedAt) {
        return reply
          .code(409)
          .send({ error: "Ya existe esa categoría en este módulo." });
      }
      category = await prisma.catalogCategory.update({
        where: { id: existing.id },
        data: {
          deletedAt: null,
          deletedBy: null,
          supportsColor: parsed.data.supportsColor,
        },
      });
    } else {
      category = await prisma.catalogCategory.create({
        data: parsed.data,
      });
    }

    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "inventario",
        description: `Creó categoría "${category.name}" en ${category.store}`,
      },
    });

    return reply.code(201).send({ category });
  });

  app.delete("/api/categories/:id", async (request, reply) => {
    const actor = await requireRole(request, reply, STAFF_ROLES);
    if (!actor) return;

    const { id } = request.params as { id: string };
    const existing = await prisma.catalogCategory.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return reply.code(404).send({ error: "Categoría no encontrada." });
    }

    await prisma.catalogCategory.update({
      where: { id },
      data: { deletedAt: new Date(), deletedBy: actor.name },
    });

    await recordChange({
      entityType: "CatalogCategory",
      entityId: existing.id,
      entityLabel: `${existing.name} (${existing.store})`,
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
        description: `Eliminó categoría "${existing.name}" (${existing.store})`,
      },
    });

    return { ok: true };
  });
}
