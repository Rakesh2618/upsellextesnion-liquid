import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { SHOPIFY_API_VERSION } from "@/lib/config";
import { prisma } from "@/lib/db/prisma";
import { appUrl, requireServerEnvironment } from "@/lib/env";
import { encryptSecret, normalizeShopDomain, verifyShopifyQueryHmac } from "@/lib/security";

function sameValue(left: string, right: string): boolean { const first = Buffer.from(left); const second = Buffer.from(right); return first.length === second.length && timingSafeEqual(first, second); }

export async function GET(request: Request) {
  const url = new URL(request.url);
  const environment = requireServerEnvironment(["SHOPIFY_API_KEY", "SHOPIFY_API_SECRET", "SESSION_SECRET", "TOKEN_ENCRYPTION_KEY"]);
  const rootUrl = appUrl();
  if (!rootUrl || !verifyShopifyQueryHmac(url.searchParams, environment.SHOPIFY_API_SECRET!)) return NextResponse.json({ error: "Invalid authorization callback." }, { status: 401 });
  const cookie = request.headers.get("cookie")?.match(/(?:^|; )bundleboost_oauth_state=([^;]+)/)?.[1];
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  if (!cookie || !state || !code) return NextResponse.json({ error: "Authorization state is missing." }, { status: 400 });
  const [savedState, signature] = decodeURIComponent(cookie).split(".");
  const expected = createHmac("sha256", environment.SESSION_SECRET!).update(state).digest("base64url");
  if (!savedState || !signature || !sameValue(savedState, state) || !sameValue(signature, expected)) return NextResponse.json({ error: "Authorization state does not match." }, { status: 401 });
  const shopDomain = normalizeShopDomain(url.searchParams.get("shop"));
  const tokenResponse = await fetch(`https://${shopDomain}/admin/oauth/access_token`, { method: "POST", headers: { "content-type": "application/json", accept: "application/json" }, body: JSON.stringify({ client_id: environment.SHOPIFY_API_KEY, client_secret: environment.SHOPIFY_API_SECRET, code }), cache: "no-store" });
  const token = (await tokenResponse.json()) as { access_token?: string; scope?: string };
  if (!tokenResponse.ok || !token.access_token) return NextResponse.json({ error: "Shopify did not issue an access token." }, { status: 502 });
  const shop = await prisma.shop.upsert({ where: { domain: shopDomain }, update: { active: true }, create: { domain: shopDomain } });
  await prisma.installation.upsert({ where: { shopId: shop.id }, update: { encryptedAccessToken: encryptSecret(token.access_token, environment.TOKEN_ENCRYPTION_KEY!), grantedScopes: token.scope?.split(",").filter(Boolean) ?? [], apiVersion: SHOPIFY_API_VERSION, active: true, uninstalledAt: null }, create: { shopId: shop.id, encryptedAccessToken: encryptSecret(token.access_token, environment.TOKEN_ENCRYPTION_KEY!), grantedScopes: token.scope?.split(",").filter(Boolean) ?? [], apiVersion: SHOPIFY_API_VERSION } });
  await prisma.plan.upsert({ where: { shopId: shop.id }, update: {}, create: { shopId: shop.id } });
  await prisma.onboardingProgress.upsert({ where: { shopId: shop.id }, update: {}, create: { shopId: shop.id } });
  const redirect = new URL("/app", rootUrl); redirect.searchParams.set("shop", shopDomain); redirect.searchParams.set("embedded", "1");
  const response = NextResponse.redirect(redirect); response.cookies.delete("bundleboost_oauth_state"); return response;
}
