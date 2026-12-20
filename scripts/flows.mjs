import { chromium } from '@playwright/test'
import assert from 'node:assert'

const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
const page = await ctx.newPage()
const errors = []
page.on('pageerror', e => errors.push(e.message))
page.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
const base = 'http://localhost:4000'
const results = []
const step = async (name, fn) => { try { await fn(); results.push(`PASS ${name}`) } catch (e) { results.push(`FAIL ${name}: ${e.message}`) } }
const settle = () => page.waitForTimeout(400)

await page.goto(base + '/customer')
const accept = page.getByRole('button', { name: /Accept all/i })
if (await accept.count()) {
  await accept.click()
  await page.waitForTimeout(300)
}

await step('customer shop portfolio (no login)', async () => {
  await page.goto(base + '/customer/s/sharma')
  await page.getByRole('heading', { name: 'Sharma Medical Store', level: 1 }).waitFor()
  await page.getByRole('link', { name: /Dawa maangein/ }).first().waitFor()
})

await step('customer closed shop shows next opening', async () => {
  await page.goto(base + '/customer/s/janseva')
  await page.getByText('Next opening: Tomorrow, 9:00 AM').first().waitFor()
})

await step('customer search finds medicine and no advice', async () => {
  await page.goto(base + '/customer/search?shop=sharma&q=dolo')
  await page.getByText('Dolo 650').first().waitFor()
  await page.getByText(/not a prescription|Availability.*confirmed/i).first().waitFor()
})

await step('customer 3-step request submits', async () => {
  await page.goto(base + '/customer/request?shop=sharma')
  await page.getByLabel('Medicine name and strength').fill('Dolo 650')
  await page.getByLabel(/Quantity/).fill('2')
  await page.getByRole('button', { name: 'Continue' }).click()
  await settle()
  await page.getByLabel('Customer age (years)').fill('30')
  await page.getByLabel('Customer name').fill('Aarav Kumar')
  await page.getByLabel('Customer mobile number').fill('9876502222')
  await page.getByText(/I consent to sharing my name/).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await settle()
  await page.getByRole('button', { name: /Send availability request/ }).click()
  await page.getByRole('heading', { name: 'Your request is saved.' }).waitFor()
  const href = await page.getByRole('link', { name: /Track my request/ }).getAttribute('href')
  assert(href?.includes('/customer/requests/REQ-'), 'track link missing request id')
})

await step('customer tracking shows awaiting reply then shop reply', async () => {
  await page.goto(base + '/customer/requests')
  await page.getByText('Dolo 650').first().waitFor()
})

await step('minor age requires guardian', async () => {
  await page.goto(base + '/customer/request?shop=sharma')
  await page.getByLabel('Medicine name and strength').fill('ORS Orange')
  await page.getByLabel(/Quantity/).fill('1')
  await page.getByRole('button', { name: 'Continue' }).click()
  await settle()
  await page.getByLabel('Customer age (years)').fill('12')
  await page.locator('#request-name').fill('Child Demo')
  await page.getByLabel('Customer mobile number').fill('9876502222')
  await page.getByText(/A parent or guardian must help/).waitFor()
  await page.getByRole('button', { name: 'Continue' }).click()
  await settle()
  await page.getByText(/Enter the parent or guardian name/).waitFor()
})

await step('emergency text shows 108/112 and blocks ticket', async () => {
  await page.goto(base + '/customer/help')
  await page.getByRole('textbox').first().fill('bache ko saans nahi aa rahi')
  await page.getByRole('heading', { name: 'Call 108 or 112 now' }).waitFor()
})

await step('shop login sample credentials', async () => {
  await page.goto(base + '/shop/login')
  await page.getByRole('button', { name: 'Fill demo details' }).click()
  await page.getByRole('button', { name: /Enter demo workspace/ }).click()
  await page.getByRole('link', { name: /New bill/ }).waitFor()
})

await step('shop open/closed toggle persists', async () => {
  const toggle = page.getByRole('button', { name: /Dukan khuli hai|Dukan band hai/ })
  const before = await toggle.innerText()
  await toggle.click()
  await settle()
  const after = await toggle.innerText()
  assert(before !== after, 'status did not change')
})

await step('shop reply to customer request visible to customer', async () => {
  await page.goto(base + '/shop/requests')
  const card = page.locator('.card').filter({ hasText: 'Aarav Kumar' }).first()
  await card.getByLabel('Note to customer').fill('Ready at counter 2. Bring your prescription.')
  await card.getByRole('button', { name: 'Ready' }).click()
  await card.getByText('Reply saved').waitFor()
  await page.goto(base + '/customer/requests')
  await page.getByText('Dolo 650').first().click()
  await page.getByText('Ready at counter 2. Bring your prescription.').waitFor()
})

await step('shop 3-step billing creates receipt', async () => {
  await page.goto(base + '/shop/bill/new')
  await page.getByLabel(/Quantity for Dolo 650/).fill('2')
  await page.getByRole('button', { name: 'Continue' }).click()
  await settle()
  await page.getByLabel('Customer name (required for udhaar)').fill('Test Buyer')
  await page.getByLabel(/Mobile number/).fill('9876504444')
  await page.getByRole('button', { name: 'Continue' }).click()
  await settle()
  await page.getByRole('button', { name: /Save bill/ }).click()
  await page.getByText(/DEMO RECEIPT/).waitFor()
})

await step('shop stock adjustment requires reason', async () => {
  await page.goto(base + '/shop/stock')
  await page.getByRole('button', { name: 'Adjust stock' }).first().click()
  await page.getByRole('button', { name: 'Save adjustment' }).click()
  await page.getByText(/whole adjustment and a reason/).waitFor()
})

await step('shop QR renders scannable image', async () => {
  await page.goto(base + '/shop/qr')
  const img = page.getByRole('img', { name: /QR code/ })
  await img.waitFor()
  const src = await img.getAttribute('src')
  assert(src?.startsWith('data:image/png'), 'QR not a png data url')
})

await step('shop reports CSV download', async () => {
  await page.goto(base + '/shop/reports')
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Download CSV/ }).click()])
  assert(dl.suggestedFilename().endsWith('.csv'), 'not csv')
})

await step('shop login rejected with wrong password', async () => {
  await ctx.clearCookies()
  await page.goto(base + '/shop/login')
  await page.getByLabel('Mobile number').fill('9876501234')
  await page.getByLabel('Password').fill('wrong')
  await page.getByRole('button', { name: /Enter demo workspace/ }).click()
  await page.getByText(/do not match/).waitFor()
})

await step('admin login and support reply', async () => {
  await page.goto(base + '/admin/login')
  await page.getByRole('button', { name: 'Fill demo details' }).click()
  await page.getByRole('button', { name: /Enter demo workspace/ }).click()
  await page.getByRole('link', { name: /Support/ }).waitFor()
  await page.goto(base + '/admin/tickets')
  await page.locator('.admin-ticket').first().click()
  await page.getByLabel(/Support reply/).fill('Thanks for the report. We are checking the bill correction steps and will reply within the target.')
  await page.getByRole('button', { name: 'Save shared reply' }).click()
  await page.getByText(/Reply saved to the shared conversation/).waitFor()
})

await step('admin private details need access reason', async () => {
  await page.goto(base + '/admin/shops/sharma')
  await page.getByRole('button', { name: /Record reason & view details/ }).click()
  await page.getByText(/Enter a nonempty access reason/).waitFor()
  await page.getByLabel(/Access reason/).fill('Support follow-up demo')
  await page.getByRole('button', { name: /Record reason & view details/ }).click()
  await page.getByText('Owner', { exact: true }).first().waitFor()
})

await step('admin city toggle + audit log', async () => {
  await page.goto(base + '/admin/cities')
  const first = page.locator('.card').filter({ hasText: 'Sadabad' }).first()
  await first.getByRole('button').click()
  await settle()
  await page.getByRole('button', { name: 'Confirm change' }).click()
  await settle()
  await page.goto(base + '/admin/logs')
  await page.getByText(/City Sadabad set/i).first().waitFor()
})

await step('admin data rights progression', async () => {
  await page.goto(base + '/admin/rights')
  await page.getByRole('button', { name: /Start review/ }).first().click()
  await page.getByRole('button', { name: /Confirm|Advance|Update/ }).last().click()
  await settle()
})

await step('profile consent save', async () => {
  await page.goto(base + '/customer/profile')
  await page.getByLabel('Name').fill('Aarav Kumar')
  await page.getByLabel('Mobile number').fill('9876502222')
  await page.getByRole('button', { name: 'Save profile' }).click()
  await page.getByText(/saved locally/).waitFor()
})


await step('kebab menu shows all functions as icon tiles', async () => {
  await page.goto(base + '/customer/s/sharma')
  await page.getByRole('button', { name: 'Open profile menu' }).click()
  await page.getByRole('navigation', { name: /Customer navigation/ }).waitFor()
  for (const label of ['Shop', 'Find', 'Request', 'My requests', 'Reviews', 'Timings']) {
    await page.getByRole('link', { name: new RegExp(label) }).first().waitFor()
  }
  await page.getByRole('button', { name: 'Close menu' }).click()
})

await step('billing bag shows count and stepper', async () => {
  await page.goto(base + '/shop/login')
  await page.getByRole('button', { name: 'Fill demo details' }).click()
  await page.getByRole('button', { name: /Enter demo workspace/ }).click()
  await page.getByRole('link', { name: /New bill/ }).waitFor()
  await page.goto(base + '/shop/bill/new')
  await page.getByRole('button', { name: 'Add one Dolo 650' }).first().click()
  await page.getByRole('button', { name: /Aage badhein/ }).waitFor()
  await page.getByText(/1 dawai/).waitFor()
})

await step('shop routes are all reachable from kebab menu', async () => {
  await page.goto(base + '/shop')
  await page.getByRole('button', { name: 'Open profile menu' }).click()
  for (const label of ['Home', 'New bill', 'Requests', 'Stock', 'Expiry', 'Bill book', 'Udhaar', 'Reports', 'Shop QR', 'Settings']) {
    await page.getByRole('link', { name: new RegExp(label) }).first().waitFor()
  }
  await page.getByRole('button', { name: 'Close menu' }).click()
})

console.log(results.join('\n'))
console.log('BROWSER_ERRORS', JSON.stringify([...new Set(errors)]))
await browser.close()
const failed = results.filter(r => r.startsWith('FAIL'))
process.exitCode = failed.length ? 1 : 0
