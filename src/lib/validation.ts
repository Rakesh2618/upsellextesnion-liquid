import { z } from "zod";
import { campaignStatuses, campaignTypes } from "@/lib/config";

export const campaignCreateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  publicTitle: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2_000).optional(),
  type: z.enum(campaignTypes),
  status: z.enum(campaignStatuses).default("DRAFT"),
  timezone: z.string().trim().min(1).max(64),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().optional(),
  priority: z.number().int().min(0).max(10_000).default(0),
  productVariantIds: z.array(z.string().min(1)).min(1).max(100),
  discount: z.object({
    type: z.enum(["PERCENTAGE", "FIXED_AMOUNT", "FIXED_PRICE", "NONE"]),
    percentageBasisPoints: z.number().int().min(0).max(10_000).optional(),
    fixedAmountMinor: z.number().int().min(0).optional(),
    fixedBundlePriceMinor: z.number().int().min(0).optional(),
  }),
}).superRefine((value, context) => {
  if (value.startsAt && value.endsAt && value.startsAt >= value.endsAt) {
    context.addIssue({ code: "custom", path: ["endsAt"], message: "The end time must be after the start time." });
  }
});

export const supportRequestSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255),
  storeDomain: z.string().trim().max(255).optional(),
  category: z.enum(["Installation", "Bundle setup", "Theme display", "Cart behavior", "Discount", "Billing", "Analytics", "Feature request", "Other"]),
  priority: z.enum(["Low", "Normal", "High", "Urgent"]),
  subject: z.string().trim().min(4).max(180),
  message: z.string().trim().min(20).max(8_000),
  screenshotMetadata: z.object({ name: z.string().max(255), size: z.number().int().nonnegative().max(10_000_000) }).optional(),
});

export const analyticsEventSchema = z.object({
  eventType: z.enum(["widget_view", "offer_impression", "offer_click", "bundle_started", "product_selected", "variant_selected", "tier_selected", "bundle_completed", "add_to_cart_attempt", "add_to_cart_success", "add_to_cart_failure", "offer_accepted", "offer_declined", "checkout_started", "order_completed", "order_refunded", "campaign_conversion"]),
  campaignPublicId: z.string().min(1).max(64),
  campaignVersion: z.number().int().positive(),
  placement: z.string().min(1).max(50),
  anonymousSessionId: z.string().min(16).max(128),
  occurredAt: z.string().datetime(),
  idempotencyKey: z.string().min(16).max(200),
  productIds: z.array(z.string().max(128)).max(100).default([]),
  variantIds: z.array(z.string().max(128)).max(100).default([]),
  currency: z.string().length(3),
  amountMinor: z.number().int().min(0).optional(),
  device: z.enum(["desktop", "mobile", "tablet"]).optional(),
});
