import { mkdir } from "node:fs/promises";
import process from "node:process";
import { chromium } from "playwright-core";

const baseUrl = process.env.FIFTH_PICK_URL ?? "https://kylosonic.github.io/fifth-pick/";
const outputDir = new URL("../docs/evidence/video-frames/", import.meta.url).pathname;
await mkdir(outputDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox"],
});

async function screenshot(page, name, options = {}) {
  await page.screenshot({ path: `${outputDir}${name}.png`, animations: "disabled", ...options });
}

const desktop = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  reducedMotion: "reduce",
  deviceScaleFactor: 1,
});
const page = await desktop.newPage();
await page.goto(baseUrl, { waitUntil: "networkidle" });
await screenshot(page, "01-overview");

await page.getByRole("button", { name: /Corki/ }).first().click();
await screenshot(page, "02-recorded");

await page.keyboard.press("Control+z");
const search = page.locator("[data-champion-search]");
await search.fill("cor");
await screenshot(page, "03-search");

const notes = page.locator("[data-coach-notes]");
await notes.fill("Force the final rotation. Their support pool is thinner than their mid pool.");
await notes.press("Tab");
await page.evaluate(() => document.documentElement.scrollTop = 420);
await screenshot(page, "04-notes");

await page.evaluate(() => document.documentElement.scrollTop = 420);
await screenshot(page, "05-compositions");

const title = await desktop.newPage();
await title.setViewportSize({ width: 1920, height: 1080 });
await title.setContent(`
  <!doctype html><html lang="en"><head><style>
    *{box-sizing:border-box}html,body{margin:0;background:#102b2d;color:#f8f7f2;font-family:Arial,sans-serif}
    body{width:1920px;height:1080px;display:grid;place-items:center;overflow:hidden}
    body:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px),linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px);background-size:64px 64px}
    main{position:relative;width:1380px;display:grid;grid-template-columns:220px 1fr;align-items:center;gap:76px}
    .mark{width:220px;height:220px;border:14px solid #d3a938;border-radius:50%;display:grid;place-items:center;font-size:122px;font-weight:900;color:#d3a938}
    .eyebrow{color:#d3a938;font-size:28px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
    h1{font-size:118px;line-height:.9;margin:20px 0 32px;letter-spacing:-.04em}
    p{font-size:38px;line-height:1.35;color:#c7d4cf;max-width:950px;margin:0}
  </style></head><body><main><div class="mark">5</div><div><div class="eyebrow">A Fearless Draft console</div><h1>Fifth Pick</h1><p>See the next decision and the whole five-game cost behind it.</p></div></main></body></html>`);
await screenshot(title, "00-title");

const outro = await desktop.newPage();
await outro.setViewportSize({ width: 1920, height: 1080 });
await outro.setContent(`
  <!doctype html><html lang="en"><head><style>
    *{box-sizing:border-box}html,body{margin:0;background:#102b2d;color:#f8f7f2;font-family:Arial,sans-serif}
    body{width:1920px;height:1080px;display:grid;place-items:center;position:relative;overflow:hidden}
    body:after{content:"20";position:absolute;right:-70px;bottom:-250px;font-size:760px;font-weight:900;color:rgba(211,169,56,.08);line-height:1}
    main{position:relative;z-index:1;width:1400px}
    .eyebrow{color:#d3a938;font-size:30px;font-weight:800;letter-spacing:.09em;text-transform:uppercase}
    h1{font-size:128px;line-height:.9;margin:22px 0 50px;letter-spacing:-.04em}
    .urls{display:flex;gap:26px}.urls div{padding:26px 34px;border:2px solid rgba(255,255,255,.24);font-size:30px}.label{color:#91a49d;font-size:22px;margin-bottom:8px}.url{font-weight:700}
  </style></head><body><main><div class="eyebrow">Built for the full series</div><h1>Draft smarter.<br>Review faster.</h1><div class="urls"><div><div class="label">LIVE DEMO</div><div class="url">kylosonic.github.io/fifth-pick</div></div><div><div class="label">SOURCE</div><div class="url">github.com/kylosonic/fifth-pick</div></div></div></main></body></html>`);
await screenshot(outro, "06-outro");

const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
  deviceScaleFactor: 1,
});
const mobilePage = await mobile.newPage();
await mobilePage.goto(baseUrl, { waitUntil: "networkidle" });
await screenshot(mobilePage, "07-mobile");
await mobilePage.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await screenshot(mobilePage, "08-mobile-decision");

await browser.close();
console.log(`Captured demo frames in ${outputDir}`);
