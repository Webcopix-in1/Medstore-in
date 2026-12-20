import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

await mkdir("artifacts", { recursive: true });
const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (e) => {
  if (e.type() === "error") errors.push(e.text());
});
await page.goto("http://localhost:4000/customer");
await page.waitForTimeout(1700);
await page.screenshot({ path: "artifacts/customer-first.png", fullPage: true });
await page
  .getByRole("button", { name: "Reject optional", exact: true })
  .click();
await page.screenshot({
  path: "artifacts/customer-desktop.png",
  fullPage: true,
});
for (const role of ["shop", "admin"]) {
  await page.goto(`http://localhost:4000/${role}`);
  await page.waitForTimeout(1400);
  await page.screenshot({
    path: `artifacts/${role}-login.png`,
    fullPage: true,
  });
  await page.getByRole("button", { name: "Fill demo details" }).click();
  await page.getByRole("button", { name: "Enter demo workspace" }).click();
  await page.waitForTimeout(400);
  await page.screenshot({
    path: `artifacts/${role}-desktop.png`,
    fullPage: true,
  });
}
const routes = [
  "/customer",
  "/customer/s/janseva",
  "/customer/search",
  "/customer/request",
  "/customer/requests",
  "/customer/reviews",
  "/customer/timings",
  "/customer/help",
  "/customer/privacy",
  "/customer/profile",
  "/shop",
  "/shop/stock",
  "/shop/expiry",
  "/shop/requests",
  "/shop/bill/new",
  "/shop/bills",
  "/shop/udhaar",
  "/shop/reports",
  "/shop/settings",
  "/admin",
  "/admin/shops",
  "/admin/shops/sharma",
  "/admin/tickets",
  "/admin/reports",
  "/admin/cities",
  "/admin/policies",
  "/admin/rights",
  "/admin/logs",
];
for (const width of [1440, 390]) {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1050 });
  for (const route of routes) {
    await page.goto(`http://localhost:4000${route}`);
    await page.waitForTimeout(200);
    const metrics = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
      broken: [...document.images]
        .filter((i) => i.complete && !i.naturalWidth)
        .map((i) => i.src),
      heading: document.querySelector("main h1")?.textContent,
    }));
    console.log(JSON.stringify({ width, route, ...metrics }));
    if (
      width === 390 &&
      [
        "/customer",
        "/shop",
        "/admin",
        "/customer/request",
        "/shop/bill/new",
      ].includes(route)
    )
      await page.screenshot({
        path: `artifacts/${route.slice(1).replaceAll("/", "-")}-mobile.png`,
        fullPage: true,
      });
  }
}
console.log("BROWSER_ERRORS", JSON.stringify([...new Set(errors)]));
await browser.close();
if (errors.length) process.exitCode = 1;
