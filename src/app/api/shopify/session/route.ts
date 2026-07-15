import { NextResponse } from "next/server";
import { errorResponse, requestIdFrom } from "@/lib/errors";
import { verifyEmbeddedSession } from "@/lib/shopify";

export async function GET(request: Request) { const requestId = requestIdFrom(request); try { const session = await verifyEmbeddedSession(request); return NextResponse.json({ shop: session.shopDomain, userId: session.userId, requestId }); } catch (error) { return errorResponse(error, requestId); } }
