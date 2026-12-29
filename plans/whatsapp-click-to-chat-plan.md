# WhatsApp Click-to-Chat Integration Plan (Option 1)

## Overview
Add instant, zero-API-setup **WhatsApp Click-to-Chat (`wa.me`)** links across **NIMO-Travels** powered by the existing `whatsappNumber` field in **Admin → Settings → Brand & Contact**.

## Core Rules (AGENTS.md)
- **Single source of truth:** `whatsappNumber` from MongoDB `Setting` (also fetched via `/api/site-layout` on the storefront and `brandSettings.whatsappNumber` in Admin).
- **Null safety:** Hide storefront WhatsApp buttons cleanly if no valid number (`>= 8` digits) is configured.
- **Icons:** Font Awesome `faWhatsapp` (`@fortawesome/free-brands-svg-icons`), `faPhone`, `faEnvelope` only.
- **Responsive & accessible:** Touch-friendly `min-h-[40px]` targets, explicit `aria-label`, `target="_blank" rel="noopener noreferrer"`.

## Touchpoints
1. **Shared helper (`src/lib/whatsapp.ts`):**
   - `cleanWhatsAppDigits(raw)` — strips non-digits safely.
   - `buildWhatsAppUrl(phone, message)` — builds encoded `https://wa.me/{digits}?text=...` or returns `""` if invalid.
   - Pre-built message formatters for Package enquiries, AI Advisor handoffs, Contact page, and Admin client follow-ups (`VT-ENQ-...` / `VT-BK-...`).
2. **Package Detail Page (`src/components/PackageDetailClient.tsx`):**
   - Add soft-green **`Ask on WhatsApp`** button beneath booking CTA, pre-filled with package title, nights/days, and live price in active currency.
3. **Ask NIMO AI Drawer (`src/components/AdvisorDrawer.tsx`):**
   - Add **`Continue on WhatsApp →`** action pill when a WhatsApp number is available (from chat API `contact.whatsappNumber` or `/api/site-layout`), sending the visitor's latest matched package or conversation snippet.
4. **Admin Enquiries & Bookings Drawers (`src/app/admin/page.tsx`):**
   - Add **`Call`**, **`Email`**, and **`WhatsApp Client`** buttons inside both `selectedEnq` and `selectedBk` drawers using `customerPhone` / `customerEmail`, with a pre-filled follow-up message containing the reference code and trip title.
5. **Contact Page (`src/components/ContactClient.tsx`):**
   - Wire direct **`Chat on WhatsApp`** action button using the configured WhatsApp number.

## Verification
- `node ./node_modules/typescript/bin/tsc --noEmit` → `TSC_EXIT=0`.
- Verify helper safely returns `""` for empty/short numbers and properly encodes special characters.
