import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function ensureUsersTable() {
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
  return db;
}

// GET /api/admin/users - List all app users
export async function GET() {
  try {
    const db = await ensureUsersTable();
    const rows = await db`
      SELECT id, name, email, phone, created_at, updated_at
      FROM app_users
      ORDER BY created_at DESC
    `;

    const users = rows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      email: row.email ? String(row.email) : "",
      phone: String(row.phone),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    return NextResponse.json({ users });
  } catch (error) {
    console.error("[API /admin/users GET] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 }
    );
  }
}

// POST /api/admin/users - Create a new app user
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
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (password.length < 4) {
      return NextResponse.json(
        { error: "Password must be at least 4 characters." },
        { status: 400 }
      );
    }

    const db = await ensureUsersTable();
    const existing = await db`
      SELECT id FROM app_users
      WHERE phone = ${phone} OR LOWER(email) = ${email}
      LIMIT 1
    `;
    if (existing.length > 0) {
      return NextResponse.json(
        { error: "A user with this phone number or email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const inserted = await db`
      INSERT INTO app_users (name, email, phone, password_hash)
      VALUES (${name}, ${email}, ${phone}, ${passwordHash})
      RETURNING id, name, email, phone, created_at, updated_at
    `;

    const row = inserted[0];
    return NextResponse.json(
      {
        user: {
          id: String(row.id),
          name: String(row.name),
          email: row.email ? String(row.email) : "",
          phone: String(row.phone),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[API /admin/users POST] Error:", error);
    return NextResponse.json(
      { error: "Failed to create user" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/users?id=xxx - Update user details (and optional password)
export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!name || !phone) {
      return NextResponse.json(
        { error: "Name and phone number are required." },
        { status: 400 }
      );
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (password && password.length < 4) {
      return NextResponse.json(
        { error: "New password must be at least 4 characters." },
        { status: 400 }
      );
    }

    const db = await ensureUsersTable();

    const conflict = await db`
      SELECT id FROM app_users
      WHERE id <> ${Number(id)}
        AND (phone = ${phone} OR (${email} <> '' AND LOWER(email) = ${email}))
      LIMIT 1
    `;
    if (conflict.length > 0) {
      return NextResponse.json(
        { error: "Another user already uses that phone number or email." },
        { status: 409 }
      );
    }

    const updated = password
      ? await db`
          UPDATE app_users
          SET
            name = ${name},
            email = ${email || null},
            phone = ${phone},
            password_hash = ${hashPassword(password)},
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ${Number(id)}
          RETURNING id, name, email, phone, created_at, updated_at
        `
      : await db`
          UPDATE app_users
          SET
            name = ${name},
            email = ${email || null},
            phone = ${phone},
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ${Number(id)}
          RETURNING id, name, email, phone, created_at, updated_at
        `;

    if (updated.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const row = updated[0];
    return NextResponse.json({
      user: {
        id: String(row.id),
        name: String(row.name),
        email: row.email ? String(row.email) : "",
        phone: String(row.phone),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      },
    });
  } catch (error) {
    console.error("[API /admin/users PUT] Error:", error);
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/users?id=xxx - Delete an app user
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    const db = await ensureUsersTable();
    await db`DELETE FROM app_users WHERE id = ${Number(id)}`;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[API /admin/users DELETE] Error:", error);
    return NextResponse.json(
      { error: "Failed to delete user" },
      { status: 500 }
    );
  }
}
