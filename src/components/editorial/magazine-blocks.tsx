import Link from "next/link";

import type { CategoryBlock, ContentIndexItem, SectionInfo } from "@/lib/db-content";
import { decodeHtmlEntities, stripHtml } from "@/lib/html";
import {
  formatCategoryName,
  formatShortDate,
  getFallbackImage,
} from "@/lib/image-utils";
import SafeImage from "@/components/safe-image";

function cleanText(text: string | null | undefined): string {
  if (!text) return "";
  return decodeHtmlEntities(stripHtml(text));
}

function getLabel(item: ContentIndexItem): string | null {
  return item.section || (item.sectionSlug ? formatCategoryName(item.sectionSlug) : null);
}

/**
 * Editorial section header matching News Magazine X hierarchy using Financial Edge brand tokens.
 */
export function SectionHeading({
  title,
  subtitle,
  href,
  linkLabel = "View All",
}: {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-border pb-2.5">
      <div className="relative">
        <div className="flex items-center gap-2.5">
          <span className="inline-block h-5 w-1 rounded-full bg-accent" aria-hidden="true" />
          <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            {title}
          </h2>
        </div>
        {subtitle && (
          <p className="mt-1 pl-3.5 text-xs text-muted sm:text-sm">{subtitle}</p>
        )}
        <span
          className="absolute -bottom-[12px] left-0 h-[2px] w-20 bg-accent"
          aria-hidden="true"
        />
      </div>
      {href && (
        <Link prefetch={false}
          href={href}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-bold text-accent transition-colors hover:border-accent hover:bg-accent hover:text-white"
        >
          <span>{linkLabel}</span>
          <span aria-hidden="true">→</span>
        </Link>
      )}
    </div>
  );
}

/**
 * Horizontal category directory strip showing real article counts.
 */
export function CategoryStrip({ sections }: { sections: SectionInfo[] }) {
  const visible = sections.filter((s) => s.count > 0).slice(0, 8);
  if (visible.length === 0) return null;

  return (
    <div className="flex flex-col gap-4">
      <SectionHeading
        title="Explore Sectors"
        subtitle="Browse financial news and analysis by desk"
        href="/category"
        linkLabel="All Categories"
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {visible.map((s) => (
          <Link prefetch={false}
            key={s.slug}
            href={`/category/${s.slug}`}
            className="group flex flex-col justify-between rounded-xl border border-border bg-card px-3.5 py-3 transition-all hover:-translate-y-0.5 hover:border-accent hover:bg-accent/5"
          >
            <span className="line-clamp-1 text-xs font-bold text-foreground transition-colors group-hover:text-accent sm:text-[13px]">
              {s.section}
            </span>
            <span className="mt-1.5 text-[11px] font-medium text-muted">
              {s.count.toLocaleString()} {s.count === 1 ? "Article" : "Articles"}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

/**
 * Prominent lead story card for magazine category blocks and category hero showcases.
 */
export function LeadStoryCard({
  item,
  priority = false,
  compact = false,
}: {
  item: ContentIndexItem;
  priority?: boolean;
  compact?: boolean;
}) {
  const title = decodeHtmlEntities(item.title ?? "Untitled");
  const excerpt = cleanText(item.description);
  const label = getLabel(item);
  const dateLabel = formatShortDate(item.publishedAt);
  const fallback = getFallbackImage(item.slug, 900);

  return (
    <article className="group flex flex-col">
      <Link prefetch={false} href={`/${item.slug}`} className="flex flex-col">
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md bg-secondary">
          <SafeImage
            src={item.featuredImage}
            fallbackSrc={fallback}
            alt={title}
            fill
            width={900}
            objectFit="cover"
            priority={priority}
            className="object-top transition-transform duration-500 group-hover:scale-[1.03]"
          />
          {label && (
            <span className="absolute bottom-3 left-3 rounded bg-accent px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              {label}
            </span>
          )}
        </div>

        <h3
          className={`mt-3 font-extrabold tracking-tight text-foreground transition-colors group-hover:text-accent ${
            compact
              ? "line-clamp-2 text-lg leading-snug sm:text-xl"
              : "line-clamp-3 text-xl leading-snug sm:text-2xl"
          }`}
        >
          {title}
        </h3>

        {excerpt && (
          <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-muted">
            {excerpt}
          </p>
        )}

        {(item.author || dateLabel) && (
          <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            {item.author && (
              <span className="font-medium text-foreground/80">{item.author}</span>
            )}
            {item.author && dateLabel && <span aria-hidden="true">|</span>}
            {dateLabel && <time>{dateLabel}</time>}
          </div>
        )}
      </Link>
    </article>
  );
}

/**
 * Compact horizontal supporting story card (thumbnail + headline + date).
 */
export function SupportingStoryItem({ item }: { item: ContentIndexItem }) {
  const title = decodeHtmlEntities(item.title ?? "Untitled");
  const dateLabel = formatShortDate(item.publishedAt);
  const label = getLabel(item);
  const fallback = getFallbackImage(item.slug, 320);

  return (
    <article className="group border-b border-border py-3.5 first:pt-0 last:border-b-0 last:pb-0">
      <Link prefetch={false} href={`/${item.slug}`} className="flex items-start gap-3.5">
        <div className="relative h-[74px] w-[104px] shrink-0 overflow-hidden rounded-lg bg-secondary sm:h-[78px] sm:w-[112px]">
          <SafeImage
            src={item.featuredImage}
            fallbackSrc={fallback}
            alt={title}
            fill
            width={320}
            objectFit="cover"
            className="object-top transition-transform duration-300 group-hover:scale-105"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
            {label && <span className="text-accent">{label}</span>}
            {label && dateLabel && <span aria-hidden="true">•</span>}
            {dateLabel && <time className="normal-case tracking-normal font-medium">{dateLabel}</time>}
          </div>
          <h4 className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-accent">
            {title}
          </h4>
        </div>
      </Link>
    </article>
  );
}

/**
 * Clean 2-column news grid card: thumbnail on top, bold headline, and date below.
 */
export function NewsGridStoryCard({ item }: { item: ContentIndexItem }) {
  const title = decodeHtmlEntities(item.title ?? "Untitled");
  const dateLabel = formatShortDate(item.publishedAt);
  const fallback = getFallbackImage(item.slug, 500);

  return (
    <article className="group flex flex-col">
      <Link prefetch={false} href={`/${item.slug}`} className="flex flex-col">
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md bg-secondary">
          <SafeImage
            src={item.featuredImage}
            fallbackSrc={fallback}
            alt={title}
            fill
            width={500}
            objectFit="cover"
            className="object-top transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
        <h4 className="mt-2.5 line-clamp-3 text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-accent sm:text-base">
          {title}
        </h4>
        {dateLabel && (
          <time className="mt-1.5 text-xs text-muted">{dateLabel}</time>
        )}
      </Link>
    </article>
  );
}

/**
 * Classic news-website category block:
 * Top: full-width featured lead story | Bottom: 2-column grid of secondary stories.
 */
export function CategoryMagazineBlock({ block }: { block: CategoryBlock }) {
  const [lead, ...rest] = block.posts;
  if (!lead) return null;
  const supporting = rest.slice(0, 4);

  return (
    <section className="flex flex-col gap-6">
      <SectionHeading
        title={block.section}
        subtitle={`${block.count.toLocaleString()} ${block.count === 1 ? "story" : "stories"} published`}
        href={`/category/${block.slug}`}
        linkLabel="View All"
      />

      <div className="flex flex-col gap-6">
        <LeadStoryCard item={lead} />

        {supporting.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:gap-6">
            {supporting.map((post) => (
              <NewsGridStoryCard key={post.slug} item={post} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Horizontal editorial article row for the Latest Articles stream.
 */
export function HorizontalArticleCard({ item }: { item: ContentIndexItem }) {
  const title = decodeHtmlEntities(item.title ?? "Untitled");
  const excerpt = cleanText(item.description);
  const label = getLabel(item);
  const dateLabel = formatShortDate(item.publishedAt);
  const fallback = getFallbackImage(item.slug, 560);

  return (
    <article className="group overflow-hidden rounded-xl border border-border bg-card transition-all duration-200 hover:border-accent/40 hover:shadow-soft">
      <Link prefetch={false}
        href={`/${item.slug}`}
        className="flex flex-col sm:flex-row sm:items-stretch"
      >
        <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-secondary sm:aspect-auto sm:min-h-[168px] sm:w-[230px] md:w-[250px]">
          <SafeImage
            src={item.featuredImage}
            fallbackSrc={fallback}
            alt={title}
            fill
            width={560}
            objectFit="cover"
            className="object-top transition-transform duration-500 group-hover:scale-[1.04]"
          />
          {label && (
            <span className="absolute left-3 top-3 rounded bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
              {label}
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between p-4 sm:p-5">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-muted">
              {item.author && (
                <span className="font-semibold text-foreground/80">{item.author}</span>
              )}
              {item.author && dateLabel && <span aria-hidden="true">•</span>}
              {dateLabel && <time>{dateLabel}</time>}
            </div>

            <h3 className="mt-1.5 line-clamp-2 text-base font-extrabold leading-snug tracking-tight text-foreground transition-colors group-hover:text-accent sm:text-lg">
              {title}
            </h3>

            {excerpt && (
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
                {excerpt}
              </p>
            )}
          </div>

          <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-accent">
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

/**
 * Sidebar Popular / Featured list with compact thumbnails.
 */
export function PopularSidebarWidget({
  title = "Popular Stories",
  items,
}: {
  title?: string;
  items: ContentIndexItem[];
}) {
  if (items.length === 0) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center gap-2 border-b border-border pb-2.5">
        <span className="inline-block h-4 w-1 rounded-full bg-accent" aria-hidden="true" />
        <h3 className="text-base font-extrabold tracking-tight text-foreground">
          {title}
        </h3>
      </div>
      <div className="flex flex-col">
        {items.map((item) => (
          <SupportingStoryItem key={item.slug} item={item} />
        ))}
      </div>
    </div>
  );
}

/**
 * Sidebar Editor's Picks numbered editorial list (1..5).
 */
export function NumberedPicksWidget({
  title = "Editor's Picks",
  items,
}: {
  title?: string;
  items: ContentIndexItem[];
}) {
  if (items.length === 0) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center gap-2 border-b border-border pb-2.5">
        <span
          className="inline-block h-4 w-1 rounded-full bg-[var(--gold)]"
          aria-hidden="true"
        />
        <h3 className="text-base font-extrabold tracking-tight text-foreground">
          {title}
        </h3>
      </div>
      <ol className="flex flex-col divide-y divide-border">
        {items.map((item, idx) => {
          const headline = decodeHtmlEntities(item.title ?? "Untitled");
          const dateLabel = formatShortDate(item.publishedAt);
          const label = getLabel(item);
          return (
            <li key={item.slug} className="py-3 first:pt-0 last:pb-0">
              <Link prefetch={false} href={`/${item.slug}`} className="group flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent/10 text-xs font-extrabold text-accent transition-colors group-hover:bg-accent group-hover:text-white">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <h4 className="line-clamp-2 text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-accent">
                    {headline}
                  </h4>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-muted">
                    {label && <span className="font-semibold text-accent">{label}</span>}
                    {dateLabel && <time>{dateLabel}</time>}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * Sidebar Categories directory with real article counts.
 */
export function CategoriesSidebarWidget({
  sections,
  activeSlug,
}: {
  sections: SectionInfo[];
  activeSlug?: string;
}) {
  const visible = sections.filter((s) => s.count > 0).slice(0, 12);
  if (visible.length === 0) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-3 flex items-center justify-between border-b border-border pb-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-block h-4 w-1 rounded-full bg-accent" aria-hidden="true" />
          <h3 className="text-base font-extrabold tracking-tight text-foreground">
            Categories
          </h3>
        </div>
        <Link prefetch={false} href="/category" className="text-xs font-semibold text-accent hover:underline">
          All
        </Link>
      </div>
      <ul className="flex flex-col divide-y divide-border/70">
        {visible.map((s) => {
          const isActive = activeSlug === s.slug;
          return (
            <li key={s.slug}>
              <Link prefetch={false}
                href={`/category/${s.slug}`}
                className={`flex items-center justify-between gap-2 py-2.5 text-sm transition-colors ${
                  isActive
                    ? "font-bold text-accent"
                    : "font-medium text-foreground/85 hover:text-accent"
                }`}
              >
                <span className="truncate">{s.section}</span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    isActive
                      ? "bg-accent text-white"
                      : "bg-secondary text-muted"
                  }`}
                >
                  {s.count.toLocaleString()}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
