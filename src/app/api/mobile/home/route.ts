import { NextResponse } from "next/server";
import { getHomepageMagazineData, hasImportedContent } from "@/lib/db-content";
import { getAllVideos } from "@/lib/videos";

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

    const [magazine, allVideos] = await Promise.all([
      getHomepageMagazineData(),
      getAllVideos(),
    ]);

    const videos = allVideos.filter((v) => v.status === "active");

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
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          "Pragma": "no-cache",
          "Expires": "0",
        },
      }
    );
  } catch (error) {
    console.error("[API /mobile/home] Error:", error);
    return NextResponse.json({ error: "Failed to load home data" }, { status: 500 });
  }
}
