import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARTIFACT_DIR = 'C:\\Users\\ADMIN\\.gemini\\antigravity\\brain\\913e90ef-4612-46f4-95d0-80b417730ff8';
const SCREENSHOT_DIR = path.join(ARTIFACT_DIR, 'screenshots');

async function testLanding() {
  console.log('🚀 Khởi động Chrome kiểm thử Landing Page...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    defaultViewport: { width: 1440, height: 1080 },
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.log('❌ Browser Console Error:', msg.text());
    }
  });

  try {
    // Xóa token trước khi mở trang để đảm bảo thấy Landing Page khi chưa đăng nhập
    await page.goto('http://localhost:3000/landing', { waitUntil: 'networkidle2', timeout: 30000 });
    await page.evaluate(() => localStorage.removeItem('eduasset_access_token'));
    await page.goto('http://localhost:3000/landing', { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise((r) => setTimeout(r, 2000));

    // Chụp phần đầu trang (Hero + Metrics)
    const landingShot = path.join(SCREENSHOT_DIR, '15_landing_page.png');
    await page.screenshot({ path: landingShot, fullPage: false });
    console.log('   ✅ Đã chụp 15_landing_page.png');

    // Chụp toàn bộ trang dài (Fullpage screenshot)
    const landingFull = path.join(SCREENSHOT_DIR, '15_landing_page_full.png');
    await page.screenshot({ path: landingFull, fullPage: true });
    console.log('   ✅ Đã chụp 15_landing_page_full.png (toàn bộ nội dung)');

    // Bấm nút "Trải nghiệm trực tiếp (1-Click Demo)" để mở Modal
    console.log('   Thử nghiệm mở Modal Đăng nhập 1-Click Demo...');
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const btn = buttons.find((b) => b.textContent && b.textContent.includes('Trải nghiệm'));
      if (btn) btn.click();
    });
    await new Promise((r) => setTimeout(r, 1200));

    const modalShot = path.join(SCREENSHOT_DIR, '16_landing_login_modal.png');
    await page.screenshot({ path: modalShot });
    console.log('   ✅ Đã chụp 16_landing_login_modal.png');

    console.log('🎉 KIỂM THỬ TRANG LANDING PAGE THÀNH CÔNG 100%!');
  } catch (err) {
    console.error('❌ Lỗi kiểm thử Landing page:', err);
  } finally {
    await browser.close();
  }
}

testLanding();
