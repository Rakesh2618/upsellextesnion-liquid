import { NextResponse } from "next/server";
import { z } from "zod";
import { getShopByDomain } from "@/lib/db/repositories";
import { prisma } from "@/lib/db/prisma";
import { ApplicationError, errorResponse, requestIdFrom } from "@/lib/errors";
import { decryptInstallationToken, shopifyGraphql, verifyEmbeddedSession } from "@/lib/shopify";

const graphQLRequest = z.object({ query: z.string().min(1).max(50_000), variables: z.record(z.string(), z.unknown()).optional() });
export async function POST(request: Request) { const requestId = requestIdFrom(request); try { const session = await verifyEmbeddedSession(request); const input = graphQLRequest.parse(await request.json()); const shop = await getShopByDomain(session.shopDomain); if (!shop) throw new ApplicationError({ code: "SHOP_NOT_AUTHENTICATED", message: "Shop is not installed", userMessage: "Open the app from Shopify Admin to complete installation.", retryable: true }, 401); const installation = await prisma.installation.findUnique({ where: { shopId: shop.id } }); if (!installation?.encryptedAccessToken || !installation.active) throw new ApplicationError({ code: "SESSION_EXPIRED", message: "Installation token unavailable", userMessage: "Reload the app to restore its Shopify connection.", retryable: true }, 401); const data = await shopifyGraphql(session.shopDomain, decryptInstallationToken(installation.encryptedAccessToken), input.query, input.variables); return NextResponse.json({ data, requestId }); } catch (error) { return errorResponse(error, requestId); } }
