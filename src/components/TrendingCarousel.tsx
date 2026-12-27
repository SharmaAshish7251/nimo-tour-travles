"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronLeft, faChevronRight, faArrowTrendUp } from "@fortawesome/free-solid-svg-icons";

export interface TrendingDestinationCard {
  name: string;
  tours: string;
  img: string;
  slug: string;
}

interface Props {
  title: string;
  ctaText: string;
  ctaLink: string;
  cards: TrendingDestinationCard[];
  autoplay?: boolean;
  intervalSec?: number;
  showArrows?: boolean;
  showDots?: boolean;
  visibleMobile?: number;
  visibleTablet?: number;
  visibleDesktop?: number;
}

export function TrendingCarousel({
  title,
  ctaText,
  ctaLink,
  cards,
  autoplay = true,
  intervalSec = 4,
  showArrows = true,
  showDots = true,
  visibleMobile = 2,
  visibleTablet = 3,
  visibleDesktop = 6,
}: Props) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const safeCards = useMemo(() => (Array.isArray(cards) ? cards : []), [cards]);
  const mobileCount = Math.min(3, Math.max(1, Math.round(Number(visibleMobile) || 2)));
  const tabletCount = Math.min(4, Math.max(2, Math.round(Number(visibleTablet) || 3)));
  const desktopCount = Math.min(6, Math.max(3, Math.round(Number(visibleDesktop) || 6)));
  const speedMs = Math.max(2, Math.round(Number(intervalSec) || 4)) * 1000;

  const totalSteps = Math.max(1, safeCards.length);

  const scrollToIndex = (index: number) => {
    const el = trackRef.current;
    if (!el || safeCards.length === 0) return;
    const bounded = ((index % safeCards.length) + safeCards.length) % safeCards.length;
    const firstChild = el.children[bounded] as HTMLElement | undefined;
    if (firstChild) {
      el.scrollTo({ left: firstChild.offsetLeft, behavior: "smooth" });
    }
    setActiveIndex(bounded);
  };

  const handleStep = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el || safeCards.length <= 1) return;
    const nearEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 20;
    const nearStart = el.scrollLeft <= 10;

    if (dir === 1 && nearEnd) {
      el.scrollTo({ left: 0, behavior: "smooth" });
      setActiveIndex(0);
      return;
    }
    if (dir === -1 && nearStart) {
      el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
      setActiveIndex(safeCards.length - 1);
      return;
    }

    const cardWidth = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 240;
    const nextLeft = el.scrollLeft + dir * (cardWidth + 16);
    el.scrollTo({ left: Math.max(0, nextLeft), behavior: "smooth" });
    setActiveIndex((prev) => ((prev + dir) % safeCards.length + safeCards.length) % safeCards.length);
  };

  // Hover-pausable autoplay
  useEffect(() => {
    if (!autoplay || paused || safeCards.length <= 2) return;
    const timer = window.setInterval(() => {
      handleStep(1);
    }, speedMs);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoplay, paused, speedMs, safeCards.length]);

  const onTrackScroll = () => {
    const el = trackRef.current;
    if (!el || safeCards.length === 0) return;
    const cardWidth = ((el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 220) + 16;
    const approx = Math.round(el.scrollLeft / Math.max(1, cardWidth));
    setActiveIndex(Math.min(safeCards.length - 1, Math.max(0, approx)));
  };

  // Exact responsive card widths via static Tailwind classes (gap-4 = 16px)
  const mobileBasisClass =
    mobileCount === 1
      ? "w-full"
      : mobileCount === 3
      ? "w-[calc((100%-32px)/3)]"
      : "w-[calc((100%-16px)/2)]";

  const tabletBasisClass =
    tabletCount === 2
      ? "sm:w-[calc((100%-16px)/2)]"
      : tabletCount === 4
      ? "sm:w-[calc((100%-48px)/4)]"
      : "sm:w-[calc((100%-32px)/3)]";

  const desktopBasisClass =
    desktopCount === 3
      ? "lg:w-[calc((100%-32px)/3)]"
      : desktopCount === 4
      ? "lg:w-[calc((100%-48px)/4)]"
      : desktopCount === 5
      ? "lg:w-[calc((100%-64px)/5)]"
      : "lg:w-[calc((100%-80px)/6)]";

  if (safeCards.length === 0) return null;

  return (
    <section
      className="container-vt py-10"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-navy md:text-xl">
          <FontAwesomeIcon icon={faArrowTrendUp} className="h-4 w-4 text-primary" aria-hidden="true" />
          {title || "Trending Destinations"}
        </h2>

        <div className="flex items-center gap-3">
          {showArrows && safeCards.length > 2 && (
            <div className="hidden items-center gap-1.5 sm:flex">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Previous trending destination"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e3e6ee] bg-white text-navy shadow-sm transition hover:border-primary hover:bg-peach hover:text-primary"
              >
                <FontAwesomeIcon icon={faChevronLeft} className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Next trending destination"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e3e6ee] bg-white text-navy shadow-sm transition hover:border-primary hover:bg-peach hover:text-primary"
              >
                <FontAwesomeIcon icon={faChevronRight} className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
          <Link href={ctaLink || "/packages"} className="text-xs font-semibold text-primary hover:underline">
            {ctaText || "See all"} →
          </Link>
        </div>
      </div>

      {/* Horizontal Carousel Track */}
      <div className="relative">
        <div
          ref={trackRef}
          onScroll={onTrackScroll}
          className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-2"
        >
          {safeCards.map((d, idx) => (
            <Link
              key={`${d.slug}-${d.name}-${idx}`}
              href={`/packages?destination=${d.slug}`}
              className={`group relative h-[270px] shrink-0 snap-start overflow-hidden rounded-2xl shadow-card ${mobileBasisClass} ${tabletBasisClass} ${desktopBasisClass}`}
            >
              <img
                src={d.img || "/images/figma/raw_20.png"}
                alt={d.name}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-center text-white">
                <p className="font-display truncate text-[21px] font-bold italic leading-tight tracking-wide drop-shadow">
                  {d.name}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-white/85">{d.tours}</p>
              </div>
            </Link>
          ))}
        </div>

        {/* Dot Indicators */}
        {showDots && totalSteps > 1 && (
          <div className="mt-4 flex items-center justify-center gap-1.5">
            {safeCards.map((d, idx) => (
              <button
                key={`dot-${d.name}-${idx}`}
                type="button"
                aria-label={`Go to ${d.name}`}
                onClick={() => scrollToIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  activeIndex === idx ? "w-6 bg-primary" : "w-2 bg-[#d5dae6] hover:bg-primary/50"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
