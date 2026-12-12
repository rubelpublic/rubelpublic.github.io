// OPTIONAL edge worker. NOT DEPLOYED. See README.md before using.
// Sits in front of the GitHub Pages site and adds content negotiation:
//   Accept: text/markdown        on /, /ai/ or /ai/projects/<id>/  -> the matching knowledge Markdown
//   Accept: application/json     on the same paths                 -> the matching /api/v1 JSON
// Every other request is passed through unchanged. Humans get exactly the same HTML as before.
const ORIGIN = 'https://rubelpublic.github.io';

function alternate(pathname, accept) {
  const wantsMd = accept.includes('text/markdown');
  const wantsJson = accept.includes('application/json') && !accept.includes('text/html');
  if (!wantsMd && !wantsJson) return null;
  const m = pathname.match(/^\/ai\/projects\/([a-z0-9-]+)\/?$/);
  if (m) return wantsJson ? `/api/v1/projects/${m[1]}.json` : '/knowledge/projects.md';
  if (pathname === '/' || pathname === '/ai/' || pathname === '/ai') return wantsJson ? '/api/v1/index.json' : '/knowledge/index.md';
  return null;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD') return fetch(new Request(ORIGIN + url.pathname + url.search, request));
    const alt = alternate(url.pathname, request.headers.get('accept') || '');
    const upstream = await fetch(ORIGIN + (alt || url.pathname) + url.search, { headers: { accept: request.headers.get('accept') || '*/*' } });
    const res = new Response(upstream.body, upstream);
    res.headers.append('Vary', 'Accept');
    if (alt) {
      res.headers.set('Content-Type', alt.endsWith('.md') ? 'text/markdown; charset=utf-8' : 'application/json; charset=utf-8');
      res.headers.set('Content-Location', alt);
      res.headers.set('Link', `<${ORIGIN}${url.pathname}>; rel="canonical"`);
    }
    return res;
  },
};
