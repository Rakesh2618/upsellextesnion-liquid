export const SHOPIFY_API_VERSION = "2026-07";

export const appConfig = {
  name: "BundleBoost – Bundles & Upsells",
  shortName: "BundleBoost",
  supportEmail: "support@example.com",
  documentationUrl: "/guides",
  privacyUrl: "/privacy",
  termsUrl: "/terms",
  version: "0.1.0",
  pricing: {
    free: { monthlyMinor: 0, campaignLimit: 1 },
    starter: { monthlyMinor: 1900, campaignLimit: 10 },
    growth: { monthlyMinor: 4900, campaignLimit: 30 },
    pro: { monthlyMinor: 9900, campaignLimit: 100 },
  },
} as const;

export const requiredScopes = [
  "read_products",
  "read_inventory",
  "read_orders",
  "write_discounts",
] as const;

export const campaignTypes = [
  "FIXED_BUNDLE",
  "QUANTITY_BREAKS",
  "FREQUENTLY_BOUGHT_TOGETHER",
  "MIX_AND_MATCH",
  "BUILD_A_BOX",
  "BUY_X_GET_Y",
  "FREE_GIFT",
  "PRODUCT_UPSELL",
  "CART_UPSELL",
] as const;

export type CampaignType = (typeof campaignTypes)[number];

export const campaignStatuses = [
  "DRAFT",
  "SCHEDULED",
  "ACTIVE",
  "PAUSED",
  "EXPIRED",
  "ARCHIVED",
  "ERROR",
] as const;

export type CampaignStatus = (typeof campaignStatuses)[number];
