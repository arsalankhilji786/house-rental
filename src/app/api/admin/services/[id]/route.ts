import { z } from "zod";
import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { db } from "@/server/db";
import { notFound } from "@/server/errors";

const updateSchema = z.object({
  isVerified: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  await requireUser("admin");
  const providerId = uuid(id);
  const body = await readJson(req, updateSchema);

  const provider = await db.serviceProvider.findUnique({ where: { id: providerId } });
  if (!provider) throw notFound();

  await db.serviceProvider.update({
    where: { id: providerId },
    data: body,
  });

  return { ok: true };
});

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  await requireUser("admin");
  const providerId = uuid(id);

  await db.serviceProvider.delete({ where: { id: providerId } });

  return { ok: true };
});
