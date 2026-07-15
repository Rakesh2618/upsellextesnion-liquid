import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, normalizeShopDomain, safeInternalRedirect, verifyAppProxySignature, verifyWebhookHmac } from "./security";

describe("security helpers", () => {
  it("validates shop domains and safe redirects", () => { expect(normalizeShopDomain("Store.myshopify.com")).toBe("store.myshopify.com"); expect(() => normalizeShopDomain("attacker.example")).toThrow(); expect(safeInternalRedirect("https://attacker.example")).toBe("/app"); expect(safeInternalRedirect("/app/campaigns")).toBe("/app/campaigns"); });
  it("verifies app proxy and webhook signatures", () => { const secret = "s".repeat(32); const params = new URLSearchParams("shop=test.myshopify.com&path_prefix=%2Fapps%2Fbundleboost&timestamp=1"); const message = [...params.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([key, value]) => `${key}=${value}`).join(""); params.set("signature", createHmac("sha256", secret).update(message).digest("hex")); expect(verifyAppProxySignature(params, secret)).toBe(true); const raw = '{"id":1}'; expect(verifyWebhookHmac(raw, createHmac("sha256", secret).update(raw).digest("base64"), secret)).toBe(true); });
  it("encrypts access tokens at rest", () => { const encrypted = encryptSecret("sensitive-token", "a".repeat(40)); expect(encrypted).not.toContain("sensitive-token"); expect(decryptSecret(encrypted, "a".repeat(40))).toBe("sensitive-token"); });
});
