/** An error whose message is safe to show to the person using the app. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const badRequest = (m: string, fields?: Record<string, string>) => new ApiError(400, m, fields);
export const unauthorized = (m = "Sign in to continue.") => new ApiError(401, m);
export const forbidden = (m = "You do not have access to this.") => new ApiError(403, m);
export const notFound = (m = "Not found.") => new ApiError(404, m);
export const conflict = (m: string, fields?: Record<string, string>) => new ApiError(409, m, fields);
export const tooMany = (m = "Too many attempts. Wait a few minutes and try again.") => new ApiError(429, m);
export const tooLarge = (m: string) => new ApiError(413, m);
