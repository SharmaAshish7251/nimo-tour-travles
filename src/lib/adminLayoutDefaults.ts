export type DashboardWidgetId = "integrations" | "kpis" | "chart" | "insights" | "feed";
export type KpiCardId = "revenue" | "avgBooking" | "conversion" | "outstanding";
export type InsightCardId = "alerts" | "pipeline" | "destinations";
export type SidebarGroupId = "overview" | "sales" | "catalog" | "content" | "admin";

export interface OrderedToggleItem<T extends string = string> {
  id: T;
  enabled: boolean;
}

export interface AdminLayoutConfig {
  dashboardWidgets: OrderedToggleItem<DashboardWidgetId>[];
  kpiOrder: OrderedToggleItem<KpiCardId>[];
  insightOrder: OrderedToggleItem<InsightCardId>[];
  sidebarGroups: SidebarGroupId[];
  sidebarItemOrder: Record<SidebarGroupId, string[]>;
  defaultDateRange: "all" | "30d" | "90d" | "ytd";
  defaultFeedTab: "bookings" | "enquiries" | "alerts";
  compactMode: boolean;
}

export const WIDGET_LABELS: Record<DashboardWidgetId, string> = {
  integrations: "API Integration Status Banner",
  kpis: "Performance Snapshot (KPI Cards)",
  chart: "Monthly Revenue & Bookings Chart",
  insights: "Alerts, Pipeline & Destinations Row",
  feed: "Active Bookings & Enquiries Feed",
};

export const KPI_LABELS: Record<KpiCardId, string> = {
  revenue: "Total Revenue (TTV)",
  avgBooking: "Avg Booking Value",
  conversion: "Conversion Rate",
  outstanding: "Outstanding Balance",
};

export const INSIGHT_LABELS: Record<InsightCardId, string> = {
  alerts: "Urgent / Action Required",
  pipeline: "Enquiry Sales Pipeline",
  destinations: "Packages by Destination",
};

export const SIDEBAR_GROUP_LABELS: Record<SidebarGroupId, string> = {
  overview: "Overview",
  sales: "Sales & Operations",
  catalog: "Catalog & Inventory",
  content: "Website & Content",
  admin: "Administration",
};

export const DEFAULT_ADMIN_LAYOUT: AdminLayoutConfig = {
  dashboardWidgets: [
    { id: "integrations", enabled: true },
    { id: "kpis", enabled: true },
    { id: "chart", enabled: true },
    { id: "insights", enabled: true },
    { id: "feed", enabled: true },
  ],
  kpiOrder: [
    { id: "revenue", enabled: true },
    { id: "avgBooking", enabled: true },
    { id: "conversion", enabled: true },
    { id: "outstanding", enabled: true },
  ],
  insightOrder: [
    { id: "alerts", enabled: true },
    { id: "pipeline", enabled: true },
    { id: "destinations", enabled: true },
  ],
  sidebarGroups: ["overview", "sales", "catalog", "content", "admin"],
  sidebarItemOrder: {
    overview: ["dashboard"],
    sales: ["enquiries", "bookings", "advisor"],
    catalog: ["destinations", "packages", "catalog"],
    content: ["pages", "layout", "media", "cms", "instagram", "reviews"],
    admin: ["users", "settings"],
  },
  defaultDateRange: "all",
  defaultFeedTab: "bookings",
  compactMode: false,
};

export function getDefaultAdminLayout(): AdminLayoutConfig {
  return JSON.parse(JSON.stringify(DEFAULT_ADMIN_LAYOUT));
}

function mergeOrderedToggles<T extends string>(
  raw: unknown,
  defaults: OrderedToggleItem<T>[]
): OrderedToggleItem<T>[] {
  const validIds = new Set(defaults.map((d) => d.id));
  const seen = new Set<T>();
  const out: OrderedToggleItem<T>[] = [];

  if (Array.isArray(raw)) {
    for (const entry of raw) {
      const id = String((entry as any)?.id ?? "") as T;
      if (!validIds.has(id) || seen.has(id)) continue;
      seen.add(id);
      out.push({ id, enabled: (entry as any)?.enabled !== false });
    }
  }
  for (const d of defaults) {
    if (!seen.has(d.id)) out.push({ ...d });
  }
  return out;
}

export function normalizeAdminLayout(raw?: any): AdminLayoutConfig {
  const def = getDefaultAdminLayout();
  const r = raw && typeof raw === "object" ? raw : {};

  const validGroups = new Set<SidebarGroupId>(def.sidebarGroups);
  const seenGroups = new Set<SidebarGroupId>();
  const sidebarGroups: SidebarGroupId[] = [];
  if (Array.isArray(r.sidebarGroups)) {
    for (const g of r.sidebarGroups) {
      const id = String(g) as SidebarGroupId;
      if (!validGroups.has(id) || seenGroups.has(id)) continue;
      seenGroups.add(id);
      sidebarGroups.push(id);
    }
  }
  for (const g of def.sidebarGroups) {
    if (!seenGroups.has(g)) sidebarGroups.push(g);
  }

  const sidebarItemOrder: Record<SidebarGroupId, string[]> = { ...def.sidebarItemOrder };
  for (const g of def.sidebarGroups) {
    const defItems = def.sidebarItemOrder[g];
    const valid = new Set(defItems);
    const seen = new Set<string>();
    const rawItems = r.sidebarItemOrder?.[g];
    const merged: string[] = [];
    if (Array.isArray(rawItems)) {
      for (const it of rawItems) {
        const s = String(it);
        if (!valid.has(s) || seen.has(s)) continue;
        seen.add(s);
        merged.push(s);
      }
    }
    for (const d of defItems) {
      if (!seen.has(d)) merged.push(d);
    }
    sidebarItemOrder[g] = merged;
  }

  const rangeRaw = String(r.defaultDateRange ?? "all");
  const defaultDateRange =
    rangeRaw === "30d" || rangeRaw === "90d" || rangeRaw === "ytd" ? rangeRaw : "all";

  const feedRaw = String(r.defaultFeedTab ?? "bookings");
  const defaultFeedTab =
    feedRaw === "enquiries" || feedRaw === "alerts" ? feedRaw : "bookings";

  return {
    dashboardWidgets: mergeOrderedToggles(r.dashboardWidgets, def.dashboardWidgets),
    kpiOrder: mergeOrderedToggles(r.kpiOrder, def.kpiOrder),
    insightOrder: mergeOrderedToggles(r.insightOrder, def.insightOrder),
    sidebarGroups,
    sidebarItemOrder,
    defaultDateRange,
    defaultFeedTab,
    compactMode: Boolean(r.compactMode),
  };
}
