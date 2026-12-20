import { chromium } from "playwright";

const targets = [
  { name: "customer", port: 4101, expect: "Find your" },
  { name: "shop", port: 4102, expect: "" },
  { name: "admin", port: 4103, expect: "" },
];

const browser = await chromium.launch({ args: ["--no-sandbox"] });
for (const t of targets) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  const res = await page.goto(`http://127.0.0.1:${t.port}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1600);
  const url = page.url();
  const title = await page.title();
  const imgs = await page.$$eval("img", (els) =>
    els.map((e) => ({ src: e.getAttribute("src"), ok: e.complete && e.naturalWidth > 0 })),
  );
  const broken = imgs.filter((i) => !i.ok);
  const hasMenu = await page.locator(".profile-control").count();
  if (hasMenu) {
    await page.click(".profile-control");
    await page.waitForTimeout(400);
  }
  const menuTiles = await page.locator(".menu-tile").count();
  console.log(
    JSON.stringify({ app: t.name, status: res.status(), url, title, broken: broken.length, menuTiles, errors }),
  );
  await page.screenshot({ path: `/tmp/shot-${t.name}.png`, fullPage: false });
  await page.close();
}
await browser.close();
