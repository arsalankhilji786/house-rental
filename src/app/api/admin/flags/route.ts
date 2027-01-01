import { requireUser } from "@/server/auth/guards";
import { metric } from "@vercel/functions";
import { route } from "@/server/http";
import { listOpenFlags } from "@/server/services/moderation.service";

export const GET = route(async () => {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    await requireUser("admin");
    const { items } = await listOpenFlags();
    outcome = "success";
    return {
      flags: items.map((flag) => ({
        id: flag.id,
        reason: flag.reason,
        createdAt: flag.createdAt,
        reporter: { fullName: flag.reporter.fullName },
        property: {
          id: flag.property.id,
          title: flag.property.title,
          availabilityStatus: flag.property.availabilityStatus,
          lister: {
            id: flag.property.lister.id,
            fullName: flag.property.lister.fullName,
            role: flag.property.lister.role,
          },
        },
      })),
    };
  } finally {
    metric("admin.flags.list", 1, { outcome });
    metric("admin.flags.list.duration_ms", performance.now() - startedAt, { outcome });
  }
});
