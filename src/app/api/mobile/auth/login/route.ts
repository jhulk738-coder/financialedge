import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const identifier =
      typeof body?.phone === "string"
        ? body.phone.trim()
        : typeof body?.identifier === "string"
        ? body.identifier.trim()
        : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Phone number (or email) and password are required." },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const db = getDb();

    await db`
      CREATE TABLE IF NOT EXISTS app_users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255),
        phone VARCHAR(64) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;
    await db`ALTER TABLE app_users ADD COLUMN IF NOT EXISTS email VARCHAR(255)`;

    const result = await db`
      SELECT id, name, email, phone, password_hash
      FROM app_users
      WHERE phone = ${identifier} OR LOWER(email) = ${identifier.toLowerCase()}
      LIMIT 1
    `;

    if (result.length === 0) {
      return NextResponse.json(
        { error: "Invalid phone number/email or password." },
        { status: 401, headers: CORS_HEADERS }
      );
    }

    const user = result[0];
    if (!verifyPassword(password, String(user.password_hash))) {
      return NextResponse.json(
        { error: "Invalid phone number/email or password." },
        { status: 401, headers: CORS_HEADERS }
      );
    }

    return NextResponse.json(
      {
        user: {
          id: String(user.id),
          name: String(user.name),
          email: String(user.email || ""),
          phone: String(user.phone),
        },
      },
      { headers: CORS_HEADERS }
    );
  } catch (error) {
    console.error("[API /mobile/auth/login] Error:", error);
    return NextResponse.json(
      { error: "Could not log in. Please try again." },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
