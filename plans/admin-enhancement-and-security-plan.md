# NIMO-Travels — Admin Enhancement, Security Audit & Bug Fix Plan

> **Status:** All 4 phases complete (`TSC_EXIT=0`)  
> **Created:** 2026-12-28  
> **Scope:** Security hardening, verified bug fixes, admin panel enhancements, and architecture cleanup across `src/app/admin/`, `src/components/admin/`, `src/app/api/`, `src/lib/`, and `next.config.ts`.

---

## 1. Security & Bug Audit Findings (Verified Against Source)

### Already Verified Safe
- `src/components/JsonLd.tsx` escapes `<` as `\u003c` before `dangerouslySetInnerHTML`.
- `src/lib/useLivePageConfig.ts`, `src/components/HomeClient.tsx`, `src/components/Navbar.tsx`, and `src/components/Footer.tsx` all verify `event.origin === window.location.origin` in `postMessage` listeners.
- Passwords use `bcryptjs` (cost 10) and `overview`/`users` queries exclude `-passwordHash`.
- Zero usage of `eval()`, `new Function()`, `innerHTML`, or `rejectUnauthorized: false` in `src/`.
- All `/api/admin/*` routes enforce admin/agent auth (one uses `getSession()` directly instead of `requireAdminSession()`).

### Critical & High Issues Found

| ID | Severity | Location | Finding |
|---|---|---|---|
| **SEC-1** | **Critical** | `src/lib/auth.ts` | Hardcoded fallback JWT secret (`"nimo-travels-dev-secret-change-in-production-2025"`) used even when `NODE_ENV === "production"`. Allows forged `admin` session cookies if `JWT_SECRET` is unset. |
| **SEC-2** | **High** | `src/app/api/bookings/route.ts` | Unauthenticated `POST /api/bookings` trusts client-supplied `totalPriceBase` (tamperable to `₹1` or negative), auto-marks `paymentStatus: "partial"` with `paidAmountBase: 25%` without payment verification, and falls back to hardcoded `"Ajay Khanna" / "ajay@example.com"`. |
| **SEC-3** | **High** | `src/app/api/auth/login/route.ts`, `src/app/api/auth/register/route.ts` | Deactivated users (`isActive: false`) can still log in and retain valid JWTs; emails are not `.trim()`med; no password min-length/email validation; no login brute-force rate limiting. |
| **SEC-4** | **High** | `src/app/api/packages/[slug]/reviews/route.ts` | Unauthenticated `POST` auto-publishes reviews with `status: "approved"` instead of `"pending"`, has no rate limit, no max-length cap, and doesn't verify the package slug exists. |
| **SEC-5** | **High** | `src/app/api/packages/route.ts`, `src/app/api/packages/[slug]/route.ts`, `src/app/api/trips/route.ts` | Endpoints spread raw `...body` into Mongoose (mass assignment). `POST /api/packages` also checks `getSession()` instead of `requireAdminSession()`. |
| **SEC-6** | **Medium** | `src/app/api/admin/upload/route.ts` | Uses manual `getSession()` (`403` instead of `401` when logged out), relies only on client `file.type` header without magic-byte verification, and lacks audit logging. |
| **SEC-7** | **Medium** | `src/app/api/admin/users/[id]/route.ts` | No self-demotion or self-deactivation guard — an admin can lock themselves out. |
| **SEC-8** | **Medium** | `next.config.ts` | Missing HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`). Keep `SAMEORIGIN` so Admin live preview iframes continue working. |
| **SEC-9** | **Medium** | `src/app/api/admin/bookings/[id]/route.ts`, `enquiries/[id]/route.ts`, `users/[id]/route.ts`, `enquiries/[id]/convert/route.ts`, `blogs/route.ts`, `destinations/route.ts`, `faqs/route.ts`, `catalog/route.ts`, `reviews/route.ts` | Missing `mongoose.isValidObjectId(id)` validation (malformed IDs return `500` instead of `400`). Missing status/paymentStatus enum whitelists on bookings & enquiries. |
| **SEC-10** | **Low** | `src/app/api/auth/logout/route.ts` | Mirror identical cookie flags (`httpOnly`, `sameSite: "lax"`, `secure` in prod, `path: "/"`) when clearing session cookie. |

### Verified Functional Bugs

| ID | Location | Bug |
|---|---|---|
| **BUG-1** | `src/app/api/packages/[slug]/route.ts:70` | `DELETE` builds `{ $or: [{ slug }, { _id: slug.match(...) ? slug : undefined }] }`, passing `{ _id: undefined }` to Mongoose when deleting by slug. |
| **BUG-2** | `src/app/api/admin/enquiries/[id]/convert/route.ts` | No check for `enquiry.status === "converted" || enquiry.convertedBookingId` — double-clicking creates duplicate bookings. |
| **BUG-3** | `src/app/api/bookings/route.ts`, `enquiries/route.ts`, `trips/route.ts`, `reviews/route.ts` | On database failure, returns HTTP `201` with `offlinePreview: true`, masking real save failures so users believe submissions were stored. |
| **BUG-4** | `src/app/api/admin/cache/revalidate/route.ts` | Not wrapped in `try/catch`. |
| **BUG-5** | `src/app/api/admin/*` | Only 3 routes (`pages`, `reviews`, `site-layout`) call `logAdminAction()`; remaining mutations are absent from the Admin Activity Log. |

---

## 2. Phased Implementation Plan

### Phase 1 — Security Hardening & Bug Fixes (P0 · Effort: M) ✅
1. **Shared Security Helpers (new files)**
   - [x] Create `src/lib/validators.ts`: `isValidObjectId()`, enum sets (`BOOKING_STATUSES`, `PAYMENT_STATUSES`, `ENQUIRY_STATUSES`, `USER_ROLES`), `pickAllowedFields()`, `isValidEmail()`, `detectImageMime(buffer)` (JPEG/PNG/WebP magic-byte check).
   - [x] Create `src/lib/rateLimit.ts`: lightweight sliding-window in-memory rate limiter (`checkRateLimit(key, limit, windowMs)`) for login, register, and public reviews.
2. **Auth & Session Hardening**
   - [x] `src/lib/auth.ts`: Fail closed (throw error) in production if `JWT_SECRET` is unset; allow dev fallback only when `NODE_ENV !== "production"`.
   - [x] `src/app/api/auth/login/route.ts`: Trim email, apply rate limit, block `user.isActive === false` with HTTP `403`.
   - [x] `src/app/api/auth/register/route.ts`: Trim email, validate email format + password length `>= 8`, apply rate limit, enforce `role: "customer"`.
   - [x] `src/app/api/auth/logout/route.ts`: Match `httpOnly`, `sameSite: "lax"`, `secure: process.env.NODE_ENV === "production"`, `path: "/"` flags.
   - [x] `src/app/api/admin/users/[id]/route.ts`: Block self-demotion and self-deactivation, validate `ObjectId`, log audit action.
3. **Input Validation, Mass-Assignment & Route Bug Fixes**
   - [x] `src/app/api/packages/route.ts`: Use `requireAdminSession()` on `POST`, replace `...body` with explicit allowlist, add `logAdminAction()`.
   - [x] `src/app/api/packages/[slug]/route.ts`: Fix `DELETE` `{ _id: undefined }` bug (**BUG-1**), replace `...body` on `PATCH` with allowlist, use `requireAdminSession()`, add `logAdminAction()`.
   - [x] `src/app/api/trips/route.ts`: Replace `...body` with explicit allowlist; return `503` instead of fake `201` on DB error (**BUG-3**).
   - [x] `src/app/api/bookings/route.ts`: Require customer name/email/phone, recompute price server-side from package + pricing config when `packageSlug` is provided (reject `<= 0`), default `paymentStatus: "unpaid"` and `paidAmountBase: 0`, remove hardcoded `"Ajay Khanna"` fallback, return `503` on DB failure (**SEC-2**, **BUG-3**).
   - [x] `src/app/api/enquiries/route.ts`: Validate required fields and return `503` on DB failure (**BUG-3**).
   - [x] `src/app/api/packages/[slug]/reviews/route.ts`: Default `status: "pending"`, enforce max lengths + rate limit, verify package exists, return `503` on DB failure (**SEC-4**, **BUG-3**).
   - [x] `src/app/api/admin/enquiries/[id]/convert/route.ts`: Guard against duplicate conversion (`409 Conflict` if already converted), validate `ObjectId`, log audit action (**BUG-2**).
   - [x] `src/app/api/admin/upload/route.ts`: Switch to `requireAdminSession()`, validate image magic bytes via `detectImageMime()`, log audit action (**SEC-6**).
   - [x] `src/app/api/admin/cache/revalidate/route.ts`: Wrap in `try/catch` and log audit action (**BUG-4**).
   - [x] `src/app/api/admin/bookings/[id]/route.ts`, `enquiries/[id]/route.ts`, `blogs/route.ts`, `destinations/route.ts`, `faqs/route.ts`, `catalog/route.ts`, `reviews/route.ts`, `settings/route.ts`: Validate `ObjectId` (return `400`), whitelist enums (`bookings`, `enquiries`), add `logAdminAction()` (**SEC-9**, **BUG-5**).
4. **HTTP Security Headers**
   - [x] `next.config.ts`: Add `headers()` returning `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
5. **Audit Log Panel Upgrade**
   - [x] `src/components/admin/AuditLogPanel.tsx`: Add search input, action/entity filter dropdown, and pagination.

### Phase 2 — Missing Core Admin Workflows (P1 · Effort: L) ✅
1. **Media Library Manager**
   - [x] `src/app/api/admin/media/route.ts`: Add admin-only `DELETE` handler (path-traversal safe strictly inside `public/uploads/`, audit logged) + usage-count check.
   - [x] Create `src/components/admin/MediaLibraryPanel.tsx` and wire **Media Library** tab into `src/app/admin/page.tsx` (search, folder filter, preview grid, copy URL, upload button, delete confirmation).
2. **Operations CRUD & Notifications**
   - [x] Add admin-only `DELETE` handlers + UI actions for Enquiries, Bookings, and Users (with self-delete guard).
   - [x] Add **+ Create Booking / Enquiry** modal for phone/walk-in customers.
   - [x] Wire `src/lib/notifications.ts` (non-blocking) on enquiry conversion, status changes, and admin drawer replies.
3. **Bulk Actions**
   - [x] Add multi-select checkboxes + floating bulk action toolbar in `EnquiriesPanel.tsx` and `BookingsPanel.tsx` (API also supports `packages`).
4. **Global Search & Command Palette (`Ctrl+K`)**
   - [x] Create `src/components/admin/CommandPalette.tsx` searching packages, bookings, enquiries, customers, destinations, blogs, and tab shortcuts.

### Phase 3 — UX, Safety Nets & Settings Completeness (P2 · Effort: M) ✅
1. **Unsaved-Changes Guards**
   - [x] Add `beforeunload` listener when drafts are dirty in `PageBuilderPanel.tsx`, `HeaderFooterPanel.tsx`, and Settings (`admin/page.tsx`).
2. **Keyboard Accessibility (`Escape`)**
   - [x] Close Enquiry drawer, Booking drawer, Mobile nav, Quick Create modal, and Delete confirmation modal on `Escape` in `src/app/admin/page.tsx`.
3. **Full URL Query Sync**
   - [x] Mirror sub-views into URL query params (`?sub=` for Header & Footer, `?catalog=`, `?reviews=`, `?view=`, `?pkg=`).
4. **Undo / Reset Confirmation**
   - [x] Add **Revert Saved** button in `PageBuilderPanel.tsx` and confirmation before **Reset to Factory Defaults** in `PageBuilderPanel.tsx` and `HeaderFooterPanel.tsx`.
5. **SLA & Departure Alerts on Dashboard**
   - [x] Highlight enquiries untouched for `>24h` and bookings departing within 7 days with unpaid balances or missing flights inside `DashboardPanel.tsx`.
6. **Extended Site Settings & `metadataBase`**
   - [x] Add `siteUrl`, `whatsappNumber`, `gstNumber`, and `invoiceFooter` to `Setting`, `/api/admin/settings`, `/api/settings/pricing`, and Settings panel.
   - [x] Set `metadataBase: new URL(getSiteUrl())` in `src/app/layout.tsx` to eliminate the Next.js metadata warning.

### Phase 4 — Performance & Maintainability (P3 · Effort: L) ✅
1. **Modularize `src/app/admin/page.tsx`**
   - [x] Extracted `PackagesPanel.tsx` (with bulk Publish/Draft/Archive/Bestseller/Popular actions), `UsersPanel.tsx`, and `ConfirmDeleteModal.tsx`.
2. **Scalable Aggregations & Pagination**
   - [x] Replaced unbounded `.find()` KPI math in `src/app/api/admin/overview/route.ts` with MongoDB `$group` aggregations & `countDocuments()`, capping list payloads at 500 records.
3. **Remove Dead Route**
   - [x] Removed unused `src/app/api/admin/dashboard/route.ts` (which also contained hardcoded mock fallback numbers).

---

## 3. Verification Checklist (After Each Phase)
- `node ./node_modules/typescript/bin/tsc --noEmit` exits with `0`.
- Test unauthenticated access to `/api/admin/*` returns `401`, customer role returns `403`.
- Test malformed ObjectId (e.g., `/api/admin/bookings/not-an-id`) returns `400`, not `500`.
- Test double-clicking Convert on an already-converted enquiry returns `409`.
- Test uploading a non-image renamed to `.jpg` is rejected by magic-byte check.
- Test reloading `/admin` on every deep screen still restores exact state with no login flash.
- Confirm live preview iframes still load properly under `X-Frame-Options: SAMEORIGIN`.
- Run `npm run build` (with dev server stopped) once all phases complete.
