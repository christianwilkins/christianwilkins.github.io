import { type Page } from "@playwright/test";

export async function openAppearance(page: Page) {
  const menu = page.getByRole("button", { name: "Open navigation menu" });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("button", { name: "Open style settings" }).click();
}
