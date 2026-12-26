# NIMO-Travels — Admin Panel Enhancement Plan

> Based on full codebase audit of `/admin` and `/api/admin/*`.  
> Mandatory standards: [AGENTS.md](../AGENTS.md) — null safety & fallbacks, mobile/tablet/desktop responsive, **Font Awesome icons only**, all plans in `/plans/`.

## Stage 1 — P0 Security & Safety (Immediate)
- [x] Centralize `requireAdminSession()` in `src/lib/adminAuth.ts` (`admin` or `agent` role required; returns `401`/`403` JSON)
- [x] Protect every `/api/admin/*` route: `overview`, `dashboard`, `settings`, `cache/revalidate`, `enquiries/[id]`, `enquiries/[id]/convert`, `bookings/[id]`, `upload` (inline `getSession` role check), plus new `destinations`, `blogs`, `faqs`, `users/[id]` routes
- [x] Add branded **Admin Login Gate** on `/admin` when unauthenticated or logged in as `customer`
- [x] Add reusable **Delete Confirmation Modal** before destructive deletes

## Stage 2 — P1 Operator Workflows & Fulfillment
- [x] Support adding **Agent Replies (`communication[]`)** and **Shared/Internal Notes (`notes[]`)** from both Enquiry & Booking slide-over drawers (synced live to `/account/*`)
- [x] Add **Fulfillment quick-editors** inside Booking drawer (`Flights`, `Transfers`, `Visa status`, `Insurance` — `BookingFulfillmentEditor.tsx`, synced live to `/account/*` on save)
- [x] Add **1-click Duplicate Package** action on Packages table

## Stage 3 — P1 Full CRUD for Remaining Modules
- [x] **Destinations** CRUD (`POST`/`PATCH`/`DELETE` + edit form + `isTrending`/`isFeatured` toggles)
- [x] **Blogs & FAQs** CRUD (`POST`/`PATCH`/`DELETE` + edit forms + `published`/`draft` & `isActive` toggles + cache invalidation)
- [x] **Users & Agents** role management (`PATCH /api/admin/users/[id]`)
- [x] **Catalog (`Hotels`, `Activities`, `Transfers`)** CRUD powering `/plan-trip` (`src/app/api/admin/catalog/route.ts` + `CatalogPanel.tsx` with search, city filter, toggles & cache invalidation)

## Stage 4 — P2 UX, Analytics & Modularity
- [x] Decompose `src/app/admin/page.tsx` (`2,664` → `1,785` lines) into focused panel components (`adminTypes.ts`, `RevenueTrendChart.tsx`, `DashboardPanel.tsx`, `EnquiriesPanel.tsx`, `BookingsPanel.tsx`, `DestinationsPanel.tsx`, `CmsPanel.tsx`, `CatalogPanel.tsx`, `BookingFulfillmentEditor.tsx`)
- [x] Add **Payment Status**, **Agent**, and **Date Range** filters + table pagination (`10` rows/page with Reset button)
- [x] Add monthly **Revenue & Bookings Trend Chart** in Command Center (`RevenueTrendChart.tsx` with Revenue vs Bookings/Leads toggle)
- [x] Add Kanban quick stage move controls (`←` / `→` calling `PATCH /api/admin/enquiries/[id]`)
