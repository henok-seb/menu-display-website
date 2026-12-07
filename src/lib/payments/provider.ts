import type { PaymentMethod, PaymentStatus } from "@/types/database";

export interface PaymentIntentRequest {
  orderId: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  restaurantId: string;
}

export interface PaymentIntentResult {
  paymentStatus: PaymentStatus;
  externalReference: string | null;
  checkoutUrl?: string | null;
}

export interface PaymentAdapter {
  readonly method: PaymentMethod;
  createIntent(req: PaymentIntentRequest): Promise<PaymentIntentResult>;
}

export class PayAtTableAdapter implements PaymentAdapter {
  readonly method = "pay_at_table" as const;

  async createIntent(): Promise<PaymentIntentResult> {
    return {
      paymentStatus: "unpaid",
      externalReference: null,
      checkoutUrl: null,
    };
  }
}

export function getPaymentAdapter(method: PaymentMethod): PaymentAdapter {
  // Future adapters (e.g. Telebirr/Chapa mobile_money or Stripe card) plug in here.
  switch (method) {
    case "pay_at_table":
    case "cash":
    case "mobile_money":
    case "card":
    default:
      return new PayAtTableAdapter();
  }
}
