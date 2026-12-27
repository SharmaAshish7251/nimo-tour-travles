# AGENTS.md — Project Rules & Conventions

This file defines mandatory rules for all AI agents and contributors working on **NIMO-Travels** (`Tour & Travles`). Follow every rule below without exception.

---

## 1. Null Safety & Proper Fallbacks (MANDATORY)

- **Never assume data exists.** Always use optional chaining (`?.`), nullish coalescing (`??`), and safe defaults when reading API payloads, MongoDB documents, props, URL search params, and `localStorage`.
- **Guard arrays & strings before transforming:** use `(items ?? []).map(...)`, `Array.isArray(x) ? x : []`, and `(text ?? "").trim()` instead of calling `.map`, `.filter`, `.toLowerCase`, or `.slice` on potentially `null`/`undefined` values.
- **Image & media fallbacks:** always provide a safe fallback image path (e.g., `src={item?.coverImage || "/images/figma/raw_20.png"}`) and meaningful `alt` text.
- **Price & numeric fallbacks:** guard against `NaN`/`undefined` before formatting (e.g., `Number(amount) || 0`).
- **UI states:** every data-driven screen/component must handle **loading**, **empty**, and **error** states gracefully with clear user-facing copy and a recovery action (retry/reset/back link).
- **Database & API safety:** wrap database queries and `fetch` calls in `try/catch`, validate incoming payloads, and return explicit HTTP status codes + readable JSON error messages. Never silently swallow errors without either a documented fallback or user feedback.

---

## 2. Desktop, Tablet & Mobile Responsive Design (MANDATORY)

- **Mobile-first layout:** design and test every page, modal, drawer, table, card, and navigation bar across:
  - **Mobile:** `375px` – `639px` (default Tailwind classes)
  - **Tablet:** `768px` – `1023px` (`md:`)
  - **Desktop:** `1024px` – `1440px+` (`lg:`, `xl:`, `2xl:`)
- **Zero horizontal overflow:** prevent unintended page-level horizontal scrolling (`overflow-x: hidden` on root + `min-w-0` on flex/grid children). Wrap wide admin/data tables in `overflow-x-auto`.
- **Responsive navigation & filters:** collapse desktop mega-menus and filter sidebars into accessible mobile drawers/menus below `lg`.
- **Touch-friendly targets:** keep interactive buttons/links comfortably sized (`min-h-[40px]`) on touch screens and ensure modals/drawers fit within mobile viewports with internal scrolling (`max-h-[85vh] overflow-y-auto`).

---

## 3. Icons — Always Use Font Awesome (MANDATORY)

- **Always use Font Awesome icons** (`@fortawesome/react-fontawesome` with `@fortawesome/free-solid-svg-icons`, `@fortawesome/free-regular-svg-icons`, and `@fortawesome/free-brands-svg-icons`) for all UI icons.
- **Do NOT** introduce `lucide-react`, Heroicons, emoji characters as UI icons, or hand-coded inline SVG icons for standard UI glyphs.
- *(Exception: official brand logo marks and custom multi-color Figma illustrations stored in `public/svg/figma/` may remain as `<img>` assets.)*
- Always give decorative icons `aria-hidden="true"` and icon-only buttons an explicit `aria-label`.

---

## 4. Project Stack & Design Tokens

- **Stack:** Next.js 15 (App Router, TypeScript), Tailwind CSS, MongoDB + Mongoose.
- **Brand Tokens:** Primary `#eb662b` (hover `#d4551d`), Navy `#0b1026`, Peach `#fff2ea`, Lavender `#f2f0fa`, Font `Public Sans`.
- **Scripts on Windows:** The workspace path contains `&` (`Tour & Travles`). Keep `package.json` scripts invoking `node ./node_modules/...` directly so `npm run` never breaks inside `cmd.exe`.
- **Assets:** Store downloaded Figma images under `public/images/figma/` and vector illustrations under `public/svg/figma/`. Never leave temporary Figma MCP asset URLs in code.
- **Verification:** Run `npm run build` after meaningful edits and ensure zero TypeScript or build errors.

---

## 5. Plans & Documentation Location (MANDATORY)

- **All created plans MUST be saved inside `/plans/`** (`d:\Dev AI\3D Websites\Tour & Travles\plans\`).
- Use clear, kebab-case markdown filenames (e.g., `plans/figma-parity-plan.md`, `plans/feature-name-plan.md`).
- Whenever a plan is updated or expanded, update the file inside `/plans/` directly instead of scattering plan files in the repo root or temp directories.

---

## 6. Git Commit Message Style (MANDATORY)

- **Do NOT use commit prefixes** such as `feat:`, `fix:`, `add:`, `chore:`, `refactor:`, `style:`, `docs:`, etc. (including `add` / `feat` without colons).
- Write clear, direct, plain-language commit messages describing the change directly (e.g., `Media library manager with delete and usage counts`, `Grouped admin sidebar navigation`, `Security headers and booking price validation`).
