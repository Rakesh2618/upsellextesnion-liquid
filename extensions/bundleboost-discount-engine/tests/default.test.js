import { describe, expect, it } from "vitest";
import { cartLinesDiscountsGenerateRun } from "../src/cart_lines_discounts_generate_run.js";

describe("BundleBoost Discount Function", () => {
  it("returns no operations for malformed or missing configuration", () => {
    expect(cartLinesDiscountsGenerateRun({ cart: { lines: [] }, discount: { discountClasses: ["PRODUCT"], metafield: null } })).toEqual({ operations: [] });
  });

  it("discounts only cart lines marked with the matching campaign identity", () => {
    const result = cartLinesDiscountsGenerateRun({
      cart: { lines: [
        { id: "gid://shopify/CartLine/eligible", quantity: 2, campaignPublicId: { value: "campaign_a" } },
        { id: "gid://shopify/CartLine/other", quantity: 1, campaignPublicId: { value: "campaign_b" } },
      ] },
      discount: { discountClasses: ["PRODUCT"], metafield: { value: JSON.stringify({ campaigns: [{ publicId: "campaign_a", percentageBasisPoints: 1500, message: "15% bundle saving", minimumQuantity: 2 }] }) } },
    });
    expect(result).toEqual({ operations: [{ productDiscountsAdd: { selectionStrategy: "ALL", candidates: [{ message: "15% bundle saving", targets: [{ cartLine: { id: "gid://shopify/CartLine/eligible" } }], value: { percentage: { value: 15 } } }] } }] });
  });

  it("supports a validated fixed amount configuration without applying it to every line", () => {
    const result = cartLinesDiscountsGenerateRun({ cart: { lines: [{ id: "gid://shopify/CartLine/one", quantity: 1, campaignPublicId: { value: "campaign_fixed" } }] }, discount: { discountClasses: ["PRODUCT"], metafield: { value: JSON.stringify({ campaigns: [{ publicId: "campaign_fixed", fixedAmountDecimal: "5.00" }] }) } } });
    expect(result.operations[0].productDiscountsAdd.candidates[0].value).toEqual({ fixedAmount: { amount: "5.00", appliesToEachItem: false } });
  });
});
