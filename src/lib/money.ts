export type Money = {
  amountMinor: number;
  currencyCode: string;
};

const PERCENTAGE_SCALE = 10_000;

function assertMinor(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError("Money amounts must be non-negative safe integers in minor units.");
  }
  return value;
}

function cloneWithAmount(money: Money, amountMinor: number): Money {
  return { amountMinor: assertMinor(amountMinor), currencyCode: money.currencyCode };
}

export function percentageToBasisPoints(percentage: number): number {
  if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
    throw new RangeError("Percentage must be between 0 and 100.");
  }
  return Math.round(percentage * 100);
}

export function calculatePercentageDiscount(subtotal: Money, basisPoints: number): Money {
  assertMinor(subtotal.amountMinor);
  if (!Number.isInteger(basisPoints) || basisPoints < 0 || basisPoints > PERCENTAGE_SCALE) {
    throw new RangeError("Basis points must be an integer between 0 and 10000.");
  }
  return cloneWithAmount(subtotal, Math.floor((subtotal.amountMinor * basisPoints + 5_000) / PERCENTAGE_SCALE));
}

export function calculateFixedDiscount(subtotal: Money, discountMinor: number): Money {
  return cloneWithAmount(subtotal, Math.min(subtotal.amountMinor, assertMinor(discountMinor)));
}

export function calculateFixedBundlePrice(subtotal: Money, bundlePriceMinor: number): Money {
  const price = assertMinor(bundlePriceMinor);
  return cloneWithAmount(subtotal, Math.max(0, subtotal.amountMinor - price));
}

export function calculateQuantityTierPrice(
  unitPrice: Money,
  quantity: number,
  discountBasisPoints: number,
): Money {
  if (!Number.isSafeInteger(quantity) || quantity < 0) throw new RangeError("Quantity must be a non-negative integer.");
  const subtotal = cloneWithAmount(unitPrice, unitPrice.amountMinor * quantity);
  const discount = calculatePercentageDiscount(subtotal, discountBasisPoints);
  return cloneWithAmount(subtotal, subtotal.amountMinor - discount.amountMinor);
}

export function calculateFixedUnitPrice(unitPrice: Money, quantity: number, fixedUnitMinor: number): Money {
  if (!Number.isSafeInteger(quantity) || quantity < 0) throw new RangeError("Quantity must be a non-negative integer.");
  const fixedTotal = assertMinor(fixedUnitMinor) * quantity;
  const regularTotal = unitPrice.amountMinor * quantity;
  return cloneWithAmount(unitPrice, Math.min(regularTotal, fixedTotal));
}

export function calculateBuyXGetY(
  unitPrice: Money,
  quantity: number,
  buyQuantity: number,
  rewardQuantity: number,
  rewardBasisPoints = PERCENTAGE_SCALE,
): Money {
  if ([quantity, buyQuantity, rewardQuantity, rewardBasisPoints].some((value) => !Number.isInteger(value) || value < 0)) {
    throw new RangeError("Buy X Get Y inputs must be non-negative integers.");
  }
  const group = buyQuantity + rewardQuantity;
  if (group === 0) return cloneWithAmount(unitPrice, 0);
  const rewards = Math.floor(quantity / group) * rewardQuantity;
  return calculatePercentageDiscount(cloneWithAmount(unitPrice, unitPrice.amountMinor * rewards), rewardBasisPoints);
}

export function calculateFreeGift(giftPrice: Money, permittedQuantity: number): Money {
  if (!Number.isSafeInteger(permittedQuantity) || permittedQuantity < 0) throw new RangeError("Gift quantity is invalid.");
  return cloneWithAmount(giftPrice, giftPrice.amountMinor * permittedQuantity);
}

export function calculateCheapestItemFree(items: Money[], freeQuantity = 1): Money {
  if (!Number.isSafeInteger(freeQuantity) || freeQuantity < 0) throw new RangeError("Free quantity is invalid.");
  const sorted = [...items].sort((left, right) => left.amountMinor - right.amountMinor);
  const amountMinor = sorted.slice(0, freeQuantity).reduce((sum, item) => sum + assertMinor(item.amountMinor), 0);
  return { amountMinor, currencyCode: sorted[0]?.currencyCode ?? "" };
}

export function calculateMaximumDiscountCap(discount: Money, capMinor?: number): Money {
  return cloneWithAmount(discount, capMinor === undefined ? discount.amountMinor : Math.min(discount.amountMinor, assertMinor(capMinor)));
}

export function remainingAfterDiscount(subtotal: Money, discount: Money): Money {
  if (subtotal.currencyCode !== discount.currencyCode) throw new RangeError("Currency mismatch.");
  return cloneWithAmount(subtotal, Math.max(0, subtotal.amountMinor - discount.amountMinor));
}
