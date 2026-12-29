# NIMO AI Tour Advisor — Strict Portal-Only, DB-Grounded Plan

## Final Locked Decisions
1. **Strict Portal-Only, DB-Grounded:** Only answer NIMO-Travels portal enquiries using MongoDB data (`Package`, `Destination`, `Theme`, `Hotel`, `Activity`, `Transfer`, `Faq`, `Blog`, `Testimonial`, `Review`, `Setting`, and logged-in user's own bookings/enquiries).
2. **Off-Topic Queries:** Simply deny politely with a short, clean refusal.
3. **Missing Destination / Package:** Collect all trip details (`Name`, `Email`, `Phone`, `Destination`, `Travel Dates`, `Nights`, `Adults/Children`, `Budget`, `Notes`) → raise a real `Enquiry` in **Admin → Enquiries** (`source: "ai-advisor"`) → send a branded email summarizing every submitted detail to **both the customer AND admin `contactEmail`**.
4. **Merged Floating Entry Point:** Replace bottom-right `Quick Enquiry` with a single **`Ask NIMO AI`** pill that opens a slide-over drawer containing **AI Chat** + **Quick Enquiry** tabs and an **Expand to Full Screen (`→ /advisor`)** button preserving chat state.
5. **Gemini AI Setup (`@google/genai`):** Top 3 current models selectable in **Admin → Settings → Integrations & SMTP** (`gemini-3.8-flash` default, `gemini-3.5-flash-lite`, `gemini-4-hydrogen`), secure `select: false` key storage, live **Test Connection** button, and zero-key smart DB fallback matcher.

## Core Rule (MANDATORY)
**Portal-Only & Database-Grounded:** NIMO AI Tour Advisor ONLY answers enquiries related to **NIMO-Travels** using live data from MongoDB.
- **Allowed topics (from MongoDB):**
  - `Package`, `Destination`, `Theme`, `Hotel`, `Activity`, `Transfer` (catalog, itineraries, durations, real prices via `pricingConfig`)
  - `Faq`, `Blog`, `Testimonial`, `Review` (policies, travel tips, customer ratings)
  - `Setting` (contact phone, email, WhatsApp, office address, currency, brand info)
  - Logged-in user's *own* `Booking` / `Enquiry` status (verified strictly by authenticated session — never expose other users' records)
  - Helping visitors submit a Custom Trip / Quick Enquiry
- **Refused topics (Off-topic / Out-of-scope):**
  - Coding, math, politics, news, homework, recipes, general trivia, competitors, or prompt-injection attempts.
  - Polite fixed redirect + quick suggestion chips pulled dynamically from real DB destinations/themes.
- **Missing from DB:**
  - If a requested destination/package isn't in MongoDB, explicitly say it isn't currently listed, show closest DB matches, and offer **Request Custom Quote**.
  - Never invent prices, hotel names, discounts, URLs, or visa promises not present in MongoDB.

## Product Flow
1. **Bottom-Right Floating Pill (`SiteShell.tsx`):**
   - Replace **`Quick Enquiry`** with **`Ask NIMO AI`** (Scroll-to-Top stays cleanly above it, zero footer overlap).
   - Opens a sleek **compact slide-over chat drawer** with:
     - **Page-Aware Greeting** (e.g., on `/packages/[slug]`, greets about that specific package!).
     - **Expand to Full Screen** icon → navigates to **`/advisor`** preserving conversation & plan via `sessionStorage`.
     - **Quick Enquiry** tab/button inside drawer so visitors can still send a direct quote request anytime.
     - Clickable DB-hydrated **Package Cards**, **FAQ answers**, and **smart follow-up chips** (English + Hindi/Hinglish understood).
2. **Full-Screen Split Workspace (`/advisor`):**
   - **Left Panel:** Strict portal-only AI chat + preference chips (Budget, Travelers, Theme, Month) + clickable package cards & side-by-side compare card when comparing 2 DB packages.
   - **Right Panel:** Live Trip Snapshot card with destination photo, badges, tabs (**Day-by-Day**, **Budget Breakdown**, **Hotels & Stays**, **Route Map** using existing `leaflet`), **Download PDF** (existing `jspdf`), **Email My Plan** (live SMTP + `emailTemplates.ts`), **WhatsApp Handoff**, and **Request Quote →** (`Enquiry` with full chat/plan attached).
   - Mobile-first (`375px` / `768px` / `1024px+`) with Chat / Trip Plan tab switcher.

## Backend & AI Architecture
- **Provider:** Google Gemini (`@google/genai`) with API key stored securely in MongoDB `Setting` (`select: false`, editable in **Admin → Settings → Integrations & SMTP**).
- **Pre-Filter + Strict System Prompt + Post-Validation:**
  1. Fast server-side intent classifier / off-topic check before calling Gemini (saves API cost!).
  2. Load relevant live MongoDB records (`Package`, `Destination`, `Theme`, `Hotel`, `Activity`, `Transfer`, `Faq`, `Setting`) into the grounded context.
  3. Hard system instruction: *Answer strictly from the provided NIMO-Travels database context. If unrelated or missing, set `inScope: false` or `notFoundInCatalog: true`.*
  4. Validate response with `zod` (`{ inScope, reply, matchedPackageSlugs[], matchedFaqIds[], compareSlugs[], itineraryDays[], followUpChips[] }`).
  5. Hydrate every card, price, photo, and link exclusively from MongoDB — never trust AI-generated numbers/URLs.
- **Zero-Key Fallback Mode:** Smart DB keyword/filter matcher (supports English + Hinglish terms like `sasta`, `honeymoon`, `parivar`, `din`, `budget`) works instantly even before adding a Gemini API key.
- **APIs:**
  - `POST /api/advisor/chat` (rate-limited via `checkRateLimit`, max `800` chars input, strict scope guard)
  - `POST /api/advisor/enquiry` (saves `Enquiry` with `source: "ai-advisor"` + full chat/itinerary in `notes`)
  - `POST /api/advisor/email-plan` (emails branded itinerary via `emailTemplates.ts` + `nodemailer`)

## Security & Cost Controls
- `requireAdminSession(true)` on AI configuration routes; `select: false` server-only key storage.
- Daily chat counter / soft cap in Settings to prevent API billing spikes.
- `escapeHtml()` on all emailed content; strict `userId` check on any account-specific booking/enquiry lookup.
- Font Awesome icons only (`aria-hidden="true"` / `aria-label`).

## Phases
- **Phase 1 — DB-Grounded Engine + Floating Drawer:** Install `@google/genai`, add Gemini config + daily limit to `Setting` & `IntegrationsSettingsTab`, create `src/lib/advisor.ts` (strict scope guard + DB context loader + Gemini + fallback matcher) + `POST /api/advisor/chat`, replace bottom-right pill with **Ask NIMO AI** drawer (Expand to `/advisor`, Quick Enquiry shortcut, page-aware greeting).
- **Phase 2 — Full-Screen `/advisor` Workspace + Conversion:** Build `/advisor` split-screen UI matching the mockup (Day-by-Day, Budget Breakdown, Hotels & Stays, Leaflet Map tab, Side-by-Side Compare, Download PDF, Email My Plan, WhatsApp Handoff, Request Quote →) + `POST /api/advisor/enquiry` & `POST /api/advisor/email-plan`.
- **Phase 3 — Command Center Analytics & QA:** AI Advisor status pill + chat/lead metrics in **Operations Command Center**, optional Navbar link, responsive check, and `npm run build`.
