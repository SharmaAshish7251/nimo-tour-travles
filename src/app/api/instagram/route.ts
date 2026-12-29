import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { InstagramPost, Setting } from "@/models";

export interface PublicInstagramPost {
  id: string;
  caption: string;
  image: string;
  permalink: string;
  mediaType: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  likes: number;
  source: "meta" | "curated" | "fallback";
}

const FALLBACK_POSTS: PublicInstagramPost[] = [
  {
    id: "ig-fb-1",
    caption: "Golden hour over Burj Khalifa skyline during our Dubai Highlights tour",
    image: "/images/figma/raw_5.jpeg",
    permalink: "https://www.instagram.com/ashish_sharma_lara/",
    mediaType: "IMAGE",
    likes: 1248,
    source: "fallback",
  },
  {
    id: "ig-fb-2",
    caption: "Morning views over the iconic Eiffel Tower in Paris",
    image: "/images/figma/raw_2.jpeg",
    permalink: "https://www.instagram.com/ashish_sharma_lara/",
    mediaType: "CAROUSEL_ALBUM",
    likes: 982,
    source: "fallback",
  },
  {
    id: "ig-fb-3",
    caption: "Long-tail boat island hopping across Phuket's turquoise lagoons",
    image: "/images/figma/raw_20.png",
    permalink: "https://www.instagram.com/ashish_sharma_lara/",
    mediaType: "VIDEO",
    likes: 2130,
    source: "fallback",
  },
  {
    id: "ig-fb-4",
    caption: "Marina Bay nights & Gardens by the Bay in Singapore",
    image: "/images/figma/raw_4.jpeg",
    permalink: "https://www.instagram.com/ashish_sharma_lara/",
    mediaType: "IMAGE",
    likes: 1605,
    source: "fallback",
  },
  {
    id: "ig-fb-5",
    caption: "Swinging above emerald waters on our Thailand beach escape",
    image: "/images/figma/raw_19.png",
    permalink: "https://www.instagram.com/ashish_sharma_lara/",
    mediaType: "VIDEO",
    likes: 1840,
    source: "fallback",
  },
  {
    id: "ig-fb-6",
    caption: "Cruising through Norway's dramatic fjords",
    image: "/images/figma/raw_11.png",
    permalink: "https://www.instagram.com/ashish_sharma_lara/",
    mediaType: "IMAGE",
    likes: 1412,
    source: "fallback",
  },
];

async function maybeRefreshToken(
  token: string,
  expiresAt?: Date | null
): Promise<string> {
  if (!token || !expiresAt) return token;
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  if (expiresAt.getTime() - Date.now() > sevenDaysMs) return token;

  try {
    const refreshUrl = new URL("https://graph.instagram.com/refresh_access_token");
    refreshUrl.searchParams.set("grant_type", "ig_refresh_token");
    refreshUrl.searchParams.set("access_token", token);
    const res = await fetch(refreshUrl.toString());
    if (!res.ok) return token;
    const data = await res.json().catch(() => ({}));
    if (!data?.access_token) return token;

    const newToken = String(data.access_token);
    const expiresInSec = Number(data.expires_in) || 60 * 60 * 24 * 60;
    await Setting.findOneAndUpdate(
      { key: "global" },
      {
        $set: {
          instagramAccessToken: newToken,
          instagramTokenExpiresAt: new Date(Date.now() + expiresInSec * 1000),
        },
      }
    );
    return newToken;
  } catch {
    return token;
  }
}

async function fetchMetaPosts(
  limit: number,
  overrideToken?: string
): Promise<PublicInstagramPost[] | null> {
  const token = (overrideToken || process.env.INSTAGRAM_ACCESS_TOKEN || "").trim();
  if (!token) return null;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const fields = "id,caption,media_type,media_url,thumbnail_url,permalink";
    const url = `https://graph.instagram.com/me/media?fields=${fields}&limit=${Math.min(12, Math.max(1, limit))}&access_token=${encodeURIComponent(token)}`;
    const res = await fetch(url, {
      signal: controller.signal,
      next: { revalidate: 900 },
    });
    clearTimeout(timeout);

    if (!res.ok) return null;
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];
    if (list.length === 0) return null;

    return list
      .map((item: any): PublicInstagramPost | null => {
        const mediaTypeRaw = String(item?.media_type ?? "IMAGE").toUpperCase();
        const mediaType: PublicInstagramPost["mediaType"] =
          mediaTypeRaw === "VIDEO"
            ? "VIDEO"
            : mediaTypeRaw === "CAROUSEL_ALBUM"
            ? "CAROUSEL_ALBUM"
            : "IMAGE";
        const image =
          mediaType === "VIDEO"
            ? String(item?.thumbnail_url || item?.media_url || "")
            : String(item?.media_url || item?.thumbnail_url || "");
        if (!image) return null;
        return {
          id: String(item?.id || `meta-${Math.random()}`),
          caption: String(item?.caption ?? "").slice(0, 240),
          image,
          permalink: String(item?.permalink || "https://instagram.com"),
          mediaType,
          likes: 0,
          source: "meta",
        };
      })
      .filter((x: PublicInstagramPost | null): x is PublicInstagramPost => Boolean(x));
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const limit = Math.min(12, Math.max(1, Number(searchParams.get("limit")) || 6));

  let handle = "@ashish_sharma_lara";
  let curated: PublicInstagramPost[] = [];
  let dbToken = "";
  let dbTokenExpiresAt: Date | null = null;

  try {
    await connectDB();
    const [setting, docs] = await Promise.all([
      Setting.findOne({ key: "global" })
        .select("instagramHandle +instagramAccessToken instagramTokenExpiresAt")
        .lean(),
      InstagramPost.find({ isActive: true })
        .sort({ displayOrder: 1, createdAt: -1 })
        .limit(limit)
        .lean(),
    ]);
    if (setting?.instagramHandle) handle = String(setting.instagramHandle).trim();
    if ((setting as any)?.instagramAccessToken) {
      dbToken = String((setting as any).instagramAccessToken).trim();
      dbTokenExpiresAt = (setting as any)?.instagramTokenExpiresAt
        ? new Date((setting as any).instagramTokenExpiresAt)
        : null;
    }
    curated = (docs as any[]).map((d) => ({
      id: String(d._id),
      caption: String(d.caption ?? ""),
      image: String(d.image || "/images/figma/raw_20.png"),
      permalink: String(d.permalink || "https://www.instagram.com/ashish_sharma_lara/"),
      mediaType:
        d.mediaType === "VIDEO" || d.mediaType === "CAROUSEL_ALBUM" ? d.mediaType : "IMAGE",
      likes: Math.max(0, Number(d.likes) || 0),
      source: "curated",
    }));
  } catch {
    // Fall through gracefully
  }

  // Hybrid priority: 1) Live Meta Instagram Graph API (DB OAuth token -> .env token) -> 2) Curated -> 3) Fallback
  const activeToken = dbToken
    ? await maybeRefreshToken(dbToken, dbTokenExpiresAt)
    : undefined;
  const metaPosts = await fetchMetaPosts(limit, activeToken);
  if (metaPosts && metaPosts.length > 0) {
    return NextResponse.json(
      { source: "meta", handle, posts: metaPosts.slice(0, limit) },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900" } }
    );
  }

  if (curated.length > 0) {
    return NextResponse.json(
      { source: "curated", handle, posts: curated.slice(0, limit) },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
    );
  }

  return NextResponse.json(
    { source: "fallback", handle, posts: FALLBACK_POSTS.slice(0, limit) },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
  );
}
