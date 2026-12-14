import { getGatewayBaseUrl } from "./lib/gateway-config";

export function register() {
  if (
    process.env.NEXT_RUNTIME !== "nodejs" ||
    process.env.NODE_ENV !== "production" ||
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.AUTH_SESSION_MODE !== "single-instance"
  )
    return;

  // The Admin dashboard verifies the session alongside three statistics requests.
  // Prepare sockets once per process, without credentials or blocking startup.
  void Promise.allSettled(
    Array.from({ length: 4 }, async () => {
      const response = await fetch(new URL("/health", getGatewayBaseUrl()), {
        redirect: "error",
        signal: AbortSignal.timeout(3000),
        cache: "no-store",
      });
      await response.arrayBuffer();
    }),
  );
}
