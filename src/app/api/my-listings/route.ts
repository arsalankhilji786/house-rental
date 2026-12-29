import { metric } from "@vercel/functions";
import { requireUser } from "@/server/auth/guards";
import { db } from "@/server/db";
import { route } from "@/server/http";

export const GET = route(async () => {
  const startedAt = performance.now();
  let outcome = "error";
  try {
    const user = await requireUser("home_owner", "agent");
    const listings = await db.property.findMany({
      where: { listerId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        propertyType: true,
        city: true,
        area: true,
        monthlyRent: true,
        securityDeposit: true,
        advanceAmount: true,
        bedrooms: true,
        bathrooms: true,
        areaSqFt: true,
        availabilityStatus: true,
        images: true,
        createdAt: true,
      },
    });
    outcome = "success";
    return { listings };
  } finally {
    metric("my_listings.list", 1, { outcome });
    metric("my_listings.list.duration_ms", performance.now() - startedAt, { outcome });
  }
});
