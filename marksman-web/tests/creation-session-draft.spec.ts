import { expect, test, type Page } from "@playwright/test";

const draftKey = "marksman.creation-draft.v1";
const ownerId = "12345678-1234-4234-8234-123456789abc";
const bountyId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

async function setup(page: Page, signOutOnExpiry = true) {
  const state = { signedIn: true, ownerId, reject: true, submissions: 0, payload: {} as Record<string, unknown> };
  await page.route('**/auth/access', route => route.fulfill({ status: 204 }));
  await page.route('**/auth/me', route => route.fulfill({ status: state.signedIn ? 200 : 401, json: state.signedIn ? {
    identity: { coverUrl: null, countryCode: null, countryName: null,
      id: state.ownerId, osuUserId: state.ownerId === ownerId ? 12345 : 67890, username: 'fixture' },
    stats: { bpBalance: 1000 }, createdAt: '2025-01-01T00:00:00.000Z',
  } : {} }));
  await page.route('**/users/me/hunts', route => route.fulfill({ json: [] }));
  await page.route('**/beatmaps/123456', route => route.fulfill({ json: {
    id: 123456, version: 'Expert', difficulty_rating: 5, mode: 'osu', status: 'ranked',
    bpm: 180, url: 'https://osu.ppy.sh/beatmaps/123456', max_combo: 1000,
    checksum: null, ar: 9, accuracy: 8, cs: 4, drain: 6,
    total_length: 120, hit_length: 110, playcount: 100, beatmapset: null,
  } }));
  await page.route('**/bounties', route => {
    state.submissions++;
    state.payload = route.request().postDataJSON();
    if (state.reject) {
      if (signOutOnExpiry) state.signedIn = false;
      return route.fulfill({ status: 401, json: { code: 'UNAUTHENTICATED', error: 'Expired' } });
    }
    return route.fulfill({ status: 201, json: { bounty: {
      id: bountyId, status: 'open', ...state.payload, creatorOsuUserId: 12345,
      completedByOsuUserId: null, completionScoreId: null,
      createdAt: '2026-12-10T00:00:00.000Z', completedAt: null, cancelledAt: null,
    } } });
  });
  await page.route(`**/bounties/${bountyId}`, route => {
    if (route.request().isNavigationRequest() || route.request().headers()['rsc']) return route.fallback();
    return route.fulfill({ status: 404, json: { code: 'BOUNTY_NOT_FOUND', error: 'Fixture destination' } });
  });
  await page.goto('/bounties/creation-tool');
  return state;
}

async function editDraft(page: Page) {
  await page.getByRole('textbox', { name: 'Search beatmaps', exact: true }).fill('https://osu.ppy.sh/beatmaps/123456');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('spinbutton').fill('25');
  await page.getByRole('button', { name: /^HD: not selected/ }).click();
  await page.getByRole('checkbox', { name: 'Require minimum grade', exact: true }).check();
  await page.getByRole('radio', { name: 'S', exact: true }).locator('..').click();
  await page.getByRole('checkbox', { name: 'Require minimum accuracy', exact: true }).check();
  await page.getByRole('group', { name: 'Minimum accuracy (optional)', exact: true }).getByRole('slider').fill('97');
  await page.getByRole('checkbox', { name: /Customize stable combo threshold/ }).check();
  await page.getByRole('group', { name: 'Customize stable combo threshold', exact: true }).getByRole('slider').fill('90');
  await page.getByRole('button', { name: 'Add tag (0/8)', exact: true }).click();
  await page.getByRole('group', { name: 'Predefined tags' }).getByRole('button', { name: 'Streams', exact: true }).click();
}

async function expectDraft(page: Page) {
  await expect(page.getByRole('spinbutton')).toHaveValue('25');
  await expect(page.getByRole('button', { name: /^HD: required/ })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'S', exact: true })).toBeChecked();
  await expect(page.getByRole('group', { name: 'Minimum accuracy (optional)', exact: true }).getByRole('slider')).toHaveValue('97');
  await expect(page.getByRole('group', { name: 'Customize stable combo threshold', exact: true }).getByRole('slider')).toHaveValue('90');
  await expect(page.getByRole('button', { name: 'Remove Streams', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create bounty · 28 BP', exact: true })).toBeEnabled();
}

for (const signOut of [false, true]) {
  test(`expired-session draft survives ${signOut ? 'same-account re-login navigation' : 'same-page account recheck'} and clears after success`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    const state = await setup(page, signOut);
    await editDraft(page);
    await page.getByRole('button', { name: 'Create bounty · 28 BP', exact: true }).click();
    if (signOut) {
      await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Log in with osu!' })).toBeVisible();
      await expect(page.getByRole('spinbutton')).toHaveCount(0);
      state.signedIn = true;
      // Simulate returning to this tab after the mocked OAuth login.
      await page.reload();
    }
    await expectDraft(page);
    await expect(page.getByRole('alert').filter({ hasText: 'Your session expired.' })).toBeVisible();
    state.reject = false;
    await page.getByRole('button', { name: 'Create bounty · 28 BP', exact: true }).click();
    await expect(page).toHaveURL(`/bounties/${bountyId}`);
    expect(state.submissions).toBe(2);
    expect(state.payload).toMatchObject({ rewardBp: 25, goal: {
      beatmapId: 123456, type: 'full_combo', minimumGrade: 'S', minimumAccuracy: 97,
      minimumComboRatio: 0.9, modRequirement: { required: ['HD'], forbidden: [], allowOtherMods: false },
    }, tags: [{ name: 'Streams' }] });
    expect(await page.evaluate(key => sessionStorage.getItem(key), draftKey)).toBeNull();
    await page.goto('/bounties/creation-tool');
    await expect(page.getByRole('spinbutton')).toHaveValue('100');
    await expect(page.getByRole('button', { name: 'Add tag (0/8)', exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('a different account discards the previous account draft and errors', async ({ page }) => {
  const state = await setup(page);
  await editDraft(page);
  await page.getByRole('button', { name: 'Create bounty · 28 BP', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Log in with osu!' })).toBeVisible();
  state.ownerId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  state.signedIn = true;
  await page.reload();
  await expect(page.getByRole('spinbutton')).toHaveValue('100');
  await expect(page.getByRole('button', { name: 'Add tag (0/8)', exact: true })).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: 'Your session expired.' })).toHaveCount(0);
  expect(await page.evaluate(key => sessionStorage.getItem(key), draftKey)).toBeNull();
  state.ownerId = ownerId;
  await page.reload();
  await expect(page.getByRole('spinbutton')).toHaveValue('100');
});

test('empty reward and incomplete mod choices survive reload; corrupt storage resets safely', async ({ page }) => {
  await setup(page);
  await page.getByRole('spinbutton').fill('');
  await page.getByRole('button', { name: /^DT: not selected/ }).click();
  await page.getByRole('button', { name: /^HT: not selected/ }).click();
  await page.reload();
  await expect(page.getByRole('spinbutton')).toHaveValue('');
  await expect(page.getByRole('button', { name: /^DT: required/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^HT: required/ })).toBeVisible();
  await page.evaluate(key => sessionStorage.setItem(key, '{broken'), draftKey);
  await page.reload();
  await expect(page.getByRole('spinbutton')).toHaveValue('100');
  await page.getByRole('spinbutton').fill('50');
  await expect(page.getByRole('spinbutton')).toHaveValue('50');
});
