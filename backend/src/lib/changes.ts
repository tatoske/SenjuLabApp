import type { ChangeAction, Prisma, UserRole } from "@prisma/client";
import { prisma } from "./prisma.js";

export type TrackedEntityType =
  | "Product"
  | "CatalogCategory"
  | "PromoCode"
  | "Event"
  | "StaffProfile"
  | "PettyCashEntry"
  | "User";

export async function recordChange(params: {
  entityType: TrackedEntityType;
  entityId: string;
  entityLabel: string;
  action: ChangeAction;
  beforeData?: Record<string, unknown> | null;
  afterData?: Record<string, unknown> | null;
  actor: { id: string; name: string; role: UserRole };
}) {
  return prisma.changeRecord.create({
    data: {
      entityType: params.entityType,
      entityId: params.entityId,
      entityLabel: params.entityLabel,
      action: params.action,
      status: "PENDING",
      beforeData: (params.beforeData ?? undefined) as
        | Prisma.InputJsonValue
        | undefined,
      afterData: (params.afterData ?? undefined) as
        | Prisma.InputJsonValue
        | undefined,
      actorId: params.actor.id,
      actorName: params.actor.name,
      actorRole: params.actor.role,
    },
  });
}

export function sanitizeSnapshot<T extends Record<string, unknown>>(
  row: T,
  omitKeys: string[] = ["passwordHash", "pinHash"],
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (omitKeys.includes(k)) continue;
    out[k] = v instanceof Date ? v.toISOString() : v;
  }
  return out;
}
