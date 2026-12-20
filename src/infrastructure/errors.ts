/** Error type for expected application-level failures. */
export class ApplicationError extends Error {
  constructor(message: string, public readonly code: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ApplicationError';
  }
}

/** Converts unknown thrown values into safe, user-readable messages. */
export function getSafeErrorMessage(error: unknown): string {
  if (error instanceof ApplicationError) return error.message;
  return 'The request could not be completed. Please try again.';
}
