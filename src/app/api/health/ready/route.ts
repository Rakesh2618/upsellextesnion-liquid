import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { readServerEnvironment } from "@/lib/env";

export async function GET() {
  try {
    const environment = readServerEnvironment();
    if (!environment.DATABASE_URL || !environment.REDIS_URL) return NextResponse.json({ status: "not_ready", reason: "Database or Redis is not configured" }, { status: 503, headers: { "cache-control": "no-store" } });
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ready" }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ status: "not_ready" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
