import assert from "node:assert/strict";
import { after, test } from "node:test";
import { assertVisibleBox, reachable, rest } from "./helpers/page.mjs";
import { mockServices } from "./helpers/services.mjs";
import { openSite } from "./helpers/site.mjs";

let site;
after(() => site?.close());

/** Ways to lose the 3D room: before it is there, and while somebody is looking at it. */
const failures = [
  ["its file does not arrive", (context) => context.route(/\/(assets\/scene-[^/]+\.js|src\/room\/scene\.ts)/, (route) => route.abort())],
  ["the browser refuses WebGL", (context) => context.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return kind.startsWith("webgl") ? null : original.call(this, kind, ...rest); };
  })],
  ["the graphics card drops it halfway", null, async (page) => {
    await page.waitForFunction(() => getComputedStyle(document.querySelector(".room-layer > canvas")).opacity === "1");
    await page.locator(".room-layer > canvas").evaluate((canvas) => canvas.dispatchEvent(new Event("webglcontextlost", { cancelable: true })));
  }],
];

test("the portfolio stays complete without its 3D room", { timeout: 90_000 }, async (t) => {
  site = await openSite();
  for (const [reason, sabotage, interrupt] of failures) {
    await t.test(reason, async () => {
      const context = await site.browser.newContext({ viewport: { width: 1280, height: 720 } });
      try {
        await mockServices(context);
        await sabotage?.(context);
        const page = await context.newPage(), errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.goto(`${site.baseUrl}/?room=live`);
        await page.locator(".rv-intro-skip").click();
        await page.locator(".rv-intro").waitFor({ state: "detached" });
        await interrupt?.(page);

        await page.locator(".room-stage:not([data-live])").waitFor();
        await assertVisibleBox(page.locator("#home h1"), "hero heading");
        assert.equal(await page.locator(".room-layer").count(), 0);
        assert.equal(await page.getByText("Halaman animasinya gagal dimuat", { exact: false }).count(), 0);
        assert.equal(await page.getByRole("navigation", { name: "Navigasi utama" }).count(), 1);

        await page.getByRole("button", { name: "Mulai, buka menu" }).click();
        assert.equal(await page.getByRole("button", { name: "Mulai, tutup menu" }).getAttribute("aria-expanded"), "true");
        await page.locator("#mobile-navigation").getByRole("link", { name: "Kontak" }).click();
        await page.waitForFunction(() => location.hash === "#contact" && document.body.style.overflow !== "hidden");
        await rest(page);
        const email = page.locator("#contact .contact-primary-cta");
        await email.scrollIntoViewIfNeeded();
        await rest(page);
        assert.ok(await reachable(email), "the email button can be clicked");
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });
  }
});

test("only a really slow line costs a desktop its 3D room", { timeout: 60_000 }, async () => {
  const rooms = {};
  for (const type of ["4g", "3g", "2g"]) {
    const context = await site.browser.newContext({ viewport: { width: 1280, height: 720 } });
    try {
      await mockServices(context);
      await context.addInitScript((effectiveType) => {
        Object.defineProperties(navigator, { connection: { value: { effectiveType, saveData: false } }, deviceMemory: { value: 8 }, hardwareConcurrency: { value: 8 } });
        // The browser of the tests may have no graphics card, so the question whether there is one gets a yes.
        const original = HTMLCanvasElement.prototype.getContext, card = { getExtension: () => null, getParameter: () => "Graphics card" };
        HTMLCanvasElement.prototype.getContext = function (kind, options) { return options?.failIfMajorPerformanceCaveat ? card : original.call(this, kind, options); };
      }, type);
      const page = await context.newPage();
      await page.goto(site.baseUrl);
      rooms[type] = await page.locator(".room-stage").evaluate((stage) => "live" in stage.dataset);
    } finally {
      await context.close();
    }
  }
  assert.deepEqual(rooms, { "4g": true, "3g": true, "2g": false });
});
