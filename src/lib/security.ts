import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { ApplicationError } from "@/lib/errors";

const SHOP_DOMAIN = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i;

export function normalizeShopDomain(value: string | null | undefined): string {
  if (!value || !SHOP_DOMAIN.test(value)) {
    throw new ApplicationError({ code: "SHOP_NOT_AUTHENTICATED", message: "Invalid shop domain", userMessage: "The shop address is invalid.", retryable: false }, 400);
  }
  return value.toLowerCase();
}

function secureCompare(left: string, right: string): boolean {
  const first = Buffer.from(left);
  const second = Buffer.from(right);
  return first.length === second.length && timingSafeEqual(first, second);
}

export function verifyShopifyQueryHmac(searchParams: URLSearchParams, secret: string): boolean {
  const supplied = searchParams.get("hmac");
  if (!supplied) return false;
  const message = [...searchParams.entries()]
    .filter(([key]) => key !== "hmac" && key !== "signature")
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
  return secureCompare(createHmac("sha256", secret).update(message).digest("hex"), supplied);
}

export function verifyAppProxySignature(searchParams: URLSearchParams, secret: string): boolean {
  const supplied = searchParams.get("signature");
  if (!supplied) return false;
  const message = [...searchParams.entries()]
    .filter(([key]) => key !== "signature" && key !== "hmac")
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("");
  return secureCompare(createHmac("sha256", secret).update(message).digest("hex"), supplied);
}

export function verifyWebhookHmac(rawBody: string, signature: string | null, secret: string): boolean {
  if (!signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("base64");
  return secureCompare(expected, signature);
}

function keyForEncryption(secret: string): Buffer {
  return createHmac("sha256", secret).update("bundleboost-token-encryption").digest();
}

export function encryptSecret(plaintext: string, encryptionSecret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyForEncryption(encryptionSecret), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return [iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), encrypted.toString("base64url")].join(".");
}

export function decryptSecret(payload: string, encryptionSecret: string): string {
  const [ivEncoded, tagEncoded, ciphertextEncoded] = payload.split(".");
  if (!ivEncoded || !tagEncoded || !ciphertextEncoded) throw new Error("Invalid encrypted payload");
  const decipher = createDecipheriv("aes-256-gcm", keyForEncryption(encryptionSecret), Buffer.from(ivEncoded, "base64url"));
  decipher.setAuthTag(Buffer.from(tagEncoded, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ciphertextEncoded, "base64url")), decipher.final()]).toString("utf8");
}

export function safeInternalRedirect(value: string | null | undefined, fallback = "/app"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}
