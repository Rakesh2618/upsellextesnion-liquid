import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireServerEnvironment } from "@/lib/env";
import { normalizeShopDomain, verifyAppProxySignature } from "@/lib/security";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const environment = requireServerEnvironment(["SHOPIFY_API_SECRET"]);
  if (!verifyAppProxySignature(url.searchParams, environment.SHOPIFY_API_SECRET!)) return NextResponse.json({ error: "Invalid storefront request" }, { status: 401 });
  const shopDomain = normalizeShopDomain(url.searchParams.get("shop"));
  const shop = await prisma.shop.findUnique({ where: { domain: shopDomain } });
  if (!shop?.active) return NextResponse.json({ campaigns: [] }, { headers: { "cache-control": "private, max-age=30" } });
  const now = new Date();
  const campaigns = await prisma.campaign.findMany({ where: { shopId: shop.id, status: "ACTIVE", deletedAt: null, AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }] }, orderBy: { priority: "desc" }, take: 50, include: { offer: { include: { tiers: true } }, products: true, placements: true, design: true } });
  return NextResponse.json({ campaigns: campaigns.map((campaign) => ({ id: campaign.publicId, version: campaign.currentVersion, type: campaign.type, title: campaign.publicTitle, description: campaign.description, priority: campaign.priority, offer: campaign.offer ? { discountType: campaign.offer.discountType, percentageBasisPoints: campaign.offer.percentageBasisPoints, fixedAmountMinor: campaign.offer.fixedAmountMinor, fixedBundlePriceMinor: campaign.offer.fixedBundlePriceMinor, tiers: campaign.offer.tiers.map((tier) => ({ minimumQuantity: tier.minimumQuantity, maximumQuantity: tier.maximumQuantity, percentageBasisPoints: tier.percentageBasisPoints, fixedUnitMinor: tier.fixedUnitMinor, recommended: tier.recommended })) } : null, components: campaign.products.map((product) => ({ productId: product.productGid, variantId: product.variantGid, position: product.position, quantity: product.requiredQty })), placements: campaign.placements.filter((placement) => placement.enabled).map((placement) => ({ location: placement.location, settings: placement.settings })), design: campaign.design?.settings ?? {} })) }, { headers: { "cache-control": "private, max-age=30, stale-while-revalidate=60", vary: "Accept" } });
}
