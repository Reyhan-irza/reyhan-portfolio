import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { assertNoSidewaysScroll, dismissIntro, placeOf, scrollInstantly, settleLayout } from "./helpers/page.mjs";
import { mockServices } from "./helpers/services.mjs";
import { openSite } from "./helpers/site.mjs";

let site;
after(() => site?.close());

/** Text on the screen that a scene has left invisible or half faded in. */
const fadedCopy = (page, selector) => page.locator(selector).evaluate((section) => {
  const faded = [];
  for (const element of section.querySelectorAll("*")) {
    if (element.closest("[aria-hidden=true]") || ![...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim())) continue;
    const box = element.getBoundingClientRect();
    if (!box.width || !box.height || box.top < 0 || box.bottom > innerHeight) continue;
    let opacity = 1;
    for (let up = element; up; up = up.parentElement) opacity *= Number(getComputedStyle(up).opacity);
    if (opacity < .99 || getComputedStyle(element).visibility !== "visible") faded.push(`${element.textContent.trim().slice(0, 40)} (${opacity.toFixed(2)})`);
  }
  return faded;
});

test("motion acceptance on a touch screen", { timeout: 120_000 }, async (t) => {
  site = await openSite();
  const { baseUrl, browser } = site;
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await mockServices(context);
  const page = await context.newPage();
  page.setDefaultTimeout(12_000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    const text = message.text();
    // A refused login answers 406, and a build without the site's own environment says so.
    const expected = text.startsWith("[supabase] VITE_SUPABASE_URL") || (message.location().url.includes("/rest/v1/admins?") && text.includes("406"));
    if (["error", "warning"].includes(message.type()) && !expected) errors.push(text);
  });
  const nativeScroll = () => page.waitForFunction(() => document.querySelector("#smooth-wrapper[data-scroll-native]")
    && getComputedStyle(document.querySelector("#smooth-content")).transform === "none");

  try {
    await page.goto(baseUrl);
    await dismissIntro(page);
    await nativeScroll();

    await t.test("the running line of the billing window loops without a seam at every width and rests off screen", async () => {
      const track = page.locator(".section-marquee > div");
      const halves = () => track.evaluate((element) => [...element.children].map((half) => ({ text: half.textContent, width: half.getBoundingClientRect().width })));
      const shift = () => track.evaluate((element) => -new DOMMatrixReadOnly(getComputedStyle(element).transform).m41);
      let seen = 0;
      for (const width of [360, 390, 430, 768, 1280, 1440, 2560]) {
        await page.setViewportSize({ width, height: 844 });
        await settleLayout(page);
        const [first, second] = await halves();
        assert.equal(first.text, second.text);
        assert.ok(Math.abs(first.width - second.width) < 1, `both halves are equally wide at ${width}px`);
        // A screen with few rows leaves the line out: there is no room for it under the photo.
        const shown = await page.locator(".section-marquee").evaluate((element) => element.clientWidth);
        if (shown) seen++;
        assert.ok(first.width >= shown, `half the line (${first.width}px) covers the ${shown}px it has at ${width}px`);
        await assertNoSidewaysScroll(page, `${width}px`);
      }
      assert.ok(seen >= 5, `the line is on ${seen} of the 7 screens`);
      await page.setViewportSize({ width: 390, height: 844 });
      await settleLayout(page);
      await scrollInstantly(page, (await placeOf(page, ".section-marquee")).top - 400);
      const [{ width: loop }] = await halves(), before = await shift();
      await page.waitForTimeout(500);
      const moved = (await shift() - before + loop) % loop;
      assert.ok(moved > 5 && moved < loop / 2, `the line moves to the left (${moved}px in half a second)`);
      await scrollInstantly(page, (await placeOf(page, "#contact")).top);
      const resting = await shift();
      await page.waitForTimeout(400);
      assert.equal(await shift(), resting, "the line rests while nobody can see it");
    });

    await t.test("the colour behind the page follows the sections both ways", async () => {
      for (const selector of ["#projects", "#about", "#contact", "#about", "#projects"]) {
        await scrollInstantly(page, (await placeOf(page, selector)).top + 100);
        const { expected, actual } = await page.locator(selector).evaluate((element) => {
          // The browser writes both colours the same way, however short the build made them.
          const swatch = element.appendChild(Object.assign(document.createElement("i"), { style: "background-color: var(--canvas)" })), expected = getComputedStyle(swatch).backgroundColor;
          swatch.remove();
          return { expected, actual: getComputedStyle(document.body).backgroundColor };
        });
        assert.equal(actual, expected, selector);
      }
    });

    await t.test("turning on reduced motion halfway keeps the menu usable and everything readable", async () => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await nativeScroll();
      await settleLayout(page);
      assert.equal(await page.locator(".pin-spacer").count(), 0);
      const readable = await page.locator("[data-hero-title-line], [data-project-row], .verse, [data-education-row], [data-award-record]")
        .evaluateAll((elements) => elements.map((element) => [getComputedStyle(element).opacity, getComputedStyle(element).visibility].join()));
      assert.deepEqual([readable.length, ...new Set(readable)], [3 + 5 + 7 + 5 + 4, "1,visible"]);
      assert.equal(await page.locator(".section-marquee > div").evaluate((element) => getComputedStyle(element).transform), "none");

      await scrollInstantly(page, 0);
      await page.getByTestId("button-mobile-menu").click();
      await page.locator("#mobile-navigation").getByRole("link", { name: "Kontak" }).click();
      await page.waitForFunction(() => location.hash === "#contact" && document.body.style.overflow !== "hidden");
      await settleLayout(page);
      assert.ok(Math.abs(await page.locator("#contact").evaluate((element) => element.getBoundingClientRect().top)) < 3, "the menu lands on the section");
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await nativeScroll();
    });

    await t.test("leaving the page releases ScrollSmoother and the body lock", async () => {
      await scrollInstantly(page, await page.evaluate(() => document.documentElement.scrollHeight));
      await page.getByRole("button", { name: "Login operator", exact: true }).click();
      // Until the login has arrived React only hides the page; what it leaves behind is cleaned up a moment later.
      await page.getByRole("button", { name: "Masuk" }).waitFor();
      await page.waitForFunction(() => !document.querySelector("#smooth-wrapper") && document.body.style.height === "" && document.body.style.overflow !== "hidden");
      await page.goBack();
      await dismissIntro(page);
      await nativeScroll();
    });

    await t.test("the operator's login refuses wrong input and accepts the isolated account", async () => {
      await page.goto(`${baseUrl}/admin`);
      const password = randomUUID();
      await page.route("**/rest/v1/admins?*", (route) => {
        const query = new URL(route.request().url()).searchParams;
        const known = query.get("username") === "eq.motion-review" && query.get("password") === "eq." + password;
        return route.fulfill(known ? { json: { id: 9 } } : { status: 406, json: { code: "PGRST116", message: "No matching row" } });
      });
      await page.getByLabel("Nama", { exact: true }).fill("motion-review");
      await page.getByLabel("Kata sandi", { exact: true }).fill("invalid-input");
      await page.getByRole("button", { name: "Masuk" }).click();
      await page.getByText("Login gagal. Cek lagi nama dan kata sandinya.").waitFor();
      await page.getByLabel("Kata sandi", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Masuk" }).click();
      await page.waitForURL("**/admin/dashboard");
    });

    await t.test("fast scrolling on a processor four times slower leaves no text half faded in", async (tc) => {
      // Independent navigation prevents a failed route assertion from cascading.
      await page.goto(baseUrl);
      await dismissIntro(page);
      await nativeScroll();
      const cdp = await context.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      try {
        await page.waitForTimeout(1_800);
        const sampling = page.evaluate(() => new Promise((resolve) => {
          const frames = [];
          let last = performance.now();
          const tick = (now) => {
            frames.push(now - last);
            last = now;
            if (frames.length < 180) return requestAnimationFrame(tick);
            frames.sort((a, b) => a - b);
            resolve({ median: frames[90], p95: frames[171], over50ms: frames.filter((frame) => frame > 50).length });
          };
          requestAnimationFrame(tick);
        }));
        await page.mouse.move(200, 500);
        for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 350); await page.waitForTimeout(180); }
        tc.diagnostic(`CPU 4x frame intervals (ms): ${JSON.stringify(await sampling)}`);
        assert.ok(await page.evaluate(() => scrollY > 1000));
        for (const selector of ["#contact", "#portfolio-rating", "#comments", "#music", "footer"]) {
          await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), (await placeOf(page, selector)).top + 40);
          await page.waitForTimeout(1_500);
          assert.deepEqual(await fadedCopy(page, selector), [], selector);
        }
      } finally {
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
        await cdp.detach();
      }
    });
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});
