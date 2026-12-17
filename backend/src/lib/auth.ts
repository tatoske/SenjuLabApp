import type { UserRole } from "@prisma/client";
import type { FastifyReply, FastifyRequest } from "fastify";
import { isSessionIdleExpired } from "./loyalty.js";
import { prisma } from "./prisma.js";

export const AUTH_COOKIE = "senju_token";

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL),
};

export function getIdleTimeoutMs(): number {
  const mins = Number(process.env.SESSION_IDLE_MINUTES || 15);
  return (Number.isFinite(mins) && mins > 0 ? mins : 15) * 60 * 1000;
}

export const STAFF_ROLES: UserRole[] = ["trabajador", "admin", "superadmin"];
export const ADMIN_ROLES: UserRole[] = ["admin", "superadmin"];

export interface JwtPayload {
  sub: string;
  role: UserRole;
  email: string;
}

export async function optionalAuth(request: FastifyRequest) {
  try {
    const token = request.cookies?.[AUTH_COOKIE];
    if (!token) return null;
    const payload = await request.server.jwt.verify<JwtPayload>(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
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
        status: true,
        deletedAt: true,
        lastActivityAt: true,
      },
    });
    if (!user || user.status !== "activo" || user.deletedAt !== null) return null;

    const nowMs = Date.now();
    const idleMs = getIdleTimeoutMs();
    if (isSessionIdleExpired(user.lastActivityAt.getTime(), nowMs, idleMs)) {
      return null;
    }

    // Refresh sliding activity timestamp at most once every 60s without blocking the response
    if (nowMs - user.lastActivityAt.getTime() > 60_000) {
      void prisma.user
        .update({
          where: { id: user.id },
          data: { lastActivityAt: new Date(nowMs) },
        })
        .catch(() => {});
    }

    return user;
  } catch {
    return null;
  }
}

export async function requireAuth(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const user = await optionalAuth(request);
  if (!user) {
    reply.clearCookie(AUTH_COOKIE, SESSION_COOKIE_OPTIONS);
    reply.code(401).send({ error: "Sesión expirada o no iniciada." });
    return null;
  }
  return user;
}

export async function requireRole(
  request: FastifyRequest,
  reply: FastifyReply,
  roles: UserRole[],
) {
  const user = await requireAuth(request, reply);
  if (!user) return null;
  if (!roles.includes(user.role)) {
    reply.code(403).send({ error: "No tienes permisos para esta acción." });
    return null;
  }
  return user;
}

export function generateMemberCode(seedText: string): string {
  const hash = seedText
    .split("")
    .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return `SL-${String(hash % 1000000).padStart(6, "0")}`;
}
