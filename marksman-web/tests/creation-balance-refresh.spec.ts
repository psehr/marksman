import { expect, test } from "@playwright/test";

for (const refreshFails of [false, true]) {
  test(`insufficient funds preserves draft when balance refresh ${refreshFails ? 'fails' : 'succeeds'}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    let accountReads = 0;
    await page.route('**/auth/access', route => route.fulfill({ status: 204 }));
    await page.route('**/auth/me', route => {
      accountReads++;
      if (accountReads > 1 && refreshFails) return route.abort();
      return route.fulfill({ json: {
        identity: { coverUrl: null, countryCode: null, countryName: null,
          id: '12345678-1234-4234-8234-123456789abc', osuUserId: 12345, username: 'fixture' },
        stats: { bpBalance: accountReads > 1 ? 0 : 1000 }, createdAt: '2025-01-01T00:00:00.000Z',
      } });
    });
    await page.route('**/users/me/hunts', route => route.fulfill({ json: [] }));
    await page.route('**/beatmaps/123456', route => route.fulfill({ json: {
      id: 123456, version: 'Expert', difficulty_rating: 5, mode: 'osu', status: 'ranked',
      bpm: 180, url: 'https://osu.ppy.sh/beatmaps/123456', max_combo: 1000,
      checksum: null, ar: 9, accuracy: 8, cs: 4, drain: 6,
      total_length: 120, hit_length: 110, playcount: 100, beatmapset: null,
    } }));
    await page.route('**/bounties', route => route.fulfill({ status: 409, json: { code: 'INSUFFICIENT_BP', error: 'Rejected' } }));
    await page.goto('/bounties/creation-tool');
    const search = page.getByRole('textbox', { name: 'Search beatmaps', exact: true });
    await search.fill('https://osu.ppy.sh/beatmaps/123456');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await page.getByRole('spinbutton').fill('25');
    await page.getByRole('button', { name: /^HD: not selected/ }).click();
    await page.getByRole('button', { name: 'Add tag (0/8)', exact: true }).click();
    await page.getByRole('group', { name: 'Predefined tags' }).getByRole('button', { name: 'Streams', exact: true }).click();
    await page.getByRole('button', { name: 'Create bounty · 28 BP', exact: true }).click();
    await expect.poll(() => accountReads).toBe(2);
    const create = page.getByRole('button', { name: 'Create bounty · 28 BP', exact: true });
    if (refreshFails) await expect(create).toBeEnabled();
    else await expect(create).toBeDisabled();
    await expect(page.getByRole('spinbutton')).toHaveValue('25');
    await expect(page.getByRole('button', { name: /^HD: required/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Remove Streams', exact: true })).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: 'no longer have enough BP' })).toBeVisible();
    expect(errors).toEqual([]);
    if (refreshFails) {
      await expect(page.getByRole('alert').filter({ hasText: "Couldn't refresh the balance." })).toBeVisible();
      await expect(page.getByRole('alert').filter({ hasText: 'Your balance has been refreshed.' })).toHaveCount(0);
      await page.route('**/bounties', route => route.fulfill({ status: 400, json: { code: 'FIXTURE_RETRY', error: 'Retry reached the API' } }));
      await create.click();
      await expect(page.getByRole('alert').filter({ hasText: 'Retry reached the API' })).toBeVisible();
      await expect(page.getByRole('spinbutton')).toHaveValue('25');
      expect(errors).toEqual([]);
    }
  });
}
