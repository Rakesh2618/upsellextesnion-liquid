import { z } from "zod";

const optionalUrl = z.string().url().optional();

const serverEnvironmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: optionalUrl,
  NEXT_PUBLIC_APP_URL: optionalUrl,
  SHOPIFY_API_KEY: z.string().min(1).optional(),
  SHOPIFY_API_SECRET: z.string().min(1).optional(),
  SHOPIFY_API_VERSION: z.string().regex(/^20\d{2}-(01|04|07|10)$/).optional(),
  SHOPIFY_SCOPES: z.string().min(1).optional(),
  DATABASE_URL: z.string().url().optional(),
  DIRECT_DATABASE_URL: z.string().url().optional(),
  REDIS_URL: z.string().url().optional(),
  SESSION_SECRET: z.string().min(32).optional(),
  TOKEN_ENCRYPTION_KEY: z.string().min(32).optional(),
  PUBLIC_STOREFRONT_SIGNING_SECRET: z.string().min(32).optional(),
  SUPPORT_EMAIL: z.string().email().optional(),
  BILLING_TEST_MODE: z.enum(["true", "false"]).optional(),
  SENTRY_DSN: optionalUrl,
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).optional(),
  CRON_SECRET: z.string().min(32).optional(),
});

export type ServerEnvironment = z.infer<typeof serverEnvironmentSchema>;

export class ConfigurationError extends Error {
  constructor(public readonly missing: string[]) {
    super(`Missing required configuration: ${missing.join(", ")}`);
    this.name = "ConfigurationError";
  }
}

export function readServerEnvironment(): ServerEnvironment {
  const parsed = serverEnvironmentSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new ConfigurationError(
      parsed.error.issues.map((issue) => issue.path.join(".") || "environment"),
    );
  }
  return parsed.data;
}

export function requireServerEnvironment(
  keys: Array<keyof ServerEnvironment>,
): ServerEnvironment {
  const environment = readServerEnvironment();
  const missing = keys.filter((key) => !environment[key]);
  if (missing.length > 0) {
    throw new ConfigurationError(missing);
  }
  return environment;
}

export function appUrl(): string | undefined {
  const environment = readServerEnvironment();
  return environment.APP_URL ?? environment.NEXT_PUBLIC_APP_URL;
}
