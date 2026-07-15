export type PlanName = "FREE" | "STARTER" | "GROWTH" | "PRO";

type PlanEntitlements = {
  campaignLimit: number;
  monthlyEventLimit: number;
  mixAndMatch: boolean;
  buildABox: boolean;
  abTesting: boolean;
  removeBranding: boolean;
  advancedAnalytics: boolean;
};

const entitlementMatrix: Record<PlanName, PlanEntitlements> = {
  FREE: { campaignLimit: 1, monthlyEventLimit: 5_000, mixAndMatch: false, buildABox: false, abTesting: false, removeBranding: false, advancedAnalytics: false },
  STARTER: { campaignLimit: 10, monthlyEventLimit: 50_000, mixAndMatch: false, buildABox: false, abTesting: false, removeBranding: false, advancedAnalytics: false },
  GROWTH: { campaignLimit: 30, monthlyEventLimit: 250_000, mixAndMatch: true, buildABox: true, abTesting: true, removeBranding: true, advancedAnalytics: true },
  PRO: { campaignLimit: 100, monthlyEventLimit: 1_000_000, mixAndMatch: true, buildABox: true, abTesting: true, removeBranding: true, advancedAnalytics: true },
};

export function canCreateCampaign(plan: PlanName, activeCampaignCount: number): boolean {
  return activeCampaignCount < entitlementMatrix[plan].campaignLimit;
}

export function canPublishCampaign(plan: PlanName, activeCampaignCount: number): boolean {
  return canCreateCampaign(plan, activeCampaignCount);
}

export const canUseMixAndMatch = (plan: PlanName) => entitlementMatrix[plan].mixAndMatch;
export const canUseBuildABox = (plan: PlanName) => entitlementMatrix[plan].buildABox;
export const canUseABTesting = (plan: PlanName) => entitlementMatrix[plan].abTesting;
export const canRemoveBranding = (plan: PlanName) => entitlementMatrix[plan].removeBranding;
export const canUseAdvancedAnalytics = (plan: PlanName) => entitlementMatrix[plan].advancedAnalytics;
export const getCampaignLimit = (plan: PlanName) => entitlementMatrix[plan].campaignLimit;
export const getMonthlyEventLimit = (plan: PlanName) => entitlementMatrix[plan].monthlyEventLimit;
