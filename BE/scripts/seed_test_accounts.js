import bcrypt from 'bcryptjs';
import sequelize from '../src/config/database.js';

async function seedTestAccounts() {
  const accounts = [
    {
      employee_code: 'CB-ADMIN-01',
      username: 'admin_test',
      email: 'admin@gmail.com',
      password: 'adminpassword',
      full_name: 'Nguyễn Quốc Cường',
      position: 'Quản trị viên hệ thống',
      role_id: 1,
      department_id: 2,
    },
    {
      employee_code: 'CB-BGH-01',
      username: 'principal',
      email: 'principal@gmail.com',
      password: 'principalpassword',
      full_name: 'TS. Trần Minh Đức',
      position: 'Hiệu trưởng',
      role_id: 2,
      department_id: 1,
    },
    {
      employee_code: 'CB-KHO-01',
      username: 'warehouse',
      email: 'warehouse@gmail.com',
      password: 'warehousepassword',
      full_name: 'Lê Thị Thanh Hương',
      position: 'Cán bộ Thiết bị - Thủ kho',
      role_id: 3,
      department_id: 2,
    },
    {
      employee_code: 'CB-KT-01',
      username: 'accountant',
      email: 'accountant@gmail.com',
      password: 'accountantpassword',
      full_name: 'Vũ Thị Mai Lan',
      position: 'Kế toán trưởng',
      role_id: 4,
      department_id: 3,
    },
    {
      employee_code: 'CB-GV-01',
      username: 'teacher',
      email: 'teacher@gmail.com',
      password: 'teacherpassword',
      full_name: 'ThS. Bùi Tuấn Anh',
      position: 'Giáo viên bộ môn Toán - Tin',
      role_id: 6,
      department_id: 4,
    },
    {
      employee_code: 'CB-TBM-01',
      username: 'head',
      email: 'head@gmail.com',
      password: 'headpassword',
      full_name: 'ThS. Hoàng Văn Thái',
      position: 'Trưởng bộ môn Toán - Tin',
      role_id: 5,
      department_id: 4,
    },
  ];

  for (const acc of accounts) {
    const password_hash = await bcrypt.hash(acc.password, 10);
    const [existing] = await sequelize.query(
      'SELECT id FROM users WHERE email = ? OR username = ?',
      { replacements: [acc.email, acc.username] }
    );

    if (existing.length > 0) {
      await sequelize.query(
        'UPDATE users SET employee_code = ?, password_hash = ?, full_name = ?, position = ?, role_id = ?, department_id = ?, status = "ACTIVE" WHERE id = ?',
        {
          replacements: [
            acc.employee_code,
            password_hash,
            acc.full_name,
            acc.position,
            acc.role_id,
            acc.department_id,
            existing[0].id,
          ],
        }
      );
      console.log(`✅ Đã cập nhật: ${acc.email} -> ${acc.full_name}`);
    } else {
      await sequelize.query(
        'INSERT INTO users (employee_code, username, email, password_hash, full_name, position, role_id, department_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, "ACTIVE")',
        {
          replacements: [
            acc.employee_code,
            acc.username,
            acc.email,
            password_hash,
            acc.full_name,
            acc.position,
            acc.role_id,
            acc.department_id,
          ],
        }
      );
      console.log(`✅ Đã thêm mới: ${acc.email} -> ${acc.full_name}`);
    }
  }

  process.exit(0);
}

seedTestAccounts().catch((err) => {
  console.error('❌ Lỗi:', err);
  process.exit(1);
});
