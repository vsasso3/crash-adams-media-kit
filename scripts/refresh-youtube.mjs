import { readFile, writeFile, rename } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { validateSnapshot } from '../src/analytics-schema.js';

export const ID = 'UCAxCk_CU0lnz6vJyslY9-Tw';
const snapshotFile = new URL('../src/analytics-snapshot.json', import.meta.url);
const temporary = new URL('../src/analytics-snapshot.json.tmp', import.meta.url);
export async function refresh(prev, { key, fetchData = fetch, today = new Date().toISOString().slice(0,10) } = {}) {
  validateSnapshot(prev, today);
  if (!key) throw new Error('Crash Adams YouTube API key is not configured');
  const endpoint = new URL('https://www.googleapis.com/youtube/v3/channels');
  endpoint.search = new URLSearchParams({
    part: 'statistics', id: ID, key, fields: 'items(id,statistics(subscriberCount,hiddenSubscriberCount))'
  });
  let response, body;
  try {
    response = await fetchData(endpoint, { signal: AbortSignal.timeout(10000), redirect: 'error' });
    if (!response.ok) throw new Error();
    body = await response.json();
  } catch { throw new Error('YouTube did not return a usable response; keeping the saved snapshot'); }
  const row = body?.items?.length === 1 ? body.items[0] : null;
  const raw = row?.statistics?.subscriberCount;
  if (row?.id !== ID || row?.statistics?.hiddenSubscriberCount === true || typeof raw !== 'string' ||
      !/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw)) || Number(raw) <= 0) {
    throw new Error('No verified public subscriber count; keeping the saved snapshot');
  }
  const updated = structuredClone(prev);
  const existing = updated.platforms.youtube;
  if (existing && (existing.meta.followersUpdatedAt || existing.meta.updatedAt) > today) {
    throw new Error('Refusing to replace a newer snapshot');
  }
  if (existing && (existing.meta.from || existing.meta.to)) {
    existing.meta.followersUpdatedAt = today;
    existing.meta.approximate = true;
    existing.stats.followers = Number(raw);
  } else {
    updated.platforms.youtube = {
      meta: { source: 'Public YouTube Data API', updatedAt: today,
        sourceUrl: `https://www.youtube.com/channel/${ID}`, approximate: true },
      stats: { followers: Number(raw) },
    };
  }
  return validateSnapshot(updated, today);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const previous = JSON.parse(await readFile(snapshotFile, 'utf8'));
    const next = await refresh(previous, { key: process.env.YOUTUBE_DATA_API_KEY });
    if (JSON.stringify(previous) !== JSON.stringify(next)) {
      await writeFile(temporary, JSON.stringify(next, null, 2) + '\n', { mode: 0o600 });
      await rename(temporary, snapshotFile);
    }
    console.log('Validated the latest rounded YouTube subscriber count.');
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
