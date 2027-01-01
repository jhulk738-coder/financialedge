import type { Metadata } from "next";
import Link from "next/link";

import { SectionHeading } from "@/components/editorial/magazine-blocks";
import { getPostsBySection, listSections } from "@/lib/db-content";
import { decodeHtmlEntities } from "@/lib/html";
import { formatShortDate } from "@/lib/image-utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All News Categories",
  description:
    "Explore FinancialEDGE news and market intelligence across Capital Market, Money Market, Energy, Industry, Banking, Agriculture, Technology, and more.",
  alternates: {
    canonical: "https://financialedge.com.ng/category",
  },
};

export default async function CategoriesIndexPage() {
  const sections = await listSections(40);
  const activeSections = sections.filter((s) => s.count > 0);

  const previews = await Promise.all(
    activeSections.slice(0, 6).map(async (s) => ({
      section: s,
      posts: await getPostsBySection(s.slug, 3),
    }))
  );

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 pb-20 sm:px-6">
      <section className="flex flex-col gap-4 border-b border-border pb-8 pt-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-muted">
          <Link prefetch={false} href="/" className="hover:text-accent transition-colors">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-foreground font-semibold">Categories</span>
        </nav>

        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-accent">
              Editorial Directory
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              News Categories
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              Browse every FinancialEDGE reporting desk covering Nigeria&apos;s financial markets, economy, corporate sector, and policy landscape.
            </p>
          </div>
          <Link prefetch={false}
            href="/"
            className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-bold text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            <span aria-hidden="true">←</span>
            <span>Back to Home</span>
          </Link>
        </div>
      </section>

      {/* Complete Category Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {activeSections.map((s) => (
          <Link prefetch={false}
            key={s.slug}
            href={`/category/${s.slug}`}
            className="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-soft"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-base font-extrabold tracking-tight text-foreground transition-colors group-hover:text-accent">
                {s.section}
              </h2>
              <span className="shrink-0 rounded-full bg-accent/10 px-2.5 py-0.5 text-[11px] font-bold text-accent">
                {s.count.toLocaleString()}
              </span>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs font-semibold text-muted">
              <span>{s.count === 1 ? "1 article" : `${s.count.toLocaleString()} articles`}</span>
              <span className="text-accent transition-transform group-hover:translate-x-0.5">
                Explore →
              </span>
            </div>
          </Link>
        ))}
      </section>

      {/* Highlights from Top Desks */}
      {previews.length > 0 && (
        <section className="flex flex-col gap-10">
          <SectionHeading
            title="Top Desks Snapshot"
            subtitle="Recent headlines from our most active newsrooms"
          />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {previews.map(({ section, posts }) => (
              <div
                key={section.slug}
                className="flex flex-col rounded-xl border border-border bg-card p-5"
              >
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <h3 className="text-base font-extrabold text-foreground">{section.section}</h3>
                  <Link prefetch={false}
                    href={`/category/${section.slug}`}
                    className="text-xs font-bold text-accent hover:underline"
                  >
                    View all →
                  </Link>
                </div>
                <ul className="mt-3 flex flex-col divide-y divide-border/70">
                  {posts.map((post) => (
                    <li key={post.slug} className="py-2.5 first:pt-0 last:pb-0">
                      <Link prefetch={false} href={`/${post.slug}`} className="group block">
                        <p className="line-clamp-2 text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-accent">
                          {decodeHtmlEntities(post.title ?? "Untitled")}
                        </p>
                        {post.publishedAt && (
                          <time className="mt-1 block text-[11px] text-muted">
                            {formatShortDate(post.publishedAt)}
                          </time>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
