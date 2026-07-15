import { NextResponse } from "next/server";

export type AppErrorCode =
  | "SHOP_NOT_AUTHENTICATED"
  | "SESSION_EXPIRED"
  | "CAMPAIGN_NOT_FOUND"
  | "CAMPAIGN_INVALID"
  | "CAMPAIGN_CONFLICT"
  | "PRODUCT_UNAVAILABLE"
  | "VARIANT_UNAVAILABLE"
  | "OUT_OF_STOCK"
  | "PLAN_LIMIT_REACHED"
  | "BILLING_REQUIRED"
  | "SHOPIFY_RATE_LIMITED"
  | "SHOPIFY_API_ERROR"
  | "WEBHOOK_SIGNATURE_INVALID"
  | "PUBLIC_REQUEST_INVALID"
  | "EXTENSION_NOT_ENABLED"
  | "DISCOUNT_CONFIGURATION_INVALID"
  | "CONFIGURATION_INVALID";

export type AppError = {
  code: AppErrorCode;
  message: string;
  userMessage: string;
  fieldErrors?: Record<string, string[]>;
  requestId?: string;
  retryable: boolean;
};

export class ApplicationError extends Error {
  constructor(
    public readonly details: AppError,
    public readonly status = 400,
  ) {
    super(details.message);
    this.name = "ApplicationError";
  }
}

export function errorResponse(error: unknown, requestId: string): NextResponse {
  if (error instanceof ApplicationError) {
    return NextResponse.json(
      { ...error.details, requestId },
      { status: error.status },
    );
  }

  return NextResponse.json(
    {
      code: "CONFIGURATION_INVALID" satisfies AppErrorCode,
      message: "Unexpected server error",
      userMessage: "We couldn’t complete that request. Please try again.",
      requestId,
      retryable: true,
    },
    { status: 500 },
  );
}

export function requestIdFrom(request: Request): string {
  return request.headers.get("x-request-id") ?? crypto.randomUUID();
}
