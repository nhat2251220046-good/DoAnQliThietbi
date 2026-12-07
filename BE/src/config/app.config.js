import dotenv from 'dotenv';

dotenv.config();

export const appConfig = {
  port: parseInt(process.env.PORT, 10) || 5000,
  env: process.env.NODE_ENV || 'development',
  apiPrefix: process.env.API_PREFIX || '/api/v1',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  jwt: {
    secret: process.env.JWT_SECRET || 'SchoolEquipmentSuppliesSecretKey_2026_Enterprise!@#',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    resetExpiresIn: process.env.JWT_RESET_EXPIRES_IN || '15m',
  },
  bcrypt: {
    saltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 10,
  },
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    name: process.env.DB_NAME || 'quan_ly_thiet_bi_vat_tu_truong_hoc',
    user: process.env.DB_USER || 'root',
    pass: process.env.DB_PASS || '',
    logging: process.env.DB_LOGGING === 'true',
  },
};

export const ROLES = {
  ADMIN: 'ADMIN',                   // Quản trị viên
  PRINCIPAL: 'PRINCIPAL',           // Ban giám hiệu / Người duyệt
  WAREHOUSE_STAFF: 'WAREHOUSE_STAFF', // Nhân viên thiết bị / Thủ kho
  ACCOUNTANT: 'ACCOUNTANT',         // Kế toán
  DEPARTMENT_HEAD: 'DEPARTMENT_HEAD', // Trưởng bộ môn / Trưởng phòng
  TEACHER: 'TEACHER',               // Giáo viên / Nhân viên
};

export const EQUIPMENT_STATUS = {
  NEW: 'NEW',                       // Mới nhập
  AVAILABLE: 'AVAILABLE',           // Sẵn sàng
  IN_USE: 'IN_USE',                 // Đang sử dụng (đã cấp phát về phòng/bộ môn)
  BORROWED: 'BORROWED',             // Đang cho mượn
  DAMAGED: 'DAMAGED',               // Hỏng
  REPAIRING: 'REPAIRING',           // Đang sửa chữa / bảo trì
  LIQUIDATED: 'LIQUIDATED',         // Đã thanh lý
  INACTIVE: 'INACTIVE',             // Ngừng theo dõi (TB03, QĐ10)
};

export const CONDITION_STATUS = {
  GOOD: 'GOOD',                     // Tốt
  FAIR: 'FAIR',                     // Khá / Bình thường
  POOR: 'POOR',                     // Kém / Cũ
  BROKEN: 'BROKEN',                 // Hư hỏng
};

export const RECEIPT_STATUS = {
  DRAFT: 'DRAFT',
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
};

export default appConfig;

