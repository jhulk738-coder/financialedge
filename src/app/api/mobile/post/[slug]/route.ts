import { NextResponse } from "next/server";
import { getPostBySlug, getRelatedPosts } from "@/lib/db-content";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const post = await getPostBySlug(slug);
    if (!post) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const related = post.sectionSlug
      ? await getRelatedPosts(post.slug, post.sectionSlug, 4)
      : [];
    return NextResponse.json(
      {
        post: {
          ...post,
          contentHtml:
            post.html ||
            (post as unknown as { contentHtml?: string; content?: string }).contentHtml ||
            (post as unknown as { content?: string }).content ||
            "",
        },
        related,
      },
      {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800",
        },
      }
    );
  } catch (error) {
    console.error("[API /mobile/post] Error:", error);
    return NextResponse.json({ error: "Failed to load post" }, { status: 500 });
  }
}
