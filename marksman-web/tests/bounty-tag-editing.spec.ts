import type { ExtendedBounty, User } from "@marksman/contracts";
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
  tags: [], creatorOsuUserId: 67890,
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

test('tag edits autosave, lock while pending, preserve failed removals and survive leaving edit mode', async ({ page }) => {
  const state = await setupDetail(page, true);
  state.bounty.tags = [{ name: 'Hybrid', description: null }];
  let requests = 0;
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(`**/bounties/${bounty.id}/tags`, async route => {
    requests++;
    expect(route.request().method()).toBe('PATCH');
    const { tags } = route.request().postDataJSON();
    if (requests === 1) {
      await gate;
      state.bounty.tags = tags;
      return route.fulfill({ status: 204 });
    }
    if (requests === 2) return route.fulfill({ status: 403, json: { code: 'USER_NOT_OWNER', error: 'Edit rejected' } });
    state.bounty.tags = tags;
    return route.fulfill({ status: 204 });
  });
  await page.goto(`/bounties/${bounty.id}`);
  const panel = page.getByRole('region', { name: 'User tags' });
  const checkbox = panel.getByRole('checkbox', { name: 'Edit tags' });
  await checkbox.check();
  await panel.getByRole('button', { name: 'Add tag (1/8)', exact: true }).click();
  await page.getByRole('group', { name: 'Predefined tags' }).getByRole('button', { name: 'TAG4', exact: true }).click();
  try {
    await expect(checkbox).toBeDisabled();
    await expect(panel.getByRole('button', { name: 'Remove Hybrid' })).toBeDisabled();
    expect(requests).toBe(1);
  } finally { release(); }
  await expect(panel.getByRole('button', { name: 'Remove TAG4' })).toBeEnabled();
  await expect(panel.getByRole('button', { name: 'Add tag (2/8)', exact: true })).toBeEnabled();
  await panel.getByRole('button', { name: 'Remove Hybrid' }).click();
  await expect(panel.getByRole('alert')).toHaveText('Edit rejected');
  await expect(panel.getByRole('button', { name: 'Remove Hybrid' })).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Add tag (2/8)', exact: true })).toBeEnabled();
  await panel.getByRole('button', { name: 'Remove Hybrid' }).click();
  await expect(panel.getByRole('button', { name: 'Remove Hybrid' })).toHaveCount(0);
  await expect(checkbox).toBeEnabled();
  await expect(panel.getByRole('button', { name: 'Add tag (1/8)', exact: true })).toBeEnabled();
  await checkbox.uncheck();
  await expect(panel.getByText('TAG4', { exact: true })).toBeVisible();
  await expect(panel.getByText('Hybrid', { exact: true })).toHaveCount(0);
  expect(requests).toBe(3);
});

test('exact tag search matches appear first and Enter selects the exact match', async ({ page }) => {
  const state = await setupDetail(page, true);
  await page.route(`**/bounties/${bounty.id}/tags`, async route => {
    state.bounty.tags = route.request().postDataJSON().tags;
    await route.fulfill({ status: 204 });
  });
  await page.goto(`/bounties/${bounty.id}`);
  const panel = page.getByRole('region', { name: 'User tags' });
  await panel.getByRole('checkbox', { name: 'Edit tags' }).check();
  await panel.getByRole('button', { name: 'Add tag (0/8)', exact: true }).click();
  const picker = page.getByRole('group', { name: 'Predefined tags' });
  const search = picker.getByRole('searchbox', { name: 'Search tags' });
  await search.fill('  sTrEaMs  ');
  await expect(picker.getByRole('button')).toHaveText([
    'Streams', 'Cutstreams', 'Deathstreams', 'Spaced Streams', '+ Add tag: Streams',
  ]);
  await search.press('Enter');
  await expect(panel.getByRole('button', { name: 'Remove Streams', exact: true })).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Add tag (1/8)', exact: true })).toBeEnabled();
  expect(state.bounty.tags.map(tag => tag.name)).toEqual(['Streams']);
});

test('detail tag limit unlocks after removal and reaches zero after clearing', async ({ page }) => {
  const state = await setupDetail(page, true);
  const names = ['Wide Aim', 'Cross-screen', 'Linear Aim', 'Fast Bursts', 'Accel/Decel', 'Iconic', 'Streams', 'Custom'];
  state.bounty.tags = names.map(name => ({ name, description: null }));
  await page.route(`**/bounties/${bounty.id}/tags`, async route => {
    state.bounty.tags = route.request().postDataJSON().tags;
    await route.fulfill({ status: 204 });
  });
  await page.goto(`/bounties/${bounty.id}`);
  const panel = page.getByRole('region', { name: 'User tags' });
  await panel.getByRole('checkbox', { name: 'Edit tags' }).check();
  await expect(panel.getByRole('button', { name: 'Add tag (8/8)', exact: true })).toBeDisabled();
  for (const [index, name] of names.entries()) {
    await panel.getByRole('button', { name: `Remove ${name}`, exact: true }).click();
    await expect(panel.getByRole('button', { name: `Add tag (${7 - index}/8)`, exact: true })).toBeEnabled();
  }
  expect(state.bounty.tags).toEqual([]);
});
