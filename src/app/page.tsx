import Link from "next/link";
import Image from "next/image";

import SafeImage from "@/components/safe-image";
import AdvertBanner from "@/components/advert-banner";
import StorySlider from "@/components/story-slider";
import PostsCarousel from "@/components/posts-carousel";
import ExchangeIndicesBar from "@/components/exchange-indices-bar";
import { VideoGrid } from "@/components/youtube-video";
import {
  CategoriesSidebarWidget,
  CategoryMagazineBlock,
  CategoryStrip,
  HorizontalArticleCard,
  NumberedPicksWidget,
  PopularSidebarWidget,
  SectionHeading,
} from "@/components/editorial/magazine-blocks";
import { getHomepageMagazineData, hasImportedContent } from "@/lib/db-content";
import { getActiveVideosByPosition } from "@/lib/videos";

// Cached at Vercel's free CDN edge via Vercel-CDN-Cache-Control in next.config.ts
// to avoid both ISR Writes (200K cap) and Runtime Cache Writes (200K cap).
export const dynamic = "force-dynamic";

async function getCachedHomepageVideos() {
  const videos = await getActiveVideosByPosition("homepage");
  return videos.map((v) => ({
    ...v,
    createdAt: v.createdAt instanceof Date ? v.createdAt.toISOString() : String(v.createdAt),
    updatedAt: v.updatedAt instanceof Date ? v.updatedAt.toISOString() : String(v.updatedAt),
  }));
}

export default async function HomePage() {
  const imported = hasImportedContent();
  const [magazine, videos] = await Promise.all([
    imported
      ? getHomepageMagazineData()
      : Promise.resolve({
          latestPosts: [],
          sections: [],
          categoryBlocks: [],
          popularPosts: [],
          editorsPicks: [],
          streamPosts: [],
        }),
    getCachedHomepageVideos(),
  ]);

  const {
    latestPosts: posts,
    sections,
    categoryBlocks,
    popularPosts,
    editorsPicks,
    streamPosts,
  } = magazine;

  // Debug: log posts summary (visible in Vercel logs)
  console.log(`[HomePage] Loaded ${posts.length} latest posts across ${categoryBlocks.length} editorial sections`);

  return (
    <div className="flex flex-col pb-12">
      {/* Hero Section - High margin to clear tickers */}
      <section className="relative">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(45%_45%_at_50%_50%,var(--gold-glow)_0%,transparent_100%)] opacity-50" />

        <div className="flex flex-col items-center text-center pt-1">
          <h1 className="max-w-4xl text-5xl font-extrabold tracking-tight sm:text-7xl lg:text-8xl -mx-4 sm:mx-0">
            <span className="text-blue-600">Financial Edge,</span>{" "}
            <br className="leading-none" />
            <span className="text-red-600 font-bold text-lg sm:text-xl lg:text-2xl italic leading-tight" style={{ marginTop: '1px', display: 'inline-block' }}>sustaining stakeholders relations</span>
          </h1>

          {/* Story Slider */}
          <div className="w-full mt-4">
            <StorySlider stories={posts.slice(0, 5).map(p => ({ ...p, title: p.title || '', description: p.description || '', featuredImage: p.featuredImage || undefined, section: p.section || undefined }))} />
          </div>

          {/* Exchange Indices Ticker Bars */}
          <div className="w-full mt-6">
            <ExchangeIndicesBar />
          </div>
        </div>
      </section>

      {/* Homepage Hero Advert - Full Width */}
      <section className="w-full mt-6 px-6">
        <AdvertBanner position="homepage_hero" />
      </section>



      {/* Featured Videos Section */}
      {videos.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-6 mt-12">
          <div className="flex flex-col gap-6">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Featured Videos</h2>
                <p className="mt-1 text-muted">Latest insights and interviews</p>
              </div>
            </div>
            <VideoGrid videos={videos} />
          </div>
        </section>
      )}

      {/* News Magazine X Editorial Layout (Strictly below protected sections) */}
      {imported && (categoryBlocks.length > 0 || streamPosts.length > 0) && (
        <div className="mx-auto mt-12 flex w-full max-w-7xl flex-col gap-12 px-4 sm:mt-14 sm:px-6">
          {/* Category Strip / Quick Desk Jump */}
          {sections.length > 0 && <CategoryStrip sections={sections} />}

          {/* Main 8/4 Magazine Grid */}
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
            {/* Left Editorial Column */}
            <div className="flex flex-col gap-12 lg:col-span-8">
              {/* Top Category Magazine Blocks (Lead Card + Supporting List) */}
              {categoryBlocks.slice(0, 4).map((block) => (
                <CategoryMagazineBlock key={block.slug} block={block} />
              ))}

              {/* Scrollable Posts Carousel */}
              {posts.length > 0 && (
                <section className="w-full">
                  <PostsCarousel
                    stories={posts.slice(0, 10).map((p) => ({
                      ...p,
                      title: p.title || "",
                      description: p.description || "",
                      featuredImage: p.featuredImage || undefined,
                      section: p.section || undefined,
                      publishedAt: p.publishedAt || undefined,
                    }))}
                  />
                </section>
              )}

              {/* Latest Articles Stream (Horizontal Image + Text Cards) */}
              {streamPosts.length > 0 && (
                <section className="flex flex-col gap-5">
                  <SectionHeading
                    title="Latest Articles"
                    subtitle="Fresh market reports and financial news across Nigeria"
                    href="/category/news"
                    linkLabel="View All News"
                  />
                  <div className="flex flex-col gap-4">
                    {streamPosts.slice(0, 8).map((post) => (
                      <HorizontalArticleCard key={post.slug} item={post} />
                    ))}
                  </div>
                </section>
              )}

              {/* Additional Category Magazine Blocks */}
              {categoryBlocks.slice(4).map((block) => (
                <CategoryMagazineBlock key={block.slug} block={block} />
              ))}
            </div>

            {/* Right Editorial Sidebar Rail */}
            <aside className="flex flex-col gap-6 lg:sticky lg:top-28 lg:col-span-4">
              <PopularSidebarWidget title="Popular Stories" items={popularPosts} />
              <NumberedPicksWidget title="Editor's Picks" items={editorsPicks} />
              <CategoriesSidebarWidget sections={sections} />
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}

function FeaturedBentoItem({ item }: { item: any }) {
  const title = item.title;
  const description = item.description;
  const image = item.featuredImage;
  const slug = String(item.slug || '');
  const section = item.section || item.sectionSlug;

  const fallbackImages = [
    "https://images.pexels.com/photos/3184296/pexels-photo-3184296.jpeg?auto=compress&cs=tinysrgb&w=1600",
    "https://images.pexels.com/photos/730647/pexels-photo-730647.jpeg?auto=compress&cs=tinysrgb&w=1600",
    "https://images.pexels.com/photos/162534/pexels-photo-162534.jpeg?auto=compress&cs=tinysrgb&w=1600",
    "https://images.pexels.com/photos/2132171/pexels-photo-2132171.jpeg?auto=compress&cs=tinysrgb&w=1600",
    "https://images.pexels.com/photos/6802048/pexels-photo-6802048.jpeg?auto=compress&cs=tinysrgb&w=1600",
  ];
  const imgIndex = Array.from(slug ?? "").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % fallbackImages.length;

  return (
    <Link prefetch={false} href={`/${slug}`} className="relative h-full w-full flex flex-col justify-end p-8 group">
      <SafeImage
        src={image}
        fallbackSrc={fallbackImages[imgIndex]}
        alt={title || "Featured"}
        fill
        className="object-cover object-top transition-transform duration-700 group-hover:scale-105"
        priority
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
      <div className="relative z-10">
        {section && (
          <span className="inline-block px-3 py-1 rounded-full bg-accent text-[10px] font-bold text-white uppercase tracking-widest mb-4">
            {section}
          </span>
        )}
        <h3 className="text-3xl font-bold text-white tracking-tight leading-tight group-hover:text-accent transition-colors">
          {title}
        </h3>
        <p className="mt-4 text-zinc-300 line-clamp-2 max-w-xl text-sm leading-relaxed"
          dangerouslySetInnerHTML={{ __html: description }}
        />
      </div>
    </Link>
  );
}
