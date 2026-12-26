# Vacay Thrills — Full Figma Parity & Enhancement Plan

> **Source Design:** Figma — *Vacay Thrills (`theoverseastours`)*, page `UI UX` (`0:1`), band **`Final - 20/06/2025`**  
> **File Key:** `NLubWoeo38yOcOkXmc9LMp`  
> **Mandatory Standards:** Follow [AGENTS.md](../AGENTS.md) — strict null safety & fallbacks, desktop/tablet/mobile responsiveness, **Font Awesome icons only**, and zero temporary Figma URLs.

---

## Goal

Bring every screen of the Next.js + MongoDB **Vacay Thrills** app from "closely matched" to **pixel-accurate Figma parity** with full interactive polish, real maps, complete assets, and production-grade fallbacks.

---

## Phase 1 — Core Screens Parity & Missing Figma Assets

### 1.1 `Home-4` (`3401:4440`) — Complete Unique Imagery & Interactions
- Call `download_assets` / `get_design_context` on individual `Home-4` section sub-nodes to bypass the 20-image cap and download the remaining unique destination, activity, offer banner, and blog photos into `public/images/figma/`.
- Map each unique downloaded image to its exact Figma slot (Trending Destinations, Best Offers, Popular International Packages, Dual Promo Cards, Discover Europe, Special Packages, 3-Up Offer Banners, Themes, Solo Travelers, Popular Activities, Discover Middle East, Testimonials avatars, Travel Log Articles).
- Make the `Travel Tips By Rebecca` play button open a real video/preview modal instead of being static.
- Ensure every image has a safe fallback and descriptive `alt` text.

### 1.2 `List` (`3401:6718`) — Numbered Pagination & Filter Polish
- Add numbered pagination bar (`1 2 3 4 … N` + Prev/Next) with `"Showing results X–Y of Z"` footer matching Figma.
- Sync filter, sort, and page state cleanly to URL query params (`?destination=&theme=&sort=&page=`).
- Add graceful empty, loading skeleton, and error-recovery states.

### 1.3 `Package Details` (`3401:7109`, `3401:7686`, `3401:8019`, `3401:8296`)
- Add the **left-side vertical city & day route timeline** inside the `Itinerary` tab matching Figma (`Krabi` → `Phuket` with clickable day anchors that scroll/highlight the corresponding day card).
- Add image gallery lightbox viewer on photo click.
- Add interactive review submission form inside the `Reviews` tab (POST to MongoDB with fallback feedback).
- Wire `Customize Trip` to clone the package's itinerary days and stops straight into `/plan-trip`.

### 1.4 `My Bookings` & `My Enquiries` Full 8-Tab Detail Suites
- Extract exact Figma layouts for:
  - `My Booking Detail` (`3443:9147`, `3446:10050`, `3446:10792`, `3446:11110`, `3447:11512`, `3450:12120`, `3471:1961`, `3486:9218`, `3486:9612`, `3486:9930`)
  - `My Enquiries Detail` (`3486:10386`, `3486:10613`, `3486:10942`, `3486:11280`, `3486:11552`, `3486:11817`, `3486:12051`, `3486:12972`)
- Upgrade all 8 detail tabs (`Itineraries`, `Travellers`, `Flights`, `Transfer`, `Visa`, `Insurance`, `Communication`, `Notes`) with:
  - Add/edit forms for Travellers & Notes
  - Document upload/download UI (tickets, visas, insurance PDFs, passports) with strict null checks
  - Persistent Communication chat backed by MongoDB APIs

### 1.5 `My Profile` (`3513:1835`)
- Pull exact Figma screenshot & design context for `3513:1835`.
- Match layout for personal info, avatar upload, password update, saved travellers manager, and currency preference.

---

## Phase 2 — Content & Marketing Pages (Frame-by-Frame Figma Match)

Fetch `get_screenshot` + `get_design_context` + assets for each Figma frame and rebuild each page to match exactly:

| Route | Figma Node ID | Key Parity Deliverables |
| :--- | :--- | :--- |
| `/about` | `3451:12946` | Exact hero, story blocks, stats, team/awards sections, and unique Figma assets |
| `/contact` | `3416:3738` | Exact hero, contact cards, inquiry form layout, embedded map section |
| `/testimonials` | `3462:1882` | Exact featured quote layout, rating summary, review cards grid & filters |
| `/blogs` | `3485:1814` | Exact hero, category filter pills, featured article, 3-column grid & pagination |
| `/blogs/[slug]` | `3485:2886` | Exact article hero, author/meta bar, body typography, share buttons, related posts |
| `/faqs` | `3496:3878` | Exact hero, search bar, category tabs, accordion styling |

---

## Phase 3 — Real Interactive Map in Trip Planner (`/plan-trip`)

- Install **`leaflet`**, **`@types/leaflet`** (and optionally `react-leaflet` compatible with React 19, or a clean vanilla Leaflet ref wrapper component for zero hydration/peer-dep issues).
- Replace the stylized SVG map in [PlanTripClient.tsx](../src/components/PlanTripClient.tsx) with a live **OpenStreetMap + Leaflet** map:
  - Numbered orange `#eb662b` city markers for each stop in `stops[]`
  - Auto-fitted bounds & dashed route polyline connecting stops in order
  - Distance & approximate travel time calculation (Haversine or OSRM routing with graceful offline fallback)
  - Click-to-focus markers synchronized with the left city stop list
  - Responsive mobile toggle (`Form / Map`) so the planner works cleanly at `375px` and `768px`
- Also verify `Add Hotel` (`3401:3080`) and `Add Activity` (`3401:3670`) picker modals match their Figma layouts with search/filter inside the modal.

---

## Phase 4 — Null Safety, Responsiveness & QA Audit

- **Null safety sweep:** audit all components & API routes for optional chaining (`?.`), nullish coalescing (`??`), safe array guards, image fallbacks, numeric guards (`Number(x) || 0`), and `try/catch` error handling.
- **Responsive sweep:** verify `375px` (mobile), `768px` (tablet), `1024px` (laptop), and `1440px` (desktop) — zero horizontal overflow, touch-friendly controls, scrollable tables/modals.
- **Font Awesome sweep:** confirm zero `lucide-react`, zero emoji UI icons, zero ad-hoc inline UI icon SVGs; all decorative icons have `aria-hidden="true"`.
- **Asset sweep:** verify every `/images/figma/*` and `/svg/figma/*` file referenced in code exists and is non-empty, with zero temporary Figma MCP URLs.
- **Final Build Check:** run `npm run build` and confirm 0 TypeScript/lint/build errors across all routes.

---

## Execution Order

1. **Phase 1.1 – 1.3** (`Home-4` assets, `List` pagination, `Package Details` timeline & reviews)
2. **Phase 3** (Real Leaflet interactive map in `/plan-trip`)
3. **Phase 1.4 – 1.5** (`My Booking Detail`, `My Enquiries Detail`, `My Profile`)
4. **Phase 2** (`About Us`, `Contact Us`, `Testimonials`, `Blogs`, `Blog Detail`, `FAQ`)
5. **Phase 4** (Full AGENTS.md compliance audit + `npm run build`)
