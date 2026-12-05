import "server-only";

/** An error with an HTTP status and a user-facing (Korean) message. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
