import { NextRequest, NextResponse } from "next/server";
import { getActiveAdvertsByPosition } from "@/lib/adverts";

const VALID_POSITIONS = new Set([
  "homepage_hero",
  "homepage_sidebar",
  "footer",
  "sidebar",
  "inline",
]);

// GET /api/adverts?position=homepage_hero
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const position = searchParams.get("position");

    if (!position || !VALID_POSITIONS.has(position)) {
      return NextResponse.json(
        { error: "Valid position is required" },
        { status: 400 }
      );
    }

    const adverts = await getActiveAdvertsByPosition(
      position as "homepage_hero" | "homepage_sidebar" | "footer" | "sidebar" | "inline"
    );

    // AdvertBanner renders only adverts[0]; returning one item prevents
    // firing up to 5 unnecessary impression-tracking POSTs per banner mount.
    return NextResponse.json(
      { adverts: adverts.slice(0, 1) },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (error) {
    console.error("Error fetching adverts:", error);
    return NextResponse.json(
      { error: "Failed to fetch adverts" },
      { status: 500 }
    );
  }
}
