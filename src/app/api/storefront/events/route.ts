import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireServerEnvironment } from "@/lib/env";
import { ApplicationError, errorResponse, requestIdFrom } from "@/lib/errors";
import { allowRequest } from "@/lib/rate-limit";
import { normalizeShopDomain, verifyAppProxySignature } from "@/lib/security";
import { analyticsEventSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const requestId = requestIdFrom(request);
  try {
    const url = new URL(request.url); const environment = requireServerEnvironment(["SHOPIFY_API_SECRET"]);
    if (!verifyAppProxySignature(url.searchParams, environment.SHOPIFY_API_SECRET!)) throw new ApplicationError({ code: "PUBLIC_REQUEST_INVALID", message: "Invalid app proxy signature", userMessage: "This storefront request could not be verified.", retryable: false }, 401);
    const shopDomain = normalizeShopDomain(url.searchParams.get("shop"));
    const rate = allowRequest(`storefront-event:${shopDomain}:${request.headers.get("x-forwarded-for") ?? "unknown"}`, 120, 60_000);
    if (!rate.allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "retry-after": String(rate.retryAfterSeconds) } });
    const input = analyticsEventSchema.parse(await request.json());
    const shop = await prisma.shop.findUnique({ where: { domain: shopDomain } });
    if (!shop?.active) throw new ApplicationError({ code: "PUBLIC_REQUEST_INVALID", message: "Inactive shop", userMessage: "This storefront is not active.", retryable: false }, 404);
    const campaign = await prisma.campaign.findFirst({ where: { shopId: shop.id, publicId: input.campaignPublicId, currentVersion: input.campaignVersion, status: "ACTIVE", deletedAt: null }, select: { id: true } });
    if (!campaign) throw new ApplicationError({ code: "CAMPAIGN_NOT_FOUND", message: "Campaign unavailable", userMessage: "This offer is no longer available.", retryable: false }, 404);
    await prisma.analyticsEvent.upsert({ where: { dedupeKey: `${shop.id}:${input.idempotencyKey}` }, create: { shopId: shop.id, campaignId: campaign.id, dedupeKey: `${shop.id}:${input.idempotencyKey}`, eventType: input.eventType, anonymousId: input.anonymousSessionId, occurredAt: new Date(input.occurredAt), payload: input }, update: {} });
    return NextResponse.json({ accepted: true, requestId }, { status: 202 });
  } catch (error) { return errorResponse(error, requestId); }
}
