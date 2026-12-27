# NIMO-Travels — Page Builder & SEO Manager Plan

> Mandatory standards: [AGENTS.md](../AGENTS.md) — null safety & fallbacks, mobile/tablet/desktop responsive, **Font Awesome icons only**, all plans in `/plans/`.

## Confirmed Scope
1. **Drag-and-drop reordering** (plus `↑` / `↓` buttons for touch/keyboard accessibility).
2. **Full section customization:** edit copy/headings/badges/CTAs/images **AND** item limits & data filters (`limit`, `filterTag`).
3. **`/` is Home** with all **16 existing homepage sections** reorderable & toggleable, plus **SEO & visibility/intro settings for all 8 public pages** (`/`, `/packages`, `/plan-trip`, `/about`, `/contact`, `/testimonials`, `/blogs`, `/faqs`).
4. **Save & Preview** (opens live page in new tab) **AND** a **live Preview right sidebar** inside `/admin` with Desktop/Mobile viewport toggle and auto-refresh on Save.

## Implementation Checklist
- [x] `src/models/PageConfig.ts` — Mongoose schema for per-page SEO + ordered sections (exported from `src/models/index.ts`)
- [x] `src/lib/pageDefaults.ts` — Default configs for all 8 pages & all 16 Home (`/`) sections matching current Figma copy/assets
- [x] `src/lib/cache.ts` & `src/lib/queries.ts` — Add `CACHE_TAGS.pages` + cached `getPageConfig(slug)` / `getAllPageConfigs()`
- [x] `src/app/api/admin/pages/route.ts` — RBAC-protected `GET`, `PUT`, `POST` (reset) with automatic cache & path invalidation
- [x] `src/lib/seo.ts`, `src/app/sitemap.ts`, `src/app/robots.ts` — Dynamic Next.js `Metadata`, sitemap, and robots.txt
- [x] `src/components/admin/PageBuilderPanel.tsx` — Drag-and-drop section manager, inline content/filter editors, SEO & OG editor, Google Search preview, SEO checklist, Save & Preview, and right-hand Live Preview sidebar
- [x] Wire **Pages & SEO** nav item into `src/app/admin/page.tsx`
- [x] Connect `src/app/page.tsx` + `src/components/HomeClient.tsx` to render all 16 sections dynamically from `PageConfig`
- [x] Add `generateMetadata()` to `/packages`, `/plan-trip`, `/about`, `/contact`, `/testimonials`, `/blogs`, `/faqs`
- [x] Verify TypeScript (`tsc --noEmit`), RBAC (`401` unauth / `200` auth), live `/sitemap.xml`, `/robots.txt`, and `/` SSR
