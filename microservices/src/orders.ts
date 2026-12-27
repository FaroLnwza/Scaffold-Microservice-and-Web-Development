import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import * as schema from "./db/schema";

type OrdersDb = BunSQLiteDatabase<typeof schema>;
type ProductsTable = typeof schema.products;

export type CreateOrderInput = {
  productId: string;
  quantity: number;
};

export type CreateOrderOptions = {
  beforeInsertItem?: () => void;
};

export type CreateOrderResult =
  | { ok: true; status: "created"; orderId: string }
  | { ok: false; reason: "invalid_input" | "product_not_found" };

export type CancelOrderResult =
  | { ok: true; status: "cancelled"; orderId: string }
  | { ok: false; reason: "order_not_found" | "invalid_transition" };

function isValidQuantity(quantity: number): boolean {
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= 5;
}

export function createOrder(
  db: OrdersDb,
  productsTable: ProductsTable,
  ownerId: string,
  input: CreateOrderInput,
  options?: CreateOrderOptions,
): CreateOrderResult {
  if (!ownerId.trim() || !input.productId.trim() || !isValidQuantity(input.quantity)) {
    return { ok: false, reason: "invalid_input" };
  }

  return db.transaction((tx) => {
    const product = tx
      .select()
      .from(productsTable)
      .where(eq(productsTable.id, input.productId))
      .get();

    if (!product) {
      return { ok: false as const, reason: "product_not_found" as const };
    }

    const orderId = crypto.randomUUID();
    tx.insert(schema.orders)
      .values({
        id: orderId,
        ownerId,
        status: "pending",
        createdAt: new Date(),
      })
      .run();

    options?.beforeInsertItem?.();

    tx.insert(schema.orderItems)
      .values({
        id: crypto.randomUUID(),
        orderId,
        productId: product.id,
        productNameSnapshot: product.name,
        unitPriceCents: product.priceCents,
        quantity: input.quantity,
      })
      .run();

    return { ok: true as const, status: "created" as const, orderId };
  });
}

export function cancelOrder(
  db: OrdersDb,
  requesterId: string,
  orderId: string,
): CancelOrderResult {
  return db.transaction((tx) => {
    const existing = tx
      .select()
      .from(schema.orders)
      .where(and(eq(schema.orders.id, orderId), eq(schema.orders.ownerId, requesterId)))
      .get();

    if (!existing) {
      return { ok: false as const, reason: "order_not_found" as const };
    }

    if (existing.status !== "pending") {
      return { ok: false as const, reason: "invalid_transition" as const };
    }

    tx.update(schema.orders)
      .set({ status: "cancelled" })
      .where(and(eq(schema.orders.id, orderId), eq(schema.orders.ownerId, requesterId)))
      .run();

    return { ok: true as const, status: "cancelled" as const, orderId };
  });
}