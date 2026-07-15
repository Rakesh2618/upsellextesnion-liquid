import { createHmac, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { appUrl, requireServerEnvironment } from "@/lib/env";
import { normalizeShopDomain, verifyShopifyQueryHmac } from "@/lib/security";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const environment = requireServerEnvironment(["SHOPIFY_API_KEY", "SHOPIFY_API_SECRET", "SESSION_SECRET"]);
  const rootUrl = appUrl();
  if (!rootUrl) return NextResponse.json({ error: "APP_URL is required for authentication." }, { status: 503 });
  if (!verifyShopifyQueryHmac(url.searchParams, environment.SHOPIFY_API_SECRET!)) return NextResponse.json({ error: "Invalid installation request." }, { status: 401 });
  const shop = normalizeShopDomain(url.searchParams.get("shop"));
  const state = randomUUID();
  const signedState = `${state}.${createHmac("sha256", environment.SESSION_SECRET!).update(state).digest("base64url")}`;
  const callback = new URL("/api/auth/callback", rootUrl);
  const authorization = new URL(`https://${shop}/admin/oauth/authorize`);
  authorization.searchParams.set("client_id", environment.SHOPIFY_API_KEY!);
  authorization.searchParams.set("redirect_uri", callback.toString());
  authorization.searchParams.set("state", state);
  const response = NextResponse.redirect(authorization);
  response.cookies.set("bundleboost_oauth_state", signedState, { httpOnly: true, secure: url.protocol === "https:", sameSite: "lax", path: "/api/auth", maxAge: 600 });
  return response;
}
