import { Worker } from "bullmq";
import IORedis from "ioredis";
import { prisma } from "@/lib/db/prisma";
import { requireServerEnvironment } from "@/lib/env";

const environment = requireServerEnvironment(["REDIS_URL"]);
const connection = new IORedis(environment.REDIS_URL!, { maxRetriesPerRequest: null, enableReadyCheck: true });

const worker = new Worker("bundleboost", async (job) => {
  if (job.name !== "webhook") return;
  const event = await prisma.webhookEvent.findUnique({ where: { id: job.data.webhookId } });
  if (!event || event.status === "PROCESSED") return;
  if (event.topic === "app/uninstalled" && event.shopId) {
    await prisma.$transaction([
      prisma.shop.update({ where: { id: event.shopId }, data: { active: false } }),
      prisma.installation.updateMany({ where: { shopId: event.shopId }, data: { active: false, uninstalledAt: new Date(), encryptedAccessToken: null } }),
      prisma.campaign.updateMany({ where: { shopId: event.shopId, status: "ACTIVE" }, data: { status: "PAUSED" } }),
      prisma.backgroundJob.updateMany({ where: { shopId: event.shopId, status: { in: ["QUEUED", "RUNNING"] } }, data: { status: "CANCELLED" } }),
    ]);
  }
  if (["customers/data_request", "customers/redact", "shop/redact"].includes(event.topic)) {
    await prisma.dataDeletionRequest.create({ data: { shopDomain: event.shopId ? (await prisma.shop.findUnique({ where: { id: event.shopId }, select: { domain: true } }))?.domain : null, topic: event.topic } });
  }
  if (event.topic === "products/delete" && event.shopId && event.payload && typeof event.payload === "object" && "id" in event.payload) {
    const productId = String((event.payload as { id: unknown }).id);
    await prisma.productCache.updateMany({ where: { shopId: event.shopId, shopifyId: { endsWith: productId } }, data: { deletedAt: new Date() } });
  }
  await prisma.webhookEvent.update({ where: { id: event.id }, data: { status: "PROCESSED", processedAt: new Date() } });
}, { connection, concurrency: 10 });

worker.on("failed", async (job, error) => { if (job?.data.webhookId) await prisma.webhookEvent.updateMany({ where: { id: job.data.webhookId }, data: { status: "FAILED", errorCode: error.name } }); });

async function shutdown() { await worker.close(); await connection.quit(); await prisma.$disconnect(); }
process.once("SIGTERM", shutdown); process.once("SIGINT", shutdown);
