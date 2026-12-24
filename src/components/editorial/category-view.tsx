import Link from "next/link";

import LocalPostCard from "@/components/local-post-card";
import AdvertBanner from "@/components/advert-banner";
import {
  CategoriesSidebarWidget,
  LeadStoryCard,
  PopularSidebarWidget,
  SectionHeading,
  SupportingStoryItem,
} from "@/components/editorial/magazine-blocks";
import {
  getPostsBySectionPaginated,
  hasImportedContent,
  listLatestPosts,
  listSections,
} from "@/lib/db-content";
import { formatCategoryName } from "@/lib/image-utils";

export const CATEGORY_PAGE_SIZE = 15;

function buildPaginationWindow(current: number, total: number): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "...")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("...");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("...");
  pages.push(total);

  return pages;
}

export default async function CategoryView({
  slug,
  currentPage = 1,
}: {
  slug: string;
  currentPage?: number;
}) {
  const imported = hasImportedContent();

  if (!imported) {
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
              d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
            />
          </svg>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Sector Offline</h1>
        <p className="mt-4 max-w-md text-muted">
          This intelligence sector hasn&apos;t been synchronized yet.
        </p>
        <Link href="/" className="btn-modern mt-10">
          Return to Terminal
        </Link>
      </div>
    );
  }

  const [paginated, sections, latestOverall] = await Promise.all([
    getPostsBySectionPaginated(slug, currentPage, CATEGORY_PAGE_SIZE),
    listSections(30),
    listLatestPosts(6),
  ]);

  const { posts, total, page, totalPages } = paginated;
  const category = sections.find((s) => s.slug === slug);
  const categoryName = category?.section || formatCategoryName(slug);

  // Page 1 shows a magazine showcase (1 lead + up to 4 supporting stories) above the article grid
  const isFirstPage = page === 1;
  const leadPost = isFirstPage && posts.length > 0 ? posts[0] : null;
  const supportingPosts = isFirstPage && posts.length > 1 ? posts.slice(1, 5) : [];
  const gridPosts = isFirstPage ? posts.slice(5) : posts;

  const pageUrl = (p: number) =>
    p <= 1 ? `/category/${slug}` : `/category/${slug}/page/${p}`;
  const paginationWindow = buildPaginationWindow(page, totalPages);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 pb-20 sm:px-6">
      {/* Editorial Category Header */}
      <section className="flex flex-col gap-4 border-b-2 border-border pb-6 pt-4 sm:pt-6">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted"
        >
          <Link href="/" className="transition-colors hover:text-accent">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/category" className="transition-colors hover:text-accent">
            Categories
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-foreground">{categoryName}</span>
        </nav>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-accent">
              FinancialEDGE Desk
            </div>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              {categoryName}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              Curated news, reports, and market intelligence across the {categoryName} sector.
              {total > 0 && (
                <span className="ml-2 font-semibold text-foreground/80">
                  {total.toLocaleString()} {total === 1 ? "article" : "articles"}
                  {totalPages > 1 ? ` • Page ${page} of ${totalPages}` : ""}
                </span>
              )}
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-bold text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            <span aria-hidden="true">←</span>
            <span>Back to Home</span>
          </Link>
        </div>
      </section>

      {posts.length === 0 ? (
        <div className="rounded-xl border border-border bg-card px-6 py-20 text-center">
          <p className="text-lg font-bold text-foreground">
            No published stories in this category yet.
          </p>
          <p className="mt-2 text-sm text-muted">
            Explore other FinancialEDGE sectors while new reports are published.
          </p>
          <Link href="/category" className="btn-modern mt-6">
            Browse All Categories
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Main Magazine Content */}
          <div className="flex flex-col gap-10 lg:col-span-8">
            {/* Lead Featured Story + Supporting Stories (Page 1) */}
            {leadPost && (
              <section className="flex flex-col gap-5">
                {supportingPosts.length > 0 ? (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                    <div className="md:col-span-7">
                      <LeadStoryCard item={leadPost} priority />
                    </div>
                    <div className="flex flex-col rounded-xl border border-border bg-card p-4 md:col-span-5">
                      <div className="mb-3 flex items-center gap-2 border-b border-border pb-2">
                        <span
                          className="inline-block h-4 w-1 rounded-full bg-accent"
                          aria-hidden="true"
                        />
                        <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
                          Top Stories
                        </h2>
                      </div>
                      <div className="flex flex-1 flex-col">
                        {supportingPosts.map((post) => (
                          <SupportingStoryItem key={post.slug} item={post} />
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <LeadStoryCard item={leadPost} priority />
                )}
              </section>
            )}

            {/* Organised Article Grid */}
            {gridPosts.length > 0 && (
              <section className="flex flex-col gap-5">
                <SectionHeading
                  title={
                    isFirstPage ? `More ${categoryName} News` : `${categoryName} — Page ${page}`
                  }
                  subtitle={`Showing ${gridPosts.length} ${
                    gridPosts.length === 1 ? "story" : "stories"
                  }`}
                />
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  {gridPosts.map((post) => (
                    <LocalPostCard key={post.slug} item={post} />
                  ))}
                </div>
              </section>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <nav
                aria-label="Category pagination"
                className="flex flex-wrap items-center justify-center gap-2 border-t border-border pt-8"
              >
                {page > 1 ? (
                  <Link
                    href={pageUrl(page - 1)}
                    className="rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-bold text-foreground transition-colors hover:border-accent hover:text-accent"
                  >
                    ← Previous
                  </Link>
                ) : (
                  <span className="rounded-lg border border-border/50 bg-secondary/50 px-3.5 py-2 text-xs font-semibold text-muted">
                    ← Previous
                  </span>
                )}

                {paginationWindow.map((item, idx) =>
                  item === "..." ? (
                    <span key={`ellipsis-${idx}`} className="px-2 text-xs font-bold text-muted">
                      …
                    </span>
                  ) : (
                    <Link
                      key={item}
                      href={pageUrl(item)}
                      aria-current={item === page ? "page" : undefined}
                      className={`min-w-[36px] rounded-lg border px-3 py-2 text-center text-xs font-bold transition-colors ${
                        item === page
                          ? "border-accent bg-accent text-white"
                          : "border-border bg-card text-foreground hover:border-accent hover:text-accent"
                      }`}
                    >
                      {item}
                    </Link>
                  )
                )}

                {page < totalPages ? (
                  <Link
                    href={pageUrl(page + 1)}
                    className="rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-bold text-foreground transition-colors hover:border-accent hover:text-accent"
                  >
                    Next →
                  </Link>
                ) : (
                  <span className="rounded-lg border border-border/50 bg-secondary/50 px-3.5 py-2 text-xs font-semibold text-muted">
                    Next →
                  </span>
                )}
              </nav>
            )}
          </div>

          {/* Editorial Sidebar */}
          <aside className="flex flex-col gap-6 lg:sticky lg:top-28 lg:col-span-4">
            <AdvertBanner position="sidebar" />
            <PopularSidebarWidget
              title="Latest Across Markets"
              items={latestOverall
                .filter((p) => !posts.slice(0, 5).some((c) => c.slug === p.slug))
                .slice(0, 5)}
            />
            <CategoriesSidebarWidget sections={sections} activeSlug={slug} />
          </aside>
        </div>
      )}
    </div>
  );
}
