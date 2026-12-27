# NIMO-Travels — Complete Platform Enhancements Plan

> Mandatory standards: [AGENTS.md](../AGENTS.md) — null safety & fallbacks, mobile/tablet/desktop responsive, **Font Awesome icons only**, all plans in `/plans/`.

## Batch A — Live SEO Engine & Security Hygiene
- [ ] Protect `plans/credentials.txt` in `.gitignore`
- [ ] Add `src/components/JsonLd.tsx` + schema builders in `src/lib/seo.ts` (`TravelAgency`, `TouristTrip`, `FAQPage`, `Article`, `BreadcrumbList`)
- [ ] Inject live JSON-LD into `/`, `/faqs`, `/packages/[slug]`, and `/blogs/[slug]`
- [ ] Add dynamic `generateMetadata()` to `/packages/[slug]` and `/blogs/[slug]`

## Batch B — True Dynamic Page Builder & Instant Preview
- [ ] Connect `HomeClient.tsx` `trending`, `discover-europe`, and `activities-middle-east` circles to live MongoDB `destinations` (with Figma fallback)
- [ ] Add `postMessage` instant draft preview between `PageBuilderPanel.tsx` and `HomeClient.tsx` (updates live while editing/dragging *before* Save)
- [ ] Add `src/components/PageHeroBanner.tsx` / wire sub-page `PageConfig.sections[0]` into `/packages`, `/about`, `/testimonials`, `/blogs`, `/faqs`

## Batch C — Admin Power Modules
- [ ] **Media Library Picker** (`GET /api/admin/media` + built-in picker modal in `ImageUploadField.tsx`)
- [ ] **Reviews & Testimonials Moderation** (`src/app/api/admin/reviews/route.ts` + `src/components/admin/ReviewsPanel.tsx` + sidebar tab)
- [ ] **Audit Log** (`src/models/AuditLog.ts` + `src/lib/audit.ts` + `GET /api/admin/audit` + viewer in Settings)
- [ ] Extend `Setting` branding + wire dynamic contact email/phone into `Footer.tsx`

## Batch D — Customer PDF Voucher & Notification Hooks
- [ ] Add **Download Voucher PDF** button in `AccountPortal.tsx` reusing `exportDetailPdf()`
- [ ] Add `src/lib/notifications.ts` pluggable email hook (`RESEND_API_KEY`-ready with safe dev fallback)

## Verification
- [ ] `node ./node_modules/typescript/bin/tsc --noEmit` exits `0`
- [ ] Verify RBAC (`401` unauth / `200` auth) for `/api/admin/media`, `/api/admin/reviews`, `/api/admin/audit`
- [ ] Verify live SSR & JSON-LD presence on `/`, `/faqs`, `/packages/[slug]`, `/blogs/[slug]`
