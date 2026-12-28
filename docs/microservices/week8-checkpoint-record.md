# Week 8 — Checkpoint record
- ผู้เรียน: [ฟา]
- Branch: [week8-web]
- สภาพแวดล้อม: Bun 1.4.2 (744846f84), ESLint, TypeScript (tsc --noEmit), SQLite + Drizzle ORM (migration 0002)
- คำสั่ง: bun test test/orders.test.ts (และตรวจทั้งชุดด้วย bun run check -> eslint . && tsc --noEmit && bun test)
- ผลจริง: test/orders.test.ts ผ่านครบ 7/7 (7 pass, 0 fail, 18 expect() calls, 51.00ms); bun run check ผ่านทั้งชุด (30 pass, 0 fail, 55 expect() calls across 6 files)
- จำนวน tests: 7 (เฉพาะ test/orders.test.ts) / 30 (ทั้งชุด bun run check) | ผ่าน: 7 / 30 | ไม่ผ่าน: 0 / 0

## กรณีที่ตรวจ
| กรณี | ข้อมูลเข้า | ผลที่คาด | ผลจริง | ผ่าน/ไม่ผ่าน |
|---|---|---|---|---|
| จำนวนที่สั่ง (ขอบเขต 1 และ 5) | สร้างคำสั่งซื้อที่ขอบล่าง 1 และขอบบน 5 | ผ่านการตรวจจำนวนและสร้าง order | สร้างคำสั่งซื้อสำเร็จที่ขอบล่าง 1 และขอบบน 5 (9.61ms) | ผ่าน |
| จำนวนที่สั่ง (ไม่ถูกต้อง) | quantity นอกช่วง 0, 6, -1, 1.5 | ถูกปฏิเสธและไม่สร้างคำสั่งซื้อใหม่ | ปฏิเสธ quantity นอกช่วง 0, 6, -1, 1.5 และไม่บันทึก order (2.08ms) | ผ่าน |
| สินค้าไม่พบ | productId ที่ไม่มีในระบบ | ปฏิเสธด้วย product_not_found และไม่เหลือ order | ไม่พบสินค้า คืน product_not_found และไม่เหลือ order (1.51ms) | ผ่าน |
| ราคาเปลี่ยนหลังซื้อ | สร้าง order แล้วเปลี่ยนราคาสินค้าทีหลัง | ราคา snapshot ใน order_items ไม่เปลี่ยน | เปลี่ยนราคาสินค้าทีหลัง ราคา snapshot ใน order_items ไม่เปลี่ยน (3.12ms) | ผ่าน |
| เจ้าของยกเลิก pending ได้ | เจ้าของคำสั่งซื้อยกเลิก order ที่ pending | สถานะเปลี่ยนจาก pending เป็น cancelled | เจ้าของยกเลิก pending ได้ แต่คนอื่นยกเลิกไม่ได้ (3.49ms) | ผ่าน |
| ผู้ใช้อื่นยกเลิกคำสั่งซื้อ | คนอื่นขอยกเลิก order ที่ pending | ปฏิเสธและสถานะไม่เปลี่ยน | เจ้าของยกเลิก pending ได้ แต่คนอื่นยกเลิกไม่ได้ (3.49ms) | ผ่าน |
| สถานะ confirmed หรือ cancelled | ยกเลิกซ้ำหลัง cancelled หรือยกเลิก confirmed | ไม่อนุญาตให้ยกเลิกซ้ำและไม่เปลี่ยนสถานะ | ยกเลิก confirmed หรือ cancelled ซ้ำไม่ได้ (2.20ms) | ผ่าน |
| บันทึกรายการสินค้าไม่สำเร็จ (rollback) | จำลอง insert order_items พลาด | ROLLBACK และไม่เหลือ order ค้าง | insert order_items พลาด ต้อง rollback ไม่เหลือ order ค้าง (1.81ms) | ผ่าน |

## การชี้ Test และ Assertion ที่ตรวจแต่ละผลที่คาด (ใน microservices/test/orders.test.ts)
- จำนวน 1 และ 5: `สร้างคำสั่งซื้อสำเร็จที่ขอบล่าง 1 และขอบบน 5`
- จำนวน 0, -1, 6, 1.5: `ปฏิเสธ quantity นอกช่วง 0, 6, -1, 1.5 และไม่บันทึก order`
- สินค้าไม่พบ: `ไม่พบสินค้า คืน product_not_found และไม่เหลือ order`
- ราคาเปลี่ยนหลังซื้อ: `เปลี่ยนราคาสินค้าทีหลัง ราคา snapshot ใน order_items ไม่เปลี่ยน`
- เจ้าของยกเลิก pending ได้ / ผู้ใช้อื่นยกเลิกไม่ได้: `เจ้าของยกเลิก pending ได้ แต่คนอื่นยกเลิกไม่ได้`
- สถานะ confirmed หรือ cancelled: `ยกเลิก confirmed หรือ cancelled ซ้ำไม่ได้`
- Rollback เมื่อ order_items พลาด: `insert order_items พลาด ต้อง rollback ไม่เหลือ order ค้าง`

## ข้อจำกัด
ผลตรวจครอบคลุม service และฐานข้อมูลด้วยข้อมูลจำลอง ยังไม่ยืนยัน API หรือการเข้าสู่ระบบจริง