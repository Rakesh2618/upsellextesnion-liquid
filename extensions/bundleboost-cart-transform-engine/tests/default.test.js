import { describe, expect, it } from "vitest";
import { cartTransformRun } from "../src/cart_transform_run.js";

describe("BundleBoost Cart Transform", () => {
  it("fails safely with no operation until a supported merge or expand configuration is enabled", () => {
    expect(cartTransformRun({ cart: { lines: [{ id: "gid://shopify/CartLine/1", quantity: 1, campaignPublicId: { value: "campaign_a" }, bundleInstanceId: { value: "instance_a" } }] } })).toEqual({ operations: [] });
  });
});
