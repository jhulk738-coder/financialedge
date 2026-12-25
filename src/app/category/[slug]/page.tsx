import type { Metadata } from "next";

import CategoryView from "@/components/editorial/category-view";
import { listSections } from "@/lib/db-content";
import { formatCategoryName } from "@/lib/image-utils";

// Full on-demand ISR: first visit renders & caches at CDN edge for 5 minutes
export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const sections = await listSections(50);
  const category = sections.find((s) => s.slug === slug);
  const displayName = category?.section || formatCategoryName(slug);
  const url = `https://financialedge.com.ng/category/${slug}`;

  return {
    title: displayName,
    description: `Latest ${displayName} news, market analysis, and financial intelligence from FinancialEDGE.`,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: `${displayName} | FinancialEDGE`,
      description: `Latest ${displayName} news, market analysis, and financial intelligence from FinancialEDGE.`,
      url,
      type: "website",
    },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CategoryView slug={slug} currentPage={1} />;
}
