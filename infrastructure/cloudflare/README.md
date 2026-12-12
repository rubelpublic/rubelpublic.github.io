# Optional Cloudflare edge worker — not deployed

`worker.js` adds HTTP content negotiation (Markdown or JSON for AI clients that ask for it) in front of the static site. It is **not deployed** and nothing in this repository depends on it.

## Why it is optional

- The site is served from `rubelpublic.github.io`. That domain's DNS belongs to GitHub, so a Cloudflare Worker **cannot** be placed in front of it.
- Using it requires a custom domain on Cloudflare, pointing GitHub Pages at that domain and changing DNS. Those are account and DNS changes that need the owner's explicit decision; the free Workers plan is enough, so no paid service is needed.
- Without it, AI clients still get the same facts from `/api/v1/*.json`, `/knowledge/*.md`, `/llms.txt` and the `/ai/` pages.

## If you decide to use it

1. Put a domain you own on Cloudflare (free plan).
2. Set it as the GitHub Pages custom domain.
3. `cp wrangler.toml.example wrangler.toml`, set the route, then `npx wrangler deploy`.
4. Test: `curl -H "Accept: text/markdown" https://your-domain/ai/` should return Markdown; a browser should still get the normal page.

The worker never changes what a browser sees: only requests that explicitly ask for `text/markdown` or JSON (without HTML) get the alternate format, and responses carry `Vary: Accept`.
