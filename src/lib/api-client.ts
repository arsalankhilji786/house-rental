/** Small fetch wrapper used by client components. */
export class ApiClientError extends Error {
  constructor(
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export async function api<T = unknown>(
  url: string,
  method: "GET" | "POST" | "PATCH" | "DELETE" = "GET",
  body?: unknown,
): Promise<T> {
  const isForm = body instanceof FormData;
  const res = await fetch(url, {
    method,
    headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new ApiClientError("Could not reach the server. Check your connection and try again.");
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiClientError(data?.error ?? "Something went wrong. Try again.", data?.fields);
  }
  return data as T;
}
