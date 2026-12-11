import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("signed-in housemates share a persisted completion and can sign back in", async ({
  browser,
}) => {
  const ownerContext = await browser.newContext({
    viewport: { width: 1000, height: 850 },
    reducedMotion: "reduce",
  });
  const memberContext = await browser.newContext({
    viewport: { width: 1000, height: 850 },
    reducedMotion: "reduce",
  });
  const owner = await ownerContext.newPage();
  const member = await memberContext.newPage();
  const run = randomUUID().slice(0, 8);
  const password = `Local-chore!${randomUUID()}`;

  for (const [page, role] of [
    [owner, "owner"],
    [member, "member"],
  ] as const) {
    await page.goto("/");
    await page
      .getByRole("button", { name: "New here? Create an account" })
      .click();
    await page.getByLabel("Email").fill(`web-${role}-${run}@example.com`);
    await page.getByLabel("Password").fill(password);
    await page
      .getByRole("button", { name: "Create account", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Set up a household" }),
    ).toBeVisible();
  }

  await owner.getByLabel("Your display name").fill("Maya");
  await owner.getByLabel("Household name").fill(`Web House ${run}`);
  await owner.getByRole("button", { name: "Create household" }).click();
  await owner.getByText("Invite a housemate").click();
  const code = await owner.locator("details code").textContent();
  expect(code).toMatch(/^[a-f\d-]{36}$/);

  await member.getByRole("button", { name: "Join", exact: true }).click();
  await member.getByLabel("Your display name").fill("Adam");
  await member.getByLabel("Invitation code").fill(code ?? "");
  await member.getByRole("button", { name: "Join household" }).click();
  const chore = member
    .getByRole("article")
    .filter({ hasText: "Scrub the shower" });
  await expect(chore.getByText("Overdue")).toBeVisible();
  await chore.getByRole("button", { name: "Mark complete" }).click();
  await expect(chore.getByText("Upcoming")).toBeVisible();

  await member.getByRole("button", { name: "Sign out" }).click();
  await member.getByLabel("Email").fill(`web-member-${run}@example.com`);
  await member.getByLabel("Password").fill(password);
  await member.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(chore.getByText("Upcoming")).toBeVisible();

  await owner.reload();
  await owner.getByRole("button", { name: "Activity", exact: true }).click();
  const event = owner
    .getByRole("listitem")
    .filter({ hasText: "Scrub the shower" });
  await expect(event).toHaveCount(1);
  await expect(event.getByText("Adam")).toBeVisible();

  await Promise.all([ownerContext.close(), memberContext.close()]);
});
