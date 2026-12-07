import type { Order, ServiceRequest } from "@/types/database";

const demoOrders: Order[] = [];
const demoServiceRequests: ServiceRequest[] = [];

export function addDemoOrder(order: Order) {
  demoOrders.unshift(order);
}

export function getDemoOrderByIdempotency(
  restaurantId: string,
  idempotencyKey: string
): Order | undefined {
  return demoOrders.find(
    (o) =>
      o.restaurant_id === restaurantId && o.idempotency_key === idempotencyKey
  );
}

export function getDemoOrdersForSession(
  restaurantId: string,
  sessionId: string
): Order[] {
  return demoOrders.filter(
    (o) => o.restaurant_id === restaurantId && o.session_id === sessionId
  );
}

export function addDemoServiceRequest(req: ServiceRequest) {
  demoServiceRequests.unshift(req);
}
