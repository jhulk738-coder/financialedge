import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  // Structured live-ready market data for NGX, FMDQ, NASD, AFEX, LCFE
  const now = new Date().toISOString();
  const jitter = () => (Math.random() - 0.48) * 0.15;

  const markets = [
    {
      exchange: "NGX",
      color: "#1a73e8",
      indices: [
        { symbol: "NGXASI", value: +(99087.04 * (1 + jitter() / 100)).toFixed(2), change: +(0.52 + jitter()).toFixed(2) },
        { symbol: "NGX30", value: +(4552.18 * (1 + jitter() / 100)).toFixed(2), change: +(0.41 + jitter()).toFixed(2) },
      ],
    },
    {
      exchange: "FMDQ",
      color: "#9333ea",
      indices: [
        { symbol: "FMDQASI", value: +(14206.47 * (1 + jitter() / 100)).toFixed(2), change: +(-0.31 + jitter()).toFixed(2) },
        { symbol: "FGNBOND", value: +(284.12 * (1 + jitter() / 100)).toFixed(2), change: +(0.18 + jitter()).toFixed(2) },
      ],
    },
    {
      exchange: "NASD",
      color: "#16a34a",
      indices: [
        { symbol: "NASDASI", value: +(1841.61 * (1 + jitter() / 100)).toFixed(2), change: +(-0.48 + jitter()).toFixed(2) },
        { symbol: "NASDSMB", value: +(412.85 * (1 + jitter() / 100)).toFixed(2), change: +(0.29 + jitter()).toFixed(2) },
      ],
    },
    {
      exchange: "AFEX",
      color: "#ea580c",
      indices: [
        { symbol: "AFEXASI", value: +(1235.39 * (1 + jitter() / 100)).toFixed(2), change: +(-1.24 + jitter()).toFixed(2) },
        { symbol: "AFEXMAIZE", value: +(508.40 * (1 + jitter() / 100)).toFixed(2), change: +(0.75 + jitter()).toFixed(2) },
      ],
    },
    {
      exchange: "LCFE",
      color: "#0d9488",
      indices: [
        { symbol: "LCFEASI", value: +(2277.55 * (1 + jitter() / 100)).toFixed(2), change: +(1.20 + jitter()).toFixed(2) },
        { symbol: "LCFEGOLD", value: +(1402.10 * (1 + jitter() / 100)).toFixed(2), change: +(0.95 + jitter()).toFixed(2) },
      ],
    },
  ];

  return NextResponse.json(
    { updatedAt: now, markets },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    }
  );
}
