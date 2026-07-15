import { describe, expect, it } from "vitest";
import { canCreateCampaign, canUseBuildABox, canUseMixAndMatch, getCampaignLimit, getMonthlyEventLimit } from "./plans";

describe("centralized plan entitlements", () => { it("enforces campaign limits", () => { expect(canCreateCampaign("FREE", 0)).toBe(true); expect(canCreateCampaign("FREE", 1)).toBe(false); expect(getCampaignLimit("GROWTH")).toBe(30); }); it("gates advanced functionality", () => { expect(canUseMixAndMatch("STARTER")).toBe(false); expect(canUseBuildABox("GROWTH")).toBe(true); expect(getMonthlyEventLimit("PRO")).toBeGreaterThan(getMonthlyEventLimit("FREE")); }); });
