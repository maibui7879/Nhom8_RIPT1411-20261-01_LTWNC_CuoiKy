import { NextResponse, type NextRequest } from "next/server";
import { assertSessionDeployment, gatewayFetch } from "@/lib/auth-server";
import {
  oauthCookie,
  oauthCookieOptions,
  oauthStateHash,
} from "@/lib/oauth-server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  const { provider } = await params;
  const fail = (error: string) => {
    const response = NextResponse.redirect(
      new URL(`/login?error=${error}`, request.url),
    );
    response.headers.set("Cache-Control", "no-store");
    return response;
  };
  if (provider !== "google" && provider !== "github")
    return fail("invalid_provider");
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return fail("oauth_invalid_state");
  try {
    assertSessionDeployment();
    const upstream = await gatewayFetch(`/api/v1/auth/${provider}`);
    const location = upstream.headers.get("location");
    if (![302, 303, 307, 308].includes(upstream.status) || !location)
      return fail("oauth_unavailable");
    const authorization = new URL(location);
    const validProvider =
      provider === "google"
        ? authorization.origin === "https://accounts.google.com" &&
          authorization.pathname === "/o/oauth2/v2/auth"
        : authorization.origin === "https://github.com" &&
          authorization.pathname === "/login/oauth/authorize";
    if (!validProvider) return fail("oauth_unavailable");
    const callback = new URL(
      `/api/auth/oauth/callback/${provider}`,
      request.url,
    ).toString();
    if (authorization.searchParams.get("redirect_uri") !== callback)
      return fail("oauth_configuration");
    const state = authorization.searchParams.get("state");
    if (!state || state.length > 2048) return fail("oauth_invalid_state");
    const response = NextResponse.redirect(authorization);
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.cookies.set(oauthCookie(provider), oauthStateHash(state), {
      ...oauthCookieOptions(provider),
      maxAge: 300,
    });
    return response;
  } catch {
    return fail("oauth_unavailable");
  }
}
