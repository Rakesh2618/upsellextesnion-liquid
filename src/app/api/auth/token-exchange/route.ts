import { NextResponse } from "next/server";
import { SHOPIFY_API_VERSION } from "@/lib/config";
import { prisma } from "@/lib/db/prisma";
import { requireServerEnvironment } from "@/lib/env";
import { ApplicationError, errorResponse, requestIdFrom } from "@/lib/errors";
import { encryptSecret } from "@/lib/security";
import { verifyEmbeddedSession } from "@/lib/shopify";

export async function POST(request: Request) {
  const requestId = requestIdFrom(request);
  try {
    const session = await verifyEmbeddedSession(request);
    const rawToken = request.headers.get("authorization")!.slice(7);
    const environment = requireServerEnvironment(["SHOPIFY_API_KEY", "SHOPIFY_API_SECRET", "TOKEN_ENCRYPTION_KEY"]);
    const body = new URLSearchParams({ client_id: environment.SHOPIFY_API_KEY!, client_secret: environment.SHOPIFY_API_SECRET!, grant_type: "urn:ietf:params:oauth:grant-type:token-exchange", subject_token: rawToken, subject_token_type: "urn:ietf:params:oauth:token-type:id_token", requested_token_type: "urn:shopify:params:oauth:token-type:offline-access-token" });
    const tokenResponse = await fetch(`https://${session.shopDomain}/admin/oauth/access_token`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" }, body, cache: "no-store" });
    const token = (await tokenResponse.json()) as { access_token?: string; scope?: string };
    if (!tokenResponse.ok || !token.access_token) throw new ApplicationError({ code: "SHOPIFY_API_ERROR", message: "Token exchange failed", userMessage: "Shopify could not establish this app session. Reload and try again.", retryable: true }, 502);
    const shop = await prisma.shop.upsert({ where: { domain: session.shopDomain }, update: { active: true }, create: { domain: session.shopDomain } });
    await prisma.installation.upsert({ where: { shopId: shop.id }, update: { encryptedAccessToken: encryptSecret(token.access_token, environment.TOKEN_ENCRYPTION_KEY!), grantedScopes: token.scope?.split(",").filter(Boolean) ?? [], apiVersion: SHOPIFY_API_VERSION, active: true, uninstalledAt: null }, create: { shopId: shop.id, encryptedAccessToken: encryptSecret(token.access_token, environment.TOKEN_ENCRYPTION_KEY!), grantedScopes: token.scope?.split(",").filter(Boolean) ?? [], apiVersion: SHOPIFY_API_VERSION } });
    await prisma.plan.upsert({ where: { shopId: shop.id }, update: {}, create: { shopId: shop.id } });
    await prisma.onboardingProgress.upsert({ where: { shopId: shop.id }, update: {}, create: { shopId: shop.id } });
    return NextResponse.json({ shop: { domain: session.shopDomain, publicId: shop.publicId }, requestId });
  } catch (error) { return errorResponse(error, requestId); }
}
