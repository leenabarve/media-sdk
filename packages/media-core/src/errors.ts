// -----------------------------------------------------------------------------
// Kept intentionally simple: one error class with an optional HTTP status code.
// A production SDK might have a richer error hierarchy (NetworkError,
// AuthError, RateLimitError, etc.) but for this scope a single typed error
// with a status code is enough to build sensible error/loading states on top of.
// -----------------------------------------------------------------------------

export class MediaSDKError extends Error {
  public statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = "MediaSDKError";
    this.statusCode = statusCode;
  }
}
