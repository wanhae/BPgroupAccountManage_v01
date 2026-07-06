import { expect, test } from "@playwright/test"

test("shows a scoped not-found state when the route is missing", async ({ page }) => {
  // Given: a route that is outside the initial shell.
  await page.goto("/missing-route")

  // When: Next.js resolves the unknown path.
  const main = page.getByRole("main")

  // Then: the app-level 404 appears and no primary navigation item is marked active.
  await expect(page.getByRole("heading", { name: "페이지를 찾을 수 없습니다" })).toBeVisible()
  await expect(main).toContainText("요청한 화면은 아직 준비되지 않았습니다")
  await expect(page.locator('nav a[aria-current="page"]')).toHaveCount(0)
})
