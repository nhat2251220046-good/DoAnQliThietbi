# Hệ thống Quản lý Thiết bị, Vật tư Trường học - Backend RESTful API

Backend RESTful API chuẩn Enterprise được thiết kế theo kiến trúc phân tầng **3-Tier Clean Layered Architecture** (`Routes -> Middlewares -> Controllers -> Services -> Sequelize Models -> MySQL Database`).

---

## 1. Công nghệ sử dụng (Tech Stack)
- **Runtime**: Node.js (ES Modules `import/export`)
- **Framework**: Express.js
- **Database & ORM**: MySQL 5.7/8.0 + `mysql2` + `sequelize` (v6)
- **Bảo mật & Tiện ích**: `jsonwebtoken` (JWT Auth + RBAC), `bcryptjs`, `joi` (Validation), `helmet`, `cors`, `morgan`, `dotenv`.

---

## 2. Hướng dẫn Cài đặt & Khởi chạy

### Bước 1: Import Cơ sở dữ liệu
Hệ thống đã chuẩn bị sẵn file SQL hoàn chỉnh (gồm 34 bảng chuẩn hóa 3NF và dữ liệu mẫu tiếng Việt):
- File SQL: `src/database.sql` (hoặc `database.sql` tại thư mục gốc `BE/`).
- Mở **phpMyAdmin** (hoặc MySQL Workbench / CLI), chọn tab **Import** và chọn file `src/database.sql`.

### Bước 2: Cấu hình biến môi trường
Kiểm tra file `.env` tại thư mục `BE/`:
```env
PORT=5000
NODE_ENV=development
API_PREFIX=/api/v1
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=quan_ly_thiet_bi_vat_tu_truong_hoc
DB_USER=root
DB_PASS=
```

### Bước 3: Cài đặt thư viện & Chạy Server
```bash
cd BE
npm install
npm run dev
```

---

## 3. Danh sách Tài khoản Mẫu (Mật khẩu chung: `123456`)

| Vai trò | Username | Email | Họ và tên |
| :--- | :--- | :--- | :--- |
| **Quản trị viên (`ADMIN`)** | `admin` | `admin@thptchuyen.edu.vn` | Nguyễn Quốc Cường |
| **Ban Giám hiệu (`PRINCIPAL`)** | `hieutruong` | `hieutruong@thptchuyen.edu.vn` | TS. Trần Minh Đức |
| **Thủ kho / Thiết bị (`WAREHOUSE_STAFF`)** | `thukho` | `thukho@thptchuyen.edu.vn` | Lê Thị Thanh Hương |
| **Kỹ thuật bảo trì (`WAREHOUSE_STAFF`)** | `nvthietbi` | `nvthietbi@thptchuyen.edu.vn` | Phạm Hoàng Nam |
| **Kế toán (`ACCOUNTANT`)** | `ketoan` | `ketoan@thptchuyen.edu.vn` | Vũ Thị Mai Lan |
| **Trưởng bộ môn Toán-Tin (`DEPARTMENT_HEAD`)** | `truongbomon_toan` | `tbm.toantin@thptchuyen.edu.vn` | ThS. Hoàng Văn Thái |
| **Trưởng bộ môn KHTN (`DEPARTMENT_HEAD`)** | `truongbomon_khtn` | `tbm.khtn@thptchuyen.edu.vn` | ThS. Đặng Thị Bích Ngọc |
| **Giáo viên (`TEACHER`)** | `gv_toantin` | `gv.toantin@thptchuyen.edu.vn` | Bùi Tuấn Anh |

---

## 4. Danh mục Endpoints Chính (`/api/v1`)

1. **Xác thực & Tài khoản cá nhân (`/api/v1/auth`)**:
   - `POST /login`, `POST /logout`, `GET /me`, `PUT /me`, `PUT /change-password`, `POST /forgot-password`, `POST /reset-password`
2. **Quản trị Người dùng, Vai trò, Quyền & Nhật ký (`/api/v1/users`)**:
   - `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/status`, `PATCH /:id/reset-password`
   - `GET /roles/all`, `POST /roles`, `PUT /roles/:id`, `GET /permissions/all`, `PUT /roles/:roleId/permissions`
   - `GET /audit-logs/all`
3. **Quản lý 9 Danh mục Dùng chung (`/api/v1/categories/:resource`)**:
   - `:resource` hỗ trợ: `equipment-categories`, `supply-categories`, `units`, `suppliers`, `departments`, `rooms`, `school-years`, `warehouses`, `storage-locations`
4. **Quản lý Thiết bị (`/api/v1/equipments`)**:
   - `GET /`, `GET /qr-labels`, `GET /lookup/:code`, `GET /:id`, `GET /:id/histories`, `POST /`, `PUT /:id`, `PATCH /:id/deactivate`
5. **Quản lý Vật tư & Tồn kho (`/api/v1/supplies`)**:
   - `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `GET /stocks/all`, `GET /alerts/low-stock`, `GET /lots/all`, `GET /transactions/all`, `POST /transfer-warehouse`, `POST /adjust-stock`
6. **Quản lý Nhập kho (`/api/v1/import-receipts`)**:
   - `GET /`, `GET /:id`, `POST /`, `PATCH /:id/approve`, `POST /:id/confirm-receive`, `PATCH /:id/cancel`
7. **Quản lý Xuất kho & Cấp phát (`/api/v1/allocations`)**:
   - `GET /`, `GET /:id`, `POST /`, `PATCH /:id/approve`, `POST /:id/handover`, `POST /:id/recall`
8. **Quản lý Mượn & Trả Thiết bị (`/api/v1/borrows`)**:
   - `POST /check-availability`, `GET /`, `GET /:id`, `POST /`, `PATCH /:id/approve`, `POST /:id/handover`, `POST /:id/return`, `PATCH /:id/extension`, `PATCH /:id/cancel`
9. **Quản lý Điều chuyển Thiết bị (`/api/v1/transfers`)**:
   - `GET /`, `GET /:id`, `POST /`, `PATCH /:id/approve`, `POST /:id/complete`
10. **Quản lý Sửa chữa & Bảo trì (`/api/v1/repairs`)**:
    - `GET /`, `GET /:id`, `POST /`, `PUT /:id/progress`, `POST /:id/accept`
11. **Quản lý Kiểm kê (`/api/v1/inventory-checks`)**:
    - `GET /`, `GET /:id`, `POST /`, `PUT /:id/record-results`, `PATCH /:id/approve`
12. **Quản lý Thanh lý Tài sản (`/api/v1/disposals`)**:
    - `GET /`, `GET /:id`, `POST /`, `PATCH /:id/approve`
13. **Quản lý Thông báo (`/api/v1/notifications`)**:
    - `GET /`, `PATCH /:id/read`, `PATCH /read-all`, `POST /trigger-alerts`
14. **Báo cáo & Thống kê (`/api/v1/reports`)**:
    - `GET /dashboard`, `GET /inventory-warehouse`, `GET /operations`, `GET /export`

