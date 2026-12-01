import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

export const oauthCookie = (provider: string) => `lms_oauth_${provider}`;
export const oauthCookieOptions = (provider: string) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: `/api/auth/oauth/callback/${provider}`,
});
export function oauthStateHash(state: string) {
  return createHash("sha256").update(state).digest("hex");
}
export function matchesOAuthState(
  state: string | null,
  cookie: string | undefined,
) {
  if (
    !state ||
    state.length > 2048 ||
    !cookie ||
    !/^[a-f0-9]{64}$/.test(cookie)
  )
    return false;
  return timingSafeEqual(
    Buffer.from(oauthStateHash(state), "hex"),
    Buffer.from(cookie, "hex"),
  );
}
