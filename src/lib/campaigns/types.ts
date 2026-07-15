import type { CampaignStatus, CampaignType } from "@/lib/config";
import type { Money } from "@/lib/money";

export type ProductAvailability = {
  productId: string;
  variantId: string;
  active: boolean;
  inventoryAvailable: boolean;
  continueSelling: boolean;
  price: Money;
  collections?: string[];
  tags?: string[];
  vendor?: string;
  productType?: string;
};

export type CartLine = {
  variantId: string;
  productId: string;
  quantity: number;
  unitPrice: Money;
};

export type CampaignCondition =
  | { kind: "CART_SUBTOTAL"; minimumMinor?: number; maximumMinor?: number }
  | { kind: "CART_QUANTITY"; minimum?: number; maximum?: number }
  | { kind: "COUNTRY"; values: string[] }
  | { kind: "MARKET"; values: string[] }
  | { kind: "DEVICE"; values: Array<"desktop" | "mobile" | "tablet"> }
  | { kind: "PRODUCT"; productIds: string[] }
  | { kind: "COLLECTION"; collectionIds: string[] };

export type ConditionGroup = {
  operator: "AND" | "OR";
  conditions: CampaignCondition[];
};

export type CampaignOffer = {
  discountType: "PERCENTAGE" | "FIXED_AMOUNT" | "FIXED_PRICE" | "NONE";
  percentageBasisPoints?: number;
  fixedAmountMinor?: number;
  fixedBundlePriceMinor?: number;
  maximumDiscountMinor?: number;
  quantityTiers?: Array<{
    minimumQuantity: number;
    percentageBasisPoints?: number;
    fixedUnitMinor?: number;
    recommended?: boolean;
  }>;
};

export type CampaignForEvaluation = {
  publicId: string;
  version: number;
  type: CampaignType;
  status: CampaignStatus;
  priority: number;
  startsAt?: string | null;
  endsAt?: string | null;
  timezone: string;
  productVariantIds: string[];
  excludedVariantIds?: string[];
  conditions?: ConditionGroup[];
  offer: CampaignOffer;
  display: Record<string, string | boolean | number>;
};

export type EvaluationContext = {
  currentProductId?: string;
  currentVariantId?: string;
  products: Record<string, ProductAvailability>;
  cartLines: CartLine[];
  cartSubtotal: Money;
  cartQuantity: number;
  country?: string;
  market?: string;
  device?: "desktop" | "mobile" | "tablet";
  timestamp: Date;
  preview?: boolean;
};

export type CampaignEvaluation = {
  eligible: boolean;
  reason: string;
  selectedOffer?: CampaignOffer;
  discountResult?: Money;
  bundleTotal?: Money;
  displayConfiguration?: CampaignForEvaluation["display"];
  publicCampaignId?: string;
  campaignVersion?: number;
  trackingData?: Record<string, string | number>;
};
