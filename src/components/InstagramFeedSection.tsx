"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faInstagram } from "@fortawesome/free-brands-svg-icons";
import {
  faHeart,
  faPlay,
  faClone,
  faArrowUpRightFromSquare,
} from "@fortawesome/free-solid-svg-icons";

interface PostItem {
  id: string;
  caption: string;
  image: string;
  permalink: string;
  mediaType: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  likes: number;
  source?: "meta" | "curated" | "fallback";
}

interface Props {
  title?: string;
  subtitle?: string;
  badge?: string;
  ctaText?: string;
  ctaLink?: string;
  limit?: number;
}

export function InstagramFeedSection({
  title = "Follow Our Journeys on Instagram",
  subtitle = "Real reels, hidden gems & traveler moments straight from our trips",
  badge,
  ctaText = "Follow Us",
  ctaLink,
  limit = 6,
}: Props) {
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [handle, setHandle] = useState(badge || "@ashish_sharma_lara");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const safeLimit = Math.min(12, Math.max(2, Math.round(Number(limit) || 6)));
    fetch(`/api/instagram?limit=${safeLimit}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setPosts(Array.isArray(d.posts) ? d.posts : []);
        if (d.handle && !badge) setHandle(String(d.handle));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [limit, badge]);

  const displayHandle = badge || handle || "@ashish_sharma_lara";
  const profileUrl =
    ctaLink && ctaLink.startsWith("http")
      ? ctaLink
      : `https://www.instagram.com/${displayHandle.replace(/^@/, "")}/`;

  return (
    <section className="container-vt py-12 md:py-16">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fff0f6] via-[#fff2ea] to-[#f3efff] px-3 py-1 text-[11px] font-bold text-[#c13584] ring-1 ring-[#f2d0e3]">
            <FontAwesomeIcon icon={faInstagram} className="h-3.5 w-3.5" aria-hidden="true" />
            {displayHandle}
          </span>
          <h2 className="mt-2.5 text-xl font-extrabold text-navy sm:text-2xl md:text-[28px]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 max-w-2xl text-xs text-muted sm:text-sm">{subtitle}</p>
          )}
        </div>

        <a
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:opacity-95"
        >
          <FontAwesomeIcon icon={faInstagram} className="h-3.5 w-3.5" aria-hidden="true" />
          {ctaText || "Follow Us"}
        </a>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: Math.min(6, Math.max(2, limit)) }).map((_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-2xl bg-[#f1f3f8]" />
          ))}
        </div>
      ) : posts.length === 0 ? null : (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {posts.slice(0, limit).map((post) => (
            <a
              key={post.id}
              href={post.permalink || profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={post.caption || `View Instagram post by ${displayHandle}`}
              className="group relative aspect-square overflow-hidden rounded-2xl bg-[#f3f5fa] shadow-card ring-1 ring-black/5"
            >
              <img
                src={post.image || "/images/figma/raw_20.png"}
                alt={post.caption || "Instagram travel photo"}
                loading="lazy"
                className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
              />

              {/* Media type corner indicator */}
              {post.mediaType === "VIDEO" && (
                <span className="absolute right-2.5 top-2.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm">
                  <FontAwesomeIcon icon={faPlay} className="ml-0.5 h-2.5 w-2.5" aria-hidden="true" />
                </span>
              )}
              {post.mediaType === "CAROUSEL_ALBUM" && (
                <span className="absolute right-2.5 top-2.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm">
                  <FontAwesomeIcon icon={faClone} className="h-2.5 w-2.5" aria-hidden="true" />
                </span>
              )}

              {/* Hover overlay with caption, likes & open link */}
              <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-black/85 via-black/45 to-black/15 p-3 text-white opacity-0 transition duration-300 group-hover:opacity-100">
                <div className="flex justify-end">
                  <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="h-3 w-3 text-white/90" aria-hidden="true" />
                </div>
                <div>
                  {post.caption && (
                    <p className="line-clamp-3 text-[11px] font-medium leading-snug text-white/95">
                      {post.caption}
                    </p>
                  )}
                  {post.likes > 0 && (
                    <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-white">
                      <FontAwesomeIcon icon={faHeart} className="h-2.5 w-2.5 text-[#ff5a79]" aria-hidden="true" />
                      {post.likes.toLocaleString("en-IN")}
                    </p>
                  )}
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
