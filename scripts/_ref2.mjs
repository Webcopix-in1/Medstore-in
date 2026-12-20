import { chromium } from "playwright";
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto("https://fantastic-mediconnect-care-flow.base44.app/shop/udhaar", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(2000);
const data = await page.evaluate(() => {
  const pick = (el) => {
    if (!el) return null;
    const c = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      tag: el.tagName, cls: el.className?.toString().slice(0, 120),
      box: { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y) },
      bg: c.backgroundImage !== "none" ? c.backgroundImage.slice(0, 120) : c.backgroundColor,
      radius: c.borderRadius, shadow: c.boxShadow.slice(0, 80),
      font: c.fontFamily.slice(0, 60), size: c.fontSize, weight: c.fontWeight, color: c.color,
      padding: c.padding, margin: c.margin, transition: c.transition.slice(0, 80),
    };
  };
  const header = document.querySelector("header");
  const main = document.querySelector("main");
  const nav = document.querySelector("nav");
  const cards = [...document.querySelectorAll("main > div, main .rounded-2xl, main .rounded-3xl")].slice(0, 6);
  return {
    body: pick(document.body),
    header: pick(header),
    h1: pick(document.querySelector("h1")),
    main: pick(main),
    nav: pick(nav),
    navHTML: nav ? nav.outerHTML.slice(0, 900) : null,
    cards: cards.map(pick),
    htmlBg: getComputedStyle(document.documentElement).backgroundColor,
  };
});
console.log(JSON.stringify(data, null, 1));
await browser.close();
