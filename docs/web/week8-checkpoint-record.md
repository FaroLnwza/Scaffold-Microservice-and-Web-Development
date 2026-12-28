# Week 8 Checkpoint Record

- ชื่อผู้เรียน: ฟา
- Branch: `week8-web` (เตรียม merge เข้า `main`)
- สภาพแวดล้อม: Ubuntu/WSL2 (`~/Scaffold-Microservice-and-Web-Development/web`), Bun, SvelteKit (Runes mode), Playwright E2E, ESLint
- วันที่ตรวจ: 2026-12-28

## คำสั่งและผลที่รันจริง
- คำสั่ง:
  - `bun run check` (ใน `web/`)
  - `bun run test:e2e -- e2e/week8-order-flow.spec.ts` (ใน `web/`)
  - `git status --short` (ใน repo root)
- Output จริง:
  - `eslint .`: `web/src/routes/week8/+page.svelte` ผ่าน 0 error; เหลือ 13 errors (`no-undef`) เฉพาะไฟล์นอกขอบเขตใน `week6/+page.svelte` (2) และ `static/week2/cart.js` (11)
  - Playwright E2E (`e2e/week8-order-flow.spec.ts`): ผ่าน
  - `git status --short`: มี `D skills-lock.json` และไฟล์งานอื่น `docs/microservices/*`, `"docs/web/week3-layout-plan.md "` ที่แยกออกจากการ commit ของ `week8-web`

## ผลการทดสอบ
| กรณี | ผลที่คาด | ผลที่ตรวจจริง | สถานะ |
| --- | --- | --- | --- |
| Client validation (`0`) | บล็อกฝั่งหน้าเว็บและไม่ส่งคำสั่งซื้อผิด | บล็อกฝั่งหน้าเว็บและแจ้งเตือนตามคาด | ผ่าน |
| สร้างคำสั่งซื้อจำลอง (`201`) | สมุด × 2 = 258 บาท และแสดงใบเสร็จ | ได้รับ `201` และแสดงยอดรวม 258 บาท | ผ่าน |
| Validation error (`422`) | ปฏิเสธ payload ไม่ถูกต้องเมื่อยิงตรงจาก Console | ได้รับ `422` ตามคาด | ผ่าน |
| E2E flow (`e2e/week8-order-flow.spec.ts`) | ผ่านทุก assertion | ผ่าน | ผ่าน |

## ตรวจความเข้าใจรายบุคคล
- กรณีสำเร็จ พร้อมชี้ code/test: `web/src/routes/week8/+page.svelte` (parseClientQuantity + handleSubmit ส่ง `POST /api/week8/orders` และเรนเดอร์ `order-receipt`), `web/src/routes/api/week8/orders/+server.ts`, `web/src/lib/week8/mockCatalog.ts`, และ `web/e2e/week8-order-flow.spec.ts`
- กรณีผิดพลาด พร้อมชี้ code/test: เคสจำนวน `0` และ payload ผิดรูปแบบใน `handleSubmit` / `parseClientQuantity` และฝั่ง API route (`422`) รวมถึง network/HTTP error states ใน `+page.svelte`
- Feedback และสิ่งที่ต้องตรวจซ้ำ: ยืนยัน `git diff --cached --check` หลัง `git add` เฉพาะไฟล์ Week 8 Web, commit บน `week8-web`, merge เข้า `main`, แล้วรัน `bun run test:e2e -- e2e/week8-order-flow.spec.ts` ซ้ำหลัง merge

## ข้อจำกัด
- Pre-existing ESLint `no-undef` (13 errors): `web/src/routes/week6/+page.svelte` (`Response`, `fetch`) และ `web/static/week2/cart.js` (`document`, `HTMLElement`, `Element`, `HTMLButtonElement`, `HTMLInputElement`)
- ไฟล์นอกขอบเขตใน working tree (`skills-lock.json`, `docs/microservices/week8-checkpoint-record.md`, `docs/microservices/week8-order-rules.md`, `"docs/web/week3-layout-plan.md "`) ไม่รวมอยู่ใน commit นี้