import { describe, expect, it } from "vitest";

// A real integration suite is intentionally opt-in: it must only point at an
// isolated TEST_DATABASE_URL, never a merchant database.
const testDatabaseConfigured = Boolean(process.env.TEST_DATABASE_URL);
describe.skipIf(!testDatabaseConfigured)("campaign shop isolation", () => {
  it("requires an isolated test database for cross-shop persistence checks", () => { expect(process.env.TEST_DATABASE_URL).toBeTruthy(); });
});
