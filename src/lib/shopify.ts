import { jwtVerify, type JWTPayload } from "jose";
import { SHOPIFY_API_VERSION } from "@/lib/config";
import { ApplicationError } from "@/lib/errors";
import { requireServerEnvironment } from "@/lib/env";
import { decryptSecret, normalizeShopDomain } from "@/lib/security";

export type VerifiedSession = {
  shopDomain: string;
  userId?: string;
  payload: JWTPayload;
};

export async function verifyEmbeddedSession(request: Request): Promise<VerifiedSession> {
  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : undefined;
  if (!token) throw new ApplicationError({ code: "SHOP_NOT_AUTHENTICATED", message: "Missing App Bridge session token", userMessage: "Your Shopify session has expired. Reload the app and try again.", retryable: true }, 401);

  const environment = requireServerEnvironment(["SHOPIFY_API_KEY", "SHOPIFY_API_SECRET"]);
  const secret = new TextEncoder().encode(environment.SHOPIFY_API_SECRET!);
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"], audience: environment.SHOPIFY_API_KEY! });
    const destination = typeof payload.dest === "string" ? new URL(payload.dest) : undefined;
    const shopDomain = normalizeShopDomain(destination?.hostname);
    return { shopDomain, userId: typeof payload.sub === "string" ? payload.sub : undefined, payload };
  } catch {
    throw new ApplicationError({ code: "SESSION_EXPIRED", message: "Invalid App Bridge session token", userMessage: "Your Shopify session has expired. Reload the app and try again.", retryable: true }, 401);
  }
}

export async function shopifyGraphql<T>(shopDomain: string, accessToken: string, query: string, variables?: Record<string, unknown>): Promise<T> {
  const response = await fetch(`https://${normalizeShopDomain(shopDomain)}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-shopify-access-token": accessToken },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });
  const body = (await response.json()) as { data?: T; errors?: Array<{ message: string }> };
  if (!response.ok || body.errors?.length || !body.data) {
    throw new ApplicationError({ code: response.status === 429 ? "SHOPIFY_RATE_LIMITED" : "SHOPIFY_API_ERROR", message: body.errors?.map((error) => error.message).join(", ") ?? `Shopify GraphQL returned ${response.status}`, userMessage: "Shopify could not complete that request. Please try again.", retryable: response.status >= 429 }, response.status || 502);
  }
  return body.data;
}

export function decryptInstallationToken(encryptedToken: string): string {
  const environment = requireServerEnvironment(["TOKEN_ENCRYPTION_KEY"]);
  return decryptSecret(encryptedToken, environment.TOKEN_ENCRYPTION_KEY!);
}
