export type UserRole = "cliente" | "trabajador" | "admin" | "superadmin";

export type ShiftType = "Mañana" | "Tarde" | "Noche" | "Fin de semana";

export interface StaffMember {
  id: string;
  name: string;
  roleTitle: string;
  shift: ShiftType | string;
  workDays: string;
  salaryCOP: number;
  commissionPercent: number;
  phone?: string | null;
  email: string;
  authEnabled: boolean;
  active: boolean;
}

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  memberCode: string;
  points: number;
  status: "activo" | "suspendido";
  lastLogin: string;
}

export interface PettyCashEntry {
  id: string;
  type: "ingreso" | "egreso";
  concept: string;
  category: string;
  amount: number;
  responsible: string;
  orderId?: string | null;
  createdAt: string;
}

export interface ActivityLogEntry {
  id: string;
  userId?: string | null;
  userName: string;
  userRole: UserRole;
  activityType: string;
  description: string;
  createdAt: string;
}

export interface CustomerPaint {
  id: string;
  brand: "Citadel" | "Vallejo" | "Army Painter" | "AK Interactive" | string;
  name: string;
  finish: "Base" | "Layer" | "Shade" | "Contrast" | "Metallic" | string;
  colorHex: string;
  status: "En mi mesa" | "Por comprar" | string;
}

export type ChangeAction = "UPDATE" | "DELETE";
export type ChangeStatus = "PENDING" | "RESTORED" | "PURGED" | "CONFIRMED";

export interface ChangeRecordItem {
  id: string;
  entityType: string;
  entityId: string;
  entityLabel: string;
  action: ChangeAction;
  status: ChangeStatus;
  beforeData?: Record<string, unknown> | null;
  afterData?: Record<string, unknown> | null;
  actorId?: string | null;
  actorName: string;
  actorRole: UserRole;
  resolvedAt?: string | null;
  resolvedByName?: string | null;
  createdAt: string;
}
