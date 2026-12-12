const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export function isoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return null;
  const parsed = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === value ? value : null;
}

export function metadataFromRow(row) {
  const updatedAt = isoDate(row.updatedAt);
  const from = isoDate(row.periodStart);
  const to = isoDate(row.periodEnd);
  return { updatedAt, from: from && to && from <= to ? from : null, to: from && to && from <= to ? to : null };
}

const prettyd = value => new Intl.DateTimeFormat('en-US', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
}).format(new Date(value + 'T00:00:00Z'));

export function analyticsStatus(status, meta = {}, today = new Date()) {
  if (status === 'loading') return { state: 'loading', source: 'Loading published analytics…', period: null };
  if (status === 'unavailable') return { state: 'unavailable', source: 'The analytics feed is temporarily unavailable.', period: null };
  const period = meta.from && meta.to ? `${prettyd(meta.from)} – ${prettyd(meta.to)}` : null;
  const last = meta.to || meta.updatedAt;
  const age = last ? (+today - +new Date(last + 'T00:00:00Z')) / DAY_MS : null;
  const aged = age !== null && age > 10;
  const source = !last ? null
    : aged ? `Older snapshot · through ${prettyd(last)}`
    : `Published analytics · as of ${prettyd(last)}`;
  return { state: aged ? 'stale' : last ? 'dated' : 'undated', source, period };
}

export function metricNumber(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
