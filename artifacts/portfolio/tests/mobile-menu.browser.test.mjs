import assert from "node:assert/strict";
import { after, test } from "node:test";
import { dismissIntro, placeOf, reachable, scrollInstantly } from "./helpers/page.mjs";
import { mockServices } from "./helpers/services.mjs";
import { openSite } from "./helpers/site.mjs";

let site;
after(() => site?.close());

test("the start menu stays reachable and contains scrolling on short screens", { timeout: 60_000 }, async () => {
  site = await openSite();
  const { baseUrl, browser } = site;
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "no-preference" });
  await mockServices(context);
  const page = await context.newPage(), pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await dismissIntro(page);

  const menu = page.locator("#mobile-navigation"), list = menu.locator(":scope > div"), start = page.getByTestId("button-mobile-menu");
  const open = async () => {
    await start.click();
    await page.waitForFunction(() => {
      const element = document.querySelector("#mobile-navigation");
      return element.getAttribute("aria-hidden") === "false" && getComputedStyle(element).transform === "none";
    });
  };
  const close = async () => {
    await page.keyboard.press("Escape");
    await menu.waitFor({ state: "hidden" });
    assert.equal(await menu.getAttribute("aria-hidden"), "true");
    assert.equal(await start.evaluate((element) => element === document.activeElement), true, "focus goes back to the start button");
  };
  /** The one section that is marked, both for a screen reader and in bold. */
  const marked = async (id) => {
    await page.waitForFunction((href) => document.querySelector(`#mobile-navigation nav a[href="${href}"]`).getAttribute("aria-current") === "location", `#${id}`);
    await open();
    const links = await menu.locator("nav a").evaluateAll((elements) => elements.map((element) => ({ id: element.hash.slice(1), current: element.getAttribute("aria-current") === "location", bold: getComputedStyle(element).fontWeight === "700" })));
    assert.deepEqual(links.filter(({ current }) => current).map((link) => link.id), [id]);
    assert.deepEqual(links.filter(({ bold }) => bold).map((link) => link.id), [id]);
    await close();
  };

  await scrollInstantly(page, (await placeOf(page, "#contact")).top);
  await marked("contact");
  await page.evaluate(() => { location.hash = "#journey"; });
  await marked("journey");

  for (const [name, width, height] of [["short portrait", 360, 540], ["short landscape", 844, 360]]) {
    await page.setViewportSize({ width, height });
    await scrollInstantly(page, 420);
    const before = await page.evaluate(() => scrollY);
    await open();
    const box = await menu.evaluate((element) => { const { left, right, top, bottom } = element.getBoundingClientRect(); return { left, right, top, bottom }; });
    assert.ok(box.left >= 0 && box.right <= width && box.top >= 0 && box.bottom <= height, `${name}: the menu should be on the screen: ${JSON.stringify(box)}`);
    const scroller = await list.evaluate((element) => ({ sideways: element.scrollWidth - element.clientWidth, hidden: element.scrollHeight - element.clientHeight }));
    assert.ok(scroller.sideways <= 1, `${name}: the menu should not scroll sideways`);
    if (name === "short landscape") assert.ok(scroller.hidden > 0, `${name}: the menu should scroll inside itself`);
    assert.equal(await page.evaluate(() => document.body.style.overflow), "hidden", `${name}: the page should be locked`);

    await page.mouse.move(box.left + 60, (box.top + box.bottom) / 2);
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(250);
    if (scroller.hidden > 0) assert.ok(await list.evaluate((element) => element.scrollTop) > 0, `${name}: the menu should follow the wheel`);
    assert.equal(await page.evaluate(() => scrollY), before, `${name}: scrolling the menu should not move the page behind it`);

    const links = menu.locator("nav a");
    assert.equal(await links.count(), 10, `${name}: every section should be in the menu`);
    for (const link of [...await links.all(), menu.getByRole("link", { name: "Matikan komputer..." })]) {
      await link.scrollIntoViewIfNeeded();
      assert.ok(await reachable(link), `${name}: ${(await link.innerText()).trim()} should be reachable`);
    }
    await close();
    assert.notEqual(await page.evaluate(() => document.body.style.overflow), "hidden", `${name}: closing the menu should let the page scroll again`);
  }

  // Tab goes round inside the menu, and a tap next to it closes it.
  await page.setViewportSize({ width: 390, height: 844 });
  await open();
  await page.keyboard.press("Shift+Tab");
  assert.equal(await start.evaluate((element) => element === document.activeElement), true);
  await page.keyboard.press("Tab");
  assert.equal(await menu.locator("nav a").first().evaluate((element) => element === document.activeElement), true);
  await page.touchscreen.tap(380, 40);
  await menu.waitFor({ state: "hidden" });

  await context.close();
  assert.deepEqual(pageErrors, [], `Unexpected browser errors: ${pageErrors.join("; ")}`);
});
