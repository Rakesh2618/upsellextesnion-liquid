import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireServerEnvironment } from "@/lib/env";
import { enqueueBundleJob } from "@/lib/queue";
import { normalizeShopDomain, verifyWebhookHmac } from "@/lib/security";

const acceptedTopics = new Set(["app/uninstalled", "products/create", "products/update", "products/delete", "collections/create", "collections/update", "collections/delete", "orders/create", "refunds/create", "customers/data_request", "customers/redact", "shop/redact"]);

export async function POST(request: Request) {
  const rawBody = await request.text();
  const environment = requireServerEnvironment(["SHOPIFY_API_SECRET"]);
  if (!verifyWebhookHmac(rawBody, request.headers.get("x-shopify-hmac-sha256"), environment.SHOPIFY_API_SECRET!)) return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  const topic = request.headers.get("x-shopify-topic")?.toLowerCase();
  const webhookId = request.headers.get("x-shopify-webhook-id");
  if (!topic || !webhookId || !acceptedTopics.has(topic)) return NextResponse.json({ error: "Unsupported webhook" }, { status: 400 });
  let shopDomain: string | undefined;
  try { shopDomain = normalizeShopDomain(request.headers.get("x-shopify-shop-domain")); } catch { return NextResponse.json({ error: "Invalid shop domain" }, { status: 400 }); }
  const shop = await prisma.shop.findUnique({ where: { domain: shopDomain } });
  let payload: object | undefined;
  try { payload = JSON.parse(rawBody) as object; } catch { return NextResponse.json({ error: "Malformed webhook body" }, { status: 400 }); }
  try {
    const event = await prisma.webhookEvent.create({ data: { webhookId, topic, shopId: shop?.id, apiVersion: request.headers.get("x-shopify-api-version"), requestId: request.headers.get("x-request-id") ?? undefined, payload } });
    try {
      const queueJobId = await enqueueBundleJob({ name: "webhook", data: { webhookId: event.id } });
      await prisma.backgroundJob.create({ data: { shopId: shop?.id, queueJobId, type: "webhook", status: "QUEUED", payload: { webhookId: event.id } } });
    } catch {
      await prisma.webhookEvent.update({ where: { id: event.id }, data: { status: "QUEUE_UNAVAILABLE", errorCode: "REDIS_UNAVAILABLE" } });
      return NextResponse.json({ error: "Webhook processing is temporarily unavailable" }, { status: 503 });
    }
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") return NextResponse.json({ received: true, duplicate: true });
    return NextResponse.json({ error: "Webhook persistence failed" }, { status: 503 });
  }
  return NextResponse.json({ received: true });
}
