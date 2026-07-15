import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { ApplicationError, errorResponse, requestIdFrom } from "@/lib/errors";
import { verifyEmbeddedSession } from "@/lib/shopify";

const settingsSchema = z.object({ enabled: z.boolean(), timezone: z.string().min(1).max(64), currencyDisplay: z.enum(["CODE", "SYMBOL"]).default("SYMBOL"), analyticsEnabled: z.boolean(), attributionWindowDays: z.union([z.literal(0), z.literal(1), z.literal(7), z.literal(14), z.literal(30)]), preventDuplicateAdds: z.boolean(), hideUnavailableOffers: z.boolean(), inheritTheme: z.boolean(), accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/) });
async function currentShop(domain: string) { const shop = await prisma.shop.findUnique({ where: { domain } }); if (!shop) throw new ApplicationError({ code: "SHOP_NOT_AUTHENTICATED", message: "Unknown shop", userMessage: "Reload the app from Shopify Admin.", retryable: true }, 401); return shop; }
export async function GET(request: Request) { const requestId = requestIdFrom(request); try { const session = await verifyEmbeddedSession(request); const shop = await currentShop(session.shopDomain); const setting = await prisma.storeSetting.findUnique({ where: { shopId: shop.id } }); return NextResponse.json({ settings: setting?.settings ?? null, requestId }); } catch (error) { return errorResponse(error, requestId); } }
export async function PATCH(request: Request) { const requestId = requestIdFrom(request); try { const session = await verifyEmbeddedSession(request); const shop = await currentShop(session.shopDomain); const settings = settingsSchema.parse(await request.json()); const stored = await prisma.storeSetting.upsert({ where: { shopId: shop.id }, update: { settings }, create: { shopId: shop.id, settings } }); return NextResponse.json({ settings: stored.settings, requestId }); } catch (error) { return errorResponse(error, requestId); } }
