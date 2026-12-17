import Fastify from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import fastifyStatic from "@fastify/static";
import { ensureUploadDirs, getUploadRoot } from "./lib/uploads.js";
import { adminRoutes } from "./routes/admin.js";
import { analyticsRoutes } from "./routes/analytics.js";
import { authRoutes } from "./routes/auth.js";
import { categoryRoutes } from "./routes/categories.js";
import { clientPortalRoutes } from "./routes/clientPortal.js";
import { eventRoutes } from "./routes/events.js";
import { orderRoutes } from "./routes/orders.js";
import { posRoutes } from "./routes/pos.js";
import { productRoutes } from "./routes/products.js";
import { promoRoutes } from "./routes/promos.js";
import { superadminRoutes } from "./routes/superadmin.js";

export async function createApp() {
  await ensureUploadDirs();

  const app = Fastify({ logger: true });

  const configuredOrigins = (
    process.env.CORS_ORIGIN || "http://localhost:5173,http://localhost:8080"
  )
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  if (process.env.VERCEL_URL) {
    configuredOrigins.push(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    configuredOrigins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }

  await app.register(helmet, {
    contentSecurityPolicy: false,
  });

  await app.register(rateLimit, {
    max: 120,
    timeWindow: "1 minute",
  });

  await app.register(cors, {
    origin: configuredOrigins,
    credentials: true,
  });

  const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
  const jwtSecret = process.env.JWT_SECRET;
  if (isProd && !jwtSecret) {
    throw new Error("JWT_SECRET debe estar definido en producción.");
  }

  await app.register(cookie);
  await app.register(jwt, {
    secret: jwtSecret || "senjulab_dev_secret_key",
  });
  await app.register(multipart, {
    limits: {
      fileSize: 25 * 1024 * 1024,
    },
  });

  if (!process.env.VERCEL && !process.env.BLOB_READ_WRITE_TOKEN) {
    await app.register(fastifyStatic, {
      root: getUploadRoot(),
      prefix: "/uploads/",
      decorateReply: false,
    });
  }

  app.setErrorHandler((error, _request, reply) => {
    const errObj = error as {
      code?: string;
      statusCode?: number;
      message?: string;
    };
    if (errObj.code === "P2002") {
      return reply
        .code(409)
        .send({ error: "Ya existe un registro con ese identificador o correo." });
    }
    if (errObj.code === "P2025") {
      return reply.code(404).send({ error: "Registro no encontrado." });
    }
    if (errObj.code === "P2003") {
      return reply
        .code(400)
        .send({ error: "Referencia inválida o asociada a otros registros." });
    }
    app.log.error(error);
    const statusCode = errObj.statusCode || 500;
    const message =
      statusCode >= 500
        ? "Error interno del servidor."
        : errObj.message || "Solicitud inválida.";
    return reply.code(statusCode).send({ error: message });
  });

  app.get("/api/health", async () => ({ ok: true, service: "senju-lab-api" }));

  await app.register(authRoutes);
  await app.register(categoryRoutes);
  await app.register(productRoutes);
  await app.register(promoRoutes);
  await app.register(orderRoutes);
  await app.register(posRoutes);
  await app.register(eventRoutes);
  await app.register(clientPortalRoutes);
  await app.register(adminRoutes);
  await app.register(analyticsRoutes);
  await app.register(superadminRoutes);

  return app;
}
