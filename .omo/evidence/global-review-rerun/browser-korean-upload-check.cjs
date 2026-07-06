const { chromium } = require('@playwright/test');
const path = require('path');

(async () => {
  const out = path.resolve('.omo/evidence/global-review-rerun');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto('http://127.0.0.1:51200/uploads');
  await page.getByLabel('Source type').selectOption('tax_invoice');
  await page.getByLabel('Excel workbook').setInputFiles(path.join(out, 'korean-tax.xlsx'));
  await page.getByRole('button', { name: 'Preview workbook' }).click();
  await page.getByTestId('new-row-count').waitFor();
  const taxNew = await page.getByTestId('new-row-count').innerText();
  const taxError = await page.getByTestId('error-row-count').innerText();
  await page.getByRole('cell', { name: '한글상사' }).waitFor();
  await page.screenshot({ path: path.join(out, 'browser-korean-tax-preview.png'), fullPage: true });

  await page.getByLabel('Source type').selectOption('bank_transaction');
  await page.getByLabel('Excel workbook').setInputFiles(path.join(out, 'korean-bank.xlsx'));
  await page.getByRole('button', { name: 'Preview workbook' }).click();
  await page.getByRole('cell', { name: '한글 입금' }).waitFor();
  const bankNew = await page.getByTestId('new-row-count').innerText();
  const bankError = await page.getByTestId('error-row-count').innerText();
  await page.screenshot({ path: path.join(out, 'browser-korean-bank-preview.png'), fullPage: true });
  console.log(`taxNew=${taxNew.replace(/\s+/g, ' ')}`);
  console.log(`taxError=${taxError.replace(/\s+/g, ' ')}`);
  console.log(`bankNew=${bankNew.replace(/\s+/g, ' ')}`);
  console.log(`bankError=${bankError.replace(/\s+/g, ' ')}`);
  await browser.close();
})().catch(async (error) => {
  console.error(error);
  process.exitCode = 1;
});
