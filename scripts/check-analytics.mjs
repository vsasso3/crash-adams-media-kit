import { readFile } from 'node:fs/promises';
import { validateSnapshot } from '../src/analytics-schema.js';
validateSnapshot(JSON.parse(await readFile(new URL('../src/analytics-snapshot.json', import.meta.url), 'utf8')));
