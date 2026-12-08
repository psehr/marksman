import type { BountyAttempt, ExtendedBounty, User } from "@marksman/contracts";
import { expect, test, type Page } from "@playwright/test";

const user: User = {
  identity: { coverUrl: null, countryCode: null, countryName: null,
    id: "12345678-1234-4234-8234-123456789abc",
    osuUserId: 12345,
    username: "hunter",
  },
  stats: { bpBalance: 100 },
  createdAt: "2025-01-01T00:00:00.000Z",
};
const bounty: ExtendedBounty = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  status: "open",
  rewardBp: 300,
  tags: [],
  creatorOsuUserId: 67890,
  createdAt: "2025-01-02T00:00:00.000Z",
  completedAt: null,
  cancelledAt: null,
  completedByOsuUserId: null,
  completionScoreId: null,
  goal: {
    type: "pass",
    beatmapId: 42,
    beatmapChecksum: null,
    minimumGrade: "A",
    modRequirement: { required: [], forbidden: [], allowOtherMods: true },
  },
  owner: { coverUrl: null, countryCode: null, countryName: null,
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    osuUserId: 67890,
    username: "mapmaker",
  },
  winner: null,
  engagement: { hunterCount: 0,
    bookmarkCount: 0,
    isBookmarkedByCurrentUser: null,
  },
  beatmap: {
    url: "https://osu.ppy.sh/beatmaps/42",
    version: { id: 42, name: "Expert" },
    song: { title: "Starlight", artist: "Aurora" },
    specs: {
      sr: 5,
      ar: 9,
      od: 8,
      cs: 4,
      hp: 6,
      bpm: 180,
      length: { total: 120, drain: 110 },
      maxCombo: 1000,
    },
    covers: {
      cover: "https://assets.ppy.sh/beatmaps/42/covers/cover.jpg",
      card: "https://assets.ppy.sh/beatmaps/42/covers/card.jpg",
    },
    creator: { id: 7, username: "mapper" },
    stats: { status: "ranked", playcount: 1000 },
  },
};

async function setupDetail(page: Page, owner = false, signedIn = true, closed = false) {
  const state = { reads: 0, accounts: 0, bounty: { ...bounty, status: closed ? "cancelled" : "open", engagement: { hunterCount: 0, bookmarkCount: 1, isBookmarkedByCurrentUser: closed } } };
  await page.route('**/auth/access', route => route.fulfill({ status: 204 }));
  await page.route('**/auth/me', route => {
    state.accounts++;
    return route.fulfill({ status: signedIn ? 200 : 401, json: signedIn ? { ...user, identity: owner ? bounty.owner : user.identity } : {} });
  });
  await page.route(`**/bounties/${bounty.id}`, route => {
    if (route.request().isNavigationRequest() || route.request().headers()['rsc']) return route.fallback();
    state.reads++;
    return route.fulfill({ json: state.bounty });
  });
  await page.route(`**/bounties/${bounty.id}/attempts?*`, route => route.fulfill({ json: { items: [], total: 0, page: 1, pageSize: 5 } }));
  await page.route('**/users/me/hunts', route => route.fulfill({ json: [] }));
  await page.route('**/_next/image?**', route => route.fulfill({ status: 204 }));
  return state;
}

const playedAt = new Date(Date.now() - 60_000).toISOString();
const attempt: BountyAttempt = {
  id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  scoreId: 123, scoreEndedAt: playedAt,
  verificationStatus: "invalid", verificationResult: null, verifiedAt: null,
  user: { ...user.identity, username: "abcdefghijklmnop" },
  scoreEvidence: { id: 123, ended_at: playedAt, user_id: 12345,
    beatmap_id: 42, ruleset_id: 0, passed: false, accuracy: 0.9142, rank: "F",
    max_combo: 995, statistics: { miss: 2 },
    mods: ["HD", "HR", "DT", "FL", "CL"].map(acronym => ({ acronym })),
  },
};
const result = (items: BountyAttempt[], total = items.length, page = 1) => ({ items, total, page, pageSize: 5 });
const attemptsUrl = `**/bounties/${bounty.id}/attempts?*`;
const scoreLink = (page: Page) => page.locator('a[href="https://osu.ppy.sh/scores/123"]');

test("attempts distinguish loading, failed fetch with retry, and empty results", async ({ page }) => {
  await setupDetail(page);
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let reads = 0;
  await page.route(attemptsUrl, async route => {
    if (++reads === 1) {
      await gate;
      return route.fulfill({ status: 503, json: { error: "Unavailable" } });
    }
    return route.fulfill({ json: result([]) });
  });
  await page.goto(`/bounties/${bounty.id}`);
  try {
    await expect(page.getByRole("status", { name: "" }).filter({ hasText: "Loading attempts..." })).toBeVisible();
    await expect(page.getByText("[ There\'s no attempts to show yet. ]", { exact: true })).toHaveCount(0);
  } finally { release(); }
  await expect(page.getByRole("alert").filter({ hasText: "Could not load attempts." })).toContainText("Could not load attempts.");
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.getByText("[ There\'s no attempts to show yet. ]", { exact: true })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "Could not load attempts." })).toHaveCount(0);
});

test("attempts paginate and let a failed next page return to the previous page", async ({ page }) => {
  await setupDetail(page);
  let failNext = true;
  await page.route(attemptsUrl, route => {
    const current = Number(new URL(route.request().url()).searchParams.get("page"));
    if (current === 2 && failNext) return route.fulfill({ status: 503, json: { error: "Unavailable" } });
    const items = current === 1
      ? Array.from({ length: 5 }, (_, i) => ({ ...attempt, id: `cccccccc-cccc-4ccc-8ccc-${String(i).padStart(12, "0")}`, scoreId: 1000+i }))
      : [attempt];
    return route.fulfill({ json: result(items, 6, current) });
  });
  await page.goto(`/bounties/${bounty.id}`);
  const nav = page.getByRole("navigation", { name: "Attempts pagination" });
  await expect(nav).toContainText("Page 1 of 2");
  await expect(nav.getByRole("button", { name: "Previous" })).toBeDisabled();
  await nav.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Could not load attempts." })).toContainText("Could not load attempts.");
  await page.getByRole("button", { name: "Previous", exact: true }).click();
  await expect(nav).toContainText("Page 1 of 2");
  failNext = false;
  await nav.getByRole("button", { name: "Next" }).click();
  await expect(nav).toContainText("Page 2 of 2");
  await expect(nav.getByRole("button", { name: "Next" })).toBeDisabled();
  await expect(scoreLink(page)).toBeVisible();
  await nav.getByRole("button", { name: "Previous" }).click();
  await expect(nav).toContainText("Page 1 of 2");
});

for (const width of [320, 390, 1280]) {
  test(`attempt rows fit long usernames and several mods at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await setupDetail(page);
    await page.route(attemptsUrl, route => route.fulfill({ json: result([attempt]) }));
    await page.goto(`/bounties/${bounty.id}`);
    const link = scoreLink(page);
    await expect(link).toBeVisible();
    await expect(link.getByText("F", { exact: true })).toBeVisible();
    await expect(link.getByRole("img", { name: "Grade: A", exact: true })).toHaveCount(0);
    await expect(link.getByText("2 days ago", { exact: true })).toHaveCount(0);
    await expect(link.getByText("CL", { exact: true })).toBeVisible();
    await expect(link.locator('[title="Misses: 2 • Combo: 995 / 1000"]')).toBeVisible();
    if (width === 1280) {
      const offsets = await link.evaluate(el => {
        const card = el.getBoundingClientRect();
        const center = card.top + card.height / 2;
        return [...el.children].filter(child => child.classList.contains("z-10")).map(child => {
          const box = child.getBoundingClientRect();
          return Math.abs(box.top + box.height / 2 - center);
        });
      });
      for (const offset of offsets) expect(offset).toBeLessThanOrEqual(1);
    }
    expect(await link.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await link.screenshot({ path: `/tmp/marksman-attempt-row-${width}.png` });
  });
}

test("attempts poll every three seconds, retain rows on failure, and stop when Activity unmounts", async ({ page }) => {
  await setupDetail(page);
  await page.clock.install();
  let reads = 0;
  await page.route(attemptsUrl, route => {
    reads++;
    if (reads === 2) return route.fulfill({ status: 503, json: { error: "Unavailable" } });
    return route.fulfill({ json: result([{ ...attempt, verificationStatus: reads === 1 ? "pending" : "valid" }]) });
  });
  await page.goto(`/bounties/${bounty.id}`);
  await expect(scoreLink(page)).toHaveClass(/border-accent/);
  await expect(scoreLink(page)).toHaveCSS("animation-name", "attempt-pending-border");
  await page.clock.fastForward(3_000);
  await expect.poll(() => reads).toBe(2);
  await expect(scoreLink(page)).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "Could not load attempts." })).toHaveCount(0);
  await page.clock.fastForward(3_000);
  await expect(scoreLink(page)).toHaveClass(/border-success\/80/);
  await expect.poll(() => reads).toBe(3);
  await page.getByRole("button", { name: "Funding", exact: true }).click();
  await page.clock.fastForward(10_000);
  expect(reads).toBe(3);
});

test("pending attempt border is steady with reduced motion", async ({ page }) => {
  await setupDetail(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route(attemptsUrl, route => route.fulfill({ json: result([{ ...attempt, verificationStatus: "pending" }]) }));
  await page.goto(`/bounties/${bounty.id}`);
  await expect(scoreLink(page)).toHaveClass(/border-accent/);
  await expect(scoreLink(page)).toHaveCSS("animation-name", "none");
});
