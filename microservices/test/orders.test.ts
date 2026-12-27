import { afterEach, beforeEach, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import * as schema from "../src/db/schema";
import { cancelOrder, createOrder } from "../src/orders";

let sqlite: Database;
let db: ReturnType<typeof drizzle<typeof schema>>;

beforeEach(() => {
  sqlite = new Database(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: "./drizzle" });

db.insert(schema.products)
    .values({
      id: "pen-01",
      sku: "SKU-PEN-01",
      name: "ปากกา",
      priceCents: 12900,
      createdAt: new Date(),
    })
    .run();
});

afterEach(() => sqlite.close());

test("สร้างคำสั่งซื้อสำเร็จที่ขอบล่าง 1 และขอบบน 5", () => {
  const r1 = createOrder(db, schema.products, "buyer-a", { productId: "pen-01", quantity: 1 });
  const r5 = createOrder(db, schema.products, "buyer-a", { productId: "pen-01", quantity: 5 });
  expect(r1.ok).toBe(true);
  expect(r5.ok).toBe(true);
  expect(db.select().from(schema.orders).all().length).toBe(2);
});

test("ปฏิเสธ quantity นอกช่วง 0, 6, -1, 1.5 และไม่บันทึก order", () => {
  for (const q of [0, 6, -1, 1.5]) {
    const res = createOrder(db, schema.products, "buyer-a", { productId: "pen-01", quantity: q });
    expect(res).toEqual({ ok: false, reason: "invalid_input" });
  }
  expect(db.select().from(schema.orders).all().length).toBe(0);
});

test("ไม่พบสินค้า คืน product_not_found และไม่เหลือ order", () => {
  const res = createOrder(db, schema.products, "buyer-a", {
    productId: "missing-99",
    quantity: 1,
  });
  expect(res).toEqual({ ok: false, reason: "product_not_found" });
  expect(db.select().from(schema.orders).all().length).toBe(0);
});

test("เปลี่ยนราคาสินค้าทีหลัง ราคา snapshot ใน order_items ไม่เปลี่ยน", () => {
  const created = createOrder(db, schema.products, "buyer-a", {
    productId: "pen-01",
    quantity: 2,
  });
  expect(created.ok).toBe(true);
  if (!created.ok || created.status !== "created") return;

  db.update(schema.products)
    .set({ priceCents: 14900 })
    .where(eq(schema.products.id, "pen-01"))
    .run();

  const item = db
    .select()
    .from(schema.orderItems)
    .where(eq(schema.orderItems.orderId, created.orderId))
    .get();
  expect(item?.unitPriceCents).toBe(12900);
});

test("เจ้าของยกเลิก pending ได้ แต่คนอื่นยกเลิกไม่ได้", () => {
  const created = createOrder(db, schema.products, "buyer-a", {
    productId: "pen-01",
    quantity: 1,
  });
  if (!created.ok || created.status !== "created") return;

  expect(cancelOrder(db, "buyer-b", created.orderId)).toEqual({
    ok: false,
    reason: "order_not_found",
  });
  expect(cancelOrder(db, "buyer-a", created.orderId)).toEqual({
    ok: true,
    status: "cancelled",
    orderId: created.orderId,
  });
});

test("ยกเลิก confirmed หรือ cancelled ซ้ำไม่ได้", () => {
  const created = createOrder(db, schema.products, "buyer-a", {
    productId: "pen-01",
    quantity: 1,
  });
  if (!created.ok || created.status !== "created") return;

  db.update(schema.orders)
    .set({ status: "confirmed" })
    .where(eq(schema.orders.id, created.orderId))
    .run();

  expect(cancelOrder(db, "buyer-a", created.orderId)).toEqual({
    ok: false,
    reason: "invalid_transition",
  });
});

test("insert order_items พลาด ต้อง rollback ไม่เหลือ order ค้าง", () => {
  expect(() =>
    createOrder(
      db,
      schema.products,
      "buyer-a",
      { productId: "pen-01", quantity: 1 },
      {
        beforeInsertItem: () => {
          throw new Error("boom");
        },
      },
    ),
  ).toThrow("boom");

  expect(db.select().from(schema.orders).all().length).toBe(0);
  expect(db.select().from(schema.orderItems).all().length).toBe(0);
});