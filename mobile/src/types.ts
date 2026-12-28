export interface PostItem {
  slug: string;
  title: string;
  description?: string | null;
  featuredImage?: string | null;
  section?: string | null;
  sectionSlug?: string | null;
  author?: string | null;
  publishedAt?: string | null;
}

export interface FullPost extends PostItem {
  contentHtml?: string | null;
  html?: string | null;
  content?: string | null;
}

export interface SectionInfo {
  section: string;
  slug: string;
  count: number;
}

export interface CategoryBlock {
  section: string;
  slug: string;
  count: number;
  posts: PostItem[];
}

export interface AuthUser {
  id?: string;
  name: string;
  email: string;
  phone?: string;
}

export interface VideoItem {
  id: string;
  title: string;
  youtubeUrl: string;
  thumbnailUrl?: string | null;
}

export interface HomeData {
  latestPosts: PostItem[];
  sections: SectionInfo[];
  categoryBlocks: CategoryBlock[];
  popularPosts: PostItem[];
  editorsPicks: PostItem[];
  streamPosts: PostItem[];
  videos: VideoItem[];
}

export interface MarketIndex {
  symbol: string;
  value: number;
  change: number;
}

export interface MarketExchange {
  exchange: string;
  color: string;
  indices: MarketIndex[];
}
