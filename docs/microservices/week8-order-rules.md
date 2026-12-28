# Week 8 Order Rules

## Goal
ระบุพฤติกรรมการสร้างคำสั่งซื้อ การบันทึกข้อมูลราคา ณ เวลาสั่งซื้อ การตรวจสอบสิทธิ์เจ้าของ และสถานะที่อนุญาตให้เปลี่ยน ก่อนเริ่มเขียนโค้ด

## Trusted inputs
- `productId` และ `quantity` มาจากคำขอ (input)
- ชื่อสินค้า (`productNameSnapshot`) และราคา (`unitPriceCents`) ต้องอ่านจากฐานข้อมูล (`products` table) เท่านั้น ไม่เชื่อข้อมูลราคาจาก browser หรือ client
- ผู้เป็นเจ้าของ (`ownerId`) มาจากข้อมูลยืนยันตัวตนที่เชื่อถือได้ (`actorId` จาก trusted auth context หรือ test fixture)

## Rules
- `quantity` ต้องเป็นจำนวนเต็มตั้งแต่ 1 ถึง 5 (รวมขอบ 1 และ 5; ไม่อนุญาต 0, 6, -1 และ 1.5)
- สินค้าตาม `productId` ต้องมีอยู่ในฐานข้อมูล
- คำสั่งซื้อ (`orders`) และรายการสินค้า (`order_items`) ต้องบันทึกสำเร็จร่วมกันหรือย้อนกลับ (rollback) พร้อมกันใน transaction เดียว
- คำสั่งซื้อที่สร้างสำเร็จต้องเริ่มต้นด้วยสถานะ `pending` เสมอ

## Transaction boundary
- ขอบเขตของ transaction ครอบคลุมการสร้างแถวใหม่ในตาราง `orders` และการสร้างแถวรายการสินค้าในตาราง `order_items` พร้อมกัน
- เมื่อทั้งสองตารางบันทึกสำเร็จ จึงจะ commit ข้อมูล
- หากไม่พบสินค้า หรือเกิดข้อผิดพลาดระหว่างบันทึกรายการสินค้าใน `order_items` ระบบต้อง rollback transaction ทั้งหมด เพื่อไม่ให้เหลือคำสั่งซื้อ (`orders`) ค้างอยู่ในฐานข้อมูล

## Price snapshot
- เมื่อสร้างคำสั่งซื้อ ระบบต้องคัดลอกชื่อสินค้า (`productNameSnapshot`) และราคาต่อหน่วย (`unitPriceCents`) จากฐานข้อมูล `products` ณ เวลาที่สั่งซื้อไปเก็บไว้ในตาราง `order_items`
- หากภายหลังมีการเปลี่ยนชื่อหรือราคาสินค้าในตาราง `products` คำสั่งซื้อเดิมจะต้องยังแสดงชื่อและราคาเดิมจาก snapshot ไม่เปลี่ยนตาม catalog ปัจจุบัน

## Ownership and allowed state transitions
- เฉพาะเจ้าของคำสั่งซื้อ (`ownerId` ตรงกับ `actorId`) เท่านั้นที่อ่านและยกเลิกคำสั่งซื้อของตนเองได้ ผู้ใช้อื่นไม่สามารถอ่านหรือยกเลิกได้
- เจ้าของสามารถยกเลิกได้เฉพาะคำสั่งซื้อที่อยู่ในสถานะ `pending` เท่านั้น
- การเปลี่ยนสถานะที่อนุญาต: `pending` → `cancelled`
- การเปลี่ยนสถานะที่ไม่อนุญาต: `confirmed` และ `cancelled` ไม่สามารถเปลี่ยนเป็น `cancelled` ซ้ำได้

## Acceptance cases
| Case | Input | Expected result | Must not happen |
| :--- | :--- | :--- | :--- |
| 1. สั่งซื้อสำเร็จ (ขอบล่าง) | `actorId=buyer-a`, `productId=pen-01`, `quantity=1` (ราคาใน DB 12,900 สตางค์) | `created`: สร้าง `orders` สถานะ `pending` และ `order_items` เก็บ `unitPriceCents=12900` | ไม่มีราคาหรือ `ownerId` จาก client ถูกนำมาใช้ |
| 2. สั่งซื้อสำเร็จ (ขอบบน) | `actorId=buyer-a`, `productId=pen-01`, `quantity=5` (ราคาใน DB 12,900 สตางค์) | `created`: สร้าง `orders` สถานะ `pending` และ `order_items` ที่ `quantity=5` ยอดรวม 64,500 สตางค์ | ไม่ปฏิเสธจำนวนที่อยู่ในช่วง 1–5 |
| 3. จำนวนน้อยกว่าขอบล่าง | `actorId=buyer-a`, `productId=pen-01`, `quantity=0` | `invalid_input`: ปฏิเสธคำสั่งซื้อ | ไม่บันทึกแถวใหม่ใน `orders` หรือ `order_items` |
| 4. จำนวนเกินขอบบน | `actorId=buyer-a`, `productId=pen-01`, `quantity=6` | `invalid_input`: ปฏิเสธคำสั่งซื้อ | ไม่บันทึกแถวใหม่ใน `orders` หรือ `order_items` |
| 5. จำนวนติดลบหรือทศนิยม | `actorId=buyer-a`, `productId=pen-01`, `quantity=-1` และ `quantity=1.5` | `invalid_input`: ปฏิเสธคำสั่งซื้อทั้งสองกรณี | ไม่บันทึกแถวใหม่ใน `orders` หรือ `order_items` |
| 6. ไม่พบสินค้า | `actorId=buyer-a`, `productId=missing-99`, `quantity=1` | `product_not_found`: ปฏิเสธคำสั่งซื้อ | ไม่เหลือ `orders` ค้างในฐานข้อมูล |
| 7. ราคาสินค้าเปลี่ยนภายหลัง (Snapshot) | หลังสร้างคำสั่งซื้อราคา 12,900 สตางค์แล้ว เปลี่ยนราคา `pen-01` ใน DB เป็น 14,900 สตางค์ | คำสั่งซื้อเดิมยังคงเก็บ `unitPriceCents=12900` | ราคาใน `order_items` ของคำสั่งซื้อเดิมต้องไม่เปลี่ยนเป็น 14,900 |
| 8. Client ส่งราคาปลอมมาเอง | `actorId=buyer-a`, `productId=pen-01`, `quantity=2`, แนบ `priceCents=1` ใน request | `created`: ระบบเมินค่าที่ส่งมา และบันทึก `unitPriceCents=12900` ตาม DB | ไม่บันทึกราคา `1` สตางค์จาก request |
| 9. เจ้าของยกเลิกคำสั่งซื้อ `pending` | `actorId=buyer-a` ยกเลิก `order-001` ของ `buyer-a` (สถานะ `pending`) | `cancelled`: เปลี่ยนสถานะเป็น `cancelled` | ไม่กระทบคำสั่งซื้อของคนอื่นหรือรายการอื่น |
| 10. ผู้ใช้อื่นพยายามยกเลิก | `actorId=buyer-b` ยกเลิก `order-001` ของ `buyer-a` (สถานะ `pending`) | `order_not_found`: ปฏิเสธการยกเลิก | สถานะของ `order-001` ต้องไม่เปลี่ยน (ยังเป็น `pending`) |
| 11. ยกเลิกคำสั่งซื้อที่ `confirmed` หรือ `cancelled` | `actorId=buyer-a` ยกเลิกคำสั่งซื้อของตนเองที่มีสถานะ `confirmed` หรือ `cancelled` | `invalid_transition`: ปฏิเสธการยกเลิกซ้ำ | สถานะเดิม (`confirmed` / `cancelled`) ต้องไม่เปลี่ยน |
| 12. บันทึก `order_items` ไม่สำเร็จ (Rollback) | จำลองข้อผิดพลาดตอน insert ลง `order_items` หลังจากสร้าง `orders` แล้ว | transaction ล้มเหลวและทำ rollback | ต้องไม่มีแถว `orders` ใหม่ค้างอยู่ในฐานข้อมูล |
```[cite: 1]

พอวางเสร็จแล้วอย่าลืมรัน `git diff` กับแคปรูป checklist เป็น `act-1_[aka]_[no].webp` ด้วยนะครับ พร้อมไป **Act 2** เมื่อไหร่บอกได้เลย![cite: 1]