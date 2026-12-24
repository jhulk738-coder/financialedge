import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string }>;
}): Promise<Metadata> {
    const { slug } = await params;
    return {
        title: slug,
        alternates: {
            canonical: `https://financialedge.com.ng/${slug}`,
        },
    };
}

export default async function PostPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    permanentRedirect(`/${slug}`);
}
