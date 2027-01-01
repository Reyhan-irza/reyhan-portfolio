import assert from "node:assert/strict";
import { after, test } from "node:test";
import { assertNoSidewaysScroll, dismissIntro, placeOf, playTo, reachable, scrollInstantly, settleLayout, STAGES, STILL, DISCS, watching } from "./helpers/page.mjs";
import { mockServices } from "./helpers/services.mjs";
import { openSite } from "./helpers/site.mjs";

/** Width, height and how many real pixels go into one of CSS: that decides how coarse the page is drawn. */
const viewports = [[360, 800, 3], [390, 844, 3], [430, 932, 2], [768, 1024, 2], [1280, 900, 1], [1440, 900, 1]];
/** One text for each of the site's own typefaces. Next to them only the faces every computer of 1998 had are allowed. */
const typefaces = { "[data-hero-bio]": "Vierlyk 95", "[data-year]": "Vierlyk Pixel", ".sheet-line span": "Vierlyk Mono" };
const families = [...Object.values(typefaces), "Times New Roman", "Arial", "Courier New"];

let site;
after(() => site?.close());

const boxOf = (locator) => locator.evaluate((element) => {
  const { left, right, top, bottom } = element.getBoundingClientRect();
  return { left, right, top, bottom };
});

test("every scene fits the screen, in the site's own typefaces", { timeout: 240_000 }, async (t) => {
  site = await openSite();
  for (const [width, height, deviceScaleFactor] of viewports) {
    await t.test(`${width}x${height}`, async () => {
      const context = await site.browser.newContext({ viewport: { width, height }, deviceScaleFactor, hasTouch: width < 1024 });
      try {
        await mockServices(context);
        const page = await context.newPage(), errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.goto(site.baseUrl + STILL);
        await dismissIntro(page);
        await page.evaluate(() => document.fonts.ready);
        const onScreen = async (locator, label) => {
          const box = await boxOf(locator);
          assert.ok(box.left >= -1 && box.right <= width + 1 && box.top >= -1 && box.bottom <= height + 1, `${label} should be on the screen: ${JSON.stringify(box)}`);
          return box;
        };

        // ---- Type
        const strangers = await page.locator("body *").evaluateAll((elements, known) => [...new Set(elements
          .filter((element) => [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim()))
          .map((element) => getComputedStyle(element).fontFamily.split(",")[0].replaceAll('"', "")))]
          .filter((family) => !known.includes(family)), families);
        assert.deepEqual(strangers, [], "every text uses a typeface of the site");
        const cdp = await context.newCDPSession(page);
        await cdp.send("DOM.enable");
        await cdp.send("CSS.enable");
        const { root } = await cdp.send("DOM.getDocument");
        for (const [selector, family] of Object.entries(typefaces)) {
          const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
          const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
          const rendered = fonts.filter((font) => font.glyphCount > 0).map((font) => font.familyName);
          assert.ok(rendered.length && rendered.every((name) => name.startsWith(family)), `${selector} is drawn in ${rendered.join(", ") || "nothing"}`);
        }

        // ---- Hero
        // The name flies in and the portrait stands up; both drop their transform once they are in place.
        await page.waitForFunction(() => [...document.querySelectorAll("[data-hero-rise], [data-hero-title-line]")].every((element) => getComputedStyle(element).transform === "none"));
        for (const selector of ["#home h1", "[data-hero-person]"]) await onScreen(page.locator(selector), selector);
        const portrait = await boxOf(page.locator("[data-hero-person]"));
        assert.ok(Math.abs((portrait.left + portrait.right) / 2 - width / 2) < width * .06, "the portrait stands in the middle");

        // ---- Projects
        const rows = page.locator("[data-project-row]");
        assert.equal(await page.locator(".pin-spacer > [data-project-stage]").count(), 1);
        for (let index = 0; index < DISCS; index++) {
          await playTo(page, "[data-project-stage]", watching(index));
          const links = rows.nth(index).locator(".project-actions a");
          assert.ok([1, 2].includes(await links.count()));
          for (const link of await links.all()) {
            await onScreen(link, `link of project ${index}`);
            assert.ok(await reachable(link), `link of project ${index} should not be covered`);
          }
        }

        // ---- About
        for (const progress of [.35, .65, .98]) {
          await playTo(page, ".karaoke-stage", progress);
          const lines = page.locator(".verse[data-on] .lyric");
          assert.ok(await lines.count() >= 2);
          for (const line of await lines.all()) await onScreen(line, `lyric "${await line.locator("> .lyric-text").innerText()}"`);
        }

        // ---- Journey
        for (const [index, progress] of STAGES.entries()) {
          await playTo(page, ".journey-stage", progress);
          const card = page.locator("[data-education-row][data-on]"), note = page.locator(".journey-note[data-on]");
          assert.equal(await card.count(), 1);
          const covered = await page.locator("#journey").evaluate((section) => section.hasAttribute("data-covered"));
          const school = covered ? null : await onScreen(card, `school ${index}`);
          for (const open of await note.all()) {
            const box = await onScreen(open, `note of school ${index}`);
            if (school) assert.ok(box.top >= school.bottom || box.left >= school.right || box.right <= school.left, `the note of school ${index} should not lie over its card`);
          }
        }

        // ---- Certificates
        const sheets = page.locator("[data-award-record]");
        assert.equal(await sheets.count(), 4);
        for (let index = 0; index < 4; index++) {
          // The paper has to carry every certificate whole through the gap between the top of the screen and the printer.
          const certificate = sheets.nth(index).locator("img"), { top } = await placeOf(page, `[data-award-record]:nth-of-type(${index + 1}) img`);
          await scrollInstantly(page, top - 24);
          // Its foot just out of the machine: now the whole sheet has to be in sight.
          const sheet = await boxOf(certificate);
          await scrollInstantly(page, top + sheet.bottom - sheet.top - (await boxOf(page.locator(".printer-set"))).top + 2);
          const paper = await boxOf(page.locator(".paper"));
          const image = await onScreen(certificate, `certificate ${index}`);
          assert.ok(image.left >= paper.left && image.right <= paper.right, `certificate ${index} fits the paper`);
          assert.ok(image.bottom <= (await boxOf(page.locator(".printer-set"))).top + 1, `the printer leaves certificate ${index} free`);
          const pixels = await certificate.evaluate(async (element) => {
            const file = new Image();
            file.src = element.currentSrc;
            await file.decode();
            return file.naturalWidth;
          });
          // Dicoding hands out its certificate in one size, 724 pixels wide.
          assert.ok(pixels >= (index === 3 ? 724 : image.right - image.left), `certificate ${index} is sharp (${pixels}px)`);
        }
        assert.equal(await page.getByTestId("link-dicoding-certificate-preview").getAttribute("href"), "/sertifikat-dicoding-microsoft-fabric-2026.jpeg");
        assert.equal(await page.getByTestId("link-download-dicoding-certificate").getAttribute("download"), "sertifikat-dicoding-microsoft-fabric-2026.jpeg");

        // ---- Menu
        await scrollInstantly(page, 0);
        await page.getByRole("button", { name: "Mulai, buka menu" }).click();
        const dialog = page.getByRole("dialog", { name: "Menu Mulai" });
        await dialog.waitFor();
        await page.waitForFunction(() => getComputedStyle(document.querySelector("#mobile-navigation")).transform === "none");
        const menu = await onScreen(dialog, "the start menu"), bar = await boxOf(page.getByRole("navigation", { name: "Navigasi utama" }));
        assert.ok(Math.abs(bar.bottom - height) < 1 && menu.bottom > bar.top && menu.bottom < bar.bottom, "the menu stands on the taskbar at the foot of the screen");
        await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "hidden" });

        // ---- Footer
        await scrollInstantly(page, await page.evaluate(() => document.documentElement.scrollHeight));
        const destinations = page.getByRole("navigation", { name: "Semua bagian" }).getByRole("link");
        assert.equal(await destinations.count(), 10);
        for (const link of await destinations.all()) assert.ok(await reachable(link), `${await link.innerText()} should be reachable in the footer`);

        // ---- Reduced motion
        await page.emulateMedia({ reducedMotion: "reduce" });
        await settleLayout(page);
        assert.equal(await page.locator(".pin-spacer").count(), 0);
        const moved = await page.locator("[data-hero-title-line], [data-hero-bg], .karaoke-clip, .karaoke-title, .journey-title, .exam-paper, .phone-handset, .section-marquee > div, .shutdown-set")
          .evaluateAll((elements) => elements.filter((element) => getComputedStyle(element).transform !== "none").map((element) => element.className));
        assert.deepEqual(moved, [], "nothing keeps a transform from the scroll scenes");
        await assertNoSidewaysScroll(page, "the page");
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });
  }
});
