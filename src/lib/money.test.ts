import { describe, expect, it } from "vitest";
import { calculateBuyXGetY, calculateCheapestItemFree, calculateFixedBundlePrice, calculateFixedDiscount, calculateFixedUnitPrice, calculateMaximumDiscountCap, calculatePercentageDiscount, calculateQuantityTierPrice, percentageToBasisPoints, remainingAfterDiscount } from "./money";

const subtotal = { amountMinor: 10_005, currencyCode: "USD" };
describe("discount money engine", () => {
  it("rounds percentage discounts deterministically in minor units", () => { expect(calculatePercentageDiscount(subtotal, percentageToBasisPoints(15))).toEqual({ amountMinor: 1_501, currencyCode: "USD" }); });
  it("caps fixed discounts and prevents negative totals", () => { const discount = calculateFixedDiscount(subtotal, 20_000); expect(discount.amountMinor).toBe(10_005); expect(remainingAfterDiscount(subtotal, discount).amountMinor).toBe(0); });
  it("calculates a fixed bundle price as a discount", () => { expect(calculateFixedBundlePrice(subtotal, 8_000).amountMinor).toBe(2_005); });
  it("calculates quantity pricing and fixed unit pricing", () => { expect(calculateQuantityTierPrice({ amountMinor: 999, currencyCode: "USD" }, 3, 1_000).amountMinor).toBe(2_697); expect(calculateFixedUnitPrice({ amountMinor: 999, currencyCode: "USD" }, 3, 750).amountMinor).toBe(2_250); });
  it("handles Buy X Get Y and cheapest-item-free safely", () => { expect(calculateBuyXGetY({ amountMinor: 500, currencyCode: "USD" }, 6, 2, 1).amountMinor).toBe(1_000); expect(calculateCheapestItemFree([{ amountMinor: 900, currencyCode: "USD" }, { amountMinor: 400, currencyCode: "USD" }]).amountMinor).toBe(400); });
  it("applies a maximum discount cap", () => { expect(calculateMaximumDiscountCap({ amountMinor: 900, currencyCode: "USD" }, 300).amountMinor).toBe(300); });
  it("rejects invalid percentages", () => { expect(() => percentageToBasisPoints(100.1)).toThrow(); });
});
