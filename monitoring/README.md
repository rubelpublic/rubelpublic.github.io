# AI answer monitoring

Checks whether AI assistants answer questions about Rapar Rubel correctly. **Nothing here has been run yet**: `baseline.json` has status `not-run`.

This is manual on purpose. Automating ChatGPT, Perplexity, Gemini or AI Overviews would mean scraping their interfaces, which their terms forbid. Ask the questions yourself and paste the answers.

## How to run

1. Open an engine (see `engines` in `queries.json`), signed out or in a private window, with web search on.
2. Ask each query in `queries.json` and paste the answer into `results/<date>-<engine>.json`:
   ```json
   {"engine": "Perplexity", "date": "2026-12-20", "answers": {"q01": "…", "q02": "…"}}
   ```
3. `python monitoring/score.py monitoring/results/2026-12-20-perplexity.json`
4. Copy the first full run's numbers into `baseline.json`, then repeat monthly and compare.

## What the score means

A query **passes** when the answer contains every `expect` phrase and none of the `forbid` phrases (known wrong claims, such as "Rubel AI is a company" or "Rapar Rubel owns CAP ON HEAD"). Unanswered queries count as **not run**, never as passed.

AI answers change daily and no change to this site guarantees a ranking or a citation. Use the trend, not a single run.
