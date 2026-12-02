import { test, expect } from "@playwright/test";
test("queue supports search, carrier/status filters and policy relationships", async ({
  page,
}, testInfo) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByText("DEMO MODE", { exact: true })).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("queue.png"),
    fullPage: true,
  });
  await page.getByLabel("Search", { exact: true }).fill("DEMO-1001");
  await expect(page.locator("tbody tr")).toHaveCount(2);
  await page
    .getByLabel("Carrier", { exact: true })
    .selectOption("Sample Assurance");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByRole("link", { name: "Avery Morgan", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Avery Morgan", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".policy-card")).toHaveCount(2);
  await expect(page.locator(".policy-card").first()).toContainText(
    "Jordan Morgan",
  );
  await expect(page.locator(".document a")).toHaveCount(0);
  await page.screenshot({
    path: testInfo.outputPath("profile.png"),
    fullPage: true,
  });
  expect(errors).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
test("review history, completion, follow-up creation and reset", async ({
  page,
}) => {
  await page.goto("/#/clients/demo-1");
  await expect(
    page.getByRole("button", { name: "Complete review", exact: true }),
  ).toBeDisabled();
  await page
    .getByLabel("Findings / review notes")
    .fill("Synthetic review findings.");
  for (const label of [
    "Contact details verified",
    "Owner and insured confirmed",
    "Policies and key dates reviewed",
    "Documents reviewed",
  ])
    await page.getByLabel(label, { exact: true }).check();
  await page
    .getByRole("button", { name: "Complete review", exact: true })
    .click();
  await expect(page.locator(".history")).toContainText(
    "Synthetic review findings.",
  );
  await page
    .getByLabel("Next action", { exact: true })
    .fill("Synthetic next action");
  await page.getByLabel("Due date", { exact: true }).fill("2026-12-10");
  await page.getByRole("button", { name: "Add task", exact: true }).click();
  await page
    .getByLabel("Complete Synthetic next action", { exact: true })
    .check();
  await expect(
    page.getByLabel("Complete Synthetic next action", { exact: true }),
  ).toBeChecked();
  await page.getByRole("link", { name: "Back to review queue" }).click();
  await page
    .getByLabel("Review status", { exact: true })
    .selectOption("completed");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.reload();
  await expect(page.locator("tbody .completed")).toHaveCount(0);
});
test("CSV staging preserves provenance and flags duplicates without creating clients", async ({
  page,
}) => {
  await page.goto("/#/import");
  await page.getByLabel("CSV file").setInputFiles({
    name: "synthetic.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "full_name,primary_email,carrier,policy_number\nAvery Morgan,avery@example.com,Example Life,DEMO-1001\nNew Example,new@example.com,Sample Carrier,SAMPLE-9",
    ),
  });
  await page.getByLabel("Original tab name").fill("Synthetic policies");
  await page.getByLabel("Original header row").fill("5");
  await expect(page.locator("tbody")).toContainText("Synthetic policies!6");
  await expect(page.locator("tbody")).toContainText("Possible duplicate");
  await page
    .getByRole("button", { name: "Stage rows for manual review" })
    .click();
  await expect(page.getByRole("status")).toContainText("Rows staged");
  await expect(page.locator(".history")).toHaveCount(2);
  await page
    .getByRole("button", { name: "Confirm candidate for later import" })
    .first()
    .click();
  await expect(page.locator(".history").first()).toContainText(
    "confirmed_candidate",
  );
  await page.getByRole("link", { name: "Review queue", exact: true }).click();
  await expect(page.locator("tbody tr")).toHaveCount(4);
});
test("configured workspace protects a direct client route before sign-in", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:4174/#/clients/demo-1");
  await expect(
    page.getByRole("heading", { name: "Staff sign in" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Avery Morgan" })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Explore synthetic demo" }).click();
  await expect(
    page.getByRole("heading", { name: "Avery Morgan" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Staff sign in" }).click();
  await expect(
    page.getByRole("heading", { name: "Staff sign in" }),
  ).toBeVisible();
});
