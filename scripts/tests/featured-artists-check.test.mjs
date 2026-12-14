import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkArtist, queryFor } from '../check-featured-artists.mjs';
const set = id => ({ id, beatmaps: [{ mode: 'osu', status: 'ranked' }] });
test('phrase quotes survive outer parser and aliases deduplicate sets', async () => {
  assert.equal(queryFor('-45'), 'artist=""-45""');
  const result = await checkArtist({ name: '3R2 / DJ Mashiro' }, async q => ({ beatmapsets: q.includes('3R2') ? [set(1), set(2)] : [set(2), set(3)] }));
  assert.equal(result.count, 3); assert.equal(result.status, 'excluded');
});
test('stops at five distinct eligible sets', async () => {
  let calls = 0;
  const result = await checkArtist({ name: 'A' }, async () => { calls++; return { beatmapsets: [1,2,3,4,5,6].map(set), cursor_string: 'more' }; });
  assert.equal(calls, 1); assert.equal(result.count, 5); assert.equal(result.status, 'qualifies');
});
test('paginates, ignores loved/other modes and rejects repeated cursors', async () => {
  const result = await checkArtist({ name: 'A' }, async (_, cursor) => cursor ? { beatmapsets: [set(2)] } : { beatmapsets: [set(1), {id: 3, beatmaps:[{mode:'osu',status:'loved'}]}, {id:4,beatmaps:[{mode:'mania',status:'ranked'}]}], cursor_string:'next' });
  assert.equal(result.count, 2);
  await assert.rejects(checkArtist({ name:'A' }, async () => ({beatmapsets:[],cursor_string:'same'})), /Repeated cursor/);
});
test('failures and malformed metadata cannot become zero counts', async () => {
  await assert.rejects(checkArtist({name:'A'}, async () => {throw Error('offline');}));
  await assert.rejects(checkArtist({name:'A'}, async () => ({beatmapsets:[{id:1}]})), /metadata/);
});
test('FA mode uses numeric identity without artist aliases', async () => {
  const queries = [];
  const result = await checkArtist({id:297,name:'-45 / Alias',queryMode:'featured_artist'}, async q => {queries.push(q);return {beatmapsets:[1,2,3,4,5].map(set)};});
  assert.deepEqual(queries,['featured_artist=297']);
  assert.equal(result.status,'qualifies');
  await assert.rejects(checkArtist({id:0,name:'A',queryMode:'featured_artist'},async()=>({beatmapsets:[]})),/Invalid FA ID/);
});
