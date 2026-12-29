# NIMO-Travels

Tailor-made international holiday packages, custom trip planner, and full MongoDB-backed admin console built with **Next.js 15 (App Router, TypeScript)**, **Tailwind CSS**, and **MongoDB Atlas**.

---

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Create `.env` in the project root:**
   ```env
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_random_secret_min_16_chars
   NEXT_PUBLIC_SITE_URL=http://localhost:3000

   # Optional — One-time Instagram live auto-sync (see guide below)
   INSTAGRAM_APP_ID=
   INSTAGRAM_APP_SECRET=

   # Optional — Live transactional emails via Resend
   RESEND_API_KEY=
   EMAIL_FROM=NIMO-Travels <info@yourdomain.com>
   ```
3. **Run development server:**
   ```bash
   npm run dev
   ```
4. **Production build:**
   ```bash
   npm run build
   npm start
   ```

> **Windows note:** Because the workspace folder name contains `&` (`Tour & Travles`), keep `package.json` scripts calling `node ./node_modules/...` directly.

---

## Instagram Feed Setup Guide (One-Time Setup)

The Instagram Feed is **hybrid** — you can use **Manual Mode** immediately or connect **Automatic Live Sync** with a one-time setup per website.

### Option A — Manual Curated Feed (Zero Setup)
1. Open **`/admin`** → **Website & Content** → **Instagram Feed**.
2. Set your **Instagram Handle** (e.g., `@yourhandle`) and click **Save Handle**.
3. Under **Add Curated Post / Reel**, upload a cover image (`1080×1080`), paste the Instagram post/reel link, add a caption, and click **`+ Add to Feed`**.
4. Posts appear immediately on the Home page (and you can reorder/toggle the section inside **Pages & SEO Builder**).

---

### Option B — Automatic Live Sync (One-Time Meta Setup)

Meta requires **one App ID and App Secret per website** before the **Connect with Instagram** login button works. Once connected, your 60-day token and posts sync and auto-refresh automatically.

#### Step 1: Switch Instagram to Business or Creator
1. Open the Instagram mobile app → **Settings and privacy** → **Account type and tools**.
2. Switch to a **Business** or **Creator** account (personal accounts cannot use the Meta API).

#### Step 2: Create a Meta App
1. Go to [Meta for Developers](https://developers.facebook.com/apps) and log in.
2. Click **Create App** → choose **Other** → **Business** (or **Instagram API with Instagram Login** when prompted).
3. Add the **Instagram** product (**API setup with Instagram Login**).
4. Copy your **Instagram App ID** and **Instagram App Secret**.

#### Step 3: Add the Redirect URI
In your Meta App → **Instagram** → **API setup with Instagram Login** → **Set up Instagram business login**, add:

- **Local development:**
  ```text
  http://localhost:3000/api/admin/instagram/oauth/callback
  ```
- **Live website (production):**
  ```text
  https://yourdomain.com/api/admin/instagram/oauth/callback
  ```
*(You can also copy this exact URL directly inside **Admin → Instagram Feed**.)*

If your Meta App is still in **Development Mode**, add your Instagram account under **App Roles → Roles → Instagram Testers**, then accept the invite in Instagram app (**Settings → Website permissions → Apps and websites → Tester invites**).

#### Step 4: Add Keys to `.env` & Connect
1. Add these two lines to your `.env` file:
   ```env
   INSTAGRAM_APP_ID=your_instagram_app_id
   INSTAGRAM_APP_SECRET=your_instagram_app_secret
   ```
2. **Restart the server** (`npm run dev` or redeploy — Next.js reads `.env` at startup).
3. Open **`/admin` → Website & Content → Instagram Feed**.
4. Click **`Connect with Instagram`** and log in once.

**Done.** Your `@username` saves automatically, your short-lived code upgrades to a **60-day long-lived token**, the Home page syncs live posts (cached 15 min), and the token **auto-refreshes** when within 7 days of expiry.

#### Troubleshooting
- **Error `missing_app_config`:** `INSTAGRAM_APP_ID` or `INSTAGRAM_APP_SECRET` is missing in `.env`, or the server wasn't restarted after saving `.env`.
- **Error `token_exchange_failed`:** The Redirect URI in Meta Console does not match your `NEXT_PUBLIC_SITE_URL` + `/api/admin/instagram/oauth/callback` character-for-character (check `http` vs `https` and trailing slashes).
- **Zero live posts shown:** Confirm the connected account is Business/Creator, has public posts, and accepted the Instagram Tester invite if the Meta app is not yet published.

---

## Reselling / Handing Off to Clients
- **Never commit or share your own `.env` file** (`MONGODB_URI`, `JWT_SECRET`, `INSTAGRAM_APP_SECRET`, `RESEND_API_KEY`).
- Each buyer sets their own `.env` values once and clicks **Connect with Instagram** inside their own Admin Panel.

---

## Project Conventions
- See [AGENTS.md](./AGENTS.md) for mandatory coding rules (null safety, responsive design, Font Awesome icons only, `/plans/` directory, and commit message style).
