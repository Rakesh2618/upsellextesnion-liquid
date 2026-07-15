import {
  DiscountClass,
  ProductDiscountSelectionStrategy,
} from '../generated/api';


/**
  * @typedef {import("../generated/api").CartInput} RunInput
  * @typedef {import("../generated/api").CartLinesDiscountsGenerateRunResult} CartLinesDiscountsGenerateRunResult
  */

/**
  * @param {RunInput} input
  * @returns {CartLinesDiscountsGenerateRunResult}
  */

export function cartLinesDiscountsGenerateRun(input) {
  if (!input.cart.lines.length || !input.discount.discountClasses.includes(DiscountClass.Product)) return {operations: []};
  const configuration = parseConfiguration(input.discount.metafield?.value);
  if (!configuration) return {operations: []};
  const candidates = [];
  for (const campaign of configuration.campaigns) {
    if (!campaign.publicId || !isValidOffer(campaign)) continue;
    const targets = input.cart.lines
      .filter((line) => line.campaignPublicId?.value === campaign.publicId)
      .filter((line) => !campaign.minimumQuantity || line.quantity >= campaign.minimumQuantity)
      .map((line) => ({cartLine: {id: line.id}}));
    if (!targets.length) continue;
    candidates.push({
      message: campaign.message || "BundleBoost offer",
      targets,
      value: campaign.percentageBasisPoints !== undefined
        ? {percentage: {value: campaign.percentageBasisPoints / 100}}
        : {fixedAmount: {amount: campaign.fixedAmountDecimal, appliesToEachItem: false}},
    });
  }
  return candidates.length ? {operations: [{productDiscountsAdd: {candidates, selectionStrategy: ProductDiscountSelectionStrategy.All}}]} : {operations: []};
}

function parseConfiguration(value) {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed.campaigns) ? parsed : null;
  } catch (_) {
    return null;
  }
}

function isValidOffer(campaign) {
  const percentage = campaign.percentageBasisPoints;
  if (Number.isInteger(percentage) && percentage >= 0 && percentage <= 10000) return true;
  return typeof campaign.fixedAmountDecimal === "string" && /^\d+(\.\d+)?$/.test(campaign.fixedAmountDecimal);
}
