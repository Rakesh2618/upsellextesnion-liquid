import {
  calculateFixedBundlePrice,
  calculateFixedDiscount,
  calculateMaximumDiscountCap,
  calculatePercentageDiscount,
  remainingAfterDiscount,
  type Money,
} from "@/lib/money";
import type {
  CampaignCondition,
  CampaignEvaluation,
  CampaignForEvaluation,
  ConditionGroup,
  EvaluationContext,
} from "./types";

function inSchedule(campaign: CampaignForEvaluation, now: Date): boolean {
  const startsAt = campaign.startsAt ? Date.parse(campaign.startsAt) : undefined;
  const endsAt = campaign.endsAt ? Date.parse(campaign.endsAt) : undefined;
  if (startsAt !== undefined && (!Number.isFinite(startsAt) || now.getTime() < startsAt)) return false;
  if (endsAt !== undefined && (!Number.isFinite(endsAt) || now.getTime() >= endsAt)) return false;
  return true;
}

function conditionMatches(condition: CampaignCondition, context: EvaluationContext): boolean {
  switch (condition.kind) {
    case "CART_SUBTOTAL":
      return (condition.minimumMinor === undefined || context.cartSubtotal.amountMinor >= condition.minimumMinor)
        && (condition.maximumMinor === undefined || context.cartSubtotal.amountMinor <= condition.maximumMinor);
    case "CART_QUANTITY":
      return (condition.minimum === undefined || context.cartQuantity >= condition.minimum)
        && (condition.maximum === undefined || context.cartQuantity <= condition.maximum);
    case "COUNTRY":
      return Boolean(context.country && condition.values.includes(context.country));
    case "MARKET":
      return Boolean(context.market && condition.values.includes(context.market));
    case "DEVICE":
      return Boolean(context.device && condition.values.includes(context.device));
    case "PRODUCT":
      return Boolean(context.currentProductId && condition.productIds.includes(context.currentProductId));
    case "COLLECTION": {
      if (!context.currentVariantId) return false;
      const product = context.products[context.currentVariantId];
      return Boolean(product?.collections?.some((collection) => condition.collectionIds.includes(collection)));
    }
  }
}

function groupMatches(group: ConditionGroup, context: EvaluationContext): boolean {
  if (group.conditions.length === 0) return true;
  const outcomes = group.conditions.map((condition) => conditionMatches(condition, context));
  return group.operator === "AND" ? outcomes.every(Boolean) : outcomes.some(Boolean);
}

function unavailableReason(campaign: CampaignForEvaluation, context: EvaluationContext): string | undefined {
  if (campaign.productVariantIds.length === 0) return "Campaign has no products";
  for (const variantId of campaign.productVariantIds) {
    const product = context.products[variantId];
    if (!product || !product.active) return "A configured product is unavailable";
    if (!product.inventoryAvailable && !product.continueSelling) return "A configured variant is out of stock";
    if (campaign.excludedVariantIds?.includes(variantId)) return "A configured variant is excluded";
  }
  return undefined;
}

function configuredSubtotal(campaign: CampaignForEvaluation, context: EvaluationContext): Money {
  const products = campaign.productVariantIds.map((variantId) => context.products[variantId]);
  const first = products[0]?.price;
  if (!first) return { amountMinor: 0, currencyCode: context.cartSubtotal.currencyCode };
  return {
    amountMinor: products.reduce((sum, product) => sum + (product?.price.amountMinor ?? 0), 0),
    currencyCode: first.currencyCode,
  };
}

function evaluateDiscount(campaign: CampaignForEvaluation, subtotal: Money): { discount: Money; total: Money } {
  const offer = campaign.offer;
  let discount: Money;
  if (offer.discountType === "PERCENTAGE") {
    discount = calculatePercentageDiscount(subtotal, offer.percentageBasisPoints ?? 0);
  } else if (offer.discountType === "FIXED_AMOUNT") {
    discount = calculateFixedDiscount(subtotal, offer.fixedAmountMinor ?? 0);
  } else if (offer.discountType === "FIXED_PRICE") {
    discount = calculateFixedBundlePrice(subtotal, offer.fixedBundlePriceMinor ?? subtotal.amountMinor);
  } else {
    discount = { amountMinor: 0, currencyCode: subtotal.currencyCode };
  }
  discount = calculateMaximumDiscountCap(discount, offer.maximumDiscountMinor);
  return { discount, total: remainingAfterDiscount(subtotal, discount) };
}

export function evaluateCampaign(campaign: CampaignForEvaluation, context: EvaluationContext): CampaignEvaluation {
  if (campaign.status === "DRAFT" && !context.preview) return { eligible: false, reason: "Draft campaigns are preview-only" };
  if (["PAUSED", "ARCHIVED", "EXPIRED", "ERROR"].includes(campaign.status)) return { eligible: false, reason: `Campaign is ${campaign.status.toLowerCase()}` };
  if (!inSchedule(campaign, context.timestamp)) return { eligible: false, reason: "Campaign is outside its schedule" };
  if (campaign.conditions?.some((group) => !groupMatches(group, context))) return { eligible: false, reason: "Campaign conditions are not met" };
  const unavailable = unavailableReason(campaign, context);
  if (unavailable) return { eligible: false, reason: unavailable };

  const subtotal = configuredSubtotal(campaign, context);
  const calculation = evaluateDiscount(campaign, subtotal);
  return {
    eligible: true,
    reason: "Campaign is eligible",
    selectedOffer: campaign.offer,
    discountResult: calculation.discount,
    bundleTotal: calculation.total,
    displayConfiguration: campaign.display,
    publicCampaignId: campaign.publicId,
    campaignVersion: campaign.version,
    trackingData: { campaignPublicId: campaign.publicId, campaignVersion: campaign.version, priority: campaign.priority },
  };
}

export function selectEligibleCampaign(
  campaigns: CampaignForEvaluation[],
  context: EvaluationContext,
): CampaignEvaluation {
  const candidates = [...campaigns].sort((left, right) => right.priority - left.priority);
  for (const campaign of candidates) {
    const evaluation = evaluateCampaign(campaign, context);
    if (evaluation.eligible) return evaluation;
  }
  return { eligible: false, reason: "No eligible campaign" };
}
