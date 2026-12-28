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

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!name || !email || !phone || !password) {
      return NextResponse.json(
        { error: "Name, email, phone number, and password are required." },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    if (password.length < 4) {
      return NextResponse.json(
        { error: "Password must be at least 4 characters." },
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

    const existing = await db`
      SELECT id FROM app_users
      WHERE phone = ${phone} OR LOWER(email) = ${email}
      LIMIT 1
    `;
    if (existing.length > 0) {
      return NextResponse.json(
        { error: "An account with this phone number or email already exists. Please log in." },
        { status: 409, headers: CORS_HEADERS }
      );
    }

    const passwordHash = hashPassword(password);
    const inserted = await db`
      INSERT INTO app_users (name, email, phone, password_hash)
      VALUES (${name}, ${email}, ${phone}, ${passwordHash})
      RETURNING id, name, email, phone, created_at
    `;

    const row = inserted[0];
    return NextResponse.json(
      {
        user: {
          id: String(row.id),
          name: String(row.name),
          email: String(row.email || ""),
          phone: String(row.phone),
        },
      },
      { status: 201, headers: CORS_HEADERS }
    );
  } catch (error) {
    console.error("[API /mobile/auth/register] Error:", error);
    return NextResponse.json(
      { error: "Could not create account. Please try again." },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
