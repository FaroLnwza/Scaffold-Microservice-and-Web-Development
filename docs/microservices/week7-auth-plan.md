# Week 7 Authentication Plan
สถานะ: PROPOSED — local teaching fixture only

| Endpoint | Cookie / session | ผู้ใช้ / role | Status ที่คาด | Response body ที่คาด | ข้อมูลที่ห้ามคืน | เหตุผล |
| --- | --- | --- | --- | --- | --- | --- |
| GET /api/v1/week7/demo/resources | ไม่มี cookie | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | รายการสินค้า | ยืนยันตัวตนไม่ได้ |
| GET /api/v1/week7/demo/resources | unknown | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | รายการสินค้า | ไม่พบ session |
| GET /api/v1/week7/demo/resources | week7-test-buyer | buyer-01 / buyer | 200 | {"data":[{"id":"res-201","code":"ADP-USB-C-01","name":"USB-C Adapter"},{"id":"res-202","code":"KBD-WL-02","name":"Wireless Keyboard"}]} | ข้อมูล admin audit | มีสิทธิ์ดูรายการ |
| GET /api/v1/week7/demo/resources | week7-test-admin | admin-01 / admin | 200 | {"data":[{"id":"res-201","code":"ADP-USB-C-01","name":"USB-C Adapter"},{"id":"res-202","code":"KBD-WL-02","name":"Wireless Keyboard"}]} | ข้อมูล admin audit | มีสิทธิ์ดูรายการ |
| GET /api/v1/week7/demo/admin/audit | ไม่มี cookie | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | ข้อมูล admin audit | ยืนยันตัวตนไม่ได้ |
| GET /api/v1/week7/demo/admin/audit | unknown | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | ข้อมูล admin audit | ไม่พบ session |
| GET /api/v1/week7/demo/admin/audit | week7-test-buyer | buyer-01 / buyer | 403 | {"error":{"code":"FORBIDDEN"}} | ข้อมูล admin audit | รู้ตัวตนแล้วแต่ไม่มีสิทธิ์ |
| GET /api/v1/week7/demo/admin/audit | week7-test-admin | admin-01 / admin | 200 | {"data":{"allowed":true}} | ข้อมูลอื่นนอกขอบเขต | มีสิทธิ์ |


## คำอธิบายรายบุคคล

ระบบจะเช็ก 2 อย่างคือ เป็นใคร กับ มีสิทธิ์ไหม
- ถ้ายังไม่ล็อกอิน (ไม่มี cookie หรือ session มั่ว) ระบบจะไล่กลับด้วย `401` (`UNAUTHENTICATED`)
- ถ้าล็อกอินแล้ว หน้าดูสินค้า (`/resources`) ดูได้ทั้ง `buyer` และ `admin` (`200`)
- แต่หน้าหลังบ้าน (`/admin/audit`) เข้าได้แค่ `admin` (`200`) ถ้าเป็น `buyer` กดเข้ามาจะโดนบล็อกด้วย `403` (`FORBIDDEN`) เพราะรู้แล้วว่าเป็นใคร แต่สิทธิ์ไม่ถึง