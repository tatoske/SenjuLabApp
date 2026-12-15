export interface AnalyticsOrderLine {
  productId: string | null;
  name: string;
  quantity: number;
  unitPrice: number;
  store?: "tienda" | "cafeteria" | "pinturas";
  category?: string;
}

export interface AnalyticsOrderInput {
  id: string;
  orderNumber: string;
  userId: string;
  userName: string;
  userEmail: string;
  memberCode: string;
  userPoints: number;
  channel: "online" | "pos";
  orderType: "compra" | "reserva";
  paymentMethod: string;
  total: number;
  createdAt: Date;
  items: AnalyticsOrderLine[];
}

export interface ProductRankingRow {
  key: string;
  name: string;
  unitsSold: number;
  revenueCOP: number;
  ordersCount: number;
  store: string;
  category: string;
}

export interface CustomerRankingRow {
  userId: string;
  name: string;
  email: string;
  memberCode: string;
  points: number;
  ordersCount: number;
  totalSpentCOP: number;
  monthSpentCOP: number;
  avgTicketCOP: number;
}

export interface MonthlySalesPoint {
  month: string; // YYYY-MM
  revenueCOP: number;
  ordersCount: number;
}

export function getMonthKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function getPreviousMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  return getMonthKey(d);
}

export function aggregateProductRanking(
  orders: AnalyticsOrderInput[],
): ProductRankingRow[] {
  const map = new Map<string, ProductRankingRow & { orderIds: Set<string> }>();

  for (const order of orders) {
    for (const item of order.items) {
      const key = item.productId || item.name.toLowerCase();
      const existing = map.get(key) ?? {
        key,
        name: item.name,
        unitsSold: 0,
        revenueCOP: 0,
        ordersCount: 0,
        store: item.store ?? "tienda",
        category: item.category ?? "General",
        orderIds: new Set<string>(),
      };

      existing.unitsSold += item.quantity;
      existing.revenueCOP += item.unitPrice * item.quantity;
      existing.orderIds.add(order.id);
      existing.ordersCount = existing.orderIds.size;
      map.set(key, existing);
    }
  }

  return Array.from(map.values())
    .map(({ orderIds: _ignored, ...rest }) => rest)
    .sort((a, b) => b.unitsSold - a.unitsSold || b.revenueCOP - a.revenueCOP);
}

export function aggregateCustomerRanking(
  orders: AnalyticsOrderInput[],
  selectedMonth: string,
): CustomerRankingRow[] {
  const map = new Map<string, CustomerRankingRow>();

  for (const order of orders) {
    const existing = map.get(order.userId) ?? {
      userId: order.userId,
      name: order.userName,
      email: order.userEmail,
      memberCode: order.memberCode,
      points: order.userPoints,
      ordersCount: 0,
      totalSpentCOP: 0,
      monthSpentCOP: 0,
      avgTicketCOP: 0,
    };

    existing.ordersCount += 1;
    existing.totalSpentCOP += order.total;
    if (getMonthKey(order.createdAt) === selectedMonth) {
      existing.monthSpentCOP += order.total;
    }
    existing.avgTicketCOP = Math.round(
      existing.totalSpentCOP / existing.ordersCount,
    );
    map.set(order.userId, existing);
  }

  return Array.from(map.values()).sort(
    (a, b) => b.totalSpentCOP - a.totalSpentCOP || b.ordersCount - a.ordersCount,
  );
}

export function buildAnalyticsSummary(params: {
  orders: AnalyticsOrderInput[];
  selectedMonth: string;
  printOrders: Array<{ material: string; scale: string; projectName: string }>;
  reservations: Array<{ gameType: string; players: number }>;
}) {
  const { orders, selectedMonth, printOrders, reservations } = params;
  const prevMonth = getPreviousMonthKey(selectedMonth);

  const monthOrders = orders.filter(
    (o) => getMonthKey(o.createdAt) === selectedMonth,
  );
  const prevMonthOrders = orders.filter(
    (o) => getMonthKey(o.createdAt) === prevMonth,
  );

  const totalRevenueCOP = orders.reduce((s, o) => s + o.total, 0);
  const monthRevenueCOP = monthOrders.reduce((s, o) => s + o.total, 0);
  const prevMonthRevenueCOP = prevMonthOrders.reduce((s, o) => s + o.total, 0);

  const monthGrowthPercent =
    prevMonthRevenueCOP > 0
      ? Math.round(
          ((monthRevenueCOP - prevMonthRevenueCOP) / prevMonthRevenueCOP) * 100,
        )
      : monthRevenueCOP > 0
        ? 100
        : 0;

  const avgTicketCOP =
    orders.length > 0 ? Math.round(totalRevenueCOP / orders.length) : 0;

  const topProductsAllTime = aggregateProductRanking(orders);
  const topProductsMonth = aggregateProductRanking(monthOrders);
  const topCustomers = aggregateCustomerRanking(orders, selectedMonth);

  const bestOrders = [...orders]
    .sort((a, b) => b.total - a.total || b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 10)
    .map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.userName,
      memberCode: o.memberCode,
      channel: o.channel,
      orderType: o.orderType,
      paymentMethod: o.paymentMethod,
      itemsSummary: o.items.map((i) => `${i.quantity}x ${i.name}`).join(", "),
      itemsCount: o.items.reduce((s, i) => s + i.quantity, 0),
      total: o.total,
      createdAt: o.createdAt.toISOString(),
    }));

  const byChannel = {
    online: orders.filter((o) => o.channel === "online").length,
    pos: orders.filter((o) => o.channel === "pos").length,
  };

  const paymentMap = new Map<string, { method: string; count: number; totalCOP: number }>();
  for (const o of orders) {
    const key = o.paymentMethod || "otro";
    const cur = paymentMap.get(key) ?? { method: key, count: 0, totalCOP: 0 };
    cur.count += 1;
    cur.totalCOP += o.total;
    paymentMap.set(key, cur);
  }

  // Monthly series: last 6 months up to selectedMonth
  const [selY, selM] = selectedMonth.split("-").map(Number);
  const monthlySeries: MonthlySalesPoint[] = [];
  for (let offset = 5; offset >= 0; offset--) {
    const d = new Date(selY, selM - 1 - offset, 1);
    const key = getMonthKey(d);
    const slice = orders.filter((o) => getMonthKey(o.createdAt) === key);
    monthlySeries.push({
      month: key,
      revenueCOP: slice.reduce((s, o) => s + o.total, 0),
      ordersCount: slice.length,
    });
  }

  // Custom requests & bookings breakdown
  const printByMaterial = new Map<string, number>();
  for (const po of printOrders) {
    printByMaterial.set(po.material, (printByMaterial.get(po.material) ?? 0) + 1);
  }

  const reservationByGame = new Map<string, number>();
  for (const r of reservations) {
    reservationByGame.set(
      r.gameType,
      (reservationByGame.get(r.gameType) ?? 0) + 1,
    );
  }

  const availableMonths = Array.from(
    new Set([selectedMonth, ...orders.map((o) => getMonthKey(o.createdAt))]),
  ).sort((a, b) => b.localeCompare(a));

  return {
    selectedMonth,
    availableMonths,
    overview: {
      totalRevenueCOP,
      monthRevenueCOP,
      prevMonthRevenueCOP,
      monthGrowthPercent,
      totalOrders: orders.length,
      monthOrdersCount: monthOrders.length,
      avgTicketCOP,
      totalPrintOrders: printOrders.length,
      totalReservations: reservations.length,
    },
    byChannel,
    byPaymentMethod: Array.from(paymentMap.values()).sort(
      (a, b) => b.totalCOP - a.totalCOP,
    ),
    monthlySeries,
    topProductsMonth: topProductsMonth.slice(0, 10),
    topProductsAllTime: topProductsAllTime.slice(0, 10),
    bestOrders,
    topCustomers: topCustomers.slice(0, 10),
    mostRequestedServices: {
      printByMaterial: Array.from(printByMaterial.entries()).map(
        ([label, count]) => ({ label, count }),
      ),
      reservationByGame: Array.from(reservationByGame.entries()).map(
        ([label, count]) => ({ label, count }),
      ),
    },
  };
}
