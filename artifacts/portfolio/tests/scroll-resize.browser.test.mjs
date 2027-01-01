import assert from "node:assert/strict";
import { after, test } from "node:test";
import { assertNoSidewaysScroll, assertVisibleBox, dismissIntro, placeOf, playTo, reachable, rest, scrollInstantly, settleLayout, STAGES, STILL, DISCS, watching } from "./helpers/page.mjs";
import { mockServices } from "./helpers/services.mjs";
import { openSite } from "./helpers/site.mjs";

let site;
after(() => site?.close());

test("scroll-linked sections stay aligned when phone width changes", { timeout: 150_000 }, async (t) => {
  site = await openSite();
  const { baseUrl, browser, built } = site;
  const phoneContext = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "no-preference",
  });
  await mockServices(phoneContext);
  const phonePage = await phoneContext.newPage();
  const pageErrors = [];
  phonePage.on("pageerror", (error) => pageErrors.push(error.message));

  await phonePage.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await phonePage.waitForFunction(() =>
    document.querySelector("#home")
    && document.querySelectorAll("#journey [data-education-row]").length === 5
    && document.querySelectorAll("[data-award-record]").length === 4,
  );
  await dismissIntro(phonePage);

  await t.test("hero scroll motion continues after resizing across phone layouts", async () => {
    /** How far the middle word of the title has sunk, in its own heights. */
    const drift = () => phonePage.locator("[data-hero-word=middle]").evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m42 / element.offsetHeight);
    await assertVisibleBox(phonePage.locator("#home h1"), "hero heading");
    await assertVisibleBox(phonePage.locator("[data-hero-person]"), "hero portrait");
    await assertVisibleBox(phonePage.locator("[data-hero-bio]"), "hero introduction");

    await scrollInstantly(phonePage, await phonePage.locator("#home").evaluate((element) => element.offsetHeight * 0.34));
    const beforeResize = await drift();
    assert.ok(beforeResize > .05, `the title should be on its way out (${beforeResize})`);

    await phonePage.setViewportSize({ width: 700, height: 844 });
    await settleLayout(phonePage);
    await assertVisibleBox(phonePage.locator("#home h1"), "hero heading after resize");
    await assertVisibleBox(phonePage.locator("[data-hero-bio]"), "hero introduction after resize");
    const afterResize = await drift();
    assert.ok(Math.abs(afterResize - beforeResize) < .12, `Hero animation jumped after resize (${beforeResize} to ${afterResize})`);

    await scrollInstantly(phonePage, (await phonePage.evaluate(() => window.scrollY)) + 140);
    assert.ok(await drift() > afterResize + .01, "Hero scroll-linked transform should keep progressing after resize");
  });

  await t.test("the walk through the schools matches the scroll position after a resize", async () => {
    /** The school the scroll position stands for, next to the one that is shown. */
    const state = async () => {
      const { top, length } = await placeOf(phonePage, ".journey-stage");
      return phonePage.evaluate(({ top, length }) => {
        const x = 64 + (1560 - 64) * Math.min(1, Math.max(0, (scrollY - top) / length));
        const rows = [...document.querySelectorAll("[data-education-row]")];
        return {
          expected: [0, 330, 680, 1030, 1400].findLastIndex((start) => x >= start),
          shown: rows.flatMap((row, index) => (row.hasAttribute("data-on") ? [index] : [])),
          pressed: [...document.querySelectorAll(".journey-levels button")].findIndex((key) => key.getAttribute("aria-pressed") === "true"),
        };
      }, { top, length });
    };
    await playTo(phonePage, ".journey-stage", STAGES[3]);
    assert.deepEqual(await state(), { expected: 3, shown: [3], pressed: 3 });
    await phonePage.locator("[data-education-row][data-on]", { hasText: "SMK Negeri 2 Lubuk Basung" }).waitFor({ timeout: 3_000 });

    for (const width of [390, 700]) {
      await phonePage.setViewportSize({ width, height: 844 });
      await settleLayout(phonePage);
      const { expected, shown, pressed } = await state();
      assert.deepEqual([shown, pressed], [[expected], expected], `one school at ${width}px, the one the scroll stands for`);
    }
    await playTo(phonePage, ".journey-stage", STAGES[0]);
    assert.deepEqual(await state(), { expected: 0, shown: [0], pressed: 0 });
  });

  await t.test("every certificate stays reachable when resizing partway through the printout", async () => {
    const awards = phonePage.locator("[data-award-record]");
    for (let index = 0; index < 4; index++) {
      const sheet = awards.nth(index), title = await sheet.locator("h3").innerText(), certificate = sheet.locator("a").first();
      /** Feeds the paper until the certificate is at the top. The page measures itself again after a resize, so look again on arrival. */
      const feed = async () => {
        for (let tries = 0, off; tries < 5 && !(Math.abs(off) < 2); tries++) {
          if (off) await scrollInstantly(phonePage, await phonePage.evaluate(() => scrollY) + off);
          off = await certificate.evaluate((element) => element.getBoundingClientRect().top) - 24;
        }
      };
      await feed();
      assert.ok(await reachable(certificate), `${title} before resize`);
      await phonePage.setViewportSize({ width: 390, height: 844 });
      await settleLayout(phonePage);
      await phonePage.setViewportSize({ width: 700, height: 844 });
      await settleLayout(phonePage);
      await feed();
      await assertVisibleBox(sheet, `${title} after resize`);
      assert.ok(await reachable(certificate), `${title} after resize`);
    }
  });

  await t.test("About sings one verse at a time and is plain text in reduced motion", async () => {
    const shown = () => phonePage.locator(".verse").evaluateAll((verses) => verses.flatMap((verse, index) => (getComputedStyle(verse).visibility === "visible" ? [index] : [])));
    await playTo(phonePage, ".karaoke-stage", .98);
    assert.deepEqual(await shown(), [6]);
    await phonePage.emulateMedia({ reducedMotion: "reduce" });
    await settleLayout(phonePage);
    assert.equal((await shown()).length, 7);
    const story = phonePage.locator(".karaoke-lyrics");
    assert.match(await story.innerText(), /saya Reyhan/i);
    assert.ok((await story.boundingBox()).width > 300, "the story should use the width of the screen");
    assert.equal(await phonePage.locator(".pin-spacer").count(), 0);
    await phonePage.emulateMedia({ reducedMotion: "no-preference" });
    await settleLayout(phonePage);
    await playTo(phonePage, ".karaoke-stage", .5);
    assert.equal((await shown()).length, 1);
  });

  await t.test("a sliding address bar neither resets scroll triggers nor uncovers the page behind a scene", { skip: built }, async () => {
    const bar = 54, cdp = await phoneContext.newCDPSession(phonePage);
    /** The bar changes the window, but not svh. */
    const slide = (hidden) => Promise.all([
      phonePage.evaluate(() => { const end = performance.now() + 160; while (performance.now() < end); }),
      cdp.send("Emulation.setSmallViewportHeightDifferenceOverride", { difference: hidden ? bar : 0 }),
      cdp.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 790 + (hidden ? bar : 0), deviceScaleFactor: 2, mobile: true }),
    ]);
    await phonePage.setViewportSize({ width: 390, height: 790 });
    // On a phone lvh and vh stay put as well, but here they follow the window. Only --chin uses the first, and ScrollTrigger measures a box with the second.
    const strip = await phonePage.addStyleTag({ content: `.portfolio-shell { --chin: ${bar}px !important; } body > div[style*="height: 100vh"] { height: ${790 + bar}px !important; }` });
    await playTo(phonePage, ".karaoke-stage", .5);
    await phonePage.waitForTimeout(700);
    await phonePage.evaluate(async () => {
      const { ScrollTrigger } = await import("/src/lib/motion.ts");
      window.__seen = { refreshes: 0, resizes: 0 };
      window.__count = () => { window.__seen.refreshes += 1; };
      ScrollTrigger.addEventListener("refresh", window.__count);
      window.__watch = new ResizeObserver(() => { window.__seen.resizes += 1; });
      window.__watch.observe(document.querySelector("#smooth-content"));
    });
    const before = await phonePage.evaluate(() => scrollY);
    let seen;
    for (let tries = 0; tries < 6; tries++) {
      await phonePage.evaluate(() => new Promise((resolve) => setTimeout(() => { window.__seen = { refreshes: 0, resizes: 0 }; resolve(); }, 200)));
      await slide(true);
      await phonePage.waitForTimeout(700);
      seen = await phonePage.evaluate(() => window.__seen);
      // When the commands land in different frames the page really changes size for a moment, which no address bar does.
      if (!seen.resizes) break;
      await slide(false);
      await phonePage.waitForTimeout(900);
    }
    assert.deepEqual(seen, { refreshes: 0, resizes: 0 }, "The address bar should not reset all animated poses");
    assert.ok(Math.abs(await phonePage.evaluate(() => scrollY) - before) < 3, "The address bar must not jump the document");

    const gap = (selector) => phonePage.locator(selector).evaluate((element) => innerHeight - element.getBoundingClientRect().bottom);
    assert.ok(await gap(".karaoke-stage") <= 1, "The karaoke scene should reach the bottom of the taller window");
    await playTo(phonePage, ".journey-stage", .5);
    assert.ok(await gap(".journey-stage") <= 1, "The walk should reach the bottom of the taller window");
    await scrollInstantly(phonePage, await phonePage.locator("[data-award-record]").nth(1).evaluate((sheet) => sheet.getBoundingClientRect().top + scrollY));
    assert.ok(await gap(".printer") <= 1, "The printer's table should reach the bottom of the taller window");
    await scrollInstantly(phonePage, await phonePage.evaluate(() => document.documentElement.scrollHeight));
    const above = await phonePage.locator(".shutdown-set").evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m42);
    assert.ok(Math.abs(above) < 2, `The computer at the end should have landed in the taller window (${above}px)`);

    await phonePage.evaluate(() => { window.__seen = { refreshes: 0, resizes: 0 }; });
    await phonePage.setViewportSize({ width: 430, height: 844 });
    await phonePage.waitForTimeout(600);
    assert.ok(await phonePage.evaluate(() => window.__seen.refreshes) > 0, "Real width changes must still refresh layout");
    await phonePage.evaluate(async () => {
      const { ScrollTrigger } = await import("/src/lib/motion.ts");
      ScrollTrigger.removeEventListener("refresh", window.__count);
      window.__watch.disconnect();
      delete window.__count; delete window.__watch; delete window.__seen;
    });
    await cdp.send("Emulation.setSmallViewportHeightDifferenceOverride", { difference: 0 });
    await cdp.detach();
    await strip.evaluate((element) => element.remove());
  });

  await t.test("headings and copy stay readable at the required viewport widths", async () => {
    for (const width of [360, 390, 430, 768]) {
      await phonePage.setViewportSize({ width, height: 844 });
      await settleLayout(phonePage);
      await playTo(phonePage, ".karaoke-stage", .05);
      await assertVisibleBox(phonePage.locator("#about h2"), "About heading");
      for (const progress of [.35, .65, .98]) {
        await playTo(phonePage, ".karaoke-stage", progress);
        const lines = await phonePage.locator(".verse[data-on] .lyric").evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect()).map(({ left, right, top, bottom }) => ({ left, right, top, bottom })));
        assert.ok(lines.length >= 2);
        for (const line of lines) assert.ok(line.left >= 0 && line.right <= width && line.top >= 0 && line.bottom <= 844, `lyrics fit ${width}px: ${JSON.stringify(line)}`);
      }
      await assertNoSidewaysScroll(phonePage, `${width}px`);
    }
  });

  await phoneContext.close();

  await t.test("project discs pin, reverse, and release with reachable links on a wide touch screen", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, hasTouch: true });
    await mockServices(ctx);
    try {
      const page = await ctx.newPage();
      await page.goto(baseUrl + STILL);
      await dismissIntro(page);
      const stage = page.locator("[data-project-stage]"), rows = stage.locator("[data-project-row]"), pinned = page.locator(".pin-spacer > [data-project-stage]");
      assert.equal(await rows.count(), DISCS);
      assert.equal(await pinned.count(), 1);
      const playing = () => rows.evaluateAll((elements) => elements.map((element) => element.hasAttribute("data-on") && !element.inert));

      for (const index of [0, 2, 4, 2, 0]) {
        await playTo(page, "[data-project-stage]", watching(index));
        const row = rows.nth(index);
        assert.ok(Math.abs((await stage.boundingBox()).y) < 2, "The stage should fill the screen while it is pinned");
        assert.deepEqual(await playing(), Array.from({ length: DISCS }, (_, current) => current === index));
        await page.waitForFunction((current) => [...document.querySelectorAll("[data-project-row]")[current].querySelectorAll("img")].every((image) => image.complete && image.naturalWidth > 0), index);
        for (const link of await row.locator(".project-actions a").all()) assert.ok(await reachable(link), `${await link.innerText()} of project ${index}`);
      }

      // Between two projects the next disc is on its way to the tray and no film is running.
      await playTo(page, "[data-project-stage]", (.3 + 1.06 + .17) / 5.6);
      assert.equal(await stage.locator("[data-playing]").count(), 0);
      assert.notEqual(await page.locator(".disc").nth(1).evaluate((disc) => getComputedStyle(disc).transform), "none");
      const disc = page.getByRole("list", { name: "VCD di meja" }).getByRole("button", { name: "Putar VCD Kopi 4 Mata" });
      await disc.click();
      await rest(page);
      assert.deepEqual(await playing(), [false, false, false, true, false]);

      // While the page winds to another disc, a visitor who scrolls takes over.
      await playTo(page, "[data-project-stage]", watching(0));
      const start = await page.evaluate(() => {
        addEventListener("wheel", () => { window.__takenOver = scrollY; }, { once: true, passive: true });
        return scrollY;
      });
      await disc.click();
      await page.waitForFunction((from) => scrollY > from + 150, start);
      await page.mouse.move(700, 450);
      await page.mouse.wheel(0, -120);
      const stopped = await rest(page), takenOver = await page.evaluate(() => window.__takenOver);
      assert.ok(Math.abs(stopped - takenOver) < 60, `The page should not keep winding against the visitor (${takenOver}px to ${stopped}px)`);

      const { top, length } = await placeOf(page, "[data-project-stage]");
      await scrollInstantly(page, top + length + 110);
      assert.ok((await stage.boundingBox()).y < -80, "The stage should release after its final disc");
      for (const [height, pins] of [[650, 1], [430, 0], [900, 1]]) {
        await page.setViewportSize({ width: 1366, height });
        await settleLayout(page);
        assert.equal(await pinned.count(), pins, `pinned at ${height}px`);
        assert.equal(await stage.locator("article[inert]").count(), pins ? DISCS - 1 : 0, `hidden projects at ${height}px`);
      }
      await page.emulateMedia({ reducedMotion: "reduce" });
      await settleLayout(page);
      assert.equal(await stage.locator("article[inert]").count(), 0);
      assert.equal(await pinned.count(), 0);
    } finally {
      await ctx.close();
    }
  });

  await t.test("leaving home tears down all its ScrollTriggers and ScrollSmoother on repeated visits", { skip: built }, async () => {
    const ctx = await browser.newContext();
    await mockServices(ctx);
    try {
      const page = await ctx.newPage();
      await page.goto(baseUrl + STILL);
      for (let pass = 0; pass < 2; pass++) {
        await dismissIntro(page);
        await page.waitForFunction(async () => (await import("/src/lib/motion.ts")).ScrollTrigger.getAll().length > 3);
        await scrollInstantly(page, await page.evaluate(() => document.documentElement.scrollHeight));
        await page.getByRole("button", { name: "Login operator", exact: true }).click();
        // Until the login has arrived React only hides the page, and going back continues where it was.
        await page.getByRole("button", { name: "Masuk" }).waitFor();
        await page.waitForFunction(async () => {
          const { ScrollSmoother, ScrollTrigger } = await import("/src/lib/motion.ts");
          return !ScrollSmoother.get() && ScrollTrigger.getAll().length === 0;
        });
        if (!pass) await page.goBack();
      }
    } finally {
      await ctx.close();
    }
  });

  assert.deepEqual(pageErrors, [], `Unexpected browser errors: ${pageErrors.join("; ")}`);
});
