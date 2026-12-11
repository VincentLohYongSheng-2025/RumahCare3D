import { expect, test } from "@playwright/test";

test("desktop model selects each room and synchronizes the keyboard room picker", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("console", (entry) => {
    if (entry.type() === "error") errors.push(entry.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/");
  await expect(page.locator("canvas")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Select Kitchen in 3D" }),
  ).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("dashboard-desktop.png") });
  const canvas = await page.locator("canvas").boundingBox();
  if (!canvas) throw new Error("3D canvas unavailable");
  await page.mouse.click(
    canvas.x + canvas.width * 0.47,
    canvas.y + canvas.height * 0.3,
  );
  await expect(
    page.getByRole("heading", { name: "Kitchen", exact: true }),
  ).toBeVisible();
  for (const name of ["Bedroom", "Living room", "Bathroom", "Kitchen"]) {
    await page
      .getByRole("button", { name: `Select ${name} in 3D`, exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: new RegExp(`^${name}`) }),
    ).toHaveAttribute("aria-pressed", "true");
  }
  for (const name of ["Kitchen", "Bedroom", "Living room", "Bathroom"]) {
    await page
      .getByRole("button", { name: `Select ${name} in 3D`, exact: true })
      .click();
    await page
      .getByRole("button", { name: `Enter ${name.toLowerCase()}` })
      .click();
    await expect(page.getByText(`${name} · Drag to look around`)).toBeVisible();
    await expect(
      page.getByRole("button", { name: `Select ${name} in 3D` }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath(
        `interior-${name.toLowerCase().replace(" ", "-")}.png`,
      ),
    });
    await page.getByRole("button", { name: "Back to floor plan" }).click();
    await expect(
      page.getByRole("button", { name: `Select ${name} in 3D` }),
    ).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("button", { name: "List", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Kitchen/ })).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("mobile completes the overdue chore and retains history and the next due date after refresh", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "House overview" }),
  ).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  const shower = page
    .getByRole("article")
    .filter({ hasText: "Scrub the shower" });
  await expect(shower.getByText("Overdue")).toBeVisible();
  await expect(shower.getByText("Maya Tan")).toBeVisible();
  await expect(shower.getByText("20 min")).toBeVisible();
  const oldDue = await shower.locator("dd").first().textContent();
  await shower.getByRole("button", { name: "Mark complete" }).click();
  await expect(shower.getByText("Upcoming")).toBeVisible();
  const newDue = await shower.locator("dd").first().textContent();
  expect(newDue).not.toBe(oldDue);
  await page.reload();
  await expect(shower.getByText("Upcoming")).toBeVisible();
  await expect(shower.locator("dd").first()).toHaveText(newDue ?? "");
  await page.screenshot({
    path: testInfo.outputPath("dashboard-mobile.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Activity", exact: true }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Scrub the shower" }),
  ).toHaveCount(1);
  await expect(page.getByRole("listitem").getByText("Maya Tan")).toBeVisible();
});

test("unavailable WebGL falls back to working room buttons", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (type.startsWith("webgl")) return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto("/");
  await expect(
    page.getByText("3D is unavailable on this device."),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Kitchen/ }).click();
  await expect(
    page.getByRole("heading", { name: "Wipe kitchen counters" }),
  ).toBeVisible();
});
