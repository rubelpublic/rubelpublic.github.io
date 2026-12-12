# AI visibility implementation report

Date: 2026-12-12 · Branch: `feature/ai-search-agent-visibility`

## Rule followed

Additive only. No existing file was created over or edited: `index.html`, `llms.txt`, `llms-full.txt`, `robots.txt`, `sitemap.xml`, every existing page and both existing build scripts are byte-for-byte unchanged. `tools/validate_ai_layer.py` fails CI if this branch changes any of the five protected files.

## What was added

| Path | What | Source of truth? |
|---|---|---|
| `data/identity.json`, `projects.json`, `services.json`, `music.json`, `profiles.json`, `faq.json` | Central dataset, 24 projects, each with its sources | **Yes**, edit these |
| `data/articles.json`, `organizations.json`, `software.json`, `relationships.json`, `sources.json` | Derived lists | Generated |
| `tools/build_ai_layer.py` | Builds everything below from `data/` and `thoughts/_posts/`; `--check` mode for CI | — |
| `api/v1/*.json`, `api/v1/projects/<id>.json` | Static JSON API (10 collections + 24 projects + index) | Generated |
| `api/openapi.json`, `api/index.html` | OpenAPI 3.1 spec and docs page | Generated |
| `knowledge/*.md` | 10 Markdown files (identity, projects, software, services, businesses, education, music, research, faq, index) | Generated |
| `ai/index.html` | Hub page: identity, names, all projects, services, music, writing, FAQ, profiles, links to data. Person + ProfilePage + FAQPage + 24 project nodes in JSON-LD | Generated |
| `ai/projects/<id>/index.html` | 24 direct-answer pages, one per project, each with JSON-LD and breadcrumbs | Generated |
| `sitemap-ai.xml` | The 26 new URLs (separate file, because `sitemap.xml` is rebuilt by `build_thoughts.py`) | Generated |
| `tools/validate_ai_layer.py` | Schema, ids, links, https, privacy, secrets, JSON-LD, one h1, canonical, protected files | — |
| `integrations/mcp/` | Read-only stdio MCP server, 12 tools, 7 resources, official SDK 1.32 | — |
| `infrastructure/cloudflare/` | Optional content-negotiation worker. **Not deployed** | — |
| `monitoring/` | 44 queries, scorer, template, empty baseline | — |
| `.github/workflows/ai-layer.yml` | CI: freshness, validation, MCP tests, worker tests | — |

The new pages use the site's own tokens and fonts (`--ink`, `--paper`, `--marigold`, Bricolage Grotesque, Instrument Sans, JetBrains Mono). The homepage's look and behaviour are unchanged.

## Test results (actually run, 2026-12-12, Windows, Python 3.14, Node 24.15)

| Test | Result |
|---|---|
| `python tools/build_ai_layer.py` then `--check` | 78 files generated; second run reports all up to date |
| `python tools/validate_ai_layer.py` | OK: 47 JSON files, 24 projects, 84 public files |
| Validator negative tests (planted a fake email, an edit to `index.html`, an unknown related id, an http URL) | All 4 caught, exit 1. Planted changes reverted |
| `npm test` in `integrations/mcp` | 8 / 8 pass (tool logic + in-memory MCP client/server: tools list, calls, errors, resources) |
| MCP over real stdio (initialize + `answer_portfolio_question`) | Correct JSON-RPC responses |
| `node --test infrastructure/cloudflare/worker.test.mjs` (fetch stubbed) | 4 / 4 pass |
| `/ai/` and `/ai/projects/mimai/` in a local browser | Render correctly in the site's dark theme |
| Profile reachability | 8 / 10 HTTP 200; LinkedIn 999 and Behance 403 (bot blocking) |
| GitHub Actions workflow | **Not yet run**: it runs when the branch is pushed |
| AI answer monitoring | **Not run**: baseline status `not-run` |
| Google Rich Results / Schema validator on live URLs | **Not run**: pages are not live yet |

## Not done, needs the owner

1. **Push the branch and merge.** Merging publishes the new pages; the homepage stays the same.
2. **Submit `https://rubelpublic.github.io/sitemap-ai.xml` in Search Console.** It is not listed in `robots.txt` (left untouched). Alternatively allow one added line in `robots.txt`: `Sitemap: https://rubelpublic.github.io/sitemap-ai.xml`.
3. **Optional links to the new layer from existing files**, if you want them discovered faster: a footer link to `/ai/` on the homepage and a "Machine-readable data" section in `llms.txt` (would need editing `build_pages.py`'s `LLMS_BLOCK`, since `llms.txt` is generated).
4. Fixes listed in `entity-consistency-report.md` (CV Person name, stale README wording).
5. Back-links from project sites (`external-project-integration.md`).
6. First manual monitoring run (`monitoring/README.md`).
7. Cloudflare worker only if you move to a custom domain.

## Keeping it up to date

Edit `data/*.json` (or add a post as usual), then run `python tools/build_ai_layer.py` and commit. CI fails if you forget. After `build_thoughts.py` adds a post, also re-run `build_ai_layer.py` so `articles.json` picks it up.

No ranking, citation or traffic outcome is guaranteed by any of this; it makes accurate facts easy to find and hard to misread.
