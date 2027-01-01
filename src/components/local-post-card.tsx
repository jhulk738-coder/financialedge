"use client";

import Link from "next/link";

import type { ContentIndexItem } from "@/lib/local-content";
import { decodeHtmlEntities, stripHtml } from "@/lib/html";
import {
    formatCategoryName,
    formatShortDate,
    getFallbackImage,
    optimizeImageUrl,
} from "@/lib/image-utils";

export default function LocalPostCard({ item }: { item: ContentIndexItem }) {
    const title = decodeHtmlEntities(item.title ?? "");
    const cleanExcerpt = item.description
        ? decodeHtmlEntities(stripHtml(item.description))
        : "";
    const categoryLabel =
        item.section || (item.sectionSlug ? formatCategoryName(item.sectionSlug) : null);
    const dateLabel = formatShortDate(item.publishedAt);
    const fallbackSrc = getFallbackImage(item.slug, 640);
    const heroImage = item.featuredImage
        ? optimizeImageUrl(item.featuredImage, 640, "fill")
        : fallbackSrc;

    return (
        <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-soft">
            <Link prefetch={false} href={`/${item.slug}`} className="flex h-full flex-col">
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-secondary">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={heroImage}
                        alt={title || "Financial Edge story"}
                        className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.04]"
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            if (target.src !== fallbackSrc) {
                                target.src = fallbackSrc;
                            }
                        }}
                    />
                    {categoryLabel && (
                        <span className="absolute left-3 top-3 rounded bg-accent px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
                            {categoryLabel}
                        </span>
                    )}
                </div>

                <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-muted">
                        {item.author && (
                            <span className="truncate font-semibold text-foreground/80">
                                {item.author}
                            </span>
                        )}
                        {item.author && dateLabel && <span aria-hidden="true">•</span>}
                        {dateLabel && <time>{dateLabel}</time>}
                    </div>

                    <h3 className="mt-2 line-clamp-2 text-[15px] font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-accent sm:text-base">
                        {title || "Untitled"}
                    </h3>

                    {cleanExcerpt && (
                        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted">
                            {cleanExcerpt}
                        </p>
                    )}

                    <div className="mt-auto flex items-center gap-1.5 pt-4 text-xs font-bold text-accent">
                        <span>Read More</span>
                        <span
                            aria-hidden="true"
                            className="transition-transform duration-200 group-hover:translate-x-0.5"
                        >
                            →
                        </span>
                    </div>
                </div>
            </Link>
        </article>
    );
}
