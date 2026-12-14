/** Read-only catalogue qualification.
 * node --env-file=marksman-api/.env scripts/check-featured-artists.mjs INPUT.json OUTPUT.json
 * Input: [{id,name,trackCount,searchNames?:string[],queryMode?:'featured_artist'}]. Output is resumable.
 * Slash-separated catalogue names are searched separately as aliases; query names
 * are recorded for review. Override searchNames when a catalogue label needs curation.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export function searchNames(artist) {
  const names = artist.searchNames ?? artist.name.split(' / ');
  if (!Array.isArray(names) || !names.length || names.some(n => typeof n !== 'string' || !n.trim())) throw Error('Invalid search names');
  return [...new Set(names.map(n => n.trim()))];
}
export function queryFor(name) { return `artist=""${name.replaceAll('"', '\\"')}""`; }
export function eligibleIds(sets) {
  if (!Array.isArray(sets)) throw Error('Missing beatmapsets');
  return sets.filter(s => {
    if (!Number.isInteger(s.id) || !Array.isArray(s.beatmaps)) throw Error('Invalid beatmapset metadata');
    return s.beatmaps.some(b => b.mode === 'osu' && ['ranked', 'approved'].includes(b.status) && b.convert !== true);
  }).map(s => s.id);
}
export async function checkArtist(artist, search) {
  const names = searchNames(artist), ids = new Set();
  if (artist.queryMode === 'featured_artist' && (!Number.isInteger(artist.id) || artist.id <= 0)) throw Error('Invalid FA ID');
  const queries = artist.queryMode === 'featured_artist' ? [`featured_artist=${artist.id}`] : names.map(queryFor);
  for (const query of queries) {
    let cursor; const cursors = new Set();
    do {
      const page = await search(query, cursor);
      for (const id of eligibleIds(page.beatmapsets)) ids.add(id);
      if (ids.size >= 5) return { ...artist, searchNames: names, status: 'qualifies', count: 5, countIsLowerBound: true };
      if (page.cursor_string != null && typeof page.cursor_string !== 'string') throw Error('Invalid cursor');
      cursor = page.cursor_string || undefined;
      if (cursor && cursors.has(cursor)) throw Error('Repeated cursor');
      if (cursor) cursors.add(cursor);
    } while (cursor);
  }
  return { ...artist, searchNames: names, status: 'excluded', count: ids.size, countIsLowerBound: false };
}
async function main() {
  const [input, output] = process.argv.slice(2);
  if (!input || !output || input === output) throw Error('Provide distinct INPUT.json OUTPUT.json');
  const artists = JSON.parse(await readFile(input, 'utf8'));
  if (!Array.isArray(artists) || new Set(artists.map(a => a.id)).size !== artists.length) throw Error('Invalid input IDs');
  const clientId = process.env.OSU_CLIENT_ID, secret = process.env.OSU_CLIENT_SECRET;
  if (!clientId || !secret) throw Error('OSU_CLIENT_ID and OSU_CLIENT_SECRET are required');
  const tokenResponse = await fetch('https://osu.ppy.sh/oauth/token', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: clientId, client_secret: secret, grant_type: 'client_credentials', scope: 'public' }),
    signal: AbortSignal.timeout(30000),
  });
  if (!tokenResponse.ok) throw Error(`Token request failed: HTTP ${tokenResponse.status}`);
  const { access_token: token } = await tokenResponse.json();
  if (typeof token !== 'string' || !token) throw Error('Invalid token response');
  let saved = [];
  try { saved = JSON.parse(await readFile(output, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const results = [];
  async function search(q, cursor) {
    await new Promise(resolve => setTimeout(resolve, 300));
    const url = new URL('https://osu.ppy.sh/api/v2/beatmapsets/search');
    url.search = new URLSearchParams({ q, m: '0', s: 'ranked', nsfw: 'true', c: '' });
    if (cursor) url.searchParams.set('cursor_string', cursor);
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'x-api-version': '20220705' }, signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw Error(`Search failed: HTTP ${response.status}`);
    return response.json();
  }
  for (const artist of artists) {
    const prior = saved.find(a => a.id === artist.id && a.name === artist.name && a.queryMode === artist.queryMode && a.status !== 'error' && JSON.stringify(a.searchNames) === JSON.stringify(searchNames(artist)));
    let result = prior;
    if (!result) {
      try { result = await checkArtist(artist, search); }
      catch { result = { ...artist, searchNames: searchNames(artist), status: 'error', count: null }; }
    }
    results.push(result);
    await writeFile(output, JSON.stringify(results, null, 2) + '\n');
    if (results.length % 25 === 0) console.error(`${results.length}/${artists.length} checked`);
  }
  console.error(JSON.stringify(results.reduce((counts, a) => ({ ...counts, [a.status]: (counts[a.status] ?? 0) + 1 }), {})));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(() => { console.error('Check failed; verify input, credentials and network. No credentials logged.'); process.exitCode = 1; });
