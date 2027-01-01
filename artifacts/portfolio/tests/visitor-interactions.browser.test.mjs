import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { reachable } from "./helpers/page.mjs";
import { mockServices } from "./helpers/services.mjs";
import { openSite } from "./helpers/site.mjs";

let site;
before(async () => { site = await openSite(); });
after(() => site?.close());

async function openPhone(setUp) {
  const context = await site.browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await mockServices(context);
  await setUp?.(context);
  const page = await context.newPage();
  await page.goto(site.baseUrl);
  return { context, page };
}

test("the intro starts the music only after a real tap", { timeout: 35_000 }, async () => {
  const { context, page } = await openPhone((phone) => phone.addInitScript(() => {
    window.audioStarts = [];
    HTMLMediaElement.prototype.play = function () {
      if (this.src.endsWith("/music.mp3")) window.audioStarts.push(navigator.userActivation.isActive);
      return Promise.resolve();
    };
  }));
  try {
    await page.getByRole("button", { name: "Ketuk di mana saja untuk lanjut" }).waitFor({ timeout: 10_000 });
    assert.deepEqual(await page.evaluate(() => window.audioStarts), []);
    await page.touchscreen.tap(195, 175);
    await page.locator("#rv-intro").waitFor({ state: "detached" });
    assert.deepEqual(await page.evaluate(() => window.audioStarts), [true]);
    await page.reload();
    await page.getByRole("button", { name: "Lewati intro" }).tap();
    assert.deepEqual(await page.evaluate(() => window.audioStarts), [true]);
  } finally {
    await context.close();
  }
});

test("five stars celebrate only once the rating has been saved", { timeout: 35_000 }, async () => {
  let refuse = true;
  const { context, page } = await openPhone((phone) => phone.route("**/rest/v1/rpc/submit_portfolio_rating", (route) => refuse
    ? route.fulfill({ status: 400, json: { message: "Fixture rejection" } })
    : route.fulfill({ json: null })));
  try {
    await page.locator(".rv-intro-skip").tap();
    const star = page.getByRole("button", { name: "5 dari 5 bintang" });
    await star.tap();
    await page.getByText(/Nilai dari kamu belum tersimpan/).waitFor();
    assert.ok(await star.locator(".rating-burst i").evaluateAll((nodes) => nodes.every((node) => getComputedStyle(node).opacity === "0")));
    assert.equal(await star.getAttribute("aria-pressed"), "false");
    refuse = false;
    await star.tap();
    await page.waitForFunction(() => [...document.querySelectorAll(".rating-burst i")]
      .some((node) => Number(getComputedStyle(node).opacity) > 0));
    assert.equal(await star.getAttribute("aria-pressed"), "true");
  } finally {
    await context.close();
  }
});

test("a comment is checked, sent once and answered by an operator who blocks nothing", { timeout: 35_000 }, async () => {
  const { context, page } = await openPhone();
  const sent = [];
  page.on("request", (request) => { if (request.method() === "POST" && request.url().includes("/rest/v1/comments")) sent.push(request.postDataJSON()[0]); });
  try {
    await page.locator(".rv-intro-skip").tap();
    assert.equal(await page.locator("#comments").count(), 1);
    const name = page.locator("#comment-name"), message = page.locator("#comment-message"), send = page.locator("#comments").getByRole("button", { name: "Kirim", exact: true });
    await message.fill("Halo dari tes");
    await send.tap();
    await page.getByText("*** Nama tidak boleh kosong.", { exact: true }).waitFor();
    assert.equal(sent.length, 0);

    await name.fill("Penguji");
    await send.tap();
    await page.getByText("*** Komentar berhasil dikirim.", { exact: true }).waitFor();
    assert.deepEqual(sent, [{ username: "Penguji", message: "Halo dari tes" }]);
    assert.ok(await page.locator("#comments").getByText("Halo dari tes").isVisible());
    assert.equal(await message.inputValue(), "");

    const operator = page.locator(".operator .window");
    await operator.waitFor();
    assert.match(await operator.innerText(), /Makasih komentarnya/);
    await message.fill("Sekali lagi");
    assert.ok(await operator.isVisible(), "the operator's message is still on the screen");
    assert.ok(await reachable(send), "the operator's message lets taps through");
    await send.tap();
    await page.getByText(/^\*\*\* Tunggu \d+ detik lagi sebelum kirim komentar baru\.$/).waitFor();
    assert.equal(sent.length, 1);
  } finally {
    await context.close();
  }
});
