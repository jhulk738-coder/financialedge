"use client";

import { useState, useEffect } from "react";
import { getFallbackImage, optimizeImageUrl } from "@/lib/image-utils";

type Props = {
    src: string | null | undefined;
    fallbackSrc?: string;
    alt?: string;
    fill?: boolean;
    className?: string;
    sizes?: string;
    priority?: boolean;
    width?: number;
    objectFit?: "contain" | "cover";
};

const defaultFallback = getFallbackImage("financialedge", 800);

export default function SafeImage({
    src,
    fallbackSrc,
    alt = "",
    fill,
    className = "",
    sizes,
    priority,
    width = 800,
    objectFit = "contain",
}: Props) {
    const resolvedFallback = optimizeImageUrl(fallbackSrc || defaultFallback, width, objectFit === "cover" ? "fill" : "limit");
    const resolvedSrc =
        src && src.trim() !== ""
            ? optimizeImageUrl(src, width, objectFit === "cover" ? "fill" : "limit")
            : resolvedFallback;

    const [currentSrc, setCurrentSrc] = useState<string>(resolvedSrc);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        if (src && src.trim() !== "") {
            setCurrentSrc(optimizeImageUrl(src, width, objectFit === "cover" ? "fill" : "limit"));
            setHasError(false);
        } else {
            setCurrentSrc(resolvedFallback);
        }
    }, [src, resolvedFallback, width, objectFit]);

    const handleError = () => {
        if (!hasError && currentSrc !== resolvedFallback) {
            setCurrentSrc(resolvedFallback);
            setHasError(true);
        }
    };

    const style: React.CSSProperties = fill
        ? { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit }
        : {};

    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={currentSrc}
            alt={alt}
            className={className}
            style={style}
            sizes={sizes}
            onError={handleError}
            loading={priority ? "eager" : "lazy"}
            decoding={priority ? "sync" : "async"}
        />
    );
}
