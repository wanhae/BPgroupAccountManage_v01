import { expect, test } from '@playwright/test'

test('adversarial text renders as text without browser execution', async ({ page }) => {
  const events: string[] = []
  page.on('dialog', async dialog => {
    events.push('dialog:' + dialog.type() + ':' + dialog.message())
    await dialog.dismiss()
  })
  page.on('pageerror', error => events.push('pageerror:' + error.message))
  page.on('console', message => {
    if (message.type() === 'error') events.push('console-error:' + message.text())
  })
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/transactions?source=bank_transaction&organizationId=cmr4th8nu000088vd6fndfxrw&search=Customer%20deposit')
  await expect(page.getByRole('cell', { exact: true, name: 'Customer deposit' })).toBeVisible()
  await expect(page.getByText('<img src=x onerror=alert(1)>', { exact: true })).toBeVisible()
  await page.screenshot({ path: '.omo/evidence/global-debug-runtime-audit/22-xss-tag-render.png', fullPage: true })
  await page.goto('/transactions?source=tax_invoice&organizationId=cmr4th8nu000088vd6fndfxrw&search=Alpha')
  await expect(page.getByText('Alpha <script>alert(1)</script>', { exact: true })).toBeVisible()
  await page.screenshot({ path: '.omo/evidence/global-debug-runtime-audit/23-script-text-render.png', fullPage: true })
  console.log(JSON.stringify({ events, eventCount: events.length }))
  expect(events).toEqual([])
})
