import { expect, test } from "@playwright/test"

test("shows shell navigation when the root app opens", async ({ page }) => {
  // Given: the app shell is served by Next.js.
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto("/")

  // When: the root route renders.
  const main = page.getByRole("main")
  const primaryNavigation = page.getByRole("navigation", { name: "Primary navigation" })

  // Then: the shell exposes the required Korean title, navigation, and canvas token.
  await expect(page.getByRole("heading", { name: "BP 그룹 계정 관리" })).toBeVisible()
  await expect(primaryNavigation.getByRole("link", { name: "Upload Center" })).toHaveAttribute(
    "href",
    "/uploads"
  )
  await expect(primaryNavigation.getByRole("link", { name: "Transactions" })).toHaveAttribute(
    "href",
    "/transactions"
  )
  await expect(main).toContainText("Excel upload foundation")

  const backgroundColor = await page.locator("body").evaluate((element) => {
    return window.getComputedStyle(element).backgroundColor
  })
  expect(backgroundColor).toBe("rgb(243, 240, 238)")
  await page.screenshot({ fullPage: true, path: ".omo/evidence/task-1-app-shell-1280.png" })
})
