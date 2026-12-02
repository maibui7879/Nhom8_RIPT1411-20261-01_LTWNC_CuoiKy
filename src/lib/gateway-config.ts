/** Shared Gateway origin for auth handlers and API services. */
export function getGatewayBaseUrl(): string {
  // next dev must never accidentally call the deployed backend.
  if (process.env.NODE_ENV === "development") return "http://localhost:3000";

  const configured =
    (typeof window === "undefined"
      ? process.env.API_GATEWAY_URL
      : undefined
    )?.trim() || process.env.NEXT_PUBLIC_API_URL?.trim();

  if (!configured && process.env.NODE_ENV === "production") {
    throw new Error("Configure API_GATEWAY_URL before deploying the frontend");
  }

  const url = new URL(configured || "http://localhost:3000");
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      "Gateway URL must be an HTTP(S) origin without a path or credentials",
    );
  }

  return url.origin;
}
