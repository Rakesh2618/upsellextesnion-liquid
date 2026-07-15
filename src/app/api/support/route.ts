import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { errorResponse, requestIdFrom } from "@/lib/errors";
import { allowRequest } from "@/lib/rate-limit";
import { verifyEmbeddedSession } from "@/lib/shopify";
import { supportRequestSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const requestId = requestIdFrom(request);
  try {
    const session = await verifyEmbeddedSession(request);
    const rate = allowRequest(`support:${session.shopDomain}:${session.userId ?? "merchant"}`, 5, 3_600_000);
    if (!rate.allowed) return NextResponse.json({ error: "Too many support requests" }, { status: 429, headers: { "retry-after": String(rate.retryAfterSeconds) } });
    const input = supportRequestSchema.parse(await request.json());
    const shop = await prisma.shop.findUnique({ where: { domain: session.shopDomain } });
    const supportRequest = await prisma.supportRequest.create({ data: { shopId: shop?.id, name: input.name, email: input.email, category: input.category, priority: input.priority, subject: input.subject, message: input.message, screenshotMetadata: input.screenshotMetadata } });
    await prisma.backgroundJob.create({ data: { shopId: shop?.id, type: "support-delivery", status: "QUEUED", payload: { supportRequestId: supportRequest.id } } });
    return NextResponse.json({ request: { id: supportRequest.id, status: supportRequest.status }, requestId }, { status: 201 });
  } catch (error) { return errorResponse(error, requestId); }
}
