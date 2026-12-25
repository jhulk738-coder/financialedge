import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import CategoryView from "@/components/editorial/category-view";
import { listSections } from "@/lib/db-content";
import { formatCategoryName } from "@/lib/image-utils";

// Full on-demand ISR for paginated category pages
export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; page: string }>;
}): Promise<Metadata> {
  const { slug, page } = await params;
  const pageNum = Number.parseInt(page, 10);
  const sections = await listSections(50);
  const category = sections.find((s) => s.slug === slug);
  const displayName = category?.section || formatCategoryName(slug);
  const canonicalUrl =
    pageNum > 1
      ? `https://financialedge.com.ng/category/${slug}/page/${pageNum}`
      : `https://financialedge.com.ng/category/${slug}`;

  return {
    title: pageNum > 1 ? `${displayName} — Page ${pageNum}` : displayName,
    description: `Browse page ${pageNum > 0 ? pageNum : 1} of ${displayName} news and market intelligence on FinancialEDGE.`,
    alternates: {
      canonical: canonicalUrl,
    },
  };
}

export default async function CategoryPaginatedPage({
  params,
}: {
  params: Promise<{ slug: string; page: string }>;
}) {
  const { slug, page } = await params;
  const pageNum = Number.parseInt(page, 10);

  if (!Number.isFinite(pageNum) || pageNum < 1) {
    notFound();
  }
  if (pageNum === 1) {
    permanentRedirect(`/category/${slug}`);
  }

  return <CategoryView slug={slug} currentPage={pageNum} />;
}
