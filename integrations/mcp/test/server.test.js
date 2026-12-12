import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { loadData } from '../src/data.js';
import { createServer } from '../src/server.js';
import * as T from '../src/tools.js';

const data = await loadData();

async function connect() {
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'test', version: '0' });
  await Promise.all([createServer(data).connect(a), client.connect(b)]);
  return client;
}
const call = async (c, name, args = {}) => {
  const r = await c.callTool({ name, arguments: args });
  return { ...r, value: r.isError ? null : JSON.parse(r.content[0].text) };
};

test('identity is Rapar Rubel with the public email only', () => {
  const id = T.getIdentity(data);
  assert.equal(id.name, 'Rapar Rubel');
  assert.equal(id.legalName, 'Rubel Miah');
  assert.equal(id.contact.email, 'rubel.public@gmail.com');
});

test('get_project finds by id, name and alternate name', () => {
  assert.equal(T.getProject(data, 'mimai').name, 'MimAI');
  assert.equal(T.getProject(data, 'BloodConnect').id, 'blood-connect');
  assert.equal(T.getProject(data, 'Proyojon 360').id, 'proyojon-shop');
  assert.equal(T.getProject(data, 'does-not-exist'), null);
});

test('search_projects ranks the obvious match first', () => {
  assert.equal(T.searchProjects(data, 'blood donor')[0].id, 'blood-connect');
  assert.equal(T.searchProjects(data, 'google drive files')[0].id, 'mimai');
});

test('answer_portfolio_question returns sourced facts or admits no answer', () => {
  const a = T.answerPortfolioQuestion(data, 'What is Paloan?');
  assert.equal(a.found, true);
  assert.match(a.answer, /personal AI agent/);
  assert.ok(a.sources.length > 0);
  const none = T.answerPortfolioQuestion(data, 'quantum chromodynamics lattice spacing');
  assert.equal(none.found, false);
});

test('MCP server exposes exactly the 12 read-only tools', async () => {
  const c = await connect();
  const { tools } = await c.listTools();
  const names = tools.map((t) => t.name).sort();
  assert.deepEqual(names, ['answer_portfolio_question', 'get_entity_relationships', 'get_identity', 'get_project', 'get_public_profiles', 'get_service',
    'list_articles', 'list_music', 'list_projects', 'list_services', 'list_software', 'search_projects']);
  for (const t of tools) assert.equal(t.annotations?.readOnlyHint, true, `${t.name} must be read-only`);
  await c.close();
});

test('MCP tool calls round-trip', async () => {
  const c = await connect();
  assert.equal((await call(c, 'get_identity')).value.name, 'Rapar Rubel');
  assert.ok((await call(c, 'list_projects', { group: 'education' })).value.every((p) => p.group === 'education'));
  assert.equal((await call(c, 'get_project', { id: 'nope' })).isError, true);
  assert.ok((await call(c, 'get_entity_relationships', { id: 'mimai' })).value.length >= 2);
  assert.equal((await call(c, 'list_articles', { language: 'bn' })).value.every((a) => a.language === 'bn'), true);
  await c.close();
});

test('MCP resources list and read', async () => {
  const c = await connect();
  const { resources } = await c.listResources();
  assert.ok(resources.some((r) => r.uri === 'portfolio://identity'));
  const r = await c.readResource({ uri: 'portfolio://projects/mimai' });
  assert.equal(JSON.parse(r.contents[0].text).name, 'MimAI');
  await c.close();
});

test('a question naming a project answers from that project', () => {
  const a = T.answerPortfolioQuestion(data, 'Who built BloodConnect?');
  assert.equal(a.matches[0].title, 'BloodConnect');
  assert.match(a.answer, /blood/i);
});
