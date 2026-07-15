import { prisma } from "./prisma";

export async function getShopByDomain(domain: string) {
  return prisma.shop.findUnique({ where: { domain } });
}

export async function getCampaign(shopId: string, campaignId: string) {
  return prisma.campaign.findFirst({
    where: { id: campaignId, shopId, deletedAt: null },
    include: { offer: { include: { tiers: true } }, products: true, placements: true, design: true },
  });
}

export async function getCampaignByPublicId(shopId: string, publicId: string) {
  return prisma.campaign.findFirst({
    where: { publicId, shopId, deletedAt: null },
    include: { offer: { include: { tiers: true } }, products: true, placements: true, design: true },
  });
}

export async function listCampaignsForShop(shopId: string, skip: number, take: number) {
  return prisma.campaign.findMany({
    where: { shopId, deletedAt: null },
    orderBy: { updatedAt: "desc" },
    skip,
    take,
  });
}

export async function recordAnalyticsEvent(input: {
  shopId: string;
  campaignId?: string;
  dedupeKey: string;
  eventType: string;
  anonymousId?: string;
  occurredAt: Date;
  payload: object;
}) {
  return prisma.analyticsEvent.upsert({
    where: { dedupeKey: input.dedupeKey },
    create: input,
    update: {},
  });
}
