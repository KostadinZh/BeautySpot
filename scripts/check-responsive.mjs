import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium, firefox, webkit } from "playwright";

// CSS pixels represent the available browser space, including folded screens.
const sizes = [
  [280, 640],
  [320, 740],
  [360, 800],
  [375, 812],
  [390, 844],
  [430, 932],
  [480, 800],
  [540, 800],
  [600, 900],
  [720, 960],
  [768, 1024],
  [820, 1180],
  [900, 1100],
  [1024, 768],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
  [3840, 2160],
  [640, 360],
  [844, 390],
  [1024, 500],
];
const routes = [
  "/",
  "/salon/atelier-no8",
  "/book/atelier-no8",
  "/my-bookings",
  "/favorites",
  "/account",
  "/profile",
  "/for-salons",
  "/owner/dashboard",
  "/legal/privacy",
  "/missing-page",
];
const engines = { chromium, firefox, webkit };
const engineName = process.env.PLAYWRIGHT_ENGINE || "chromium";
assert.ok(engineName in engines, "Unknown Playwright engine");
const server = await createServer({
  server: { host: "127.0.0.1", port: 5174, strictPort: false },
});
let browser;
try {
  await server.listen();
  const address = server.httpServer.address();
  const base = `http://127.0.0.1:${address.port}`;
  browser = await engines[engineName].launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHANNEL && engineName === "chromium"
      ? { channel: process.env.PLAYWRIGHT_CHANNEL }
      : {}),
  });
  const page = await browser.newPage();
  const errors = [];
  const issues = [];
  page.on("pageerror", (error) => errors.push(error.message));
  let checks = 0;
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    for (const route of routes) {
      await page.goto(base + route, { waitUntil: "domcontentloaded" });
      await page.locator("main").first().waitFor();
      const layout = await page.evaluate(() => {
        const header = document.querySelector(".header-inner");
        const children = [...header.children].filter((el) => {
          const style = getComputedStyle(el);
          return style.display !== "none" && style.position !== "absolute";
        });
        const rects = children.map((el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right };
        });
        return {
          width: document.documentElement.clientWidth,
          scrollWidth: document.documentElement.scrollWidth,
          headerOverlaps: rects.some(
            (r, i) => i > 0 && r.left < rects[i - 1].right - 1,
          ),
        };
      });
      const label = `${width}×${height} ${route}`;
      if (layout.scrollWidth > layout.width + 1)
        issues.push(
          `${label}: horizontal overflow ${layout.scrollWidth}/${layout.width}`,
        );
      if (layout.headerOverlaps) issues.push(`${label}: overlapping header`);
      checks++;
      if (route === "/") {
        const acknowledge = page.getByRole("button", { name: "Разбрах" });
        if (await acknowledge.isVisible()) await acknowledge.click();
        const menu = page.locator(".menu-toggle");
        if (width <= 900) {
          await menu.click();
          assert.equal(await menu.getAttribute("aria-expanded"), "true", label);
          await page.keyboard.press("Escape");
          assert.equal(
            await menu.getAttribute("aria-expanded"),
            "false",
            label,
          );
        } else {
          assert.equal(await menu.isVisible(), false, label);
        }
      }
    }
  }
  // A fold/unfold or rotation should preserve in-progress input.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  for (const width of [
    309, 310, 311, 319, 320, 359, 360, 361, 419, 420, 421, 539, 540, 541, 599,
    600, 601, 739, 740, 741, 779, 780, 781, 899, 900, 901, 979, 980, 981, 999,
    1000, 1001, 1599, 1600, 1601, 2199, 2200, 2201,
  ]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    assert.ok(overflow <= 1, `${width}px: breakpoint overflow ${overflow}px`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const search = page.getByRole("textbox", { name: "Търси салон или услуга" });
  await search.fill("Маникюр");
  for (const width of [820, 1024, 390]) {
    await page.setViewportSize({ width, height: 800 });
    assert.equal(await search.inputValue(), "Маникюр", "Search lost on resize");
  }
  await page.goto(base + "/book/atelier-no8", {
    waitUntil: "domcontentloaded",
  });
  const service = page.locator('input[name="service"]').nth(1);
  await page.locator(".booking-service").nth(1).click();
  await page.setViewportSize({ width: 1024, height: 500 });
  assert.equal(await service.isChecked(), true, "Service lost on rotation");

  if (engineName === "chromium") {
    const remote = await browser.newPage({
      viewport: { width: 1920, height: 1080 },
      hasTouch: true,
    });
    try {
      await remote.goto(base + "/", { waitUntil: "domcontentloaded" });
      assert.equal(
        await remote.evaluate(
          () => matchMedia("(min-width: 1200px) and (hover: none)").matches,
        ),
        true,
      );
      await remote.locator(".header-inner .brand").focus();
      await remote.keyboard.press("ArrowRight");
      assert.equal(
        await remote.evaluate(() =>
          document.activeElement?.classList.contains("brand"),
        ),
        false,
        "Remote arrow did not move focus",
      );
    } finally {
      await remote.close();
    }
    const folded = await browser.newPage({
      viewport: { width: 820, height: 900 },
      isMobile: true,
      hasTouch: true,
    });
    try {
      const session = await folded.context().newCDPSession(folded);
      await session.send("Emulation.setDeviceMetricsOverride", {
        width: 820,
        height: 900,
        deviceScaleFactor: 1,
        mobile: true,
        displayFeature: {
          orientation: "vertical",
          offset: 400,
          maskLength: 20,
        },
      });
      for (const route of routes) {
        await folded.goto(base + route, { waitUntil: "domcontentloaded" });
        await folded.locator("main").first().waitFor();
        const layout = await folded.evaluate(() => {
          const root = document.querySelector("#root").getBoundingClientRect();
          const crossing = [...document.querySelectorAll("#root *")].filter(
            (el) => {
              const r = el.getBoundingClientRect();
              return (
                r.width &&
                r.height &&
                r.right > root.right + 1 &&
                getComputedStyle(el).display !== "none" &&
                !el.closest(".date-strip")
              );
            },
          );
          return {
            segmented: matchMedia("(horizontal-viewport-segments: 2)").matches,
            rootWidth: root.width,
            crossing: crossing
              .slice(0, 3)
              .map((el) => el.tagName + "." + el.className),
          };
        });
        assert.equal(layout.segmented, true, "Fold emulation unavailable");
        assert.equal(layout.rootWidth, 400, route);
        assert.deepEqual(
          layout.crossing,
          [],
          `${route}: content crosses hinge`,
        );
      }
      await session.send("Emulation.setDeviceMetricsOverride", {
        width: 420,
        height: 820,
        deviceScaleFactor: 1,
        mobile: true,
        displayFeature: {
          orientation: "horizontal",
          offset: 400,
          maskLength: 20,
        },
      });
      await folded.goto(base + "/", { waitUntil: "domcontentloaded" });
      await folded.locator("main").first().waitFor();
      const vertical = await folded.evaluate(() => {
        const root = document.querySelector("#root");
        return {
          segmented: matchMedia("(vertical-viewport-segments: 2)").matches,
          height: root.clientHeight,
          scrollable: root.scrollHeight > root.clientHeight,
        };
      });
      assert.deepEqual(vertical, {
        segmented: true,
        height: 400,
        scrollable: true,
      });
      await folded.getByRole("button", { name: "Разбрах" }).click();
      await folded.locator(".salon-photo").first().click();
      await folded.locator(".detail-page").waitFor();
      await folded.waitForFunction(
        () => document.querySelector("#root").scrollTop === 0,
      );
    } finally {
      await folded.close();
    }
  }
  assert.deepEqual(errors, [], "Browser runtime errors");
  assert.deepEqual(issues, [], "Responsive layout issues");
  console.log(
    `Responsive check passed: ${checks} layouts using ${engineName}.`,
  );
} finally {
  await browser?.close();
  await server.close();
}
