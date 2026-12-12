# External project integration

How the separate project sites can point back to this portfolio so AI systems connect them to the same person. **Nothing here was changed on those sites**: they are other repositories and accounts, and changes there need the owner.

## Recommended snippet for each project site

Add one line of JSON-LD in the `<head>` of the project's own site, using the stable IDs from this portfolio:

```html
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"WebApplication","@id":"https://rubelpublic.github.io/#project-mimai",
 "name":"MimAI","url":"https://mimai.onrender.com/",
 "creator":{"@type":"Person","@id":"https://rubelpublic.github.io/#person","name":"Rubel Miah","alternateName":"Rapar Rubel","url":"https://rubelpublic.github.io/"}}
</script>
```

And a visible footer link: `Built by <a href="https://rubelpublic.github.io/ai/projects/mimai/">Rapar Rubel</a>`.

| Site | Project id | Repo / account | Suggested type | Status |
|---|---|---|---|---|
| mimai.onrender.com | `mimai` | MimAI repo (Render) | `WebApplication`, `creator` | not done |
| blood-connect-d3289.web.app | `blood-connect` | Firebase project | `WebApplication`, `creator` | not done |
| myook.web.app | `myook-business` | myook-business repo (Firebase) | `WebApplication`, `creator` | not done |
| paloan-academy.netlify.app | `paloan-academy` | Netlify site | `EducationalOrganization`, `founder` | not done |
| proyojon.shop | `proyojon-shop` | store platform | `Organization`, `founder` | not done |
| proyojonabashon.com | `proyojon-abashon` | site CMS | footer credit only (role is website/content) | not done |
| proyojonvromon.com | `proyojon-vromon` | site CMS | footer credit only | not done |
| caponhead.com | `cap-on-head` | client site | footer credit only, if the brand agrees | not done |

Use `creator`/`founder` only where the portfolio states that role. For client brands, a credit link is enough; do not claim ownership.

## Social profiles

Each profile in `data/profiles.json` should link back to `https://rubelpublic.github.io/` in its bio or website field. That reciprocal link is what makes `sameAs` trustworthy. Status: not checked inside each account (needs the owner's login).
