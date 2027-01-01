import { requireUser } from "@/server/auth/guards";
import { readJson, route, uuid } from "@/server/http";
import { PaymentType } from "@/generated/prisma/client";
import { approvePayment } from "@/server/services/payment.service";
import { invalidatePublicPropertySearchCache } from "@/server/property-search-cache";
import { z } from "zod";

const statusSchema = z.object({
  status: z.enum(["completed", "failed"]),
});

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const admin = await requireUser("admin");
  const paymentId = uuid(id);
  const { status } = await readJson(req, statusSchema);

  // Call service to approve/reject payment
  const paymentType = await approvePayment(admin, paymentId, status);

  // Cache invalidation runs after successful commit — only promotion affects public search.
  if (status === "completed" && paymentType === PaymentType.promotion) {
    await invalidatePublicPropertySearchCache();
  }
  return { ok: true };
});
