import { expect, test } from "@playwright/test";

test("admin recovers from a list error, then cancels a request", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Email").fill("admin@test.local");
  await page.getByLabel("Password", { exact: true }).fill("admin-demo");
  let broken = true;
  await page.route(/\/api\/requests(?:\?.*)?$/, (route) =>
    broken
      ? route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ message: "Requests unavailable" }),
        })
      : route.continue(),
  );
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/$/, { timeout: 15000 });
  await expect(page.getByText("Requests could not be loaded.")).toBeVisible({
    timeout: 10000,
  });
  broken = false;
  await page.getByRole("button", { name: "Retry" }).click();
  await page.getByLabel("Search requests").fill("REQ-1001");
  await page.getByRole("button", { name: "Open request REQ-1001" }).click();
  await page.getByRole("button", { name: "Cancel request" }).click();
  await page.getByRole("button", { name: "Confirm cancellation" }).click();
  await expect(
    page.getByRole("dialog").getByText("cancelled", { exact: true }),
  ).toBeVisible();
});
