import { expect, test } from "@playwright/test";

test.skip(!process.env.E2E_BASE_URL, "Set E2E_BASE_URL to a dedicated Shopify development-store test environment.");
test("embedded app entry shows a meaningful page", async ({ page }) => { await page.goto("/app"); await expect(page.getByRole("heading", { name: /good (morning|afternoon|evening)/i })).toBeVisible(); });
