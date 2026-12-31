export function userSafeError(err: unknown, fallback = "An unexpected error occurred."): string {
  const msg = err instanceof Error ? err.message : String(err);

  if (msg.includes("fetch failed") || msg.includes("ECONNREFUSED")) {
    return "Unable to connect to the service. Please try again later.";
  }
  if (msg.includes("timeout") || msg.includes("aborted")) {
    return "The request took too long. Please try again with a smaller file.";
  }
  if (msg.includes("429") || msg.includes("rate limit")) {
    return "Rate limit exceeded. Please wait a moment and try again.";
  }
  if (msg.includes("401") || msg.includes("403") || msg.includes("API key")) {
    return "Service authentication failed. Please check your API key configuration.";
  }

  return fallback;
}
