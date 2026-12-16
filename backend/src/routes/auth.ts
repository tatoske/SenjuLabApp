import type { FastifyInstance } from "fastify";
import bcrypt from "bcryptjs";
import { z } from "zod";
import {
  AUTH_COOKIE,
  SESSION_COOKIE_OPTIONS,
  generateMemberCode,
  getIdleTimeoutMs,
  optionalAuth,
  requireAuth,
} from "../lib/auth.js";
import { prisma } from "../lib/prisma.js";
import { generateTwoFactorCode, verifyTwoFactorCode } from "../services/twoFactor.service.js";

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(4),
  birthday: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const profileSchema = z.object({
  name: z.string().min(2),
  phone: z.string().optional(),
  birthday: z.string().optional(),
  favoriteGame: z.string().optional(),
});

export async function authRoutes(app: FastifyInstance) {
  app.post("/api/auth/2fa/send", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;
    const code = generateTwoFactorCode(actor.id);
    request.log.info({ userId: actor.id, code }, "2FA OTP generado");
    return { ok: true, expiresInSeconds: 300 };
  });

  app.post("/api/auth/2fa/verify", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;
    const body = (request.body as { code?: string } | undefined) ?? {};
    if (!body.code || !verifyTwoFactorCode(actor.id, body.code)) {
      return reply.code(400).send({ error: "Código 2FA inválido o expirado." });
    }
    return { verified: true };
  });

  app.get("/api/auth/me", async (request, reply) => {
    const user = await optionalAuth(request);
    if (!user && request.cookies?.[AUTH_COOKIE]) {
      reply.clearCookie(AUTH_COOKIE, SESSION_COOKIE_OPTIONS);
    }
    return {
      user,
      idleTimeoutMinutes: Math.round(getIdleTimeoutMs() / 60000),
    };
  });

  app.post("/api/auth/register", async (request, reply) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Datos de registro inválidos." });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return reply
        .code(409)
        .send({ error: "Ya existe una cuenta con ese correo." });
    }

    const totalUsers = await prisma.user.count();
    const staffInvite = await prisma.staffProfile.findUnique({
      where: { email },
    });
    const role =
      totalUsers === 0
        ? "admin"
        : staffInvite?.authEnabled
          ? "trabajador"
          : "cliente";
    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const memberCode = generateMemberCode(`${email}-${Date.now()}`);

    const user = await prisma.user.create({
      data: {
        name: parsed.data.name.trim(),
        email,
        passwordHash,
        role,
        memberCode,
        birthday: parsed.data.birthday || null,
        points: 0,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        memberCode: true,
        points: true,
        birthday: true,
        phone: true,
        favoriteGame: true,
      },
    });

    await prisma.activityLog.create({
      data: {
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        activityType: "auth",
        description: `Se registró con rol ${user.role} (${user.email})`,
      },
    });

    const token = app.jwt.sign({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    reply.setCookie(AUTH_COOKIE, token, SESSION_COOKIE_OPTIONS);

    return reply.code(201).send({ user });
  });

  app.post("/api/auth/login", async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Correo y contraseña requeridos." });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return reply.code(401).send({ error: "Credenciales incorrectas." });
    }
    if (user.status !== "activo" || user.deletedAt !== null) {
      return reply.code(403).send({ error: "Cuenta suspendida o eliminada." });
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      return reply.code(401).send({ error: "Credenciales incorrectas." });
    }

    const now = new Date();
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: now, lastActivityAt: now },
    });

    await prisma.activityLog.create({
      data: {
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        activityType: "auth",
        description: `Inició sesión con rol ${user.role} (${user.email})`,
      },
    });

    const token = app.jwt.sign({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    reply.setCookie(AUTH_COOKIE, token, SESSION_COOKIE_OPTIONS);

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        memberCode: user.memberCode,
        points: user.points,
        birthday: user.birthday,
        phone: user.phone,
        favoriteGame: user.favoriteGame,
      },
    };
  });

  app.post("/api/auth/logout", async (request, reply) => {
    const user = await optionalAuth(request);
    if (user) {
      await prisma.activityLog.create({
        data: {
          userId: user.id,
          userName: user.name,
          userRole: user.role,
          activityType: "auth",
          description: "Cerró sesión",
        },
      });
    }
    reply.clearCookie(AUTH_COOKIE, SESSION_COOKIE_OPTIONS);
    return { ok: true };
  });

  app.patch("/api/auth/profile", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;

    const parsed = profileSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Datos de perfil inválidos." });
    }

    const updated = await prisma.user.update({
      where: { id: actor.id },
      data: {
        name: parsed.data.name.trim(),
        phone: parsed.data.phone ?? null,
        birthday: parsed.data.birthday ?? null,
        favoriteGame: parsed.data.favoriteGame ?? actor.favoriteGame,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        memberCode: true,
        points: true,
        birthday: true,
        phone: true,
        favoriteGame: true,
      },
    });

    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: updated.name,
        userRole: actor.role,
        activityType: "perfil",
        description: `Actualizó su perfil (${updated.name})`,
      },
    });

    return { user: updated };
  });

  app.post("/api/auth/change-password", async (request, reply) => {
    const actor = await requireAuth(request, reply);
    if (!actor) return;

    const parsed = z
      .object({
        currentPassword: z.string().min(1),
        newPassword: z.string().min(4),
      })
      .safeParse(request.body);
    if (!parsed.success) {
      return reply
        .code(400)
        .send({ error: "La nueva contraseña debe tener al menos 4 caracteres." });
    }

    const dbUser = await prisma.user.findUnique({ where: { id: actor.id } });
    if (!dbUser) {
      return reply.code(404).send({ error: "Usuario no encontrado." });
    }

    const valid = await bcrypt.compare(
      parsed.data.currentPassword,
      dbUser.passwordHash,
    );
    if (!valid) {
      return reply
        .code(401)
        .send({ error: "La contraseña actual no es correcta." });
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
    await prisma.user.update({
      where: { id: actor.id },
      data: { passwordHash },
    });

    await prisma.activityLog.create({
      data: {
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        activityType: "auth",
        description: "Actualizó su contraseña",
      },
    });

    return { ok: true };
  });
}
