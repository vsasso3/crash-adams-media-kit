import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { validateSnapshot, completeFollowerTotal } from '../src/analytics-schema.js';
import { refresh, ID } from '../scripts/refresh-youtube.mjs';
const bundled = JSON.parse(await readFile(new URL('../src/analytics-snapshot.json', import.meta.url), 'utf8'));
const seed = {version:1,platforms:{youtube:{meta:{source:'Public YouTube',updatedAt:'2026-12-12',approximate:true},stats:{followers:13900000}}}};
const clone = () => structuredClone(seed);
const today = '2026-12-13';
test('seed is valid; incomplete coverage never manufactures a total', () => {
  assert.doesNotThrow(() => validateSnapshot(bundled));
  assert.equal(validateSnapshot(seed, today).platforms.youtube.stats.followers, 13900000);
  assert.equal(completeFollowerTotal(seed.platforms), null);
});
test('valid update preserves other accounts and publishes only rounded public YouTube count', async () => {
  const orig = clone();
  orig.platforms.instagram = {...structuredClone(orig.platforms.youtube)};
  const next = await refresh(orig, {key:'test-only',today,fetchData: async url => {
    assert.equal(url.origin,'https://www.googleapis.com');
    assert.equal(url.searchParams.get('id'),ID);
    return {ok:true,json:async()=>({items:[{id:ID,statistics:{subscriberCount:'14000000',viewCount:'100000000'}}]})};
  }});
  assert.deepEqual(next.platforms.instagram,orig.platforms.instagram);
  assert.equal(next.platforms.youtube.stats.views,undefined);
  assert.equal(next.platforms.youtube.meta.updatedAt,today);
});
test('provider failure, unexpected channel and hidden data retain existing snapshot', async () => {
  const orig=clone();
  const failures=[async()=>({ok:false}),async()=>({ok:true,json:async()=>({items:[{id:'fake',statistics:{subscriberCount:'1'}}]})}),async()=>({ok:true,json:async()=>({items:[{id:ID,statistics:{subscriberCount:'1',hiddenSubscriberCount:true}}]})})];
  for(const fetchData of failures) await assert.rejects(refresh(orig,{key:'test-only',today,fetchData}));
  assert.deepEqual(orig,seed);
});
test('reject malformed data, future dates, unsourced periods, and sensitive URL params', () => {
  for (const mutation of [
    s=>{s.platforms.youtube.stats.views=123;},
    s=>{s.platforms.youtube.stats.followers=-1;},
    s=>{s.platforms.youtube.meta.updatedAt='2027-01-01';},
    s=>{s.platforms.youtube.meta.sourceUrl+='?access_token=x';},
    s=>{s.platforms.unlisted={};},
    s=>{s.platforms.youtube.email='not public';},
  ]) {
    const next=clone(); mutation(next); assert.throws(()=>validateSnapshot(next,today));
  }
});
test('period metrics keep their prior source/period during subscriber-only update', async () => {
  const orig=clone(); Object.assign(orig.platforms.youtube.meta,{from:'2026-10-01',to:'2026-11-30'});
  orig.platforms.youtube.stats.views=123;
  const next=await refresh(orig,{key:'test-only',today,fetchData:async()=>({ok:true,json:async()=>({items:[{id:ID,statistics:{subscriberCount:'14000000'}}]})})});
  assert.equal(next.platforms.youtube.meta.to,'2026-11-30');
  assert.equal(next.platforms.youtube.stats.views,123);
  assert.equal(next.platforms.youtube.meta.followersUpdatedAt,today);
});
