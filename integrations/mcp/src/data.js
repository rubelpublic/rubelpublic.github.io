// Loads the portfolio dataset. Two sources, same files:
//   local (default): ../../api/v1/*.json in this repository
//   remote: set PORTFOLIO_BASE_URL=https://rubelpublic.github.io to read the published copy
// Read-only. No credentials are needed or accepted.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_API = path.resolve(HERE, '..', '..', '..', 'api', 'v1');
const KINDS = ['identity', 'projects', 'services', 'software', 'organizations', 'music', 'articles', 'profiles', 'faq', 'relationships'];

async function readKind(kind, baseUrl) {
  if (baseUrl) {
    const url = `${baseUrl.replace(/\/$/, '')}/api/v1/${kind}.json`;
    const res = await fetch(url, { headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`GET ${url} -> ${res.status}`);
    return (await res.json()).data;
  }
  const text = await readFile(path.join(LOCAL_API, `${kind}.json`), 'utf8');
  return JSON.parse(text).data;
}

let cache = null;

export async function loadData({ baseUrl = process.env.PORTFOLIO_BASE_URL, fresh = false } = {}) {
  if (cache && !fresh) return cache;
  const entries = await Promise.all(KINDS.map(async (k) => [k, await readKind(k, baseUrl)]));
  cache = Object.fromEntries(entries);
  return cache;
}
