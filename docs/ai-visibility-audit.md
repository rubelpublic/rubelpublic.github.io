# AI visibility audit — rubelpublic.github.io

Date: 2026-12-12 · Branch: `feature/ai-search-agent-visibility` · Scope: the GitHub Pages site in this repository.

## What already existed (kept as is)

| Area | State before this work | Verdict |
|---|---|---|
| Hosting | Static GitHub Pages, `.nojekyll`, no server code | Fine. No server-side routing, so APIs must be static files |
| `robots.txt` | Allows `*` and 14 named AI crawlers (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, PerplexityBot, Google-Extended, Applebot-Extended, Bingbot, DuckAssistBot, meta-externalagent, Amazonbot, cohere-ai, MistralAI-User); lists the sitemap | Already good. Not changed |
| `sitemap.xml` | 29 URLs, rebuilt by `tools/build_thoughts.py` | Good. Not changed (the build script would overwrite edits anyway) |
| `llms.txt` / `llms-full.txt` | Profile, services, work, contacts, key pages, every post; rebuilt by the build scripts | Good and detailed. Not changed |
| Homepage JSON-LD | `@graph` with Person `#person`, WebSite, ProfilePage, FAQPage, ProfessionalService, Organizations `#myook` `#chakhaben`, MusicPlaylist, SoftwareApplication | Strong. Not changed |
| Other pages | Case studies, services, course, studio, CV, Bangla page, 15 posts, all with JSON-LD and canonical links | Good |
| Search Console | Site verified (`google18703b80cf7ba2a5.html`) | Good |

## Gaps found

1. **No machine-readable dataset.** Facts lived only inside HTML and `llms.txt`, so every page and script restated them by hand.
2. **No stable per-project entity IDs.** Only Myook and Cha Khaben had `@id`s; MimAI, BloodConnect, Paloan Academy and others had none, so search engines could not tie mentions together.
3. **No page per project** for most projects (only Proyojon Shop, CAP ON HEAD and BloodConnect had case studies).
4. **No structured API** for agents, and no MCP server.
5. **No CI.** Nothing checked that generated files, JSON-LD or privacy rules stayed correct.
6. **No way to measure** how AI assistants describe him.
7. **Naming drift** across pages (see `entity-consistency-report.md`).

## Constraint from the owner

"Don't hamper my main site", and "if something already exists, don't create or edit it". So everything below is **additive**: new folders and new files only. `index.html`, `llms.txt`, `llms-full.txt`, `robots.txt`, `sitemap.xml` and the existing build scripts are untouched, and CI fails if this branch changes them.

## What was added

See `ai-visibility-implementation-report.md`.
