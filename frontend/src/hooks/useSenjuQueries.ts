import { useQuery } from "@tanstack/react-query";
import type {
  ActivityLogEntry,
  ChangeRecordItem,
  CustomerPaint,
  ManagedUser,
  PettyCashEntry,
  StaffMember,
} from "@/data/admin";
import type {
  CatalogCategoryItem,
  Product,
  PromoItem,
} from "@/data/catalog";
import type { LabEvent } from "@/data/events";
import { apiFetch } from "@/lib/api";

export interface ApiEvent extends LabEvent {
  registeredCount?: number;
  hasReminder?: boolean;
  attendees?: Array<{ name: string; email: string }>;
}

export interface ApiOrder {
  id: string;
  orderNumber: string;
  channel: "online" | "pos";
  orderType: "compra" | "reserva";
  paymentMethod: string;
  promoCode?: string | null;
  rewardApplied: "NONE" | "FREE_MINI_06" | "HALF_OFF_11";
  discountAmount: number;
  total: number;
  status: string;
  notes?: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    productId: string;
    name: string;
    quantity: number;
    unitPrice: number;
  }>;
}

export interface ApiReservation {
  id: string;
  gameType: string;
  date: string;
  timeSlot: string;
  players: number;
  notes?: string | null;
  sentViaWhatsApp: boolean;
  createdAt: string;
}

export interface ApiPrintOrder {
  id: string;
  projectName: string;
  material: string;
  scale: string;
  fileLink?: string | null;
  uploadedFileUrl?: string | null;
  uploadedFileName?: string | null;
  notes?: string | null;
  status: string;
  createdAt: string;
}

export function usePublicConfigQuery() {
  return useQuery({
    queryKey: ["config", "public"],
    queryFn: () =>
      apiFetch<{ whatsappNumber: string }>("/api/config/public"),
    staleTime: 120_000,
  });
}

export function useProductsQuery() {
  return useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await apiFetch<{ products: Product[] }>("/api/products");
      return res.products;
    },
  });
}

export function useCategoriesQuery() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const res = await apiFetch<{ categories: CatalogCategoryItem[] }>(
        "/api/categories",
      );
      return res.categories;
    },
  });
}

export function usePromosQuery() {
  return useQuery({
    queryKey: ["promos"],
    queryFn: async () => {
      const res = await apiFetch<{ promos: PromoItem[] }>("/api/promos");
      return res.promos;
    },
  });
}

export function useEventsQuery() {
  return useQuery({
    queryKey: ["events"],
    queryFn: async () => {
      const res = await apiFetch<{ events: ApiEvent[] }>("/api/events");
      return res.events;
    },
  });
}

export function useMyOrdersQuery(enabled = true) {
  return useQuery({
    queryKey: ["orders", "mine"],
    enabled,
    queryFn: async () => {
      const res = await apiFetch<{ orders: ApiOrder[] }>("/api/orders/mine");
      return res.orders;
    },
  });
}

export function useMyPaintsQuery(enabled = true) {
  return useQuery({
    queryKey: ["paints"],
    enabled,
    queryFn: async () => {
      const res = await apiFetch<{ paints: CustomerPaint[] }>("/api/paints");
      return res.paints;
    },
  });
}

export function useMyReservationsQuery(enabled = true) {
  return useQuery({
    queryKey: ["reservations"],
    enabled,
    queryFn: async () => {
      const res = await apiFetch<{ reservations: ApiReservation[] }>(
        "/api/reservations",
      );
      return res.reservations;
    },
  });
}

export function useMyPrintOrdersQuery(enabled = true) {
  return useQuery({
    queryKey: ["print-orders"],
    enabled,
    queryFn: async () => {
      const res = await apiFetch<{ printOrders: ApiPrintOrder[] }>(
        "/api/print-orders",
      );
      return res.printOrders;
    },
  });
}

export function useAdminStaffQuery(enabled = true) {
  return useQuery({
    queryKey: ["admin", "staff"],
    enabled,
    queryFn: async () => {
      const res = await apiFetch<{ staff: StaffMember[] }>("/api/staff");
      return res.staff;
    },
  });
}

export function useAdminUsersQuery(enabled = true) {
  return useQuery({
    queryKey: ["admin", "users"],
    enabled,
    queryFn: async () => {
      const res = await apiFetch<{ users: ManagedUser[] }>("/api/users");
      return res.users;
    },
  });
}

export function usePettyCashQuery(enabled = true) {
  return useQuery({
    queryKey: ["admin", "petty-cash"],
    enabled,
    queryFn: () =>
      apiFetch<{
        entries: PettyCashEntry[];
        summary: { ingresos: number; egresos: number; balance: number };
      }>("/api/petty-cash"),
  });
}

export function useActivityLogsQuery(enabled = true) {
  return useQuery({
    queryKey: ["admin", "activity-logs"],
    enabled,
    queryFn: async () => {
      const res = await apiFetch<{ logs: ActivityLogEntry[] }>(
        "/api/activity-logs",
      );
      return res.logs;
    },
  });
}

export interface AnalyticsSummary {
  selectedMonth: string;
  availableMonths: string[];
  overview: {
    totalRevenueCOP: number;
    monthRevenueCOP: number;
    prevMonthRevenueCOP: number;
    monthGrowthPercent: number;
    totalOrders: number;
    monthOrdersCount: number;
    avgTicketCOP: number;
    totalPrintOrders: number;
    totalReservations: number;
  };
  byChannel: {
    online: number;
    pos: number;
  };
  byPaymentMethod: Array<{
    method: string;
    count: number;
    totalCOP: number;
  }>;
  monthlySeries: Array<{
    month: string;
    revenueCOP: number;
    ordersCount: number;
  }>;
  topProductsMonth: Array<{
    key: string;
    name: string;
    unitsSold: number;
    revenueCOP: number;
    ordersCount: number;
    store: string;
    category: string;
  }>;
  topProductsAllTime: Array<{
    key: string;
    name: string;
    unitsSold: number;
    revenueCOP: number;
    ordersCount: number;
    store: string;
    category: string;
  }>;
  bestOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    memberCode: string;
    channel: "online" | "pos";
    orderType: "compra" | "reserva";
    paymentMethod: string;
    itemsSummary: string;
    itemsCount: number;
    total: number;
    createdAt: string;
  }>;
  topCustomers: Array<{
    userId: string;
    name: string;
    email: string;
    memberCode: string;
    points: number;
    ordersCount: number;
    totalSpentCOP: number;
    monthSpentCOP: number;
    avgTicketCOP: number;
  }>;
  mostRequestedServices: {
    printByMaterial: Array<{ label: string; count: number }>;
    reservationByGame: Array<{ label: string; count: number }>;
  };
}

export function useAnalyticsQuery(month: string, enabled = true) {
  return useQuery({
    queryKey: ["admin", "analytics", month],
    enabled,
    queryFn: () =>
      apiFetch<AnalyticsSummary>(
        `/api/analytics?month=${encodeURIComponent(month)}`,
      ),
  });
}

export function useSuperAdminChangesQuery(
  filters: { status?: string; entityType?: string; action?: string } = {},
  enabled = true,
) {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.entityType) params.set("entityType", filters.entityType);
  if (filters.action) params.set("action", filters.action);
  const qs = params.toString();

  return useQuery({
    queryKey: ["superadmin", "changes", qs],
    enabled,
    queryFn: () =>
      apiFetch<{ changes: ChangeRecordItem[]; pendingCount: number }>(
        `/api/superadmin/changes${qs ? `?${qs}` : ""}`,
      ),
  });
}
