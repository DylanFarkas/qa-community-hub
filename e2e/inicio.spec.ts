import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("la página inicial se muestra en español y es accesible", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Calidosos QA Hub");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(
    page.getByRole("heading", { level: 1, name: "Calidosos QA Hub" }),
  ).toBeVisible();

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});
