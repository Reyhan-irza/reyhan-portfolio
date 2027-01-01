import assert from "node:assert/strict";

export async function settleLayout(page) {
  await page.waitForTimeout(320);
  await page.evaluate(() => new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  }));
}

/** Moves the page and waits until smooth scrolling has arrived there too. */
export async function scrollInstantly(page, top) {
  const target = await page.evaluate((requestedTop) => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const clampedTop = Math.max(0, Math.min(requestedTop, maxScroll));
    window.scrollTo({ top: clampedTop, behavior: "instant" });
    return clampedTop;
  }, top);
  await page.waitForFunction((expectedTop) => Math.abs(window.scrollY - expectedTop) < 3, target);
  await page.waitForFunction((expectedTop) => {
    const content = document.querySelector("#smooth-content");
    if (!content || document.querySelector("#smooth-wrapper")?.hasAttribute("data-scroll-native")) return true;
    const rendered = -new DOMMatrixReadOnly(getComputedStyle(content).transform).m42;
    return Math.abs(rendered - expectedTop) < 3;
  }, target);
  await settleLayout(page);
}

/** Where something starts on the page and, when it is pinned, for how many pixels of scroll it is held. */
export const placeOf = (page, selector) => page.locator(selector).first().evaluate((element) => {
  const native = document.querySelector("#smooth-wrapper").hasAttribute("data-scroll-native");
  const scrolled = native ? scrollY : -new DOMMatrixReadOnly(getComputedStyle(document.querySelector("#smooth-content")).transform).m42;
  const spacer = element.parentElement.classList.contains("pin-spacer") ? element.parentElement : null;
  return { top: (spacer ?? element).getBoundingClientRect().top + scrolled, length: spacer ? spacer.offsetHeight - element.offsetHeight : 0 };
});

/** Scrolls a pinned scene to a point between 0 (it has just been caught) and 1 (it is about to be let go). */
export async function playTo(page, selector, progress) {
  // After a resize the page measures itself again once it has come to rest, so look again on arrival.
  for (let goal, tries = 0; tries < 5; tries++) {
    const { top, length } = await placeOf(page, selector);
    assert.ok(length > 0, `${selector} should be pinned`);
    if (Math.abs(top + length * progress - goal) < 2) return;
    goal = top + length * progress;
    await scrollInstantly(page, goal);
  }
  assert.fail(`${selector} keeps moving`);
}

/** Waits until a page that is winding to somewhere has arrived. */
export const rest = (page) => page.evaluate(() => new Promise((resolve) => {
  let last = scrollY, still = 0;
  const look = () => { still = scrollY === last ? still + 1 : 0; last = scrollY; if (still > 20) resolve(scrollY); else requestAnimationFrame(look); };
  look();
}));

/** The page without the 3D room, which a headless browser may or may not get. */
export const STILL = "/?room=still";

/** The projects scene: a title card, then a change of discs and a viewing per project, in viewport heights. */
export const DISCS = 5;
export const watching = (index) => (.3 + index * 1.06 + .34 + .36) / (.3 + DISCS * 1.06);
/** The middle of the walk through TK, SD, MTs, SMK and what comes next. */
export const STAGES = [.08, .3, .5, .76, .96];

export async function dismissIntro(page) {
  await page.locator(".rv-intro-skip").click();
  await page.locator(".rv-intro").waitFor({ state: "detached" });
  await page.waitForFunction(() => document.querySelector("#home[data-hero-ready=true] h1") !== null);
  await settleLayout(page);
}

export async function assertVisibleBox(locator, label) {
  const revealed = await locator.evaluate((element) => new Promise((resolve) => {
    const startedAt = performance.now();
    const waitForReveal = () => {
      const style = getComputedStyle(element);
      if (style.visibility === "visible" && Number(style.opacity) >= 0.94) return resolve(true);
      if (performance.now() - startedAt >= 2_500) return resolve(false);
      requestAnimationFrame(waitForReveal);
    };
    waitForReveal();
  }));
  assert.ok(revealed, `${label} should finish its visible entrance`);
  const box = await locator.boundingBox();
  assert.ok(box && box.width > 0 && box.height > 0, `${label} should retain a visible layout box`);
}

/** Whether a click in the middle of an element reaches it. */
export const reachable = (locator) => locator.evaluate((element) => {
  const box = element.getBoundingClientRect();
  return element.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
});

export async function assertNoSidewaysScroll(page, label) {
  assert.equal(await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth)), 0, `${label} should not scroll sideways`);
}
