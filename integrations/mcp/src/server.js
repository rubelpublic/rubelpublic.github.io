#!/usr/bin/env node
// Read-only MCP server for Rapar Rubel's public portfolio data. stdio transport.
import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { fileURLToPath } from 'node:url';
import { loadData } from './data.js';
import * as T from './tools.js';

const json = (value) => ({ content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] });
const notFound = (what) => ({ isError: true, content: [{ type: 'text', text: `${what} not found in the public portfolio data.` }] });
const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

export function createServer(data) {
  const server = new McpServer({ name: 'rapar-rubel-portfolio', version: '1.0.0' });
  const tool = (name, description, inputSchema, fn) =>
    server.registerTool(name, { description, inputSchema, annotations: RO }, async (args) => fn(args ?? {}));

  tool('get_identity', 'Who Rapar Rubel (Rubel Miah) is: names, role, location, languages, expertise, public contact.', {}, () => json(T.getIdentity(data)));
  tool('list_projects', 'List projects, brands and creative works, optionally filtered by group or status.',
    { group: z.enum(['ai-software', 'education', 'business', 'proyojon', 'social-impact', 'creative', 'music']).optional(), status: z.enum(['active', 'completed', 'in-development', 'concept', 'status-unknown']).optional() },
    (a) => json(T.listProjects(data, a)));
  tool('get_project', 'Full record for one project by id or name (e.g. "mimai", "BloodConnect").', { id: z.string().min(1) },
    ({ id }) => { const p = T.getProject(data, id); return p ? json(p) : notFound(`Project "${id}"`); });
  tool('search_projects', 'Keyword search over projects.', { query: z.string().min(1), limit: z.number().int().min(1).max(20).optional() },
    ({ query, limit }) => json(T.searchProjects(data, query, limit)));
  tool('list_services', 'Services Rapar Rubel offers.', {}, () => json(T.listServices(data)));
  tool('get_service', 'One service by id.', { id: z.string().min(1) },
    ({ id }) => { const s = T.getService(data, id); return s ? json(s) : notFound(`Service "${id}"`); });
  tool('list_software', 'Software and AI tools he built.', {}, () => json(T.listSoftware(data)));
  tool('list_music', 'Songs released as Rapar Rubel.', {}, () => json(T.listMusic(data)));
  tool('list_articles', 'Articles from his Thoughts blog.', { language: z.enum(['en', 'bn']).optional() }, (a) => json(T.listArticles(data, a)));
  tool('get_public_profiles', 'Verified public profiles (social, code, design, freelance).', {}, () => json(T.getPublicProfiles(data)));
  tool('get_entity_relationships', 'Relationships between Rapar Rubel and his projects; pass a project id to filter.', { id: z.string().optional() },
    ({ id }) => json(T.getEntityRelationships(data, id)));
  tool('answer_portfolio_question', 'Find the stored facts that answer a question about Rapar Rubel, with sources. Retrieval only; never invents facts.',
    { question: z.string().min(3) }, ({ question }) => json(T.answerPortfolioQuestion(data, question)));

  const res = (name, uri, description, get) =>
    server.registerResource(name, uri, { description, mimeType: 'application/json' }, async (u) => ({ contents: [{ uri: u.href, mimeType: 'application/json', text: JSON.stringify(get(), null, 2) }] }));
  res('identity', 'portfolio://identity', 'Identity record', () => data.identity);
  res('projects', 'portfolio://projects', 'All projects', () => data.projects);
  res('services', 'portfolio://services', 'All services', () => data.services);
  res('music', 'portfolio://music', 'Music catalogue', () => data.music);
  res('articles', 'portfolio://articles', 'Articles', () => data.articles);
  res('profiles', 'portfolio://profiles', 'Verified public profiles', () => data.profiles);
  server.registerResource('project', new ResourceTemplate('portfolio://projects/{id}', { list: () => ({ resources: data.projects.map((p) => ({ uri: `portfolio://projects/${p.id}`, name: p.name })) }) }),
    { description: 'One project', mimeType: 'application/json' },
    async (u, { id }) => ({ contents: [{ uri: u.href, mimeType: 'application/json', text: JSON.stringify(T.getProject(data, String(id)), null, 2) }] }));
  return server;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const data = await loadData();
  await createServer(data).connect(new StdioServerTransport());
}
