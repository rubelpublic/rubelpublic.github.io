# Entity consistency report

Date: 2026-12-12. Compares how the same facts are stated across the existing site. **None of the existing pages were edited**; these are recommendations for the owner to decide.

## Person

| Field | Where | Value | Note |
|---|---|---|---|
| JSON-LD `name` for `#person` | Homepage, `/bn/`, `/services/…`, `/thoughts/` | `Rubel Miah` | Majority convention. The new `/ai/` pages follow it |
| JSON-LD `name` for `#person` | `/cv/` | `Rapar Rubel` | **Differs.** Same `@id`, different `name`. Recommend making `/cv/` use `Rubel Miah` with `Rapar Rubel` as `alternateName` |
| `alternateName` | `/thoughts/` | `Rapar Rubel, Rubel Public` | Missing `Rubel AI`, which the other pages include |
| Job title | JSON-LD | `AI Expert & AI Workflow Builder` | |
| Job title | `llms.txt`, homepage FAQ | `Independent AI Expert & AI Workflow Builder` | Same meaning; fine |
| Description | `README.md` | "business builder and AI & product operator" | **Stale** wording from an earlier version. Recommend updating |
| `sameAs` | Homepage JSON-LD and `data/profiles.json` | 10 identical profiles | Consistent |
| Contact | All | `rubel.public@gmail.com`, `+880 1676-464807` | Consistent |

Automated reachability check (2026-12-12): 8 of 10 profiles returned HTTP 200. LinkedIn (999) and Behance (403) block automated requests; they are kept because the owner lists them, and the response codes are recorded in `data/profiles.json`.

## Projects and brands

| Item | Observation | Recommendation |
|---|---|---|
| Proyojon Abashon URL | `proyojonabashon.com` (homepage) vs `www.proyojonabashon.com` (`llms.txt`) | Both resolve; pick one |
| Proyojon Green Vista | Homepage card is titled Green Vista but `llms.txt` lists Proyojon Abashon | Dataset keeps both as separate, linked entities |
| Proyojon Shop / Proyojon 360 | Named together in services "Proof"; no separate description of 360 | Dataset treats 360 as an alternate name. Confirm, or describe 360 separately |
| CAP ON HEAD | Case study states his role (content, photography, presentation); `llms.txt` lists it under "Work" | Dataset says role, never ownership. Good as is |
| Cha Khaben?, The AB Wardrobe, Proyojon Prozukti, Proyojon Solutions | Named but no URL or current status anywhere | Status recorded as `status-unknown`. Add a link or a line of status if public |
| DeshiChef AI | The shipped card links to a Gemini app through an obfuscated link; no public page URL | Dataset links to `/#shipped`. A small `/work/deshichef/` page would give it a stable URL |
| MYOOK Business, Paloan Academy | In "Already shipped" but not in the homepage JSON-LD | Now have `@id`s on `/ai/` (`#project-myook-business`, `#project-paloan-academy`) |

## Stable IDs introduced

Every project now has `https://rubelpublic.github.io/#project-<id>` (e.g. `#project-mimai`, `#project-blood-connect`), used in `/ai/` JSON-LD, `/api/v1/*` (`@id` field) and `data/relationships.json`. The homepage's existing `#myook` and `#chakhaben` were left alone. If the homepage is ever edited, adding `sameAs` links between `#myook` and `#project-myook` would merge them.
