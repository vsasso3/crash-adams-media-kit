import { isoDate } from './analytics-status.js';

export const PLATFORM_KEYS = ['youtube', 'tiktok', 'tik_tok_backup', 'facebook', 'instagram', 'instagram_cyr'];
export const STAT_KEYS = ['followers', 'views', 'totalImpressions', 'engagementRate', 'shares', 'likes', 'comments', 'averageStoryViews', 'viewers', 'threeSecondViews', 'oneMinuteViews', 'totalEngagement', 'reactions'];
const object = value => !!value && typeof value === 'object' && !Array.isArray(value);
const keysMatch = (value, keys) => object(value) && Object.keys(value).every(key => keys.includes(key));
const label = value => typeof value === 'string' && value.length > 0 && value.length < 161 && value.trim() === value;
const percent = value => Number.isFinite(value) && value >= 0 && value <= 100;
const count = value => Number.isSafeInteger(value) && value >= 0;
const secureUrl = value => {
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password && !parsed.search && !parsed.hash;
  } catch { return false; }
};

export function validateSnapshot(value, today = new Date().toISOString().slice(0,10)) {
  if (!keysMatch(value, ['version','platforms']) || value.version !== 1 ||
      !keysMatch(value.platforms, PLATFORM_KEYS) || !Object.keys(value.platforms).length) {
    throw new Error('Invalid or empty analytics snapshot');
  }
  for (const [key, platform] of Object.entries(value.platforms)) {
    const fail = () => { throw new Error(`Invalid analytics entry: ${key}`); };
    if (!keysMatch(platform, ['meta','stats','gender','ages','countries','interactions','reelsEngagement'])) fail();
    const { meta, stats, gender, ages, countries, interactions, reelsEngagement } = platform;
    if (!keysMatch(meta, ['source','sourceUrl','updatedAt','from','to','approximate','followersUpdatedAt','exactFollowers','windowDays','audience','audienceFrom','audienceTo']) ||
        !label(meta.source) || !isoDate(meta.updatedAt) || meta.updatedAt > today ||
        (meta.sourceUrl !== undefined && !secureUrl(meta.sourceUrl)) ||
        (meta.approximate !== undefined && typeof meta.approximate !== 'boolean') ||
        (meta.followersUpdatedAt !== undefined && (!isoDate(meta.followersUpdatedAt) || meta.followersUpdatedAt > today)) ||
        ((meta.from !== undefined || meta.to !== undefined) &&
         (!isoDate(meta.from) || !isoDate(meta.to) || meta.from > meta.to || meta.to > meta.updatedAt))) fail();
    if ((meta.windowDays !== undefined && ![28,60,90].includes(meta.windowDays)) ||
        (meta.exactFollowers !== undefined && typeof meta.exactFollowers !== 'boolean') ||
        (meta.audience !== undefined && !label(meta.audience)) ||
        ((meta.audienceFrom !== undefined || meta.audienceTo !== undefined) &&
          (!isoDate(meta.audienceFrom) || !isoDate(meta.audienceTo) || meta.audienceFrom > meta.audienceTo || meta.audienceTo > meta.updatedAt))) fail();
    for (const [section, keys] of [[interactions, ['likes','commentsAdded','shares']], [reelsEngagement, ['likes','comments','reposts','shares']]]) {
      if (section !== undefined && (!keysMatch(section,['windowDays','stats']) ||
          ![28,60,90].includes(section.windowDays) || !keysMatch(section.stats,keys) ||
          !Object.values(section.stats).every(count))) fail();
    }
    if (!keysMatch(stats, STAT_KEYS) ||
        !Object.entries(stats).every(([name, val]) => name === 'engagementRate' ? percent(val) : count(val)) ||
        (meta.followersUpdatedAt && !count(stats.followers))) fail();
    if (gender !== undefined && (!keysMatch(gender,['male','female','other','userSpecified']) || !percent(gender.male) ||
        !percent(gender.female) || !Object.values(gender).every(percent) || Math.abs(Object.values(gender).reduce((a,b)=>a+b,0) - 100) > 2)) fail();
    for (const [rows, field] of [[ages, 'range'], [countries, 'name']]) {
      if (rows !== undefined && (!Array.isArray(rows) || rows.length > 250 ||
          rows.some(row => !keysMatch(row,[field,'value']) || !label(row[field]) || !percent(row.value)) ||
          new Set(rows.map(row => row[field])).size !== rows.length)) fail();
    }
    if (!Object.keys(stats).length && !gender && !ages?.length && !countries?.length) fail();
    const hasCoveredMetrics = Object.keys(stats).some(name => name !== 'followers') || gender || ages?.length || countries?.length;
    if (hasCoveredMetrics && (!meta.from || !meta.to) && !meta.windowDays) fail();
  }
  return value;
}

export function completeFollowerTotal(platforms, order = PLATFORM_KEYS) {
  const stats = order.map(key => platforms[key]);
  const dates = stats.map(p => p?.meta?.followersUpdatedAt ?? p?.meta?.updatedAt);
  return stats.every(p => count(p?.stats?.followers)) && dates.every(date => isoDate(date))
    ? stats.reduce((acc, p) => acc + p.stats.followers, 0) : null;
}
