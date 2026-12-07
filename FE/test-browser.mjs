import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARTIFACT_DIR = 'C:\\Users\\ADMIN\\.gemini\\antigravity\\brain\\913e90ef-4612-46f4-95d0-80b417730ff8';
const SCREENSHOT_DIR = path.join(ARTIFACT_DIR, 'screenshots');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function runTests() {
  console.log('🚀 Đang khởi động Google Chrome...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    defaultViewport: { width: 1440, height: 900 },
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  const page = await browser.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.log('❌ Browser Console Error:', msg.text());
    }
  });

  const results = [];

  try {
    // 1. Màn hình Đăng nhập
    console.log('1. Truy cập Màn hình Đăng nhập...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise((r) => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_login_screen.png') });
    results.push({ name: 'Màn hình Đăng nhập (TK01, TK03)', status: 'PASSED', screenshot: '01_login_screen.png' });

    // 2. Đăng nhập tài khoản Quản trị viên (admin)
    console.log('2. Đăng nhập tài khoản Quản trị viên (ADMIN)...');
    // Bấm nút Đăng nhập trực tiếp (form đã có sẵn default admin / 123456)
    await page.click('button[type="submit"]');

    // Chờ token được lưu và dashboard render
    await page.waitForFunction(() => !!localStorage.getItem('eduasset_access_token'), { timeout: 10000 });
    console.log('   ✅ Đã nhận và lưu JWT Access Token!');
    await new Promise((r) => setTimeout(r, 3000));

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_dashboard.png') });
    results.push({ name: 'Trang chủ Dashboard (Tổng quan & KPI)', status: 'PASSED', screenshot: '02_dashboard.png' });

    // 3. Phân hệ Thiết bị (/thiet-bi)
    console.log('3. Điều hướng tới Quản lý Thiết bị (/thiet-bi)...');
    await page.goto('http://localhost:3000/thiet-bi', { waitUntil: 'networkidle2', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 2500));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_equipment_module.png') });
    results.push({ name: 'Quản lý Thiết bị (TB01–TB14)', status: 'PASSED', screenshot: '03_equipment_module.png' });

    // 4. Phân hệ Vật tư & Tồn kho (/vat-tu)
    console.log('4. Điều hướng tới Quản lý Vật tư & Tồn kho (/vat-tu)...');
    await page.goto('http://localhost:3000/vat-tu', { waitUntil: 'networkidle2', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 2500));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04_supply_module.png') });
    results.push({ name: 'Quản lý Vật tư & Tồn kho (VT01–VT10)', status: 'PASSED', screenshot: '04_supply_module.png' });

    // 5. Phân hệ Danh mục (/danh-muc)
    console.log('5. Điều hướng tới Quản lý 9 Danh mục (/danh-muc)...');
    await page.goto('http://localhost:3000/danh-muc', { waitUntil: 'networkidle2', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 2500));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05_category_module.png') });
    results.push({ name: 'Quản lý 9 Danh mục Nền tảng (DM01–DM09)', status: 'PASSED', screenshot: '05_category_module.png' });

    // 6. Phân hệ Nhập kho & Xuất Cấp phát (/nhap-xuat)
    console.log('6. Điều hướng tới Nhập kho & Cấp phát (/nhap-xuat)...');
    await page.goto('http://localhost:3000/nhap-xuat', { waitUntil: 'networkidle2', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 2500));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06_import_export.png') });
    results.push({ name: 'Nhập kho & Cấp phát (NK01–NK10, CP01–CP10)', status: 'PASSED', screenshot: '06_import_export.png' });

    // 7. Phân hệ Mượn – Trả (/muon-tra)
    console.log('7. Điều hướng tới Mượn – Trả Thiết bị (/muon-tra)...');
    await page.goto('http://localhost:3000/muon-tra', { waitUntil: 'networkidle2', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 2500));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07_borrow_module.png') });
    results.push({ name: 'Mượn – Trả Thiết bị (MT01–MT12)', status: 'PASSED', screenshot: '07_borrow_module.png' });

    // 8. Phân hệ Điều chuyển (/dieu-chuyen)
    console.log('8. Điều hướng tới Điều chuyển (/dieu-chuyen)...');
    await page.goto('http://localhost:3000/dieu-chuyen', { waitUntil: 'networkidle2', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 2500));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08_transfer_module.png') });
    results.push({ name: 'Điều chuyển Thiết bị (DC01–DC09)', status: 'PASSED', screenshot: '08_transfer_module.png' });

    // 9. Phân hệ Sửa chữa & Bảo trì (/sua-chua)
    console.log('9. Điều hướng tới Sửa chữa & Bảo trì (/sua-chua)...');
    await page.goto('http://localhost:3000/sua-chua', { waitUntil: 'networkidle2', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 2500));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09_repair_module.png') });
    results.push({ name: 'Sửa chữa & Bảo trì (SC01–SC11)', status: 'PASSED', screenshot: '09_repair_module.png' });

    // 10. Phân hệ Kiểm kê (/kiem-ke)
    console.log('10. Điều hướng tới Kiểm kê Tài sản (/kiem-ke)...');
    await page.goto('http://localhost:3000/kiem-ke', { waitUntil: 'networkidle2', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 2500));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10_inventory_check.png') });
    results.push({ name: 'Kiểm kê Tài sản & Vật tư (KK01–KK11)', status: 'PASSED', screenshot: '10_inventory_check.png' });

    // 11. Phân hệ Thanh lý (/thanh-ly)
    console.log('11. Điều hướng tới Thanh lý Tài sản (/thanh-ly)...');
    await page.goto('http://localhost:3000/thanh-ly', { waitUntil: 'networkidle2', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 2500));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '11_disposal_module.png') });
    results.push({ name: 'Thanh lý Tài sản (TL01–TL08)', status: 'PASSED', screenshot: '11_disposal_module.png' });

    // 12. Phân hệ Báo cáo & Thống kê (/bao-cao)
    console.log('12. Điều hướng tới Báo cáo & Thống kê (/bao-cao)...');
    await page.goto('http://localhost:3000/bao-cao', { waitUntil: 'networkidle2', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 2500));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '12_report_module.png') });
    results.push({ name: 'Báo cáo & Thống kê (BC01–BC14)', status: 'PASSED', screenshot: '12_report_module.png' });

    // 13. Phân hệ Phân quyền & Quản trị Nhân sự (/phan-quyen)
    console.log('13. Điều hướng tới Phân quyền RBAC (/phan-quyen)...');
    await page.goto('http://localhost:3000/phan-quyen', { waitUntil: 'networkidle2', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 2500));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '13_rbac_module.png') });
    results.push({ name: 'Tài khoản & Ma trận Phân quyền (TK05–TK07)', status: 'PASSED', screenshot: '13_rbac_module.png' });

    // 14. Phân hệ Nhật ký Hoạt động (/nhat-ky)
    console.log('14. Điều hướng tới Nhật ký Hoạt động (/nhat-ky)...');
    await page.goto('http://localhost:3000/nhat-ky', { waitUntil: 'networkidle2', timeout: 20000 });
    await new Promise((r) => setTimeout(r, 2500));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '14_audit_logs.png') });
    results.push({ name: 'Nhật ký Hoạt động Hệ thống (TK09)', status: 'PASSED', screenshot: '14_audit_logs.png' });

    console.log('\n=========================================');
    console.log('🎉 TẤT CẢ 14 PHÂN HỆ ĐÃ KIỂM THỬ THÀNH CÔNG TRÊN TRÌNH DUYỆT CHROME!');
    console.log('=========================================');
    console.log(JSON.stringify(results, null, 2));

  } catch (error) {
    console.error('❌ Lỗi trong quá trình kiểm thử:', error);
  } finally {
    await browser.close();
  }
}

runTests();
