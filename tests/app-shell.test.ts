import { describe, expect, it } from "vitest"
import { appTitle, navigationItems, shellLead } from "../src/app/shell-content"

describe("app shell content", () => {
  it("defines the root title and initial navigation contract", () => {
    // Given: the app shell content constants.
    const labels = navigationItems.map((item) => item.label)

    // When: the bootstrap shell reads the shared content.
    const hrefs = navigationItems.map((item) => item.href)

    // Then: the initial route contract exposes only the requested shell areas.
    expect(appTitle).toBe("BP 그룹 계정 관리")
    expect(shellLead).toBe("Excel upload foundation")
    expect(labels).toEqual(["Upload Center", "Transactions"])
    expect(hrefs).toEqual(["/uploads", "/transactions"])
  })
})
