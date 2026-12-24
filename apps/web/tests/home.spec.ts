import { expect, test } from "@playwright/test";

for (const width of [320, 360, 375, 390, 412, 430, 768, 1024, 1440]) {
  test(`home page hydrates without horizontal overflow at ${width}px`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error" && /hydrat/i.test(message.text())) {
        errors.push(message.text());
      }
    });

    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Jedes Leben ist anders." }),
    ).toBeVisible();
    await expect(page.getByRole("banner")).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "MCP-Server einrichten" }),
    ).toHaveAttribute("href", /docs\/mcp\.md$/);
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    expect(errors).toEqual([]);
  });
}

for (const width of [320, 390, 800, 1280]) {
  test(`result preview has an unclipped frame and padded summary at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");

    const frame = page.getByTestId("result-preview-frame");
    await frame.scrollIntoViewIfNeeded();
    const bounds = await frame.evaluate((element) => {
      const outer = element.getBoundingClientRect();
      const inner = element.firstElementChild!.getBoundingClientRect();
      const clip =
        element.parentElement!.parentElement!.getBoundingClientRect();
      return {
        left: inner.left - outer.left,
        right: outer.right - inner.right,
        top: inner.top - outer.top,
        bottom: outer.bottom - inner.bottom,
        clipLeft: outer.left - clip.left,
        clipRight: clip.right - outer.right,
      };
    });
    expect(bounds.left).toBeGreaterThanOrEqual(8);
    expect(bounds.right).toBeCloseTo(bounds.left);
    expect(bounds.top).toBeCloseTo(bounds.left);
    expect(bounds.bottom).toBeCloseTo(bounds.left);
    expect(bounds.clipLeft).toBeGreaterThanOrEqual(1);
    expect(bounds.clipRight).toBeGreaterThanOrEqual(1);

    const padding = await page
      .getByTestId("result-preview-summary")
      .evaluate((element) => {
        const style = getComputedStyle(element);
        return [parseFloat(style.paddingTop), parseFloat(style.paddingBottom)];
      });
    expect(padding[0]).toBeGreaterThanOrEqual(40);
    expect(padding[1]).toBeGreaterThanOrEqual(40);
  });
}

test("starting the calculator does not mount a script during client navigation", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/");
  await page.getByRole("link", { name: "Berechnung starten" }).click();
  await expect(page).toHaveURL(/\/antrag\/erwerbsfaehig$/);
  await expect(
    page.getByRole("heading", { name: "Sind Sie erwerbsfähig?" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
