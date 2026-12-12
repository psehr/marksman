import { expect, test, type Page, type Route } from "@playwright/test";
import { build } from "esbuild";
import { resolve } from "node:path";
import type { ExtendedBounty, User } from "@marksman/contracts";

const user: User = {
  identity: { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", osuUserId: 123,
    username: "winner", coverUrl: null, countryCode: null, countryName: null },
  stats: { bpBalance: 100 }, createdAt: "2026-01-01T00:00:00.000Z",
};
const bounty: ExtendedBounty = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", status: "open", rewardBp: 100,
  tags: [], creatorOsuUserId: 456, createdAt: "2026-01-01T00:00:00.000Z",
  completedAt: null, cancelledAt: null, completedByOsuUserId: null, completionScoreId: null,
  goal: { type: "pass", beatmapId: 42, beatmapChecksum: null,
    modRequirement: { required: [], forbidden: [], allowOtherMods: true } },
  beatmap: null, owner: null, winner: null,
  engagement: { hunterCount: 0, bookmarkCount: 0, isBookmarkedByCurrentUser: false },
};
let script: string;
test.beforeAll(async () => {
  const result = await build({
    entryPoints: [resolve(__dirname, "fixtures/bounty-balance-harness.tsx")],
    bundle: true, write: false, platform: "browser", jsx: "automatic",
    tsconfig: resolve(__dirname, "../tsconfig.json"),
    define: { "process.env.NODE_ENV": '"development"', "process.env.NEXT_PUBLIC_API_URL": '"http://fixture.test"' },
  });
  script = result.outputFiles[0]!.text;
});
async function setup(page: Page, options: { winner?: number; fail?: boolean; hold?: boolean } = {}) {
  const state = { reads: 0, accounts: 0, account: user, closed: false, pending: undefined as Route | undefined };
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await page.route("http://fixture.test/**", async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/") return route.fulfill({ contentType: "text/html", body: '<div id="root"></div><script src="/harness.js"></script>' });
    if (path === "/harness.js") return route.fulfill({ contentType: "application/javascript", body: script });
    if (path === "/auth/access") return route.fulfill({ status: 204 });
    if (path === "/auth/me") {
      state.accounts++;
      if (state.accounts === 2 && options.hold) { state.pending = route; return; }
      if (state.accounts === 2 && options.fail) return route.abort();
      return route.fulfill({ json: { ...state.account, stats: { bpBalance: state.accounts === 1 ? 100 : 200 } } });
    }
    expect(path).toBe(`/bounties/${bounty.id}`);
    state.reads++;
    return route.fulfill({ json: { ...bounty, ...(state.closed ? {
      status: "completed", completedByOsuUserId: options.winner ?? user.identity.osuUserId,
      completedAt: "2026-01-02T00:00:00.000Z", completionScoreId: 123,
    } : {}) } });
  });
  await page.goto("http://fixture.test/");
  await expect(page.getByTestId("status")).toHaveText("open");
  return state;
}
async function complete(page: Page, state: { closed: boolean }) {
  state.closed = true;
  await page.clock.runFor(5000);
  await expect(page.getByTestId("status")).toHaveText("completed");
}
async function settle(page: Page) {
  // Allow released fetch responses and React effects to finish before checking counts.
  await page.waitForTimeout(150);
}

test("completion refreshes the winner's authoritative balance once across repeated responses", async ({ page }) => {
  const state = await setup(page);
  await complete(page, state);
  await expect(page.getByTestId("account")).toContainText('"bpBalance":200');
  expect(state.accounts).toBe(2);
  for (let i = 0; i < 2; i++) {
    await page.getByRole("button", { name: "Reload details" }).click();
    await expect.poll(() => state.reads).toBe(3 + i);
    await settle(page);
    expect(state.accounts).toBe(2);
  }
  await page.clock.runFor(20000);
  expect(state.reads).toBe(4);
});

test("another winner does not refresh this account", async ({ page }) => {
  const state = await setup(page, { winner: 999 });
  await complete(page, state);
  await settle(page);
  expect(state.accounts).toBe(1);
});

test("failed balance refresh preserves completed details without a retry loop", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  const state = await setup(page, { fail: true });
  await complete(page, state);
  await expect.poll(() => state.accounts).toBe(2);
  await page.getByRole("button", { name: "Reload details" }).click();
  await expect.poll(() => state.reads).toBe(3);
  await settle(page);
  expect(state.accounts).toBe(2);
  await expect(page.getByTestId("account")).toContainText('"bpBalance":100');
  await expect(page.getByTestId("status")).toHaveText("completed");
  expect(errors).toEqual([]);
});

test("late balance response cannot overwrite a newer account", async ({ page }) => {
  const state = await setup(page, { hold: true });
  await complete(page, state);
  await expect.poll(() => !!state.pending).toBe(true);
  state.account = { ...user, identity: { ...user.identity,
    id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", osuUserId: 999, username: "other" } };
  await page.getByRole("button", { name: "Refresh session" }).click();
  await expect(page.getByTestId("account")).toContainText('"username":"other"');
  await state.pending!.fulfill({ json: { ...user, stats: { bpBalance: 9999 } } });
  await settle(page);
  await expect(page.getByTestId("account")).toContainText('"username":"other"');
  await expect(page.getByTestId("account")).not.toContainText("9999");
  expect(state.accounts).toBe(3);
});

test("unmounting details during refresh keeps the provider usable and stops polling", async ({ page }) => {
  const state = await setup(page, { hold: true });
  await complete(page, state);
  await expect.poll(() => !!state.pending).toBe(true);
  await page.getByRole("button", { name: "Hide details" }).click();
  await state.pending!.fulfill({ json: { ...user, stats: { bpBalance: 200 } } });
  await expect(page.getByTestId("account")).toContainText('"bpBalance":200');
  await expect(page.getByTestId("status")).toHaveCount(0);
  await page.clock.runFor(20000);
  expect(state.reads).toBe(2);
  expect(state.accounts).toBe(2);
});
