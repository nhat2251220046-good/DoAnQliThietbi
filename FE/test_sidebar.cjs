const puppeteer = require('puppeteer-core');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  await page.goto('http://localhost:3000', { waitUntil: 'networkidle2' });

  const buttons = await page.$$('button');
  for (const b of buttons) {
    const text = await page.evaluate(el => el.textContent, b);
    if (text && text.includes('Đăng nhập hệ thống')) {
      await b.click();
      await new Promise(r => setTimeout(r, 1000));
      break;
    }
  }

  const emailInput = await page.$('input[placeholder*="Email"], input[type="email"], input[type="text"]');
  const passwordInput = await page.$('input[type="password"]');
  if (emailInput && passwordInput) {
    await emailInput.click({ clickCount: 3 });
    await emailInput.type('admin@gmail.com');
    await passwordInput.click({ clickCount: 3 });
    await passwordInput.type('adminpassword');
    const submitBtn = await page.$('button[type="submit"]');
    if (submitBtn) await submitBtn.click();
  }

  await new Promise(r => setTimeout(r, 3000));
  await page.screenshot({ path: 'C:/Users/ADMIN/.gemini/antigravity/brain/913e90ef-4612-46f4-95d0-80b417730ff8/screenshots/31_sidebar_no_landing_link.png' });

  await browser.close();
})();

