import { z } from "zod";
import { requireUser } from "@/server/auth/guards";
import { readJson, route } from "@/server/http";
import { db } from "@/server/db";

const addProviderSchema = z.object({
  name: z.string().min(2).max(120),
  phone: z.string().min(6).max(16),
  city: z.string().min(2).max(80),
  categoryId: z.string().uuid(),
  description: z.string().min(10).max(2000),
});

export const POST = route(async (req) => {
  await requireUser("admin");
  const body = await readJson(req, addProviderSchema);

  const provider = await db.serviceProvider.create({
    data: {
      name: body.name,
      phone: body.phone,
      city: body.city,
      categoryId: body.categoryId,
      description: body.description,
      isVerified: true,
      isActive: true,
    },
    select: { id: true },
  });

  return { ok: true, id: provider.id };
});
