import { NextRequest, NextResponse } from "next/server";
import { getPostsBySectionPaginated } from "@/lib/db-content";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const page = Number(request.nextUrl.searchParams.get("page") || "1");
    const limit = Number(request.nextUrl.searchParams.get("limit") || "20");

    const data = await getPostsBySectionPaginated(slug, page, limit);
    return NextResponse.json(data, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    console.error("[API /mobile/category] Error:", error);
    return NextResponse.json({ error: "Failed to load category" }, { status: 500 });
  }
}
