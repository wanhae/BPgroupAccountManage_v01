const { chromium } = require('@playwright/test');
const path = require('path');
(async () => {
  const out = path.resolve('.omo/evidence/global-review-rerun');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto('http://127.0.0.1:51200/uploads');
  await page.getByLabel('Source type').selectOption('tax_invoice');
  await page.getByLabel('Excel workbook').setInputFiles(path.join(out, 'korean-tax-unique.xlsx'));
  await page.getByRole('button', { name: 'Preview workbook' }).click();
  await page.getByRole('cell', { name: '고유한글상사-리런' }).waitFor();
  const taxNew = await page.getByTestId('new-row-count').innerText();
  const taxError = await page.getByTestId('error-row-count').innerText();
  await page.screenshot({ path: path.join(out, 'browser-korean-tax-unique-preview.png'), fullPage: true });
  console.log(`taxUniqueNew=${taxNew.replace(/\s+/g, ' ')}`);
  console.log(`taxUniqueError=${taxError.replace(/\s+/g, ' ')}`);
  await browser.close();
})();
