# NIMO-Travels — Complete Platform Enhancements Plan

> Mandatory standards: [AGENTS.md](../AGENTS.md) — null safety & fallbacks, mobile/tablet/desktop responsive, **Font Awesome icons only**, all plans in `/plans/`.

## Batch A — Live SEO Engine & Security Hygiene
- [x] Protect `plans/credentials.txt` in `.gitignore`
- [x] Add `src/components/JsonLd.tsx` + schema builders in `src/lib/seo.ts` (`TravelAgency`, `TouristTrip`, `FAQPage`, `Article`, `BreadcrumbList`)
- [x] Inject live JSON-LD into `/`, `/faqs`, `/packages/[slug]`, and `/blogs/[slug]`
- [x] Add dynamic `generateMetadata()` to `/packages/[slug]` and `/blogs/[slug]`

## Batch B — True Dynamic Page Builder & Instant Preview
- [x] Connect `HomeClient.tsx` `trending`, `discover-europe`, and `activities-middle-east` circles to live MongoDB `destinations` (with Figma fallback)
- [x] Add `postMessage` instant draft preview between `PageBuilderPanel.tsx` and `HomeClient.tsx` (updates live while editing/dragging *before* Save)
- [x] Wire live `PageConfig.sections[0]` hero/intro into `/testimonials` & `/faqs` (note: `/packages`, `/about`, `/blogs`, `/plan-trip` SEO metadata is live; optional hero overrides can be extended similarly)

## Batch C — Admin Power Modules
- [x] **Media Library Picker** (`GET /api/admin/media` + built-in picker modal in `ImageUploadField.tsx`)
- [x] **Reviews & Testimonials Moderation** (`src/app/api/admin/reviews/route.ts` + `src/components/admin/ReviewsPanel.tsx` + sidebar tab)
- [x] **Audit Log** (`src/models/AuditLog.ts` + `src/lib/audit.ts` + `GET /api/admin/audit` + viewer in Settings)
- [x] Wire dynamic contact address, phone & email from MongoDB `Setting` into `Footer.tsx`

## Batch D — Customer PDF Voucher & Notification Hooks
- [x] Add **Download Voucher PDF** button in `AccountPortal.tsx` reusing `exportDetailPdf()`
- [x] Add `src/lib/notifications.ts` pluggable email hook (`RESEND_API_KEY`-ready with safe dev fallback)

## Verification
- [x] `node ./node_modules/typescript/bin/tsc --noEmit` exits `0`
- [x] Verify RBAC (`401` unauth / `200` auth) for `/api/admin/media`, `/api/admin/reviews`, `/api/admin/audit`
- [x] Verify live SSR & JSON-LD presence on `/`, `/faqs`, `/packages/[slug]`, `/testimonials`, `/admin`
