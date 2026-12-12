// node --test infrastructure/cloudflare/worker.test.mjs  (fetch is stubbed; nothing is deployed or contacted)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.js';

const seen = [];
globalThis.fetch = async (u) => { const url = typeof u === 'string' ? u : u.url; seen.push(url); return new Response('ok', { headers: { 'content-type': 'text/html' } }); };
const get = (path, accept) => worker.fetch(new Request('https://edge.example' + path, { headers: { accept } }));

test('browsers get the original page', async () => {
  const r = await get('/ai/', 'text/html,application/xhtml+xml,*/*');
  assert.equal(seen.at(-1), 'https://rubelpublic.github.io/ai/');
  assert.equal(r.headers.get('content-type'), 'text/html');
  assert.match(r.headers.get('vary'), /Accept/);
});
test('markdown clients get knowledge files', async () => {
  const r = await get('/ai/', 'text/markdown');
  assert.equal(seen.at(-1), 'https://rubelpublic.github.io/knowledge/index.md');
  assert.match(r.headers.get('content-type'), /text\/markdown/);
});
test('json clients get the project record', async () => {
  const r = await get('/ai/projects/mimai/', 'application/json');
  assert.equal(seen.at(-1), 'https://rubelpublic.github.io/api/v1/projects/mimai.json');
  assert.equal(r.headers.get('content-location'), '/api/v1/projects/mimai.json');
});
test('other paths pass through', async () => {
  await get('/thoughts/', 'text/markdown');
  assert.equal(seen.at(-1), 'https://rubelpublic.github.io/thoughts/');
});
