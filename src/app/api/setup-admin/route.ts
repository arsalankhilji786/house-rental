import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { hashPassword } from "@/server/auth/password";

export async function POST(request: Request) {
  const { secret } = await request.json();
  if (secret !== process.env.ADMIN_SETUP_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = await db.user.findUnique({ where: { email: "arsalan.khilji786@gmail.com" } });
  if (existing) {
    return NextResponse.json({ message: "Admin already exists", id: existing.id });
  }

  const admin = await db.user.create({
    data: {
      fullName: "Arsalan Khilji",
      email: "arsalan.khilji786@gmail.com",
      phone: "+920000000000",
      passwordHash: await hashPassword("Basjao@Admin786"),
      role: "admin",
    },
  });

  return NextResponse.json({ message: "Admin created", id: admin.id });
}
