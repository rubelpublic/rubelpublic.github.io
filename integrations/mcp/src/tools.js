// Pure query functions over the dataset. No side effects, no network, no writes.

const norm = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
const words = (s) => norm(s).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2);
const STOP = new Set(['the', 'and', 'for', 'who', 'what', 'does', 'his', 'are', 'has', 'with', 'how', 'can', 'which', 'about', 'there', 'that', 'this', 'from', 'did', 'rapar', 'rubel', 'miah']);

function score(query, text) {
  const q = words(query).filter((w) => !STOP.has(w));
  if (!q.length) return 0;
  const t = norm(text);
  return q.reduce((n, w) => n + (t.includes(w) ? 1 : 0), 0) / q.length;
}

const projectText = (p) => [p.name, ...(p.alternateNames || []), p.category, p.short, p.description, ...(p.features || []), ...(p.technologies || []), p.relationship].join(' ');

const summary = (p) => ({ id: p.id, name: p.name, group: p.group, category: p.category, short: p.short, status: p.status, relationship: p.relationship, url: p.url, page: p.page });

export function getIdentity(d) {
  return d.identity;
}

export function listProjects(d, { group, status } = {}) {
  return d.projects.filter((p) => (!group || p.group === group) && (!status || p.status === status)).map(summary);
}

export function getProject(d, id) {
  const key = norm(id);
  return d.projects.find((p) => p.id === key || norm(p.name) === key || (p.alternateNames || []).some((a) => norm(a) === key)) || null;
}

export function searchProjects(d, query, limit = 5) {
  return d.projects
    .map((p) => ({ p, s: score(query, projectText(p)) + (norm(p.name).includes(norm(query)) ? 1 : 0) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => ({ ...summary(x.p), score: Number(x.s.toFixed(2)) }));
}

export const listServices = (d) => d.services;
export const getService = (d, id) => d.services.find((s) => s.id === norm(id)) || null;
export const listSoftware = (d) => d.software.map(summary);
export const listMusic = (d) => d.music;
export const listArticles = (d, { language } = {}) => d.articles.filter((a) => !language || a.language === language);
export const getPublicProfiles = (d) => d.profiles;

export function getEntityRelationships(d, id) {
  if (!id) return d.relationships;
  const p = getProject(d, id);
  if (!p) return [];
  const iri = p['@id'];
  return d.relationships.filter((r) => r.subject === iri || r.object === iri);
}

// Retrieval only: returns the stored facts that best match the question, with sources.
// It never writes new claims; if nothing matches it says so.
export function answerPortfolioQuestion(d, question) {
  const faqs = d.faq.map((f) => ({ type: 'faq', s: score(question, f.q) * 2 + score(question, f.a), text: f.a, title: f.q, sources: f.links }));
  const projs = d.projects.map((p) => ({ type: 'project', s: score(question, projectText(p)) + (norm(question).includes(norm(p.name)) ? 3 : 0), text: p.description, title: p.name, sources: [p.page, ...p.sources] }));
  const hits = [...faqs, ...projs].filter((h) => h.s >= 0.5).sort((a, b) => b.s - a.s).slice(0, 3);
  if (!hits.length) {
    return { found: false, answer: 'The public portfolio data has no answer to that question.', sources: ['https://rubelpublic.github.io/ai/'] };
  }
  return { found: true, answer: hits[0].text, matches: hits.map(({ type, title, text, sources }) => ({ type, title, text, sources })), sources: hits[0].sources };
}
