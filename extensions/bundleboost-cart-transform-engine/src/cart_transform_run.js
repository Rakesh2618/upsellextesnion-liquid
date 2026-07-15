// @ts-check

/**
 * @typedef {import("../generated/api").CartTransformRunInput} CartTransformRunInput
 * @typedef {import("../generated/api").CartTransformRunResult} CartTransformRunResult
 */

/**
 * @type {CartTransformRunResult}
 */
const NO_CHANGES = {
  operations: [],
};

/**
 * @param {CartTransformRunInput} input
 * @returns {CartTransformRunResult}
 */
export function cartTransformRun(input) {
  // Storefront code adds real variants through Shopify's supported cart APIs.
  // This function deliberately avoids inventing lines or changing inventory.
  // Enable a merge/expand operation only after a merchant has a compatible
  // product configuration and the operation can preserve these identities.
  return NO_CHANGES;
};
