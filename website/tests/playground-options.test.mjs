import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer";
import { createServer } from "vite";

// Requires the browser builds in website/static/lib (see website/README.md).
let server;
let browser;

before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL("../", import.meta.url)),
    server: { host: "127.0.0.1", port: 0 },
  });
  await server.listen();
  browser = await puppeteer.launch();
});

after(async () => {
  await browser?.close();
  await server?.close();
});

async function openPlayground(t) {
  const context = await browser.createBrowserContext();
  t.after(() => context.close());
  const page = await context.newPage();
  const url = server.resolvedUrls.local[0];
  const width = "::-p-aria(--print-width)";
  const visit = async (link = url) => {
    // A hash-only navigation would reuse the current Playground.
    await page.goto("about:blank");
    await page.goto(link);
    await page.waitForSelector(width);
  };
  await visit();
  return {
    page,
    visit,
    async setWidth(value) {
      const previous = page.url();
      await page.locator(width).fill(value);
      await page.keyboard.press("Tab");
      await page.waitForFunction((url) => location.href !== url, {}, previous);
    },
    getWidth: () => page.$eval(width, (input) => input.value),
  };
}

test("a fresh visit restores formatting preferences until reset", async (t) => {
  const { page, visit, setWidth, getWidth } = await openPlayground(t);
  await setWidth("120");
  await visit();
  assert.equal(await getWidth(), "120");
  await page.locator("::-p-text(Reset to defaults)").click();
  await visit();
  assert.equal(await getWidth(), "80");
});

test("a shared link neither reads nor replaces personal preferences", async (t) => {
  const { page, visit, setWidth, getWidth } = await openPlayground(t);
  await setWidth("120");
  const shared = page.url();
  await setWidth("100");
  await visit(shared);
  assert.equal(await getWidth(), "120");
  await setWidth("90");
  await visit();
  assert.equal(await getWidth(), "100");
});

test("options omitted from a shared link use defaults", async (t) => {
  const { page, visit, setWidth, getWidth } = await openPlayground(t);
  const url = new URL(page.url());
  url.hash = encodeURIComponent(JSON.stringify({ options: { tabWidth: 4 } }));
  await setWidth("120");
  await visit(url.href);
  assert.equal(await getWidth(), "80");
  assert.equal(
    await page.$eval("::-p-aria(--tab-width)", (input) => input.value),
    "4",
  );
  await page.locator("::-p-text(Reset to defaults)").click();
  await visit();
  assert.equal(await getWidth(), "120");
});
