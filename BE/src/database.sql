-- =========================================================================================
-- HỆ THỐNG QUẢN LÝ THIẾT BỊ, VẬT TƯ TRƯỜNG HỌC (ENTERPRISE EDITION)
-- Tương thích 100% MySQL 5.7 / 8.0 & MariaDB (Import trực tiếp qua phpMyAdmin)
-- Mật khẩu mặc định của tất cả tài khoản mẫu: 123456
-- Hash bcrypt (123456): $2a$10$Y3/2GaxKW./q2UuzmkVY.eS9Uk5tKfraR3iaWT0MzgObxGwvadeXm
-- =========================================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+07:00";

CREATE DATABASE IF NOT EXISTS `quan_ly_thiet_bi_vat_tu_truong_hoc`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `quan_ly_thiet_bi_vat_tu_truong_hoc`;

-- =========================================================================================
-- 1. BẢNG VAI TRÒ (roles)
-- =========================================================================================
DROP TABLE IF EXISTS `roles`;
CREATE TABLE `roles` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(100) NOT NULL,
  `description` VARCHAR(255) NULL,
  `is_system` TINYINT(1) DEFAULT 0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `roles` (`id`, `code`, `name`, `description`, `is_system`) VALUES
(1, 'ADMIN', 'Quản trị viên hệ thống', 'Toàn quyền quản lý tài khoản, vai trò, danh mục, cấu hình và nghiệp vụ toàn trường', 1),
(2, 'PRINCIPAL', 'Ban Giám hiệu / Người duyệt', 'Phê duyệt đề nghị nhập kho, cấp phát, điều chuyển, kiểm kê, thanh lý và xem báo cáo tổng hợp', 1),
(3, 'WAREHOUSE_STAFF', 'Nhân viên Thiết bị / Thủ kho', 'Quản lý hồ sơ thiết bị, vật tư, kho, lập phiếu nhập/xuất, bàn giao, mượn trả, sửa chữa, kiểm kê', 1),
(4, 'ACCOUNTANT', 'Kế toán', 'Theo dõi chứng từ hóa đơn, nguyên giá, khấu hao, chi phí sửa chữa và giá trị tài sản thanh lý', 1),
(5, 'DEPARTMENT_HEAD', 'Trưởng bộ môn / Trưởng phòng', 'Xác nhận nhu cầu cấp phát của tổ bộ môn, tiếp nhận thiết bị và phối hợp kiểm kê định kỳ', 1),
(6, 'TEACHER', 'Giáo viên / Nhân viên', 'Đăng ký mượn thiết bị giảng dạy, gửi đề nghị cấp phát vật tư, báo hỏng thiết bị', 1);

-- =========================================================================================
-- 2. BẢNG QUYỀN CHỨC NĂNG (permissions)
-- =========================================================================================
DROP TABLE IF EXISTS `permissions`;
CREATE TABLE `permissions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(100) NOT NULL UNIQUE,
  `name` VARCHAR(150) NOT NULL,
  `module` VARCHAR(50) NOT NULL,
  `description` VARCHAR(255) NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_permissions_module` (`module`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `permissions` (`id`, `code`, `name`, `module`, `description`) VALUES
(1, 'USER_VIEW', 'Xem danh sách tài khoản & nhân sự', 'USER', 'Xem danh sách và chi tiết tài khoản người dùng'),
(2, 'USER_MANAGE', 'Quản lý tài khoản & phân quyền', 'USER', 'Thêm, sửa, khóa/mở khóa tài khoản và gán quyền vai trò'),
(3, 'CATEGORY_VIEW', 'Xem danh mục hệ thống', 'CATEGORY', 'Tra cứu danh mục loại thiết bị, vật tư, phòng học, kho, nhà cung cấp'),
(4, 'CATEGORY_MANAGE', 'Quản lý danh mục hệ thống', 'CATEGORY', 'Thêm, sửa, ngừng sử dụng các danh mục dùng chung'),
(5, 'EQUIPMENT_VIEW', 'Xem hồ sơ thiết bị', 'EQUIPMENT', 'Xem danh sách, chi tiết, lịch sử và mã QR thiết bị'),
(6, 'EQUIPMENT_MANAGE', 'Quản lý hồ sơ thiết bị', 'EQUIPMENT', 'Khai báo mới, cập nhật, in tem QR và ngừng theo dõi thiết bị'),
(7, 'SUPPLY_VIEW', 'Xem vật tư & tồn kho', 'SUPPLY', 'Tra cứu vật tư tiêu hao, lô hàng và tồn kho'),
(8, 'SUPPLY_MANAGE', 'Quản lý vật tư, chuyển kho & điều chỉnh tồn', 'SUPPLY', 'Cập nhật vật tư, chuyển kho và lập biên bản điều chỉnh tồn kho'),
(9, 'IMPORT_CREATE', 'Lập phiếu nhập kho & nhận hàng', 'IMPORT', 'Tạo phiếu nhập kho và xác nhận nhận hàng thực tế'),
(10, 'IMPORT_APPROVE', 'Phê duyệt phiếu nhập kho', 'IMPORT', 'Duyệt hoặc từ chối phiếu nhập kho'),
(11, 'ALLOCATION_CREATE', 'Tạo đề nghị cấp phát', 'ALLOCATION', 'Gửi đề nghị cấp phát thiết bị và vật tư'),
(12, 'ALLOCATION_APPROVE', 'Duyệt đề nghị cấp phát', 'ALLOCATION', 'Phê duyệt hoặc từ chối đề nghị cấp phát'),
(13, 'ALLOCATION_HANDOVER', 'Xuất kho & bàn giao cấp phát', 'ALLOCATION', 'Xác nhận bàn giao cấp phát và thu hồi thiết bị'),
(14, 'BORROW_REQUEST', 'Đăng ký mượn thiết bị', 'BORROW', 'Giáo viên tạo yêu cầu mượn thiết bị giảng dạy'),
(15, 'BORROW_MANAGE', 'Duyệt, giao và nhận trả thiết bị mượn', 'BORROW', 'Quản lý duyệt mượn, bàn giao và nhận trả thiết bị'),
(16, 'TRANSFER_MANAGE', 'Lập và thực hiện điều chuyển thiết bị', 'TRANSFER', 'Tạo phiếu điều chuyển và xác nhận bàn giao điều chuyển'),
(17, 'TRANSFER_APPROVE', 'Phê duyệt điều chuyển thiết bị', 'TRANSFER', 'Phê duyệt điều chuyển thiết bị giữa các phòng/bộ môn'),
(18, 'REPAIR_REPORT', 'Báo hỏng thiết bị', 'REPAIR', 'Gửi yêu cầu báo hỏng thiết bị'),
(19, 'REPAIR_MANAGE', 'Tiếp nhận, xử lý và nghiệm thu sửa chữa', 'REPAIR', 'Quản lý tiến độ sửa chữa, chi phí và lịch bảo trì'),
(20, 'INVENTORY_CHECK_MANAGE', 'Tạo đợt kiểm kê và ghi nhận thực tế', 'INVENTORY_CHECK', 'Tổ chức kiểm kê, quét QR và lập biên bản chênh lệch'),
(21, 'INVENTORY_CHECK_APPROVE', 'Phê duyệt kết quả kiểm kê', 'INVENTORY_CHECK', 'Duyệt biên bản kiểm kê và đồng bộ số liệu sau kiểm kê'),
(22, 'DISPOSAL_MANAGE', 'Lập hồ sơ đề xuất thanh lý', 'DISPOSAL', 'Lập danh sách đề xuất thanh lý tài sản hư hỏng'),
(23, 'DISPOSAL_APPROVE', 'Phê duyệt thanh lý tài sản', 'DISPOSAL', 'Duyệt biên bản thanh lý và ghi nhận giá trị thu hồi'),
(24, 'REPORT_VIEW', 'Xem và xuất báo cáo thống kê', 'REPORT', 'Xem báo cáo tổng hợp và xuất dữ liệu Excel/PDF');

-- =========================================================================================
-- 3. BẢNG PHÂN QUYỀN VAI TRÒ (role_permissions)
-- =========================================================================================
DROP TABLE IF EXISTS `role_permissions`;
CREATE TABLE `role_permissions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `role_id` INT NOT NULL,
  `permission_id` INT NOT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_role_permission` (`role_id`, `permission_id`),
  CONSTRAINT `fk_rp_role` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rp_permission` FOREIGN KEY (`permission_id`) REFERENCES `permissions`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES
(1, 1),(1, 2),(1, 3),(1, 4),(1, 5),(1, 6),(1, 7),(1, 8),(1, 9),(1, 10),(1, 11),(1, 12),
(1, 13),(1, 14),(1, 15),(1, 16),(1, 17),(1, 18),(1, 19),(1, 20),(1, 21),(1, 22),(1, 23),(1, 24),
(2, 1),(2, 3),(2, 5),(2, 7),(2, 10),(2, 12),(2, 17),(2, 19),(2, 21),(2, 23),(2, 24),
(3, 3),(3, 4),(3, 5),(3, 6),(3, 7),(3, 8),(3, 9),(3, 11),(3, 13),(3, 15),(3, 16),(3, 18),(3, 19),(3, 20),(3, 22),(3, 24),
(4, 3),(4, 5),(4, 7),(4, 24),
(5, 3),(5, 5),(5, 7),(5, 11),(5, 12),(5, 14),(5, 16),(5, 18),(5, 20),(5, 24),
(6, 3),(6, 5),(6, 7),(6, 11),(6, 14),(6, 18);

-- =========================================================================================
-- 4. BẢNG PHÒNG BAN / BỘ MÔN (departments - DM05)
-- =========================================================================================
DROP TABLE IF EXISTS `departments`;
CREATE TABLE `departments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(150) NOT NULL,
  `type` ENUM('BOARD', 'ADMIN_OFFICE', 'SUBJECT_GROUP', 'OTHER') DEFAULT 'SUBJECT_GROUP',
  `phone` VARCHAR(20) NULL,
  `email` VARCHAR(100) NULL,
  `location` VARCHAR(200) NULL,
  `description` TEXT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `departments` (`id`, `code`, `name`, `type`, `phone`, `email`, `location`, `description`, `is_active`) VALUES
(1, 'PB-BGH', 'Ban Giám hiệu', 'BOARD', '02438221001', 'bgh@thptchuyen.edu.vn', 'Tầng 2 - Nhà A', 'Ban Giám hiệu điều hành chung toàn trường', 1),
(2, 'PB-HCQT', 'Phòng Hành chính - Quản trị & Thiết bị', 'ADMIN_OFFICE', '02438221002', 'thietbi@thptchuyen.edu.vn', 'Tầng 1 - Nhà A', 'Quản lý kho, thiết bị dạy học, vật tư và cơ sở vật chất', 1),
(3, 'PB-TCKT', 'Phòng Tài chính - Kế toán', 'ADMIN_OFFICE', '02438221003', 'ketoan@thptchuyen.edu.vn', 'Tầng 1 - Nhà A', 'Quản lý tài chính, chứng từ mua sắm, nguyên giá và khấu hao', 1),
(4, 'BM-TOANTIN', 'Tổ Toán - Tin học', 'SUBJECT_GROUP', '02438221004', 'toantin@thptchuyen.edu.vn', 'Tầng 3 - Nhà B', 'Tổ chuyên môn Toán và Tin học, quản lý phòng máy tính', 1),
(5, 'BM-LYHOASINH', 'Tổ Vật lý - Hóa học - Sinh học', 'SUBJECT_GROUP', '02438221005', 'khtn@thptchuyen.edu.vn', 'Tầng 2 - Nhà C', 'Tổ Khoa học Tự nhiên, phụ trách các phòng thí nghiệm Lý - Hóa - Sinh', 1),
(6, 'BM-VANANH', 'Tổ Ngữ văn - Ngoại ngữ', 'SUBJECT_GROUP', '02438221006', 'ngoaingu@thptchuyen.edu.vn', 'Tầng 2 - Nhà B', 'Tổ Ngữ văn và Tiếng Anh, phụ trách phòng Lab nghe nhìn', 1),
(7, 'BM-SUDIA', 'Tổ Lịch sử - Địa lý - GDCD', 'SUBJECT_GROUP', '02438221007', 'khxh@thptchuyen.edu.vn', 'Tầng 4 - Nhà B', 'Tổ Khoa học Xã hội, sử dụng bản đồ, tranh ảnh và mô hình địa lý', 1),
(8, 'PB-YTE', 'Phòng Y tế & Thư viện Học đường', 'OTHER', '02438221008', 'ytethuvien@thptchuyen.edu.vn', 'Tầng 1 - Nhà C', 'Chăm sóc sức khỏe ban đầu cho học sinh và quản lý thư viện', 1);

-- =========================================================================================
-- 5. BẢNG NGƯỜI DÙNG / NHÂN SỰ (users - TK01-TK08, DM07)
-- =========================================================================================
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `employee_code` VARCHAR(50) NOT NULL UNIQUE,
  `username` VARCHAR(60) NOT NULL UNIQUE,
  `email` VARCHAR(120) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `phone` VARCHAR(20) NULL,
  `position` VARCHAR(100) NULL,
  `role_id` INT NOT NULL,
  `department_id` INT NULL,
  `status` ENUM('ACTIVE', 'LOCKED', 'INACTIVE') DEFAULT 'ACTIVE',
  `avatar_url` VARCHAR(255) NULL,
  `reset_password_token` VARCHAR(255) NULL,
  `reset_password_expires` DATETIME NULL,
  `last_login_at` DATETIME NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_users_role` (`role_id`),
  INDEX `idx_users_department` (`department_id`),
  INDEX `idx_users_status` (`status`),
  CONSTRAINT `fk_users_role` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_users_department` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `users` (`id`, `employee_code`, `username`, `email`, `password_hash`, `full_name`, `phone`, `position`, `role_id`, `department_id`, `status`) VALUES
(1, 'NV-001', 'admin', 'admin@thptchuyen.edu.vn', '$2a$10$Y3/2GaxKW./q2UuzmkVY.eS9Uk5tKfraR3iaWT0MzgObxGwvadeXm', 'Nguyễn Quốc Cường', '0901234561', 'Quản trị viên CNTT', 1, 2, 'ACTIVE'),
(2, 'NV-002', 'hieutruong', 'hieutruong@thptchuyen.edu.vn', '$2a$10$Y3/2GaxKW./q2UuzmkVY.eS9Uk5tKfraR3iaWT0MzgObxGwvadeXm', 'TS. Trần Minh Đức', '0901234562', 'Hiệu trưởng', 2, 1, 'ACTIVE'),
(3, 'NV-003', 'thukho', 'thukho@thptchuyen.edu.vn', '$2a$10$Y3/2GaxKW./q2UuzmkVY.eS9Uk5tKfraR3iaWT0MzgObxGwvadeXm', 'Lê Thị Thanh Hương', '0901234563', 'Cán bộ Thiết bị - Thủ kho chính', 3, 2, 'ACTIVE'),
(4, 'NV-004', 'nvthietbi', 'nvthietbi@thptchuyen.edu.vn', '$2a$10$Y3/2GaxKW./q2UuzmkVY.eS9Uk5tKfraR3iaWT0MzgObxGwvadeXm', 'Phạm Hoàng Nam', '0901234564', 'Chuyên viên Kỹ thuật & Bảo trì', 3, 2, 'ACTIVE'),
(5, 'NV-005', 'ketoan', 'ketoan@thptchuyen.edu.vn', '$2a$10$Y3/2GaxKW./q2UuzmkVY.eS9Uk5tKfraR3iaWT0MzgObxGwvadeXm', 'Vũ Thị Mai Lan', '0901234565', 'Kế toán trưởng', 4, 3, 'ACTIVE'),
(6, 'NV-006', 'truongbomon_toan', 'tbm.toantin@thptchuyen.edu.vn', '$2a$10$Y3/2GaxKW./q2UuzmkVY.eS9Uk5tKfraR3iaWT0MzgObxGwvadeXm', 'ThS. Hoàng Văn Thái', '0901234566', 'Tổ trưởng Tổ Toán - Tin', 5, 4, 'ACTIVE'),
(7, 'NV-007', 'truongbomon_khtn', 'tbm.khtn@thptchuyen.edu.vn', '$2a$10$Y3/2GaxKW./q2UuzmkVY.eS9Uk5tKfraR3iaWT0MzgObxGwvadeXm', 'ThS. Đặng Thị Bích Ngọc', '0901234567', 'Tổ trưởng Tổ Lý - Hóa - Sinh', 5, 5, 'ACTIVE'),
(8, 'NV-008', 'gv_toantin', 'gv.toantin@thptchuyen.edu.vn', '$2a$10$Y3/2GaxKW./q2UuzmkVY.eS9Uk5tKfraR3iaWT0MzgObxGwvadeXm', 'Bùi Tuấn Anh', '0901234568', 'Giáo viên Tin học', 6, 4, 'ACTIVE'),
(9, 'NV-009', 'gv_hoahoc', 'gv.hoahoc@thptchuyen.edu.vn', '$2a$10$Y3/2GaxKW./q2UuzmkVY.eS9Uk5tKfraR3iaWT0MzgObxGwvadeXm', 'Ngô Thị Thu Hà', '0901234569', 'Giáo viên Hóa học', 6, 5, 'ACTIVE'),
(10, 'NV-010', 'gv_tienganh', 'gv.tienganh@thptchuyen.edu.vn', '$2a$10$Y3/2GaxKW./q2UuzmkVY.eS9Uk5tKfraR3iaWT0MzgObxGwvadeXm', 'Đỗ Minh Trang', '0901234570', 'Giáo viên Tiếng Anh', 6, 6, 'ACTIVE');

-- =========================================================================================
-- 6. BẢNG NHẬT KÝ HOẠT ĐỘNG (audit_logs - TK09)
-- =========================================================================================
DROP TABLE IF EXISTS `audit_logs`;
CREATE TABLE `audit_logs` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NULL,
  `action` VARCHAR(100) NOT NULL,
  `module` VARCHAR(60) NOT NULL,
  `entity_type` VARCHAR(60) NULL,
  `entity_id` INT NULL,
  `description` TEXT NULL,
  `old_values` JSON NULL,
  `new_values` JSON NULL,
  `ip_address` VARCHAR(50) NULL,
  `user_agent` VARCHAR(255) NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_audit_user` (`user_id`),
  INDEX `idx_audit_module` (`module`),
  CONSTRAINT `fk_audit_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `audit_logs` (`id`, `user_id`, `action`, `module`, `entity_type`, `entity_id`, `description`, `ip_address`) VALUES
(1, 1, 'LOGIN', 'AUTH', 'User', 1, 'Quản trị viên Nguyễn Quốc Cường đăng nhập hệ thống', '127.0.0.1'),
(2, 3, 'CREATE_IMPORT_RECEIPT', 'IMPORT', 'ImportReceipt', 1, 'Lập phiếu nhập kho đầu năm học PNK-20260901-1001', '127.0.0.1'),
(3, 2, 'APPROVE_IMPORT_RECEIPT', 'IMPORT', 'ImportReceipt', 1, 'Hiệu trưởng TS. Trần Minh Đức phê duyệt phiếu nhập kho PNK-20260901-1001', '127.0.0.1'),
(4, 3, 'CONFIRM_IMPORT_RECEIPT', 'IMPORT', 'ImportReceipt', 1, 'Thủ kho Lê Thị Thanh Hương xác nhận nhận hàng và ghi tăng tồn kho', '127.0.0.1'),
(5, 3, 'HANDOVER_ALLOCATION', 'ALLOCATION', 'AllocationRequest', 1, 'Xuất kho và bàn giao cấp phát theo phiếu CP-20260905-2001', '127.0.0.1'),
(6, 4, 'ACCEPT_REPAIR', 'REPAIR', 'RepairRequest', 1, 'Nghiệm thu hoàn thành sửa chữa máy chiếu Epson tại phòng B201', '127.0.0.1');

-- =========================================================================================
-- 7. BẢNG NĂM HỌC (school_years - DM08)
-- =========================================================================================
DROP TABLE IF EXISTS `school_years`;
CREATE TABLE `school_years` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(30) NOT NULL UNIQUE,
  `name` VARCHAR(100) NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `is_current` TINYINT(1) DEFAULT 0,
  `status` ENUM('UPCOMING', 'ACTIVE', 'CLOSED') DEFAULT 'ACTIVE',
  `description` VARCHAR(255) NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `school_years` (`id`, `code`, `name`, `start_date`, `end_date`, `is_current`, `status`, `description`) VALUES
(1, 'NH2023-2024', 'Năm học 2023 - 2024', '2023-09-05', '2024-05-31', 0, 'CLOSED', 'Năm học đã kết thúc và hoàn tất quyết toán tài sản'),
(2, 'NH2024-2025', 'Năm học 2024 - 2025', '2024-09-05', '2025-05-31', 0, 'CLOSED', 'Năm học đã kết thúc'),
(3, 'NH2025-2026', 'Năm học 2025 - 2026', '2025-09-05', '2026-05-31', 0, 'CLOSED', 'Năm học đã kết thúc'),
(4, 'NH2026-2027', 'Năm học 2026 - 2027', '2026-09-05', '2027-05-31', 1, 'ACTIVE', 'Năm học hiện hành đang triển khai'),
(5, 'NH2027-2028', 'Năm học 2027 - 2028', '2027-09-05', '2028-05-31', 0, 'UPCOMING', 'Kế hoạch năm học tiếp theo');

-- =========================================================================================
-- 8. BẢNG ĐƠN VỊ TÍNH (units - DM03)
-- =========================================================================================
DROP TABLE IF EXISTS `units`;
CREATE TABLE `units` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(30) NOT NULL UNIQUE,
  `name` VARCHAR(60) NOT NULL,
  `description` VARCHAR(255) NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `units` (`id`, `code`, `name`, `description`, `is_active`) VALUES
(1, 'CAI', 'Cái', 'Đơn vị tính theo từng cái', 1),
(2, 'BO', 'Bộ', 'Đơn vị tính theo bộ đồng bộ (VD: Bộ máy tính, Bộ bàn ghế)', 1),
(3, 'CHIEC', 'Chiếc', 'Đơn vị tính theo chiếc', 1),
(4, 'HOP', 'Hộp', 'Đơn vị đóng gói dạng hộp (VD: Hộp phấn, Hộp bút lông)', 1),
(5, 'RAM', 'Ram', 'Đơn vị giấy in (500 tờ/ram)', 1),
(6, 'CHAI', 'Chai / Lọ', 'Đơn vị hóa chất hoặc dung dịch vệ sinh', 1),
(7, 'THUNG', 'Thùng', 'Đơn vị đóng gói theo thùng carton', 1),
(8, 'KG', 'Kilogram (Kg)', 'Đơn vị khối lượng', 1),
(9, 'LIT', 'Lít', 'Đơn vị thể tích chất lỏng', 1);

-- =========================================================================================
-- 9. BẢNG NHÀ CUNG CẤP (suppliers - DM04)
-- =========================================================================================
DROP TABLE IF EXISTS `suppliers`;
CREATE TABLE `suppliers` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(200) NOT NULL,
  `tax_code` VARCHAR(50) NULL,
  `contact_person` VARCHAR(100) NULL,
  `phone` VARCHAR(25) NULL,
  `email` VARCHAR(120) NULL,
  `address` VARCHAR(255) NULL,
  `bank_account` VARCHAR(100) NULL,
  `bank_name` VARCHAR(120) NULL,
  `notes` TEXT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `suppliers` (`id`, `code`, `name`, `tax_code`, `contact_person`, `phone`, `email`, `address`, `bank_account`, `bank_name`) VALUES
(1, 'NCC-HANOICOMPUTER', 'Công ty Cổ phần Máy tính Hà Nội (HACOM)', '0101161194', 'Trần Trọng Nghĩa', '02436280886', 'b2b@hacom.vn', 'Số 131 Lê Thanh Nghị, Hai Bà Trưng, Hà Nội', '19032889911011', 'Techcombank Chi nhánh Hà Nội'),
(2, 'NCC-GDVN', 'Công ty CP Thiết bị Giáo dục và Học liệu Việt Nam', '0102345881', 'Nguyễn Thị Hồng', '02438512299', 'kinhdoanh@tbglvietnam.vn', 'Số 45 Giảng Võ, Đống Đa, Hà Nội', '112000089123', 'VietinBank Chi nhánh Đống Đa'),
(3, 'NCC-THIENLONG', 'Công ty Cổ phần Tập đoàn Thiên Long - CN Miền Bắc', '0301464830', 'Lê Văn Long', '02437665544', 'mienbac@thienlonggroup.com', 'KCN Quang Minh, Mê Linh, Hà Nội', '0011002345678', 'Vietcombank Sở Giao dịch'),
(4, 'NCC-HOACHATLAB', 'Công ty TNHH Hóa chất và Thiết bị Khoa học LabViet', '0105567123', 'Phạm Quốc Khánh', '02435567890', 'sales@labviet.com.vn', 'Số 88 Nguyễn Xiển, Thanh Xuân, Hà Nội', '2151000998877', 'BIDV Chi nhánh Thanh Xuân'),
(5, 'NCC-XUANHOA', 'Công ty Cổ phần Nội thất Xuân Hòa Việt Nam', '2500163859', 'Đinh Văn Tùng', '02113863042', 'duan@xuanhoa.vn', 'Phường Xuân Hòa, TP. Phúc Yên, Vĩnh Phúc', '1201000456123', 'Agribank Chi nhánh Vĩnh Phúc'),
(6, 'NCC-YTETRUONGHOC', 'Công ty CP Dược phẩm & Thiết bị Y tế An Khang', '0106789321', 'Vũ Minh Tâm', '02439912345', 'ankhangmed@gmail.com', 'Số 12 Phương Mai, Đống Đa, Hà Nội', '1913344556677', 'MB Bank Chi nhánh Hoàn Kiếm');

-- =========================================================================================
-- 10. BẢNG PHÒNG HỌC / PHÒNG CHỨC NĂNG (rooms - DM06)
-- =========================================================================================
DROP TABLE IF EXISTS `rooms`;
CREATE TABLE `rooms` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(150) NOT NULL,
  `building` VARCHAR(50) NULL,
  `floor` INT DEFAULT 1,
  `room_type` ENUM('CLASSROOM', 'LAB', 'COMPUTER_ROOM', 'OFFICE', 'LIBRARY', 'HALL', 'OTHER') DEFAULT 'CLASSROOM',
  `capacity` INT DEFAULT 40,
  `department_id` INT NULL,
  `manager_id` INT NULL,
  `status` ENUM('ACTIVE', 'MAINTENANCE', 'CLOSED') DEFAULT 'ACTIVE',
  `description` VARCHAR(255) NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_rooms_department` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_rooms_manager` FOREIGN KEY (`manager_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `rooms` (`id`, `code`, `name`, `building`, `floor`, `room_type`, `capacity`, `department_id`, `manager_id`, `status`, `description`) VALUES
(1, 'P-A101', 'Phòng Hội đồng Sư phạm', 'Tòa A', 1, 'HALL', 100, 1, 2, 'ACTIVE', 'Phòng họp hội đồng và hội thảo chuyên đề'),
(2, 'P-B201', 'Phòng học lớp 10A1', 'Tòa B', 2, 'CLASSROOM', 45, 4, 8, 'ACTIVE', 'Phòng học tiêu chuẩn trang bị máy chiếu và âm thanh'),
(3, 'P-B202', 'Phòng học lớp 11A1', 'Tòa B', 2, 'CLASSROOM', 45, 6, 10, 'ACTIVE', 'Phòng học tiêu chuẩn trang bị màn hình tương tác'),
(4, 'P-B301', 'Phòng Thực hành Tin học số 01', 'Tòa B', 3, 'COMPUTER_ROOM', 40, 4, 6, 'ACTIVE', 'Phòng máy tính thực hành môn Tin học và lập trình'),
(5, 'P-B302', 'Phòng Lab Ngoại ngữ Đa năng', 'Tòa B', 3, 'LAB', 35, 6, 10, 'ACTIVE', 'Phòng thực hành nghe nói Tiếng Anh chuyên dụng'),
(6, 'P-C201', 'Phòng Thí nghiệm Vật lý', 'Tòa C', 2, 'LAB', 40, 5, 7, 'ACTIVE', 'Phòng thực hành thí nghiệm Quang học, Điện từ và Cơ học'),
(7, 'P-C202', 'Phòng Thí nghiệm Hóa - Sinh', 'Tòa C', 2, 'LAB', 40, 5, 9, 'ACTIVE', 'Phòng thực hành phản ứng Hóa học và kính hiển vi Sinh học'),
(8, 'P-C101', 'Phòng Y tế & Thư viện', 'Tòa C', 1, 'LIBRARY', 60, 8, 3, 'ACTIVE', 'Khu vực y tế học đường và thư viện tra cứu số');

-- =========================================================================================
-- 11. BẢNG KHO LƯU TRỮ (warehouses - DM09)
-- =========================================================================================
DROP TABLE IF EXISTS `warehouses`;
CREATE TABLE `warehouses` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(150) NOT NULL,
  `location` VARCHAR(200) NULL,
  `manager_id` INT NULL,
  `capacity_info` VARCHAR(150) NULL,
  `description` TEXT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_warehouses_manager` FOREIGN KEY (`manager_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `warehouses` (`id`, `code`, `name`, `location`, `manager_id`, `capacity_info`, `description`, `is_active`) VALUES
(1, 'KHO-TT01', 'Kho Thiết bị & Vật tư Trung tâm', 'Tầng 1 - Tòa nhà A (Cạnh Phòng Hành chính)', 3, 'Diện tích 120m2 - 12 dãy kệ thép', 'Kho chính lưu trữ máy tính, máy chiếu, thiết bị dùng chung và văn phòng phẩm', 1),
(2, 'KHO-TN02', 'Kho Hóa chất & Dụng cụ Thí nghiệm', 'Tầng 2 - Tòa nhà C (Khu thực hành KHTN)', 7, 'Diện tích 50m2 - Tủ chống cháy & thông gió', 'Kho chuyên dụng bảo quản hóa chất có hạn dùng, ống nghiệm, tiêu bản sinh học', 1),
(3, 'KHO-CSVC03', 'Kho Nội thất & Thiết bị Dự phòng / Chờ Thanh lý', 'Tầng 1 - Nhà Đa năng D', 4, 'Diện tích 150m2', 'Lưu trữ bàn ghế dự phòng, thiết bị đang bảo trì hoặc chờ hội đồng thanh lý', 1);

-- =========================================================================================
-- 12. BẢNG VỊ TRÍ LƯU TRỮ TRONG KHO (storage_locations - DM09)
-- =========================================================================================
DROP TABLE IF EXISTS `storage_locations`;
CREATE TABLE `storage_locations` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `warehouse_id` INT NOT NULL,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(150) NOT NULL,
  `zone` VARCHAR(50) NULL,
  `shelf` VARCHAR(50) NULL,
  `bin` VARCHAR(50) NULL,
  `description` VARCHAR(255) NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_sl_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `storage_locations` (`id`, `warehouse_id`, `code`, `name`, `zone`, `shelf`, `bin`, `description`) VALUES
(1, 1, 'VT-K1-A01', 'Khu A - Kệ 01 - Tầng 1 (Thiết bị CNTT & Trình chiếu)', 'Khu A', 'Kệ 01', 'Ngăn 01', 'Lưu trữ máy chiếu, laptop, bộ phát Wifi, cáp HDMI'),
(2, 1, 'VT-K1-A02', 'Khu A - Kệ 02 - Tầng 2 (Thiết bị Âm thanh & Trợ giảng)', 'Khu A', 'Kệ 02', 'Ngăn 02', 'Lưu trữ loa kéo, micro không dây, máy trợ giảng'),
(3, 1, 'VT-K1-B01', 'Khu B - Tủ 01 (Văn phòng phẩm & Mực in)', 'Khu B', 'Tủ 01', 'Ngăn 01-04', 'Lưu trữ giấy A4, bút viết bảng, phấn không bụi, hộp mực in'),
(4, 2, 'VT-K2-HC01', 'Tủ an toàn Hóa chất số 01 (Axit & Muối vô cơ)', 'Phòng kho C2', 'Tủ HC-01', 'Khay chống tràn 1', 'Bảo quản hóa chất thí nghiệm theo lô và hạn sử dụng'),
(5, 2, 'VT-K2-DC02', 'Kệ Dụng cụ Thủy tinh & Quang học', 'Phòng kho C2', 'Kệ DC-02', 'Ngăn 01-03', 'Bảo quản bình tam giác, ống đong, kính hiển vi'),
(6, 3, 'VT-K3-NT01', 'Khu lưu trữ Bàn ghế & Thiết bị chờ xử lý', 'Khu D1', 'Sàn D1', 'Ô 01', 'Khu vực tập kết bàn ghế và thiết bị hỏng nặng chờ thanh lý');

-- =========================================================================================
-- 13. BẢNG LOẠI THIẾT BỊ (equipment_categories - DM01)
-- =========================================================================================
DROP TABLE IF EXISTS `equipment_categories`;
CREATE TABLE `equipment_categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(150) NOT NULL,
  `parent_id` INT NULL,
  `default_depreciation_years` INT DEFAULT 5,
  `description` TEXT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_eqcat_parent` FOREIGN KEY (`parent_id`) REFERENCES `equipment_categories`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `equipment_categories` (`id`, `code`, `name`, `parent_id`, `default_depreciation_years`, `description`) VALUES
(1, 'LTB-CNTT', 'Máy tính & Thiết bị Công nghệ thông tin', NULL, 5, 'Máy tính để bàn, Laptop, Máy in, Switch mạng, Bộ phát Wifi'),
(2, 'LTB-TRINHCHIEU', 'Thiết bị Trình chiếu & Nghe nhìn', NULL, 5, 'Máy chiếu Projector, Màn hình tương tác thông minh, Hệ thống âm thanh, Máy trợ giảng'),
(3, 'LTB-THINGHIEM', 'Thiết bị Thí nghiệm & Thực hành Chuyên môn', NULL, 6, 'Kính hiển vi, Máy đo quang phổ, Bộ thí nghiệm Điện - Quang, Mô hình giải phẫu'),
(4, 'LTB-NOITHAT', 'Bàn ghế & Nội thất Phòng học / Văn phòng', NULL, 8, 'Bàn ghế học sinh, Bàn ghế giáo viên, Tủ hồ sơ sắt, Bảng từ chống lóa'),
(5, 'LTB-DIENLANH', 'Thiết bị Điện - Điện lạnh & Phòng cháy chữa cháy', NULL, 6, 'Điều hòa nhiệt độ, Quạt công nghiệp, Bình chữa cháy, Máy lọc nước học đường'),
(6, 'LTB-YTE', 'Thiết bị Y tế Học đường & Thể chất', NULL, 5, 'Giường y tế, Máy đo huyết áp, Tủ thuốc cấp cứu, Dụng cụ giáo dục thể chất');

-- =========================================================================================
-- 14. BẢNG LOẠI VẬT TƯ TIÊU HAO (supply_categories - DM02)
-- =========================================================================================
DROP TABLE IF EXISTS `supply_categories`;
CREATE TABLE `supply_categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(150) NOT NULL,
  `description` TEXT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `supply_categories` (`id`, `code`, `name`, `description`) VALUES
(1, 'LVT-VPP', 'Văn phòng phẩm & Học liệu tiêu hao', 'Giấy in A4, phấn viết bảng, bút lông bảng trắng, sổ đầu bài, bìa hồ sơ'),
(2, 'LVT-MUCIN', 'Mực in & Vật tư Tin học tiêu hao', 'Hộp mực máy in Laser, mực đổ, chuột phím thay thế, đầu bấm mạng RJ45'),
(3, 'LVT-HOACHAT', 'Hóa chất & Vật tư Thí nghiệm', 'Axit, bazơ, muối vô cơ, giấy quỳ tím, ống nghiệm thủy tinh tiêu hao'),
(4, 'LVT-YTE', 'Vật tư Y tế Học đường', 'Bông băng gạc, cồn sát khuẩn, nước muối sinh lý, khẩu trang y tế'),
(5, 'LVT-VESINH', 'Vật tư Vệ sinh & Điện nước', 'Bóng đèn LED, nước lau sàn, xà phòng rửa tay, túi rác phân loại');

-- =========================================================================================
-- 15. BẢNG HỒ SƠ THIẾT BỊ (equipments - TB01-TB14, QĐ01)
-- =========================================================================================
DROP TABLE IF EXISTS `equipments`;
CREATE TABLE `equipments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `equipment_code` VARCHAR(60) NOT NULL UNIQUE,
  `name` VARCHAR(200) NOT NULL,
  `category_id` INT NOT NULL,
  `unit_id` INT NOT NULL,
  `supplier_id` INT NULL,
  `school_year_id` INT NULL,
  `serial_number` VARCHAR(100) NULL UNIQUE,
  `qr_code` VARCHAR(120) NULL UNIQUE,
  `brand` VARCHAR(100) NULL,
  `model` VARCHAR(100) NULL,
  `specifications` TEXT NULL,
  `origin_country` VARCHAR(80) NULL,
  `manufacture_year` INT NULL,
  `purchase_date` DATE NULL,
  `commissioning_date` DATE NULL,
  `warranty_until` DATE NULL,
  `origin_price` DECIMAL(15,2) DEFAULT 0.00,
  `depreciation_years` INT DEFAULT 5,
  `accumulated_depreciation` DECIMAL(15,2) DEFAULT 0.00,
  `residual_value` DECIMAL(15,2) DEFAULT 0.00,
  `status` ENUM('NEW', 'AVAILABLE', 'IN_USE', 'BORROWED', 'DAMAGED', 'REPAIRING', 'LIQUIDATED', 'INACTIVE') DEFAULT 'AVAILABLE',
  `condition_status` ENUM('GOOD', 'FAIR', 'POOR', 'BROKEN') DEFAULT 'GOOD',
  `warehouse_id` INT NULL,
  `storage_location_id` INT NULL,
  `room_id` INT NULL,
  `department_id` INT NULL,
  `assigned_to` INT NULL,
  `image_url` VARCHAR(255) NULL,
  `documents_json` JSON NULL,
  `is_borrowable` TINYINT(1) DEFAULT 1,
  `notes` TEXT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_eq_category` (`category_id`),
  INDEX `idx_eq_status` (`status`),
  INDEX `idx_eq_room` (`room_id`),
  INDEX `idx_eq_warehouse` (`warehouse_id`),
  INDEX `idx_eq_department` (`department_id`),
  CONSTRAINT `fk_eq_category` FOREIGN KEY (`category_id`) REFERENCES `equipment_categories`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_eq_unit` FOREIGN KEY (`unit_id`) REFERENCES `units`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_eq_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_eq_school_year` FOREIGN KEY (`school_year_id`) REFERENCES `school_years`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_eq_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_eq_storage_loc` FOREIGN KEY (`storage_location_id`) REFERENCES `storage_locations`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_eq_room` FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_eq_department` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_eq_assigned_user` FOREIGN KEY (`assigned_to`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `equipments` (
  `id`, `equipment_code`, `name`, `category_id`, `unit_id`, `supplier_id`, `school_year_id`,
  `serial_number`, `qr_code`, `brand`, `model`, `specifications`, `origin_country`, `manufacture_year`,
  `purchase_date`, `commissioning_date`, `warranty_until`, `origin_price`, `depreciation_years`,
  `accumulated_depreciation`, `residual_value`, `status`, `condition_status`,
  `warehouse_id`, `storage_location_id`, `room_id`, `department_id`, `assigned_to`, `is_borrowable`, `notes`
) VALUES
(1, 'TB-CNTT-0001', 'Bộ máy tính để bàn Dell OptiPlex 7010 SFF #01', 1, 2, 1, 4, 'SN-DELL7010-001', 'QR-TB-CNTT-0001', 'Dell', 'OptiPlex 7010', 'Core i5-13500, RAM 16GB, SSD 512GB NVMe, Màn hình Dell 24 inch', 'Malaysia', 2025, '2025-09-10', '2025-09-15', '2028-09-10', 16500000.00, 5, 3300000.00, 13200000.00, 'IN_USE', 'GOOD', NULL, NULL, 4, 4, 6, 0, 'Cấp phát cố định tại Phòng Tin học B301'),
(2, 'TB-CNTT-0002', 'Bộ máy tính để bàn Dell OptiPlex 7010 SFF #02', 1, 2, 1, 4, 'SN-DELL7010-002', 'QR-TB-CNTT-0002', 'Dell', 'OptiPlex 7010', 'Core i5-13500, RAM 16GB, SSD 512GB NVMe, Màn hình Dell 24 inch', 'Malaysia', 2025, '2025-09-10', '2025-09-15', '2028-09-10', 16500000.00, 5, 3300000.00, 13200000.00, 'IN_USE', 'GOOD', NULL, NULL, 4, 4, 6, 0, 'Cấp phát cố định tại Phòng Tin học B301'),
(3, 'TB-CNTT-0003', 'Laptop Giảng dạy ASUS ExpertBook B1502', 1, 3, 1, 4, 'SN-ASUSEXP-003', 'QR-TB-CNTT-0003', 'ASUS', 'ExpertBook B1502CBA', 'Core i7-1255U, RAM 16GB, SSD 512GB, Màn hình 15.6 FHD', 'Đài Loan', 2026, '2026-08-20', '2026-09-01', '2028-08-20', 18900000.00, 5, 700000.00, 18200000.00, 'AVAILABLE', 'GOOD', 1, 1, NULL, 2, 3, 1, 'Sẵn sàng tại Kho Trung tâm cho giáo viên mượn dạy chuyên đề'),
(4, 'TB-TC-0001', 'Máy chiếu Đa năng Epson EB-E01 XGA #01', 2, 1, 2, 3, 'SN-EPSONE01-001', 'QR-TB-TC-0001', 'Epson', 'EB-E01', 'Cường độ sáng 3300 ANSI Lumens, Độ phân giải XGA, HDMI/VGA', 'Philippines', 2025, '2025-08-15', '2025-09-05', '2027-08-15', 11500000.00, 5, 2300000.00, 9200000.00, 'IN_USE', 'GOOD', NULL, NULL, 2, 4, 8, 0, 'Lắp cố định tại Phòng học B201'),
(5, 'TB-TC-0002', 'Máy chiếu Lưu động Sony VPL-EX455', 2, 1, 2, 3, 'SN-SONYVPL-002', 'QR-TB-TC-0002', 'Sony', 'VPL-EX455', 'Cường độ sáng 3600 ANSI Lumens, Kèm điều khiển và cáp HDMI 5m', 'Nhật Bản', 2024, '2024-09-01', '2024-09-05', '2026-09-01', 14200000.00, 5, 5680000.00, 8520000.00, 'BORROWED', 'GOOD', 1, 1, NULL, 4, 8, 1, 'Đang cho thầy Bùi Tuấn Anh mượn dạy ngoại khóa'),
(6, 'TB-TC-0003', 'Màn hình Tương tác Thông minh ViewSonic ViewBoard 65 inch', 2, 1, 2, 4, 'SN-VIEWBOARD-6501', 'QR-TB-TC-0003', 'ViewSonic', 'IFP6550', 'Màn hình cảm ứng 4K 65 inch, tích hợp Android 11 & Bảng trắng số', 'Mỹ', 2026, '2026-08-25', '2026-09-05', '2029-08-25', 45000000.00, 6, 1200000.00, 43800000.00, 'IN_USE', 'GOOD', NULL, NULL, 3, 6, 10, 0, 'Lắp đặt tại Phòng học B202'),
(7, 'TB-TC-0004', 'Bộ Loa kéo & Micro không dây Trợ giảng JBL EON Compact', 2, 2, 2, 4, 'SN-JBLEON-004', 'QR-TB-TC-0004', 'JBL', 'EON One Compact', 'Pin sạc 12 giờ, công suất 150W, kèm 2 micro không dây UHF', 'Mỹ', 2025, '2025-10-01', '2025-10-05', '2027-10-01', 13800000.00, 5, 2760000.00, 11040000.00, 'AVAILABLE', 'GOOD', 1, 2, NULL, 2, 3, 1, 'Sẵn sàng cho mượn tại Kho Trung tâm'),
(8, 'TB-TN-0001', 'Kính hiển vi Sinh học 2 mắt Olympus CX23 #01', 3, 1, 4, 3, 'SN-OLYMPUS-CX2301', 'QR-TB-TN-0001', 'Olympus', 'CX23', 'Độ phóng đại 40x - 1000x, đèn LED chiếu sáng chuẩn phòng Lab', 'Nhật Bản', 2024, '2024-09-15', '2024-09-20', '2027-09-15', 15600000.00, 6, 5200000.00, 10400000.00, 'IN_USE', 'GOOD', NULL, NULL, 7, 5, 9, 1, 'Đặt tại Phòng Thí nghiệm Hóa - Sinh C202'),
(9, 'TB-TN-0002', 'Bộ Thí nghiệm Quang học & Tia Laser Vật lý THPT', 3, 2, 4, 4, 'SN-OPTICLAB-002', 'QR-TB-TN-0002', 'LabViet', 'LV-OPT2026', 'Gồm nguồn laser 3 tia, thấu kính hội tụ/phân kỳ, lăng kính, bảng chia độ', 'Việt Nam', 2026, '2026-08-18', '2026-09-01', '2028-08-18', 6800000.00, 5, 200000.00, 6600000.00, 'AVAILABLE', 'GOOD', 2, 5, NULL, 5, 7, 1, 'Lưu tại Kho Thí nghiệm C2 sẵn sàng cho mượn theo tiết học'),
(10, 'TB-DL-0001', 'Máy Điều hòa 2 chiều Daikin Inverter 18000 BTU', 5, 2, 2, 2, 'SN-DAIKIN18K-001', 'QR-TB-DL-0001', 'Daikin', 'FTHF50VVMV', 'Công suất 18000 BTU, Inverter tiết kiệm điện, Gas R32', 'Thái Lan', 2023, '2023-08-20', '2023-09-01', '2025-08-20', 19500000.00, 6, 9750000.00, 9750000.00, 'REPAIRING', 'POOR', NULL, NULL, 4, 4, 4, 0, 'Đang bảo trì nạp gas và sửa bo mạch tại Phòng máy B301'),
(11, 'TB-CNTT-0004', 'Máy in Laser Canon LBP 2900 (Đời cũ 2019)', 1, 1, 1, 1, 'SN-CANON2900-OLD01', 'QR-TB-CNTT-0004', 'Canon', 'LBP 2900', 'Máy in laser đen trắng khổ A4 tốc độ 12 trang/phút', 'Nhật Bản', 2019, '2019-09-05', '2019-09-10', '2020-09-05', 3200000.00, 5, 3200000.00, 0.00, 'LIQUIDATED', 'BROKEN', NULL, NULL, NULL, 2, NULL, 0, 'Đã thanh lý do hỏng cụm sấy và hết khấu hao');

-- =========================================================================================
-- 16. BẢNG LỊCH SỬ VÒNG ĐỜI THIẾT BỊ (equipment_histories - TB13)
-- =========================================================================================
DROP TABLE IF EXISTS `equipment_histories`;
CREATE TABLE `equipment_histories` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `equipment_id` INT NOT NULL,
  `event_type` ENUM('IMPORT', 'ALLOCATE', 'RECALL', 'BORROW', 'RETURN', 'TRANSFER', 'REPAIR', 'MAINTENANCE', 'INVENTORY_CHECK', 'LIQUIDATE', 'STATUS_CHANGE') NOT NULL,
  `reference_code` VARCHAR(60) NULL,
  `reference_id` INT NULL,
  `from_status` VARCHAR(40) NULL,
  `to_status` VARCHAR(40) NULL,
  `from_location` VARCHAR(200) NULL,
  `to_location` VARCHAR(200) NULL,
  `from_user_id` INT NULL,
  `to_user_id` INT NULL,
  `performed_by` INT NULL,
  `description` TEXT NULL,
  `event_date` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_eqhist_equipment` (`equipment_id`),
  CONSTRAINT `fk_eqhist_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipments`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_eqhist_performer` FOREIGN KEY (`performed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_eqhist_from_user` FOREIGN KEY (`from_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_eqhist_to_user` FOREIGN KEY (`to_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `equipment_histories` (`id`, `equipment_id`, `event_type`, `reference_code`, `reference_id`, `from_status`, `to_status`, `from_location`, `to_location`, `from_user_id`, `to_user_id`, `performed_by`, `description`, `event_date`) VALUES
(1, 1, 'IMPORT', 'PNK-20250910-001', 1, NULL, 'AVAILABLE', 'Nhà cung cấp HACOM', 'Kho Thiết bị Trung tâm', NULL, 3, 3, 'Nhập kho lô máy tính Dell OptiPlex 7010 đầu năm học', '2025-09-10 09:00:00'),
(2, 1, 'ALLOCATE', 'CP-20250915-001', 1, 'AVAILABLE', 'IN_USE', 'Kho Thiết bị Trung tâm', 'Phòng Tin học B301', 3, 6, 3, 'Cấp phát bàn giao máy tính cho Tổ Toán - Tin tại phòng B301', '2025-09-15 14:00:00'),
(3, 5, 'BORROW', 'PM-20261028-002', 2, 'AVAILABLE', 'BORROWED', 'Kho Thiết bị Trung tâm', 'Phòng học B201', 3, 8, 3, 'Bàn giao máy chiếu Sony VPL-EX455 cho giáo viên Bùi Tuấn Anh mượn', '2026-10-28 07:30:00'),
(4, 10, 'REPAIR', 'SC-20261029-002', 2, 'IN_USE', 'REPAIRING', 'Phòng Tin học B301', 'Phòng Tin học B301', 6, 4, 4, 'Tiếp nhận xử lý sự cố điều hòa Daikin không mát và báo lỗi U4', '2026-10-29 10:15:00'),
(5, 11, 'LIQUIDATE', 'TL-20260615-001', 1, 'DAMAGED', 'LIQUIDATED', 'Kho Dự phòng & Chờ Thanh lý', 'Đã thanh lý', 4, NULL, 2, 'Hoàn tất thanh lý máy in Canon LBP 2900 hỏng nặng hết khấu hao', '2026-06-15 16:00:00');

-- =========================================================================================
-- 17. BẢNG DANH MỤC VẬT TƯ TIÊU HAO (supplies - VT01-VT07)
-- =========================================================================================
DROP TABLE IF EXISTS `supplies`;
CREATE TABLE `supplies` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `supply_code` VARCHAR(60) NOT NULL UNIQUE,
  `name` VARCHAR(200) NOT NULL,
  `category_id` INT NOT NULL,
  `unit_id` INT NOT NULL,
  `specifications` VARCHAR(255) NULL,
  `brand` VARCHAR(100) NULL,
  `standard_price` DECIMAL(15,2) DEFAULT 0.00,
  `min_stock_level` INT DEFAULT 10,
  `has_expiry` TINYINT(1) DEFAULT 0,
  `image_url` VARCHAR(255) NULL,
  `description` TEXT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_supplies_category` FOREIGN KEY (`category_id`) REFERENCES `supply_categories`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_supplies_unit` FOREIGN KEY (`unit_id`) REFERENCES `units`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `supplies` (`id`, `supply_code`, `name`, `category_id`, `unit_id`, `specifications`, `brand`, `standard_price`, `min_stock_level`, `has_expiry`, `description`) VALUES
(1, 'VT-VPP-001', 'Giấy in Double A khổ A4 định lượng 80gsm', 1, 5, '500 tờ / Ram, độ trắng 92 ISO', 'Double A', 85000.00, 30, 0, 'Giấy in đề thi và tài liệu hành chính toàn trường'),
(2, 'VT-VPP-002', 'Phấn viết bảng không bụi Đức Thanh (Hộp 100 viên)', 1, 4, 'Hộp 100 viên phấn trắng cao cấp', 'Đức Thanh', 28000.00, 50, 0, 'Phấn viết bảng từ chống lóa phát cho các lớp học'),
(3, 'VT-VPP-003', 'Bút lông viết bảng trắng Thiên Long WB-03 (Hộp 12 cây)', 1, 4, 'Mực xanh/đen dễ xóa, hộp 12 chiếc', 'Thiên Long', 96000.00, 25, 1, 'Bút viết bảng trắng cho giáo viên'),
(4, 'VT-MUC-001', 'Hộp mực máy in Laser Canon 303 / HP 12A', 2, 4, 'Dung lượng in 2.000 trang độ phủ 5%', 'Canon', 350000.00, 10, 1, 'Hộp mực thay thế cho máy in văn phòng các tổ bộ môn'),
(5, 'VT-HC-001', 'Dung dịch Axit Clohydric HCl 37% tinh khiết phân tích (Chai 500ml)', 3, 6, 'Chai thủy tinh tối màu 500ml chuẩn AR', 'Xilong', 145000.00, 10, 1, 'Hóa chất phục vụ thực hành môn Hóa học khối 10, 11, 12'),
(6, 'VT-HC-002', 'Dung dịch Natri Hydroxit NaOH tinh khiết (Lọ 500g)', 3, 6, 'Dạng hạt trắng tinh khiết 99%, lọ nhựa kín 500g', 'Xilong', 110000.00, 10, 1, 'Hóa chất thí nghiệm Hóa học'),
(7, 'VT-YT-001', 'Cồn y tế Ethanol 70 độ sát khuẩn (Chai 500ml)', 4, 6, 'Chai 500ml đạt chuẩn Bộ Y tế', 'OPC', 25000.00, 15, 1, 'Sát khuẩn y tế học đường và vệ sinh dụng cụ phòng Lab'),
(8, 'VT-VS-001', 'Bóng đèn Tuýp LED Bán nguyệt Rạng Đông 1.2m 40W', 5, 3, 'Ánh sáng trắng 6500K bảo vệ thị lực học đường', 'Rạng Đông', 135000.00, 20, 0, 'Dự phòng thay thế chiếu sáng các phòng học');

-- =========================================================================================
-- 18. BẢNG LÔ VẬT TƯ & HẠN SỬ DỤNG (supply_lots - VT05, QĐ02)
-- =========================================================================================
DROP TABLE IF EXISTS `supply_lots`;
CREATE TABLE `supply_lots` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `lot_number` VARCHAR(80) NOT NULL,
  `supply_id` INT NOT NULL,
  `warehouse_id` INT NOT NULL,
  `storage_location_id` INT NULL,
  `supplier_id` INT NULL,
  `import_receipt_id` INT NULL,
  `manufacturing_date` DATE NULL,
  `expiry_date` DATE NULL,
  `initial_quantity` INT NOT NULL DEFAULT 0,
  `remaining_quantity` INT NOT NULL DEFAULT 0,
  `unit_price` DECIMAL(15,2) DEFAULT 0.00,
  `status` ENUM('AVAILABLE', 'DEPLETED', 'EXPIRED', 'LOCKED') DEFAULT 'AVAILABLE',
  `notes` VARCHAR(255) NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_lots_supply` (`supply_id`),
  INDEX `idx_lots_expiry` (`expiry_date`),
  CONSTRAINT `fk_lots_supply` FOREIGN KEY (`supply_id`) REFERENCES `supplies`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_lots_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_lots_storage` FOREIGN KEY (`storage_location_id`) REFERENCES `storage_locations`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_lots_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `supply_lots` (`id`, `lot_number`, `supply_id`, `warehouse_id`, `storage_location_id`, `supplier_id`, `import_receipt_id`, `manufacturing_date`, `expiry_date`, `initial_quantity`, `remaining_quantity`, `unit_price`, `status`, `notes`) VALUES
(1, 'LOT-GIAYA4-202609', 1, 1, 3, 3, 1, '2026-06-01', NULL, 200, 145, 85000.00, 'AVAILABLE', 'Lô giấy in nhập đầu năm học 2026-2027'),
(2, 'LOT-PHAN-202609', 2, 1, 3, 3, 1, '2026-05-15', '2028-05-15', 150, 110, 28000.00, 'AVAILABLE', 'Lô phấn không bụi học kỳ 1'),
(3, 'LOT-BUTWB-202609', 3, 1, 3, 3, 1, '2026-04-10', '2027-10-10', 60, 18, 96000.00, 'AVAILABLE', 'Bút lông bảng trắng Thiên Long'),
(4, 'LOT-MUC303-202608', 4, 1, 3, 1, 1, '2026-03-01', '2028-03-01', 20, 6, 350000.00, 'AVAILABLE', 'Mực in Canon chính hãng (Sắp chạm ngưỡng cảnh báo)'),
(5, 'LOT-HCL-202608', 5, 2, 4, 4, 2, '2026-02-01', '2027-02-01', 25, 8, 145000.00, 'AVAILABLE', 'Hóa chất HCl 37% có hạn dùng cần theo dõi chặt'),
(6, 'LOT-NAOH-202608', 6, 2, 4, 4, 2, '2026-01-20', '2027-01-20', 25, 19, 110000.00, 'AVAILABLE', 'Hóa chất NaOH tinh khiết'),
(7, 'LOT-CON70-202609', 7, 1, 3, 6, 2, '2026-07-01', '2028-07-01', 40, 32, 25000.00, 'AVAILABLE', 'Cồn sát khuẩn 70 độ'),
(8, 'LOT-LED1M2-202609', 8, 3, 6, 2, 1, '2026-05-01', NULL, 50, 38, 135000.00, 'AVAILABLE', 'Bóng đèn LED dự phòng');

-- =========================================================================================
-- 19. BẢNG TỒN KHO VẬT TƯ THEO KHO (inventory_stocks - VT04)
-- =========================================================================================
DROP TABLE IF EXISTS `inventory_stocks`;
CREATE TABLE `inventory_stocks` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `warehouse_id` INT NOT NULL,
  `supply_id` INT NOT NULL,
  `storage_location_id` INT NULL,
  `quantity` INT NOT NULL DEFAULT 0,
  `reserved_quantity` INT NOT NULL DEFAULT 0,
  `available_quantity` INT NOT NULL DEFAULT 0,
  `last_updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_warehouse_supply` (`warehouse_id`, `supply_id`),
  CONSTRAINT `fk_stock_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_stock_supply` FOREIGN KEY (`supply_id`) REFERENCES `supplies`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_stock_location` FOREIGN KEY (`storage_location_id`) REFERENCES `storage_locations`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `inventory_stocks` (`id`, `warehouse_id`, `supply_id`, `storage_location_id`, `quantity`, `reserved_quantity`, `available_quantity`, `last_updated_at`) VALUES
(1, 1, 1, 3, 145, 0, 145, '2026-10-15 10:00:00'),
(2, 1, 2, 3, 110, 0, 110, '2026-10-15 10:00:00'),
(3, 1, 3, 3, 18, 0, 18, '2026-10-20 15:00:00'),  -- Cảnh báo tồn thấp (< min_stock_level = 25)
(4, 1, 4, 3, 6, 0, 6, '2026-10-22 09:30:00'),    -- Cảnh báo tồn thấp (< min_stock_level = 10)
(5, 2, 5, 4, 8, 0, 8, '2026-10-25 14:00:00'),    -- Cảnh báo tồn thấp (< min_stock_level = 10)
(6, 2, 6, 4, 19, 0, 19, '2026-10-25 14:00:00'),
(7, 1, 7, 3, 32, 0, 32, '2026-10-18 11:00:00'),
(8, 3, 8, 6, 38, 0, 38, '2026-10-10 08:30:00');

-- =========================================================================================
-- 20. BẢNG LỊCH SỬ BIẾN ĐỘNG TỒN KHO (stock_transactions - VT08, VT09, VT10)
-- =========================================================================================
DROP TABLE IF EXISTS `stock_transactions`;
CREATE TABLE `stock_transactions` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `transaction_code` VARCHAR(60) NOT NULL UNIQUE,
  `warehouse_id` INT NOT NULL,
  `supply_id` INT NOT NULL,
  `lot_id` INT NULL,
  `transaction_type` ENUM('IMPORT', 'EXPORT', 'TRANSFER_OUT', 'TRANSFER_IN', 'ADJUSTMENT', 'INVENTORY_DIFF') NOT NULL,
  `quantity_change` INT NOT NULL,
  `quantity_before` INT NOT NULL,
  `quantity_after` INT NOT NULL,
  `unit_price` DECIMAL(15,2) DEFAULT 0.00,
  `reference_type` VARCHAR(50) NULL,
  `reference_code` VARCHAR(60) NULL,
  `reference_id` INT NULL,
  `reason` TEXT NULL,
  `performed_by` INT NULL,
  `approved_by` INT NULL,
  `transaction_date` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_stx_warehouse_supply` (`warehouse_id`, `supply_id`),
  CONSTRAINT `fk_stx_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_stx_supply` FOREIGN KEY (`supply_id`) REFERENCES `supplies`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_stx_lot` FOREIGN KEY (`lot_id`) REFERENCES `supply_lots`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_stx_performer` FOREIGN KEY (`performed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_stx_approver` FOREIGN KEY (`approved_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `stock_transactions` (`id`, `transaction_code`, `warehouse_id`, `supply_id`, `lot_id`, `transaction_type`, `quantity_change`, `quantity_before`, `quantity_after`, `unit_price`, `reference_type`, `reference_code`, `reference_id`, `reason`, `performed_by`, `approved_by`, `transaction_date`) VALUES
(1, 'GDK-20260901-001', 1, 1, 1, 'IMPORT', 200, 0, 200, 85000.00, 'IMPORT_RECEIPT', 'PNK-20260901-1001', 1, 'Nhập kho giấy in A4 đầu năm học 2026-2027', 3, 2, '2026-09-01 10:00:00'),
(2, 'GDK-20260901-002', 1, 2, 2, 'IMPORT', 150, 0, 150, 28000.00, 'IMPORT_RECEIPT', 'PNK-20260901-1001', 1, 'Nhập kho phấn viết bảng đầu năm học', 3, 2, '2026-09-01 10:05:00'),
(3, 'GDK-20260905-003', 1, 1, 1, 'EXPORT', -55, 200, 145, 85000.00, 'ALLOCATION_REQUEST', 'CP-20260905-2001', 1, 'Xuất cấp phát giấy in A4 cho các Tổ chuyên môn đợt 1', 3, 2, '2026-09-05 15:00:00'),
(4, 'GDK-20260905-004', 1, 2, 2, 'EXPORT', -40, 150, 110, 28000.00, 'ALLOCATION_REQUEST', 'CP-20260905-2001', 1, 'Xuất cấp phát phấn viết bảng cho các lớp học', 3, 2, '2026-09-05 15:10:00'),
(5, 'GDK-20260912-005', 2, 5, 5, 'IMPORT', 25, 0, 25, 145000.00, 'IMPORT_RECEIPT', 'PNK-20260912-1002', 2, 'Nhập hóa chất thí nghiệm Học kỳ I', 3, 2, '2026-09-12 09:30:00'),
(6, 'GDK-20261010-006', 2, 5, 5, 'EXPORT', -17, 25, 8, 145000.00, 'ALLOCATION_REQUEST', 'CP-20261010-2002', 2, 'Xuất hóa chất HCl cho Phòng Thí nghiệm Hóa - Sinh C202', 3, 7, '2026-10-10 08:45:00');

-- =========================================================================================
-- 21. BẢNG PHIẾU NHẬP KHO (import_receipts - NK01-NK10)
-- =========================================================================================
DROP TABLE IF EXISTS `import_receipts`;
CREATE TABLE `import_receipts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `receipt_code` VARCHAR(60) NOT NULL UNIQUE,
  `import_type` ENUM('EQUIPMENT', 'SUPPLY', 'MIXED') DEFAULT 'MIXED',
  `source_type` ENUM('SUPPLIER', 'TRANSFER', 'SPONSOR', 'OTHER') DEFAULT 'SUPPLIER',
  `supplier_id` INT NULL,
  `warehouse_id` INT NOT NULL,
  `school_year_id` INT NULL,
  `invoice_number` VARCHAR(80) NULL,
  `invoice_date` DATE NULL,
  `contract_number` VARCHAR(80) NULL,
  `delivery_person` VARCHAR(100) NULL,
  `total_amount` DECIMAL(18,2) DEFAULT 0.00,
  `attachments_json` JSON NULL,
  `status` ENUM('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', 'CANCELLED') DEFAULT 'PENDING',
  `created_by` INT NOT NULL,
  `approved_by` INT NULL,
  `approved_at` DATETIME NULL,
  `reject_reason` TEXT NULL,
  `received_by` INT NULL,
  `received_at` DATETIME NULL,
  `notes` TEXT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_imprec_status` (`status`),
  CONSTRAINT `fk_imprec_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_imprec_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_imprec_schoolyear` FOREIGN KEY (`school_year_id`) REFERENCES `school_years`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_imprec_creator` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_imprec_approver` FOREIGN KEY (`approved_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_imprec_receiver` FOREIGN KEY (`received_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `import_receipts` (`id`, `receipt_code`, `import_type`, `source_type`, `supplier_id`, `warehouse_id`, `school_year_id`, `invoice_number`, `invoice_date`, `contract_number`, `delivery_person`, `total_amount`, `status`, `created_by`, `approved_by`, `approved_at`, `received_by`, `received_at`, `notes`) VALUES
(1, 'PNK-20260901-1001', 'SUPPLY', 'SUPPLIER', 3, 1, 4, 'HD-TL-008912', '2026-09-01', 'HDKT-2026/01-THIENLONG', 'Nguyễn Văn Hòa', 26960000.00, 'COMPLETED', 3, 2, '2026-09-01 09:00:00', 3, '2026-09-01 10:00:00', 'Nhập văn phòng phẩm đầu năm học 2026-2027'),
(2, 'PNK-20260912-1002', 'MIXED', 'SUPPLIER', 4, 2, 4, 'HD-LV-002341', '2026-09-12', 'HDKT-2026/05-LABVIET', 'Phạm Quốc Khánh', 13175000.00, 'COMPLETED', 3, 2, '2026-09-12 08:30:00', 3, '2026-09-12 09:30:00', 'Nhập bộ thí nghiệm Quang học và hóa chất thực hành KHTN'),
(3, 'PNK-20261028-1003', 'EQUIPMENT', 'SPONSOR', 1, 1, 4, 'BB-TAITRO-2026', '2026-10-28', 'TT-CUUHS-2026', 'Ban liên lạc Cựu học sinh', 37800000.00, 'APPROVED', 3, 2, '2026-10-29 14:00:00', NULL, NULL, 'Phiếu nhập 02 Laptop ASUS tài trợ đã được Hiệu trưởng duyệt, chờ Thủ kho xác nhận nhận hàng'),
(4, 'PNK-20261030-1004', 'SUPPLY', 'SUPPLIER', 1, 1, 4, 'HD-HC-099112', '2026-10-30', 'HDKT-2026/12-HACOM', 'Trần Trọng Nghĩa', 7000000.00, 'PENDING', 3, NULL, NULL, NULL, NULL, 'Đề nghị nhập bổ sung 20 hộp mực máy in Canon 303 do tồn kho chạm ngưỡng tối thiểu');

-- =========================================================================================
-- 22. BẢNG CHI TIẾT PHIẾU NHẬP KHO (import_receipt_details - NK03)
-- =========================================================================================
DROP TABLE IF EXISTS `import_receipt_details`;
CREATE TABLE `import_receipt_details` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `import_receipt_id` INT NOT NULL,
  `item_type` ENUM('EQUIPMENT', 'SUPPLY') NOT NULL,
  `equipment_category_id` INT NULL,
  `equipment_id` INT NULL,
  `supply_id` INT NULL,
  `item_name` VARCHAR(200) NOT NULL,
  `unit_id` INT NOT NULL,
  `storage_location_id` INT NULL,
  `brand` VARCHAR(100) NULL,
  `model` VARCHAR(100) NULL,
  `specifications` TEXT NULL,
  `quantity_planned` INT NOT NULL DEFAULT 1,
  `quantity_actual` INT NOT NULL DEFAULT 1,
  `unit_price` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  `total_price` DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  `lot_number` VARCHAR(80) NULL,
  `manufacturing_date` DATE NULL,
  `expiry_date` DATE NULL,
  `warranty_months` INT DEFAULT 12,
  `depreciation_years` INT DEFAULT 5,
  `serial_numbers_json` JSON NULL,
  `condition_note` VARCHAR(255) NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_impdet_receipt` FOREIGN KEY (`import_receipt_id`) REFERENCES `import_receipts`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_impdet_eqcat` FOREIGN KEY (`equipment_category_id`) REFERENCES `equipment_categories`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_impdet_eq` FOREIGN KEY (`equipment_id`) REFERENCES `equipments`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_impdet_supply` FOREIGN KEY (`supply_id`) REFERENCES `supplies`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_impdet_unit` FOREIGN KEY (`unit_id`) REFERENCES `units`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_impdet_location` FOREIGN KEY (`storage_location_id`) REFERENCES `storage_locations`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `import_receipt_details` (`id`, `import_receipt_id`, `item_type`, `equipment_category_id`, `supply_id`, `item_name`, `unit_id`, `storage_location_id`, `brand`, `quantity_planned`, `quantity_actual`, `unit_price`, `total_price`, `lot_number`, `expiry_date`, `condition_note`) VALUES
(1, 1, 'SUPPLY', NULL, 1, 'Giấy in Double A khổ A4 định lượng 80gsm', 5, 3, 'Double A', 200, 200, 85000.00, 17000000.00, 'LOT-GIAYA4-202609', NULL, 'Nguyên đai nguyên kiện'),
(2, 1, 'SUPPLY', NULL, 2, 'Phấn viết bảng không bụi Đức Thanh (Hộp 100 viên)', 4, 3, 'Đức Thanh', 150, 150, 28000.00, 4200000.00, 'LOT-PHAN-202609', '2028-05-15', 'Đủ số lượng, hộp không ẩm mốc'),
(3, 1, 'SUPPLY', NULL, 3, 'Bút lông viết bảng trắng Thiên Long WB-03 (Hộp 12 cây)', 4, 3, 'Thiên Long', 60, 60, 96000.00, 5760000.00, 'LOT-BUTWB-202609', '2027-10-10', 'Tốt'),
(4, 2, 'EQUIPMENT', 3, NULL, 'Bộ Thí nghiệm Quang học & Tia Laser Vật lý THPT', 2, 5, 'LabViet', 1, 1, 6800000.00, 6800000.00, NULL, NULL, 'Đầy đủ phụ kiện quang học'),
(5, 2, 'SUPPLY', NULL, 5, 'Dung dịch Axit Clohydric HCl 37% tinh khiết (Chai 500ml)', 6, 4, 'Xilong', 25, 25, 145000.00, 3625000.00, 'LOT-HCL-202608', '2027-02-01', 'Niêm phong hóa chất an toàn'),
(6, 2, 'SUPPLY', NULL, 6, 'Dung dịch Natri Hydroxit NaOH tinh khiết (Lọ 500g)', 6, 4, 'Xilong', 25, 25, 110000.00, 2750000.00, 'LOT-NAOH-202608', '2027-01-20', 'Niêm phong tốt'),
(7, 3, 'EQUIPMENT', 1, NULL, 'Laptop Giảng dạy ASUS ExpertBook B1502', 3, 1, 'ASUS', 2, 2, 18900000.00, 37800000.00, NULL, NULL, 'Hàng mới 100% nguyên seal'),
(8, 4, 'SUPPLY', NULL, 4, 'Hộp mực máy in Laser Canon 303 / HP 12A', 4, 3, 'Canon', 20, 20, 350000.00, 7000000.00, 'LOT-MUC303-202610', '2028-10-30', 'Chờ duyệt nhập bổ sung');

-- =========================================================================================
-- 23. BẢNG ĐỀ NGHỊ CẤP PHÁT & XUẤT KHO (allocation_requests - CP01-CP10)
-- =========================================================================================
DROP TABLE IF EXISTS `allocation_requests`;
CREATE TABLE `allocation_requests` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `request_code` VARCHAR(60) NOT NULL UNIQUE,
  `request_type` ENUM('EQUIPMENT', 'SUPPLY', 'MIXED') DEFAULT 'MIXED',
  `department_id` INT NOT NULL,
  `room_id` INT NULL,
  `warehouse_id` INT NOT NULL,
  `school_year_id` INT NULL,
  `requested_by` INT NOT NULL,
  `receiver_id` INT NOT NULL,
  `reason` TEXT NOT NULL,
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'HANDED_OVER', 'RECALLED', 'CANCELLED') DEFAULT 'PENDING',
  `approved_by` INT NULL,
  `approved_at` DATETIME NULL,
  `reject_reason` TEXT NULL,
  `handed_over_by` INT NULL,
  `handed_over_at` DATETIME NULL,
  `handover_note` TEXT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_alloc_status` (`status`),
  CONSTRAINT `fk_alloc_department` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_alloc_room` FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_alloc_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_alloc_schoolyear` FOREIGN KEY (`school_year_id`) REFERENCES `school_years`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_alloc_requester` FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_alloc_receiver` FOREIGN KEY (`receiver_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_alloc_approver` FOREIGN KEY (`approved_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_alloc_handover` FOREIGN KEY (`handed_over_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `allocation_requests` (`id`, `request_code`, `request_type`, `department_id`, `room_id`, `warehouse_id`, `school_year_id`, `requested_by`, `receiver_id`, `reason`, `status`, `approved_by`, `approved_at`, `handed_over_by`, `handed_over_at`, `handover_note`) VALUES
(1, 'CP-20260905-2001', 'SUPPLY', 4, 2, 1, 4, 6, 8, 'Xin cấp phát văn phòng phẩm (giấy A4, phấn, bút lông) phục vụ giảng dạy Học kỳ I cho Tổ Toán - Tin', 'HANDED_OVER', 2, '2026-09-05 10:00:00', 3, '2026-09-05 15:00:00', 'Đã bàn giao đủ số lượng theo phê duyệt'),
(2, 'CP-20261010-2002', 'SUPPLY', 5, 7, 2, 4, 7, 9, 'Đề nghị xuất hóa chất HCl và NaOH phục vụ 12 tiết thực hành Hóa học lớp 11', 'HANDED_OVER', 2, '2026-10-10 08:00:00', 3, '2026-10-10 08:45:00', 'Giáo viên Ngô Thị Thu Hà đã ký nhận đủ hóa chất'),
(3, 'CP-20261029-2003', 'SUPPLY', 6, 3, 1, 4, 10, 10, 'Đề nghị cấp 10 ram giấy A4 và 02 hộp mực in phục vụ kiểm tra giữa Học kỳ I môn Tiếng Anh', 'APPROVED', 2, '2026-10-30 09:00:00', NULL, NULL, NULL),
(4, 'CP-20261030-2004', 'MIXED', 5, 6, 1, 4, 7, 7, 'Đề nghị cấp bổ sung bút viết bảng và phấn cho Phòng Thí nghiệm Vật lý C201', 'PENDING', NULL, NULL, NULL, NULL, NULL);

-- =========================================================================================
-- 24. BẢNG CHI TIẾT ĐỀ NGHỊ CẤP PHÁT (allocation_request_details)
-- =========================================================================================
DROP TABLE IF EXISTS `allocation_request_details`;
CREATE TABLE `allocation_request_details` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `allocation_request_id` INT NOT NULL,
  `item_type` ENUM('EQUIPMENT', 'SUPPLY') NOT NULL,
  `equipment_id` INT NULL,
  `supply_id` INT NULL,
  `lot_id` INT NULL,
  `quantity_requested` INT NOT NULL DEFAULT 1,
  `quantity_approved` INT NOT NULL DEFAULT 1,
  `quantity_issued` INT NOT NULL DEFAULT 0,
  `condition_on_handover` ENUM('GOOD', 'FAIR', 'POOR', 'BROKEN') DEFAULT 'GOOD',
  `is_recalled` TINYINT(1) DEFAULT 0,
  `recalled_at` DATETIME NULL,
  `condition_on_recall` ENUM('GOOD', 'FAIR', 'POOR', 'BROKEN') NULL,
  `notes` VARCHAR(255) NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_allocdet_req` FOREIGN KEY (`allocation_request_id`) REFERENCES `allocation_requests`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_allocdet_eq` FOREIGN KEY (`equipment_id`) REFERENCES `equipments`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_allocdet_supply` FOREIGN KEY (`supply_id`) REFERENCES `supplies`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_allocdet_lot` FOREIGN KEY (`lot_id`) REFERENCES `supply_lots`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `allocation_request_details` (`id`, `allocation_request_id`, `item_type`, `equipment_id`, `supply_id`, `lot_id`, `quantity_requested`, `quantity_approved`, `quantity_issued`, `condition_on_handover`, `notes`) VALUES
(1, 1, 'SUPPLY', NULL, 1, 1, 55, 55, 55, 'GOOD', 'Giấy A4 Double A'),
(2, 1, 'SUPPLY', NULL, 2, 2, 40, 40, 40, 'GOOD', 'Phấn không bụi Đức Thanh'),
(3, 2, 'SUPPLY', NULL, 5, 5, 17, 17, 17, 'GOOD', 'Axit HCl 37% thực hành Hóa 11'),
(4, 2, 'SUPPLY', NULL, 6, 6, 6, 6, 6, 'GOOD', 'NaOH tinh khiết thực hành Hóa 11'),
(5, 3, 'SUPPLY', NULL, 1, 1, 10, 10, 0, 'GOOD', 'Chờ xuất kho bàn giao'),
(6, 3, 'SUPPLY', NULL, 4, 4, 2, 2, 0, 'GOOD', 'Hộp mực Canon 303'),
(7, 4, 'SUPPLY', NULL, 3, 3, 5, 5, 0, 'GOOD', 'Bút lông bảng trắng Thiên Long');

-- =========================================================================================
-- 25. BẢNG YÊU CẦU MƯỢN - TRẢ THIẾT BỊ (borrow_requests - MT01-MT12)
-- =========================================================================================
DROP TABLE IF EXISTS `borrow_requests`;
CREATE TABLE `borrow_requests` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `borrow_code` VARCHAR(60) NOT NULL UNIQUE,
  `borrower_id` INT NOT NULL,
  `department_id` INT NULL,
  `room_id` INT NULL,
  `school_year_id` INT NULL,
  `purpose` TEXT NOT NULL,
  `borrow_date` DATETIME NOT NULL,
  `expected_return_date` DATETIME NOT NULL,
  `actual_return_date` DATETIME NULL,
  `extension_requested_date` DATETIME NULL,
  `extension_reason` VARCHAR(255) NULL,
  `extension_status` ENUM('NONE', 'PENDING', 'APPROVED', 'REJECTED') DEFAULT 'NONE',
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'BORROWING', 'RETURNED', 'OVERDUE', 'CANCELLED') DEFAULT 'PENDING',
  `approved_by` INT NULL,
  `approved_at` DATETIME NULL,
  `reject_reason` TEXT NULL,
  `handed_over_by` INT NULL,
  `handed_over_at` DATETIME NULL,
  `accessories_note` VARCHAR(255) NULL,
  `returned_to` INT NULL,
  `return_note` TEXT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_borrow_status` (`status`),
  INDEX `idx_borrow_dates` (`borrow_date`, `expected_return_date`),
  CONSTRAINT `fk_borrow_borrower` FOREIGN KEY (`borrower_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_borrow_department` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_borrow_room` FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_borrow_schoolyear` FOREIGN KEY (`school_year_id`) REFERENCES `school_years`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_borrow_approver` FOREIGN KEY (`approved_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_borrow_handover` FOREIGN KEY (`handed_over_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_borrow_return_receiver` FOREIGN KEY (`returned_to`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `borrow_requests` (`id`, `borrow_code`, `borrower_id`, `department_id`, `room_id`, `school_year_id`, `purpose`, `borrow_date`, `expected_return_date`, `actual_return_date`, `status`, `approved_by`, `approved_at`, `handed_over_by`, `handed_over_at`, `accessories_note`, `returned_to`, `return_note`) VALUES
(1, 'PM-20261015-001', 10, 6, 3, 4, 'Mượn bộ loa kéo & micro không dây phục vụ ngoại khóa CLB Tiếng Anh', '2026-10-15 07:30:00', '2026-10-15 17:00:00', '2026-10-15 16:45:00', 'RETURNED', 3, '2026-10-14 16:00:00', 3, '2026-10-15 07:20:00', 'Kèm 02 micro không dây và dây sạc nguồn', 3, 'Đã trả đủ phụ kiện, hoạt động tốt'),
(2, 'PM-20261028-002', 8, 4, 2, 4, 'Mượn máy chiếu Sony lưu động phục vụ thao giảng chuyên đề Tin học ứng dụng AI', '2026-10-28 07:30:00', '2026-11-02 17:00:00', NULL, 'BORROWING', 3, '2026-10-27 15:00:00', 3, '2026-10-28 07:30:00', 'Kèm túi đựng, điều khiển từ xa và cáp HDMI 5m', NULL, NULL),
(3, 'PM-20261031-003', 9, 5, 7, 4, 'Mượn Laptop ASUS ExpertBook để trình chiếu mô phỏng phân tử Hóa học', '2026-11-03 07:30:00', '2026-11-03 11:45:00', NULL, 'PENDING', NULL, NULL, NULL, NULL, 'Kèm sạc zin và chuột quang', NULL, NULL);

-- =========================================================================================
-- 26. BẢNG CHI TIẾT THIẾT BỊ MƯỢN - TRẢ (borrow_details)
-- =========================================================================================
DROP TABLE IF EXISTS `borrow_details`;
CREATE TABLE `borrow_details` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `borrow_request_id` INT NOT NULL,
  `equipment_id` INT NOT NULL,
  `condition_before` ENUM('GOOD', 'FAIR', 'POOR', 'BROKEN') DEFAULT 'GOOD',
  `condition_after` ENUM('GOOD', 'FAIR', 'POOR', 'BROKEN') NULL,
  `is_damaged_or_lost` TINYINT(1) DEFAULT 0,
  `damage_note` VARCHAR(255) NULL,
  `returned_at` DATETIME NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_bdet_request` FOREIGN KEY (`borrow_request_id`) REFERENCES `borrow_requests`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_bdet_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipments`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `borrow_details` (`id`, `borrow_request_id`, `equipment_id`, `condition_before`, `condition_after`, `is_damaged_or_lost`, `returned_at`) VALUES
(1, 1, 7, 'GOOD', 'GOOD', 0, '2026-10-15 16:45:00'),
(2, 2, 5, 'GOOD', NULL, 0, NULL),
(3, 3, 3, 'GOOD', NULL, 0, NULL);

-- =========================================================================================
-- 27. BẢNG PHIẾU ĐIỀU CHUYỂN THIẾT BỊ (transfer_receipts - DC01-DC09)
-- =========================================================================================
DROP TABLE IF EXISTS `transfer_receipts`;
CREATE TABLE `transfer_receipts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `transfer_code` VARCHAR(60) NOT NULL UNIQUE,
  `from_warehouse_id` INT NULL,
  `from_room_id` INT NULL,
  `from_department_id` INT NULL,
  `from_user_id` INT NULL,
  `to_warehouse_id` INT NULL,
  `to_room_id` INT NULL,
  `to_department_id` INT NULL,
  `to_user_id` INT NULL,
  `reason` TEXT NOT NULL,
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', 'CANCELLED') DEFAULT 'PENDING',
  `created_by` INT NOT NULL,
  `approved_by` INT NULL,
  `approved_at` DATETIME NULL,
  `reject_reason` TEXT NULL,
  `completed_by` INT NULL,
  `completed_at` DATETIME NULL,
  `notes` TEXT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_trans_from_wh` FOREIGN KEY (`from_warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_trans_from_room` FOREIGN KEY (`from_room_id`) REFERENCES `rooms`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_trans_from_dept` FOREIGN KEY (`from_department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_trans_from_user` FOREIGN KEY (`from_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_trans_to_wh` FOREIGN KEY (`to_warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_trans_to_room` FOREIGN KEY (`to_room_id`) REFERENCES `rooms`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_trans_to_dept` FOREIGN KEY (`to_department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_trans_to_user` FOREIGN KEY (`to_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_trans_creator` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_trans_approver` FOREIGN KEY (`approved_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_trans_completer` FOREIGN KEY (`completed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `transfer_receipts` (`id`, `transfer_code`, `from_warehouse_id`, `from_room_id`, `from_department_id`, `from_user_id`, `to_warehouse_id`, `to_room_id`, `to_department_id`, `to_user_id`, `reason`, `status`, `created_by`, `approved_by`, `approved_at`, `completed_by`, `completed_at`, `notes`) VALUES
(1, 'DC-20260920-001', 1, NULL, 2, 3, NULL, 3, 6, 10, 'Điều chuyển màn hình tương tác ViewSonic 65 inch từ Kho Trung tâm lắp đặt cho phòng học chất lượng cao B202', 'COMPLETED', 3, 2, '2026-09-20 09:00:00', 3, '2026-09-20 15:30:00', 'Hai bên đã ký biên bản bàn giao và test cảm ứng tốt'),
(2, 'DC-20261030-002', NULL, 7, 5, 9, NULL, 6, 5, 7, 'Đề xuất điều chuyển tạm thời Kính hiển vi Olympus CX23 sang Phòng Thí nghiệm C201 phục vụ hội thi KHKT cấp Trường', 'APPROVED', 7, 2, '2026-10-30 14:00:00', NULL, NULL, 'Đã được Hiệu trưởng phê duyệt, chờ hai phòng xác nhận bàn giao');

-- =========================================================================================
-- 28. BẢNG CHI TIẾT ĐIỀU CHUYỂN THIẾT BỊ (transfer_details)
-- =========================================================================================
DROP TABLE IF EXISTS `transfer_details`;
CREATE TABLE `transfer_details` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `transfer_receipt_id` INT NOT NULL,
  `equipment_id` INT NOT NULL,
  `condition_before` ENUM('GOOD', 'FAIR', 'POOR', 'BROKEN') DEFAULT 'GOOD',
  `condition_after` ENUM('GOOD', 'FAIR', 'POOR', 'BROKEN') DEFAULT 'GOOD',
  `notes` VARCHAR(255) NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_tdet_receipt` FOREIGN KEY (`transfer_receipt_id`) REFERENCES `transfer_receipts`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_tdet_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipments`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `transfer_details` (`id`, `transfer_receipt_id`, `equipment_id`, `condition_before`, `condition_after`, `notes`) VALUES
(1, 1, 6, 'GOOD', 'GOOD', 'Kèm bút cảm ứng từ và giá treo tường chịu lực'),
(2, 2, 8, 'GOOD', 'GOOD', 'Kính hiển vi Olympus CX23 kèm hộp tiêu bản');

-- =========================================================================================
-- 29. BẢNG YÊU CẦU SỬA CHỮA & LỊCH BẢO TRÌ (repair_requests - SC01-SC11)
-- =========================================================================================
DROP TABLE IF EXISTS `repair_requests`;
CREATE TABLE `repair_requests` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `repair_code` VARCHAR(60) NOT NULL UNIQUE,
  `request_type` ENUM('REPAIR', 'MAINTENANCE') DEFAULT 'REPAIR',
  `equipment_id` INT NOT NULL,
  `reported_by` INT NOT NULL,
  `assigned_to` INT NULL,
  `vendor_name` VARCHAR(150) NULL,
  `vendor_phone` VARCHAR(30) NULL,
  `fault_category` ENUM('HARDWARE', 'SOFTWARE', 'PHYSICAL_DAMAGE', 'OPERATION_ERROR', 'PERIODIC_MAINTENANCE') DEFAULT 'HARDWARE',
  `priority` ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT') DEFAULT 'MEDIUM',
  `issue_description` TEXT NOT NULL,
  `images_json` JSON NULL,
  `status` ENUM('NEW', 'RECEIVED', 'IN_PROGRESS', 'WAITING_ACCEPTANCE', 'COMPLETED', 'UNREPAIRABLE', 'CANCELLED') DEFAULT 'NEW',
  `labor_cost` DECIMAL(15,2) DEFAULT 0.00,
  `parts_cost` DECIMAL(15,2) DEFAULT 0.00,
  `service_cost` DECIMAL(15,2) DEFAULT 0.00,
  `total_cost` DECIMAL(15,2) DEFAULT 0.00,
  `solution_description` TEXT NULL,
  `replaced_parts` TEXT NULL,
  `scheduled_date` DATE NULL,
  `next_maintenance_date` DATE NULL,
  `completed_at` DATETIME NULL,
  `accepted_by` INT NULL,
  `accepted_at` DATETIME NULL,
  `condition_after_repair` ENUM('GOOD', 'FAIR', 'POOR', 'BROKEN') NULL,
  `acceptance_note` TEXT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_repair_status` (`status`),
  INDEX `idx_repair_next_maint` (`next_maintenance_date`),
  CONSTRAINT `fk_repair_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipments`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_repair_reporter` FOREIGN KEY (`reported_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_repair_assignee` FOREIGN KEY (`assigned_to`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_repair_acceptor` FOREIGN KEY (`accepted_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `repair_requests` (
  `id`, `repair_code`, `request_type`, `equipment_id`, `reported_by`, `assigned_to`,
  `vendor_name`, `vendor_phone`, `fault_category`, `priority`, `issue_description`, `status`,
  `labor_cost`, `parts_cost`, `service_cost`, `total_cost`, `solution_description`, `replaced_parts`,
  `scheduled_date`, `next_maintenance_date`, `completed_at`, `accepted_by`, `accepted_at`, `condition_after_repair`, `acceptance_note`
) VALUES
(1, 'SC-20261005-001', 'REPAIR', 4, 8, 4, 'Trung tâm Bảo hành Máy chiếu Minh Phát', '0988776655', 'HARDWARE', 'HIGH', 'Máy chiếu Epson tại phòng B201 bị mờ bóng đèn và quạt tản nhiệt kêu to', 'COMPLETED', 200000.00, 950000.00, 0.00, 1150000.00, 'Vệ sinh hệ thống quang học, thay quạt tản nhiệt chính hãng', '01 Quạt tản nhiệt Epson + Keo tản nhiệt', '2026-10-06', '2027-04-06', '2026-10-07 15:00:00', 3, '2026-10-07 16:00:00', 'GOOD', 'Hình ảnh sáng rõ, máy chạy êm'),
(2, 'SC-20261029-002', 'REPAIR', 10, 6, 4, 'Công ty Điện lạnh Bách Khoa Hà Nội', '0912334455', 'HARDWARE', 'URGENT', 'Điều hòa Daikin 18000BTU tại phòng thực hành Tin học B301 báo lỗi U4, không đóng lốc lạnh', 'IN_PROGRESS', 300000.00, 850000.00, 200000.00, 1350000.00, 'Đang xử lý hàn lại giắc tín hiệu bo mạch dàn nóng và nạp bổ sung gas R32', 'Bo giao tiếp tín hiệu + Nạp gas R32', '2026-10-30', '2026-11-05', NULL, NULL, NULL, NULL, NULL),
(3, 'BT-20261020-003', 'MAINTENANCE', 1, 4, 4, 'Nội bộ Phòng Thiết bị', '0901234564', 'PERIODIC_MAINTENANCE', 'MEDIUM', 'Bảo trì định kỳ hệ thống máy tính Phòng Tin học B301 (Vệ sinh bụi, tra keo tản nhiệt, cập nhật Windows & phần mềm học tập)', 'COMPLETED', 0.00, 150000.00, 0.00, 150000.00, 'Đã vệ sinh toàn bộ case và cài đặt bản Ghost chuẩn năm học 2026-2027', 'Keo tản nhiệt Arctic MX-4', '2026-10-20', '2026-11-04', '2026-10-21 17:00:00', 6, '2026-10-21 17:30:00', 'GOOD', 'Phòng máy hoạt động mượt mà');

-- =========================================================================================
-- 30. BẢNG ĐỢT KIỂM KÊ TÀI SẢN & VẬT TƯ (inventory_checks - KK01-KK11)
-- =========================================================================================
DROP TABLE IF EXISTS `inventory_checks`;
CREATE TABLE `inventory_checks` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `check_code` VARCHAR(60) NOT NULL UNIQUE,
  `title` VARCHAR(200) NOT NULL,
  `school_year_id` INT NULL,
  `scope_type` ENUM('ALL', 'WAREHOUSE', 'DEPARTMENT', 'ROOM', 'CATEGORY') DEFAULT 'ALL',
  `warehouse_id` INT NULL,
  `department_id` INT NULL,
  `room_id` INT NULL,
  `category_id` INT NULL,
  `check_date` DATE NOT NULL,
  `status` ENUM('DRAFT', 'IN_PROGRESS', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED') DEFAULT 'IN_PROGRESS',
  `created_by` INT NOT NULL,
  `approved_by` INT NULL,
  `approved_at` DATETIME NULL,
  `committee_members` TEXT NULL,
  `summary_note` TEXT NULL,
  `explanation_note` TEXT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_icheck_schoolyear` FOREIGN KEY (`school_year_id`) REFERENCES `school_years`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_icheck_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_icheck_department` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_icheck_room` FOREIGN KEY (`room_id`) REFERENCES `rooms`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_icheck_category` FOREIGN KEY (`category_id`) REFERENCES `equipment_categories`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_icheck_creator` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_icheck_approver` FOREIGN KEY (`approved_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `inventory_checks` (`id`, `check_code`, `title`, `school_year_id`, `scope_type`, `warehouse_id`, `department_id`, `room_id`, `check_date`, `status`, `created_by`, `approved_by`, `approved_at`, `committee_members`, `summary_note`, `explanation_note`) VALUES
(1, 'KK-20261001-001', 'Kiểm kê định kỳ Thiết bị Phòng Thực hành Tin học B301 - Đầu Học kỳ I', 4, 'ROOM', NULL, 4, 4, '2026-10-01', 'APPROVED', 3, 2, '2026-10-02 10:00:00', '1. Lê Thị Thanh Hương (Thủ kho); 2. Hoàng Văn Thái (Tổ trưởng Toán-Tin); 3. Vũ Thị Mai Lan (Kế toán)', 'Tổng số thiết bị khớp sổ sách, phát hiện 01 điều hòa Daikin hoạt động yếu cần bảo trì', 'Đã lập phiếu bảo trì cho điều hòa Daikin'),
(2, 'KK-20261030-002', 'Kiểm kê Kho Thiết bị & Vật tư Trung tâm Quý IV/2026', 4, 'WAREHOUSE', 1, NULL, NULL, '2026-10-30', 'IN_PROGRESS', 3, NULL, NULL, '1. Lê Thị Thanh Hương (Thủ kho); 2. Phạm Hoàng Nam (CB Thiết bị); 3. Vũ Thị Mai Lan (Kế toán)', 'Đang thực hiện quét mã QR và đếm tồn kho thực tế tại Kho Trung tâm', NULL);

-- =========================================================================================
-- 31. BẢNG CHI TIẾT ĐỢT KIỂM KÊ (inventory_check_details)
-- =========================================================================================
DROP TABLE IF EXISTS `inventory_check_details`;
CREATE TABLE `inventory_check_details` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `inventory_check_id` INT NOT NULL,
  `item_type` ENUM('EQUIPMENT', 'SUPPLY') NOT NULL,
  `equipment_id` INT NULL,
  `supply_id` INT NULL,
  `warehouse_id` INT NULL,
  `system_quantity` INT NOT NULL DEFAULT 1,
  `actual_quantity` INT NOT NULL DEFAULT 1,
  `difference_quantity` INT NOT NULL DEFAULT 0,
  `system_status` VARCHAR(40) NULL,
  `actual_status` VARCHAR(40) NULL,
  `system_room_id` INT NULL,
  `actual_room_id` INT NULL,
  `discrepancy_type` ENUM('MATCH', 'SURPLUS', 'SHORTAGE', 'WRONG_LOCATION', 'DAMAGED') DEFAULT 'MATCH',
  `checked_by` INT NULL,
  `checked_at` DATETIME NULL,
  `note` VARCHAR(255) NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_icdet_check` FOREIGN KEY (`inventory_check_id`) REFERENCES `inventory_checks`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_icdet_eq` FOREIGN KEY (`equipment_id`) REFERENCES `equipments`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_icdet_supply` FOREIGN KEY (`supply_id`) REFERENCES `supplies`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_icdet_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_icdet_sysroom` FOREIGN KEY (`system_room_id`) REFERENCES `rooms`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_icdet_actroom` FOREIGN KEY (`actual_room_id`) REFERENCES `rooms`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_icdet_checker` FOREIGN KEY (`checked_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `inventory_check_details` (`id`, `inventory_check_id`, `item_type`, `equipment_id`, `supply_id`, `warehouse_id`, `system_quantity`, `actual_quantity`, `difference_quantity`, `system_status`, `actual_status`, `system_room_id`, `actual_room_id`, `discrepancy_type`, `checked_by`, `checked_at`, `note`) VALUES
(1, 1, 'EQUIPMENT', 1, NULL, NULL, 1, 1, 0, 'GOOD', 'GOOD', 4, 4, 'MATCH', 3, '2026-10-01 09:00:00', 'Đã quét QR khớp vị trí và hoạt động tốt'),
(2, 1, 'EQUIPMENT', 2, NULL, NULL, 1, 1, 0, 'GOOD', 'GOOD', 4, 4, 'MATCH', 3, '2026-10-01 09:05:00', 'Đã quét QR khớp vị trí'),
(3, 1, 'EQUIPMENT', 10, NULL, NULL, 1, 1, 0, 'GOOD', 'POOR', 4, 4, 'DAMAGED', 4, '2026-10-01 09:15:00', 'Điều hòa làm lạnh kém, cần bảo trì'),
(4, 2, 'EQUIPMENT', 3, NULL, 1, 1, 1, 0, 'GOOD', 'GOOD', NULL, NULL, 'MATCH', 3, '2026-10-30 10:00:00', 'Laptop ASUS có mặt tại Kệ A01'),
(5, 2, 'EQUIPMENT', 7, NULL, 1, 1, 1, 0, 'GOOD', 'GOOD', NULL, NULL, 'MATCH', 3, '2026-10-30 10:10:00', 'Bộ loa JBL đủ phụ kiện'),
(6, 2, 'SUPPLY', NULL, 1, 1, 145, 145, 0, 'GOOD', 'GOOD', NULL, NULL, 'MATCH', 3, '2026-10-30 10:30:00', 'Khớp số lượng 145 ram giấy A4'),
(7, 2, 'SUPPLY', NULL, 2, 1, 110, 108, -2, 'GOOD', 'GOOD', NULL, NULL, 'SHORTAGE', 3, '2026-10-30 10:45:00', 'Hao hụt 02 hộp phấn do vỡ ẩm trong quá trình lưu kho');

-- =========================================================================================
-- 32. BẢNG HỒ SƠ THANH LÝ TÀI SẢN (disposal_receipts - TL01-TL08)
-- =========================================================================================
DROP TABLE IF EXISTS `disposal_receipts`;
CREATE TABLE `disposal_receipts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `disposal_code` VARCHAR(60) NOT NULL UNIQUE,
  `title` VARCHAR(200) NOT NULL,
  `school_year_id` INT NULL,
  `disposal_method` ENUM('SALE', 'DESTRUCTION', 'DONATION', 'OTHER') DEFAULT 'SALE',
  `total_original_value` DECIMAL(18,2) DEFAULT 0.00,
  `total_residual_value` DECIMAL(18,2) DEFAULT 0.00,
  `total_recovered_amount` DECIMAL(18,2) DEFAULT 0.00,
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED') DEFAULT 'PENDING',
  `proposed_by` INT NOT NULL,
  `approved_by` INT NULL,
  `approved_at` DATETIME NULL,
  `reject_reason` TEXT NULL,
  `completed_at` DATETIME NULL,
  `council_members` TEXT NULL,
  `reason` TEXT NULL,
  `notes` TEXT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_disp_schoolyear` FOREIGN KEY (`school_year_id`) REFERENCES `school_years`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_disp_proposer` FOREIGN KEY (`proposed_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_disp_approver` FOREIGN KEY (`approved_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `disposal_receipts` (`id`, `disposal_code`, `title`, `school_year_id`, `disposal_method`, `total_original_value`, `total_residual_value`, `total_recovered_amount`, `status`, `proposed_by`, `approved_by`, `approved_at`, `completed_at`, `council_members`, `reason`, `notes`) VALUES
(1, 'TL-20260615-001', 'Thanh lý thiết bị văn phòng cũ hỏng hết thời gian khấu hao năm học 2025-2026', 3, 'SALE', 3200000.00, 0.00, 250000.00, 'COMPLETED', 3, 2, '2026-06-15 10:00:00', '2026-06-15 16:00:00', 'TS. Trần Minh Đức (Chủ tịch HĐ); Vũ Thị Mai Lan (Kế toán trưởng); Lê Thị Thanh Hương (Thủ kho)', 'Thiết bị mua từ năm 2019 đã hết khấu hao, hỏng cụm sấy và bo nguồn không còn linh kiện thay thế kinh tế', 'Đã nộp khoản thu hồi thanh lý 250.000đ vào quỹ nhà trường');

-- =========================================================================================
-- 33. BẢNG CHI TIẾT THIẾT BỊ THANH LÝ (disposal_details)
-- =========================================================================================
DROP TABLE IF EXISTS `disposal_details`;
CREATE TABLE `disposal_details` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `disposal_receipt_id` INT NOT NULL,
  `equipment_id` INT NOT NULL,
  `reason` VARCHAR(255) NOT NULL,
  `current_condition` VARCHAR(100) NULL,
  `original_value` DECIMAL(15,2) DEFAULT 0.00,
  `residual_value` DECIMAL(15,2) DEFAULT 0.00,
  `recovered_amount` DECIMAL(15,2) DEFAULT 0.00,
  `notes` VARCHAR(255) NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_dispdet_receipt` FOREIGN KEY (`disposal_receipt_id`) REFERENCES `disposal_receipts`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_dispdet_equipment` FOREIGN KEY (`equipment_id`) REFERENCES `equipments`(`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `disposal_details` (`id`, `disposal_receipt_id`, `equipment_id`, `reason`, `current_condition`, `original_value`, `residual_value`, `recovered_amount`, `notes`) VALUES
(1, 1, 11, 'Cháy cụm sấy và bo mạch chính, đã hết 100% thời gian khấu hao 5 năm', 'BROKEN', 3200000.00, 0.00, 250000.00, 'Thanh lý phế liệu điện tử theo biên bản hội đồng');

-- =========================================================================================
-- 34. BẢNG THÔNG BÁO HỆ THỐNG (notifications - TBM01-TBM07)
-- =========================================================================================
DROP TABLE IF EXISTS `notifications`;
CREATE TABLE `notifications` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `message` TEXT NOT NULL,
  `notification_type` ENUM('NEW_REQUEST', 'APPROVAL_RESULT', 'OVERDUE_BORROW', 'LOW_STOCK', 'MAINTENANCE_DUE', 'INVENTORY_CHECK', 'SYSTEM') DEFAULT 'SYSTEM',
  `reference_type` VARCHAR(60) NULL,
  `reference_id` INT NULL,
  `is_read` TINYINT(1) DEFAULT 0,
  `read_at` DATETIME NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_notif_user_read` (`user_id`, `is_read`),
  CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `notification_type`, `reference_type`, `reference_id`, `is_read`, `read_at`) VALUES
(1, 2, 'Phiếu nhập kho mới chờ duyệt: PNK-20261030-1004', 'Thủ kho Lê Thị Thanh Hương vừa trình duyệt phiếu nhập bổ sung 20 hộp mực in Canon 303.', 'NEW_REQUEST', 'IMPORT_RECEIPT', 4, 0, NULL),
(2, 3, 'Cảnh báo tồn kho thấp: 03 vật tư dưới ngưỡng tối thiểu', 'Các vật tư chạm/dưới định mức tồn tối thiểu: Bút lông bảng trắng WB-03 (còn 18/25), Hộp mực Canon 303 (còn 6/10), Axit HCl 37% (còn 8/10).', 'LOW_STOCK', 'INVENTORY_STOCK', NULL, 0, NULL),
(3, 3, 'Yêu cầu mượn thiết bị mới: PM-20261031-003', 'Giáo viên Ngô Thị Thu Hà đăng ký mượn Laptop ASUS ExpertBook vào ngày 03/11/2026.', 'NEW_REQUEST', 'BORROW_REQUEST', 3, 0, NULL),
(4, 10, 'Đề nghị cấp phát CP-20261029-2003 đã được phê duyệt', 'Đề nghị cấp phát giấy in A4 và mực in của cô Đỗ Minh Trang đã được Hiệu trưởng phê duyệt. Vui lòng liên hệ Kho để nhận bàn giao.', 'APPROVAL_RESULT', 'ALLOCATION_REQUEST', 3, 1, '2026-10-30 10:15:00'),
(5, 4, 'Nhắc lịch bảo trì định kỳ: Phòng máy Tin học B301', 'Thiết bị Điều hòa Daikin 18000BTU (TB-DL-0001) có lịch kiểm tra sau sửa chữa vào ngày 05/11/2026.', 'MAINTENANCE_DUE', 'REPAIR_REQUEST', 2, 0, NULL),
(6, 6, 'Thông báo đợt kiểm kê Quý IV/2026: KK-20261030-002', 'Nhà trường đang triển khai đợt kiểm kê định kỳ Quý IV/2026, đề nghị các tổ trưởng chuyên môn phối hợp đối chiếu số liệu.', 'INVENTORY_CHECK', 'INVENTORY_CHECK', 2, 0, NULL);

SET FOREIGN_KEY_CHECKS = 1;

