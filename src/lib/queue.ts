import { Queue } from "bullmq";
import IORedis from "ioredis";
import { requireServerEnvironment } from "@/lib/env";

export type BundleJob =
  | { name: "webhook"; data: { webhookId: string } }
  | { name: "product-sync"; data: { shopId: string } }
  | { name: "campaign-cache-invalidate"; data: { shopId: string; campaignId?: string } };

let queue: Queue<BundleJob["data"]> | undefined;

export function getBundleQueue(): Queue<BundleJob["data"]> {
  if (!queue) {
    const environment = requireServerEnvironment(["REDIS_URL"]);
    const connection = new IORedis(environment.REDIS_URL!, { maxRetriesPerRequest: null, enableReadyCheck: true });
    queue = new Queue("bundleboost", { connection, defaultJobOptions: { attempts: 5, backoff: { type: "exponential", delay: 1_000 }, removeOnComplete: 1_000, removeOnFail: 5_000 } });
  }
  return queue;
}

export async function enqueueBundleJob(job: BundleJob): Promise<string> {
  const queued = await getBundleQueue().add(job.name, job.data, { jobId: `${job.name}:${crypto.randomUUID()}` });
  return queued.id ?? "";
}
