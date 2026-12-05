# Act 3 — บันทึกผลทดสอบ authentication และ authorization
ชื่อเล่น: ฟา  เลขที่: [36]
| กรณีตรวจ | ผลที่คาด | ผลที่ตรวจจริง | สถานะ (ผ่าน/ไม่ผ่าน/ยังไม่ได้ตรวจ) |
| --- | --- | --- | --- |
| ไม่มี cookie: resources | 401 และ UNAUTHENTICATED | 401 {"error":{"code":"UNAUTHENTICATED"}} | ผ่าน |
| unknown session: resources | 401 และ UNAUTHENTICATED | 401 {"error":{"code":"UNAUTHENTICATED"}} | ผ่าน |
| buyer: resources | 200 และรายการสินค้าตาม contract | 200 {"data":[{"id":"res-201","code":"ADP-USB-C-01","name":"USB-C Adapter"},{"id":"res-202","code":"KBD-WL-02","name":"Wireless Keyboard"}]} | ผ่าน |
| buyer: admin audit | 403 และ FORBIDDEN; ไม่มีข้อมูล audit | 403 {"error":{"code":"FORBIDDEN"}} | ผ่าน |
| admin: admin audit | 200 และ data.allowed เป็น true | 200 {"data":{"allowed":true}} | ผ่าน |
| bun test | 4 tests ผ่าน | 4 pass, 0 fail (test/auth.test.ts) | ผ่าน |
| bun run check | คำสั่งสำเร็จ | eslint, tsc, bun test ผ่านหมด (23 pass, 0 fail) | ผ่าน |
| curl ไม่มี cookie: resources | 401 และ UNAUTHENTICATED | 401 {"error":{"code":"UNAUTHENTICATED"}} | ผ่าน |
| curl buyer: resources | 200 และรายการสินค้าตาม contract | 200 {"data":[{"id":"res-201","code":"ADP-USB-C-01","name":"USB-C Adapter"},{"id":"res-202","code":"KBD-WL-02","name":"Wireless Keyboard"}]} | ผ่าน |
| curl buyer: admin audit | 403 และ FORBIDDEN; ไม่มีข้อมูล audit | 403 {"error":{"code":"FORBIDDEN"}} | ผ่าน |
| curl admin: admin audit | 200 และ data.allowed เป็น true | 200 {"data":{"allowed":true}} | ผ่าน |

บันทึก output จริงของ test/check และ status/body จาก curl:
- bun test test/auth.test.ts: 4 pass, 0 fail (11 expect() calls)
- bun run check (eslint . && tsc --noEmit && bun test): 23 pass, 0 fail across 5 files
- curl -i http://localhost:3000/api/v1/week7/demo/resources
  HTTP/1.1 401 Unauthorized | {"error":{"code":"UNAUTHENTICATED"}}
- curl -i -H 'Cookie: demo_session=week7-test-buyer' http://localhost:3000/api/v1/week7/demo/resources
  HTTP/1.1 200 OK | {"data":[{"id":"res-201","code":"ADP-USB-C-01","name":"USB-C Adapter"},{"id":"res-202","code":"KBD-WL-02","name":"Wireless Keyboard"}]}
- curl -i -H 'Cookie: demo_session=week7-test-buyer' http://localhost:3000/api/v1/week7/demo/admin/audit
  HTTP/1.1 403 Forbidden | {"error":{"code":"FORBIDDEN"}}
- curl -i -H 'Cookie: demo_session=week7-test-admin' http://localhost:3000/api/v1/week7/demo/admin/audit
  HTTP/1.1 200 OK | {"data":{"allowed":true}}

คำอธิบายรายบุคคล:
เทสต์ที่เรียก `authDemoRoutes.handle(...)` เป็นการจำลองส่ง Request เข้าไปให้โค้ดจัดการในโปรแกรมโดยตรง ทำให้รู้แค่ว่าโค้ดเช็กสิทธิ์ผ่าน แต่ยังไม่ยืนยันว่าเซิร์ฟเวอร์เปิด port เครือข่ายจริงอยู่ไหม เลยต้องรันเซิร์ฟเวอร์จริงแล้วใช้ `curl` ยิงเข้ามาที่ port 3000 อีกรอบเพื่อเช็กว่าใช้งานผ่าน HTTP ได้จริง