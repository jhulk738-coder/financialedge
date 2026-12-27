import { NextResponse } from "next/server";
import { getHomepageMagazineData, hasImportedContent } from "@/lib/db-content";
import { getActiveVideosByPosition } from "@/lib/videos";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!hasImportedContent()) {
      return NextResponse.json({
        latestPosts: [],
        sections: [],
        categoryBlocks: [],
        popularPosts: [],
        editorsPicks: [],
        streamPosts: [],
        videos: [],
      });
    }

    const [magazine, videos] = await Promise.all([
      getHomepageMagazineData(),
      getActiveVideosByPosition("homepage"),
    ]);

    return NextResponse.json(
      {
        ...magazine,
        videos: videos.map((v) => ({
          ...v,
          createdAt: v.createdAt instanceof Date ? v.createdAt.toISOString() : String(v.createdAt),
          updatedAt: v.updatedAt instanceof Date ? v.updatedAt.toISOString() : String(v.updatedAt),
        })),
      },
      {
        headers: {
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  } catch (error) {
    console.error("[API /mobile/home] Error:", error);
    return NextResponse.json({ error: "Failed to load home data" }, { status: 500 });
  }
}
