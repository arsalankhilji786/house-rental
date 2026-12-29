import { requireUser } from "@/server/auth/guards";
import { metric } from "@vercel/functions";
import { badRequest } from "@/server/errors";
import { readJson, route } from "@/server/http";
import { db } from "@/server/db";
import { createAdminAccount } from "@/server/services/admin-account.service";
import { adminAccountCreateSchema } from "@/server/validation/schemas";

export const GET = route(async (req) => {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    await requireUser("admin");
    const query = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    if (query.length > 254) throw badRequest("Search query is too long.");
    const users = await db.user.findMany({
      where: query.length >= 2
        ? {
            isSystem: false,
            OR: [
              { fullName: { contains: query, mode: "insensitive" } },
              { email: { contains: query, mode: "insensitive" } },
              { phone: { contains: query } },
            ],
          }
        : { isSystem: false },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        accountStatus: true,
        verificationStatus: true,
        createdAt: true,
      },
    });
    outcome = "success";
    return { users };
  } finally {
    metric("admin.users.list", 1, { outcome });
    metric("admin.users.list.duration_ms", performance.now() - startedAt, { outcome });
  }
});

export const POST = route(async (req) => {
  const admin = await requireUser("admin");
  const input = await readJson(req, adminAccountCreateSchema);
  return createAdminAccount(admin, input);
});
