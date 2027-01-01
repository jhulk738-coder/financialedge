import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import Prose from "@/components/prose";
import ShareButtons from "@/components/share-buttons";
import FeaturedImage from "@/components/featured-image";
import AdvertBanner from "@/components/advert-banner";
import LocalPostCard from "@/components/local-post-card";
import {
  CategoriesSidebarWidget,
  PopularSidebarWidget,
  SectionHeading,
} from "@/components/editorial/magazine-blocks";
import { decodeHtmlEntities, formatContentWithParagraphs, stripHtml } from "@/lib/html";
import { getPostBySlug, getRelatedPosts, listSections } from "@/lib/db-content";
import {
  estimateReadingTime,
  formatCategoryName,
  formatShortDate,
  optimizeImageUrl,
} from "@/lib/image-utils";

const RESERVED = new Set(["about", "category", "post", "api", "_next", "favicon.ico", "admin"]);

// Cached at Vercel's free CDN edge via Vercel-CDN-Cache-Control in next.config.ts
export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (RESERVED.has(slug)) return {};

  const item = await getPostBySlug(slug);

  if (!item) {
    return {
      title: "Not found",
    };
  }

  const title = decodeHtmlEntities(item.title ?? "Untitled");
  const description = item.description ? decodeHtmlEntities(stripHtml(item.description)) : "";
  const featuredImage = item.featuredImage ? optimizeImageUrl(item.featuredImage, 1200, "limit") : null;
  const canonicalUrl = `https://financialedge.com.ng/${slug}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      type: "article",
      url: canonicalUrl,
      publishedTime: item.publishedAt || undefined,
      authors: item.author ? [item.author] : undefined,
      section: item.section || undefined,
      images: featuredImage
        ? [
            {
              url: featuredImage,
              width: 1200,
              height: 630,
              alt: title,
            },
          ]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: featuredImage ? [featuredImage] : [],
    },
  };
}

export default async function SlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (RESERVED.has(slug)) notFound();

  const item = await getPostBySlug(slug);

  if (!item) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center py-20 text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-secondary">
          <svg
            className="h-10 w-10 text-muted"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9.172 9.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Article Not Found</h1>
        <p className="mt-4 max-w-md text-muted">
          We couldn&apos;t locate this story in our live archives.
        </p>
        <Link prefetch={false} href="/" className="btn-modern mt-10">
          Return to Home
        </Link>
      </div>
    );
  }

  const title = decodeHtmlEntities(item.title ?? "Untitled");
  const description = item.description ? decodeHtmlEntities(stripHtml(item.description)) : "";
  const featuredImage = item.featuredImage ? optimizeImageUrl(item.featuredImage, 1200, "limit") : null;
  const html = item.html;
  const sectionSlug = item.sectionSlug || null;
  const section = item.section || (sectionSlug ? formatCategoryName(sectionSlug) : null);
  const publishedAt = item.publishedAt;
  const author = item.author;

  const dateToDisplay = publishedAt && typeof publishedAt === "string" ? publishedAt : null;
  const readMinutes = estimateReadingTime(html);

  const [relatedPosts, sections] = await Promise.all([
    getRelatedPosts(sectionSlug, slug, 6),
    listSections(12),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: title,
    description: description || undefined,
    image: featuredImage ? [featuredImage] : undefined,
    datePublished: dateToDisplay || undefined,
    author: author
      ? {
          "@type": "Person",
          name: author,
        }
      : {
          "@type": "Organization",
          name: "FinancialEDGE",
        },
    publisher: {
      "@type": "Organization",
      name: "FinancialEDGE",
      logo: {
        "@type": "ImageObject",
        url: "https://financialedge.com.ng/logo.png",
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://financialedge.com.ng/${slug}`,
    },
  };

  return (
    <article className="mx-auto w-full max-w-7xl px-4 pb-20 sm:px-6">
      {/* Structured data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Editorial Breadcrumb & Back Link */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4 pt-2 sm:mb-8">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted"
        >
          <Link prefetch={false} href="/" className="transition-colors hover:text-accent">
            Home
          </Link>
          {sectionSlug && section && (
            <>
              <span aria-hidden="true">/</span>
              <Link prefetch={false}
                href={`/category/${sectionSlug}`}
                className="transition-colors hover:text-accent"
              >
                {section}
              </Link>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span className="max-w-[200px] truncate text-foreground/80 sm:max-w-xs">
            {title}
          </span>
        </nav>

        <Link prefetch={false}
          href={sectionSlug ? `/category/${sectionSlug}` : "/"}
          className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-bold text-muted transition-colors hover:border-accent hover:text-accent"
        >
          <span aria-hidden="true">←</span>
          <span>{section ? `More in ${section}` : "Back to Home"}</span>
        </Link>
      </div>

      {/* Main Article + Editorial Sidebar */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 space-y-6 lg:col-span-8">
          <header className="space-y-4">
            {sectionSlug && section && (
              <Link prefetch={false}
                href={`/category/${sectionSlug}`}
                className="inline-block rounded bg-accent px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white transition-opacity hover:opacity-90"
              >
                {section}
              </Link>
            )}

            <h1 className="text-balance text-2xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-[2.6rem]">
              {title}
            </h1>

            {description && (
              <p className="text-base leading-relaxed text-muted sm:text-lg">
                {description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-y border-border py-3 text-xs font-medium text-muted sm:text-sm">
              {author && (
                <span className="font-bold text-foreground">By {author}</span>
              )}
              {author && dateToDisplay && <span aria-hidden="true">•</span>}
              {dateToDisplay && (
                <time dateTime={dateToDisplay} className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                  {formatShortDate(dateToDisplay)}
                </time>
              )}
              <span aria-hidden="true">•</span>
              <span>{readMinutes} min read</span>
            </div>
          </header>

          {featuredImage && (
            <FeaturedImage src={featuredImage} alt={title} />
          )}

          <div className="min-w-0 pt-2">
            <Prose className="max-w-none prose-lg prose-zinc dark:prose-invert prose-headings:font-bold prose-a:text-accent prose-img:rounded-xl [&_*]:max-w-full">
              <div
                dangerouslySetInnerHTML={{ __html: formatContentWithParagraphs(html) }}
              />
            </Prose>
          </div>

          {/* Mobile & Tablet Share Section (sidebar shares are desktop-only) */}
          <div className="rounded-xl border border-border bg-secondary/30 p-5 lg:hidden">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-widest text-muted">
              Share Story
            </h4>
            <ShareButtons
              title={title}
              path={`/${slug}`}
              excerpt={description || undefined}
            />
          </div>
        </div>

        {/* Desktop Sidebar */}
        <aside className="flex flex-col gap-6 lg:sticky lg:top-28 lg:col-span-4">
          <AdvertBanner position="sidebar" />

          <div className="hidden rounded-xl border border-border bg-card p-5 lg:block">
            <div className="mb-3 flex items-center gap-2 border-b border-border pb-2.5">
              <span className="inline-block h-4 w-1 rounded-full bg-accent" aria-hidden="true" />
              <h4 className="text-sm font-extrabold tracking-tight text-foreground">
                Share This Story
              </h4>
            </div>
            <ShareButtons
              title={title}
              path={`/${slug}`}
              excerpt={description || undefined}
            />
          </div>

          <PopularSidebarWidget
            title={section ? `More in ${section}` : "Related Stories"}
            items={relatedPosts.slice(0, 4)}
          />

          <CategoriesSidebarWidget sections={sections} activeSlug={sectionSlug || undefined} />
        </aside>
      </div>

      {/* Related Articles Grid */}
      {relatedPosts.length > 0 && (
        <section className="mt-14 flex flex-col gap-6 border-t border-border pt-10">
          <SectionHeading
            title={section ? `Related ${section} Stories` : "Related Stories"}
            href={sectionSlug ? `/category/${sectionSlug}` : "/category"}
            linkLabel="View All"
          />
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPosts.slice(0, 3).map((post) => (
              <LocalPostCard key={post.slug} item={post} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
