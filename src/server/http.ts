import "server-only";
import { ipAddress } from "@vercel/functions";
import { NextResponse, type NextRequest } from "next/server";
import { z, ZodError } from "zod";
import { ApiError, badRequest, forbidden, notFound } from "./errors";
import { env } from "./env";
import { readJsonBody } from "./request-body";

type Context<P> = { params: Promise<P> };

/** Wraps a route handler with origin checks, JSON output and error handling. */
export function route<P = Record<string, never>>(
  handler: (req: NextRequest, params: P) => Promise<unknown>,
) {
  return async (req: NextRequest, context: Context<P>): Promise<Response> => {
    try {
      assertSameOrigin(req);
      const result = await handler(req, await context.params);
      return result instanceof Response ? result : NextResponse.json(result ?? { ok: true });
    } catch (error) {
      return errorResponse(error);
    }
  };
}

/** CSRF defence on top of SameSite=Lax cookies. */
function assertSameOrigin(req: NextRequest) {
  if (req.method === "GET" || req.method === "HEAD") return;
  const origin = req.headers.get("origin");
  const crossSite = req.headers.get("sec-fetch-site") === "cross-site";
  if (crossSite || (origin && origin !== env.appUrl.origin)) {
    throw forbidden("Request blocked: it came from another site.");
  }
}

function errorResponse(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.message, fields: error.fields }, { status: error.status });
  }
  if (error instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message;
    const first = error.issues[0]?.message ?? "Check the form and try again.";
    return NextResponse.json({ error: first, fields }, { status: 400 });
  }

  // Messages raised by our own database triggers.
  const message = error instanceof Error ? error.message : String(error);
  const rule = /RULE: ([^\n`"]+)/.exec(message)?.[1];
  if (rule) return NextResponse.json({ error: rule.trim() }, { status: 409 });

  const code = (error as { code?: string })?.code;
  if (code === "P2002") {
    return NextResponse.json({ error: "That record already exists." }, { status: 409 });
  }
  if (code === "P2025") {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  console.error(error);
  return NextResponse.json({ error: "Something went wrong on our side. Try again." }, { status: 500 });
}

export async function readJson<T extends z.ZodType>(req: NextRequest, schema: T): Promise<z.infer<T>> {
  return schema.parse(await readJsonBody(req));
}

/** Rejects oversized uploads before reading them into memory. */
export async function readUpload(req: NextRequest, maxBytes: number): Promise<FormData> {
  const length = Number(req.headers.get("content-length"));
  if (!length || length > maxBytes + 64 * 1024) {
    throw badRequest(`Files must be ${Math.floor(maxBytes / 1024 / 1024)} MB or smaller.`);
  }
  try {
    return await req.formData();
  } catch {
    throw badRequest("The upload could not be read.");
  }
}

/** Turns a malformed id in the URL into a 404 instead of a database error. */
export function uuid(value: string): string {
  const parsed = z.uuid().safeParse(value);
  if (!parsed.success) throw notFound();
  return parsed.data;
}

/** Uses Vercel's platform-provided client IP, or an explicitly trusted local proxy. */
export const clientIp = (req: NextRequest) => {
  if (process.env.VERCEL === "1") return ipAddress(req) ?? null;
  return env.trustProxy
    ? req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || null
    : null;
};
