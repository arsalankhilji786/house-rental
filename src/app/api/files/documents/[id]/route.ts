import { requireUser } from "@/server/auth/guards";
import { route, uuid } from "@/server/http";
import { readSignedDocument } from "@/server/services/verification.service";

export const GET = route<{ id: string }>(async (req, { id }) => {
  const user = await requireUser();
  const query = req.nextUrl.searchParams;
  const file = await readSignedDocument(user, uuid(id), query.get("expires"), query.get("signature"));

  const isPdf = file.mimeType === "application/pdf";
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Disposition": isPdf ? "attachment" : "inline",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
});
