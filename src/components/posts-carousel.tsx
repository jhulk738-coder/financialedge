"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import SafeImage from "@/components/safe-image";

interface Story {
  slug: string;
  title: string;
  featuredImage?: string;
  section?: string;
  description?: string;
  publishedAt?: string;
}

interface PostsCarouselProps {
  stories: Story[];
}

const FALLBACK_IMAGES = [
  "https://images.pexels.com/photos/3184296/pexels-photo-3184296.jpeg?auto=compress&cs=tinysrgb&w=1600",
  "https://images.pexels.com/photos/730647/pexels-photo-730647.jpeg?auto=compress&cs=tinysrgb&w=1600",
  "https://images.pexels.com/photos/162534/pexels-photo-162534.jpeg?auto=compress&cs=tinysrgb&w=1600",
];

function formatDate(dateStr?: string) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export default function PostsCarousel({ stories }: PostsCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);

  const scrollByCard = useCallback((direction: "prev" | "next") => {
    const container = scrollRef.current;
    if (!container) return;
    const card = container.firstElementChild as HTMLElement | null;
    const gap = 20; // gap-5 = 20px
    const step = card ? card.offsetWidth + gap : container.clientWidth;

    if (direction === "next") {
      const atEnd = container.scrollLeft + container.clientWidth >= container.scrollWidth - 8;
      if (atEnd) {
        container.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        container.scrollBy({ left: step, behavior: "smooth" });
      }
    } else {
      const atStart = container.scrollLeft <= 8;
      if (atStart) {
        container.scrollTo({ left: container.scrollWidth, behavior: "smooth" });
      } else {
        container.scrollBy({ left: -step, behavior: "smooth" });
      }
    }
  }, []);

  useEffect(() => {
    if (isPaused || stories.length <= 1) return;
    const interval = setInterval(() => {
      scrollByCard("next");
    }, 5000);
    return () => clearInterval(interval);
  }, [isPaused, stories.length, scrollByCard]);

  if (stories.length === 0) return null;

  return (
    <div
      className="w-full max-w-6xl mx-auto mt-4 px-1"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
    >
      {/* Top View More Link */}
      <div className="flex items-center justify-start mb-3">
        <Link
          prefetch={false}
          href="/category/news"
          className="inline-flex items-center gap-2 text-[#76b82a] font-medium text-base hover:underline"
        >
          <span>View More</span>
          <svg
            className="w-4 h-4"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M13.172 12l-4.95-4.95 1.414-1.414L16 12l-6.364 6.364-1.414-1.414z" />
            <path d="M5 11h10v2H5z" />
          </svg>
        </Link>
      </div>

      {/* Horizontal Scrollable Post Cards */}
      <div
        ref={scrollRef}
        className="flex gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {stories.map((story, idx) => {
          const fallback = FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length];
          const formattedDate = formatDate(story.publishedAt);

          return (
            <article
              key={story.slug}
              className="w-full sm:w-[calc(50%-10px)] shrink-0 snap-center sm:snap-start bg-white border border-zinc-200 shadow-sm flex flex-col overflow-hidden"
            >
              {/* Image with Centered Read More Button */}
              <div className="relative aspect-[16/11] w-full bg-zinc-200 overflow-hidden group">
                <SafeImage
                  src={story.featuredImage || fallback}
                  fallbackSrc={fallback}
                  alt={story.title}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  priority={idx === 0}
                />
                <div className="absolute inset-0 bg-black/25 group-hover:bg-black/35 transition-colors" />
                <Link
                  prefetch={false}
                  href={`/${story.slug}`}
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <span className="bg-[#76b82a] hover:bg-[#659e24] text-white text-sm font-medium px-6 py-2.5 shadow-sm transition-colors">
                    Read More
                  </span>
                </Link>
              </div>

              {/* Date & Title */}
              <div className="p-5 flex flex-col gap-2.5 text-left flex-1">
                {formattedDate && (
                  <time className="text-sm font-medium text-[#76b82a]">
                    {formattedDate}
                  </time>
                )}
                <Link
                  prefetch={false}
                  href={`/${story.slug}`}
                  className="text-lg font-bold leading-snug text-[#0b5d3b] hover:text-[#76b82a] transition-colors line-clamp-3"
                >
                  {story.title}
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {/* Centered Outlined Prev / Next Buttons */}
      {stories.length > 1 && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => scrollByCard("prev")}
            className="w-11 h-11 border border-[#1a3a6c]/80 bg-white text-[#1a3a6c] hover:bg-[#1a3a6c] hover:text-white transition-colors flex items-center justify-center cursor-pointer"
            aria-label="Previous posts"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => scrollByCard("next")}
            className="w-11 h-11 border border-[#1a3a6c]/80 bg-white text-[#1a3a6c] hover:bg-[#1a3a6c] hover:text-white transition-colors flex items-center justify-center cursor-pointer"
            aria-label="Next posts"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
