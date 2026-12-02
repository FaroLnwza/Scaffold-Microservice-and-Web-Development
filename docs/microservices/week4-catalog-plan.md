## วิธีเรียก API
- **Method:** `GET`
- **Path:** `/api/v1/catalog/products`
##  request flow
```mermaid
flowchart TD
    Start([Client ส่งคำขอ<br/>GET /api/v1/catalog/products]) --> CheckParam{มี Query parameter<br/>available หรือไม่?}

    CheckParam -- ไม่มี (ไม่ระบุ Query) --> GetAll[ดึงข้อมูลสินค้าทั้งหมด 3 รายการ]
    GetAll --> Res200All([ส่งกลับ Status 200 OK<br/>pen, notebook, eraser])

    CheckParam -- มีค่าส่งมา --> ValidateValue{ตรวจสอบค่าของ available}

    ValidateValue -- "available = true" --> FilterTrue[กรองเฉพาะสินค้าที่พร้อมขาย 2 รายการ]
    FilterTrue --> Res200True([ส่งกลับ Status 200 OK<br/>notebook, eraser])

    ValidateValue -- "available = false" --> FilterFalse[กรองเฉพาะสินค้าที่ไม่พร้อมขาย 1 รายการ]
    FilterFalse --> Res200False([ส่งกลับ Status 200 OK<br/>pen])

    ValidateValue -- "ค่าว่าง (available=) <br/>หรือค่าอื่น (เช่น yes)" --> Res400([ส่งกลับ Status 400 Bad Request<br/>แจ้ง Error: ค่า available ไม่ถูกต้อง])
```
## รูปแบบ Response (Response Format)

### 1. กรณีสำเร็จ (HTTP Status `200 OK`)
ระบบจะส่งข้อมูลกลับในรูปแบบ **JSON** โดยมีโครงสร้างหลักเป็นออบเจ็กต์ที่บรรจุรายการสินค้า (`items`) ตามเงื่อนไขที่กรอง (หากไม่มีสินค้าที่ตรงเงื่อนไข จะส่งกลับเป็น Array ว่าง `[]`)
```json
{
  "items": [
    {
      "id": "notebook",
      "name": "สมุดบันทึก",
      "priceSatang": 12900,
      "available": true
    },
    {
      "id": "eraser",
      "name": "ยางลบ",
      "priceSatang": 800,
      "available": true
    }
  ]
}
```

### 2. กรณีส่งค่า Query ไม่ถูกต้อง (HTTP Status `400 Bad Request`)
เมื่อผู้เรียกส่งพารามิเตอร์ `available` เป็นค่าว่าง (`?available=`) หรือค่าอื่นที่ไม่ใช่ `true` / `false` (เช่น `?available=yes`) ระบบจะหยุดการทำงานทันทีโดยไม่ดึงข้อมูล และตอบกลับเป็น **JSON** เพื่อแจ้งสาเหตุของข้อผิดพลาด
```json
{
  "error": "INVALID_QUERY_PARAMETER",
  "message": "ค่า available ไม่ถูกต้อง ต้องระบุเป็น true หรือ false เท่านั้น (ห้ามส่งค่าว่าง)"
}
```
## ชุดข้อมูลตัวอย่าง (3 รายการ)

| `id` | `name` | `priceSatang` | `available` |
| :--- | :--- | :---: | :---: |
| `"pen"` | `"ปากกาสีน้ำเงิน"` | `2500` | `false` |
| `"notebook"` | `"สมุดบันทึก"` | `12900` | `true` |
| `"eraser"` | `"ยางลบ"` | `800` | `true` |

### ตารางผลที่คาด (Expected Results — 5 กรณี)
## Query และผลลัพธ์ที่คาด (Status & Response)
- **(ไม่ระบุ Query)** -> Status `200` : แสดงสินค้าทั้งหมด 3 รายการ (pen, notebook, eraser)
- **`?available=true`** -> Status `200` : ได้เฉพาะสินค้าที่พร้อมขาย 2 รายการ (notebook, eraser)
- **`?available=yes`** -> Status `400` : ค่า available ไม่ถูกต้อง ต้องเป็น true หรือ false เท่านั้น
- **`?available=false`** -> Status `200` : ได้เฉพาะสินค้าที่ไม่พร้อมขาย 1 รายการ (pen)
- **`?available= `** -> Status `400` :  Error: ค่า available ไม่ถูกต้อง (ห้ามส่งค่าว่าง)