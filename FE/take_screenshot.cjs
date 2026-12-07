const puppeteer = require('puppeteer-core');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  console.log('Navigating to http://localhost:3000...');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle2' });

  // Direct localStorage injection or API login
  await page.evaluate(() => {
    // Check if user is logged in
  });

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

  console.log('Navigating to phan-quyen...');
  await page.goto('http://localhost:3000/phan-quyen', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));
  await page.screenshot({ path: 'C:/Users/ADMIN/.gemini/antigravity/brain/913e90ef-4612-46f4-95d0-80b417730ff8/screenshots/28_phan_quyen_clean_no_redundant_headers.png' });

  console.log('Navigating to thiet-bi...');
  await page.goto('http://localhost:3000/thiet-bi', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));
  await page.screenshot({ path: 'C:/Users/ADMIN/.gemini/antigravity/brain/913e90ef-4612-46f4-95d0-80b417730ff8/screenshots/29_thiet_bi_clean.png' });

  console.log('Done!');
  await browser.close();
})();

