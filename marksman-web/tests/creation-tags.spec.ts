import { expect, test } from "@playwright/test";
import { predefinedBountyTags } from "@marksman/contracts";

for (const width of [1280, 375]) {
  test(`creation tags support the expanded catalogue, custom names and eight-tag limit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route("**/auth/access", route => route.fulfill({ status: 204 }));
    await page.route("**/auth/me", route => route.fulfill({ json: {
      identity: { coverUrl: null, countryCode: null, countryName: null,
        id: "12345678-1234-4234-8234-123456789abc", osuUserId: 12345, username: "fixture" },
      stats: { bpBalance: 1000 }, createdAt: "2025-01-01T00:00:00.000Z",
    } }));
    await page.route("**/beatmaps/123456", route => route.fulfill({ json: {
      id: 123456, version: "Expert", difficulty_rating: 5, mode: "osu", status: "ranked",
      bpm: 180, url: "https://osu.ppy.sh/beatmaps/123456", max_combo: 1000,
      checksum: null, ar: 9, accuracy: 8, cs: 4, drain: 6,
      total_length: 120, hit_length: 110, playcount: 100, beatmapset: null,
    } }));
    await page.goto("/bounties/creation-tool");
    await expect(page.getByRole("heading", { name: "User tags (optional)", exact: true })).toBeVisible();
    const trigger = page.getByRole("button", { name: /^Add tag \(/ });
    await expect(trigger).toHaveText("Add tag (0/8)");
    const picker = page.getByRole("group", { name: "Predefined tags" });
    const search = picker.getByRole("searchbox", { name: "Search tags" });
    const names = ["Wide Aim", "Cross-screen", "Linear Aim", "Fast Bursts", "Accel/Decel", "Iconic"];
    for (const [index, name] of names.entries()) {
      await trigger.click();
      await search.fill("");
      await expect(picker.getByRole("button")).toHaveCount(41);
      const option = picker.getByRole("button", { name, exact: true });
      await expect(option).toHaveAttribute("title", predefinedBountyTags.find(tag => tag.name === name)!.description!);
      await option.click();
      await expect(trigger).toHaveText(`Add tag (${index + 1}/8)`);
    }
    await trigger.click();
    await search.fill("  wIDE aIM  ");
    await expect(picker.getByRole("button", { name: "Wide Aim", exact: true })).toBeDisabled();
    await expect(picker.getByRole("button", { name: "+ Add tag: Wide Aim", exact: true })).toBeDisabled();
    await search.fill("  My custom tag  ");
    const empty = picker.getByText("No matching tags.", { exact: true });
    const custom = picker.getByRole("button", { name: "+ Add custom tag: My custom tag", exact: true });
    await expect(empty).toBeVisible();
    expect(await empty.evaluate((element, button) => Boolean(element.compareDocumentPosition(button as Node) & Node.DOCUMENT_POSITION_FOLLOWING), await custom.elementHandle())).toBe(true);
    await custom.click();
    await trigger.click();
    await search.fill("Another custom tag");
    await search.press("Enter");
    await expect(trigger).toHaveText("Add tag (8/8)");
    await expect(trigger).toBeDisabled();
    await page.getByRole("button", { name: "Remove Iconic", exact: true }).click();
    await expect(trigger).toHaveText("Add tag (7/8)");
    await expect(trigger).toBeEnabled();
    await trigger.click();
    await search.fill("Iconic");
    await search.press("Enter");
    await expect(trigger).toBeDisabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.getByRole("textbox", { name: "Search beatmaps", exact: true }).fill("https://osu.ppy.sh/beatmaps/123456");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await page.route("**/bounties", route => route.fulfill({ status: 400, json: { code: "FIXTURE", error: "Captured test submission" } }));
    await expect(page.getByRole("button", { name: /^Create bounty/ })).toBeEnabled();
    const request = page.waitForRequest(request => request.method() === "POST" && new URL(request.url()).pathname === "/bounties");
    await page.getByRole("button", { name: /^Create bounty/ }).click();
    const payload = (await request).postDataJSON();
    expect(payload.tags.map((tag: { name: string }) => tag.name).sort()).toEqual([...names, "My custom tag", "Another custom tag"].sort());
  });
}
