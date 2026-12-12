"""Score manually recorded AI answers against monitoring/queries.json.

Record a run as monitoring/results/<date>-<engine>.json:
  {"engine": "Perplexity", "date": "2026-12-20", "answers": {"q01": "pasted answer text", ...}}

Then: python monitoring/score.py monitoring/results/2026-12-20-perplexity.json
A query passes when every `expect` phrase appears (case-insensitive) and no `forbid` phrase does.
Unanswered queries are reported as not-run, never as passed.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


def score(run, queries):
    rows = []
    for q in queries:
        ans = run['answers'].get(q['id'])
        if ans is None:
            rows.append((q['id'], 'not-run', q['query']))
            continue
        a = ans.lower()
        missing = [e for e in q['expect'] if e.lower() not in a]
        bad = [f for f in q['forbid'] if f.lower() in a]
        rows.append((q['id'], 'pass' if not missing and not bad else 'fail', q['query'] + (f'  missing={missing}' if missing else '') + (f'  wrong={bad}' if bad else '')))
    return rows


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    queries = json.load(open(os.path.join(HERE, 'queries.json'), encoding='utf-8'))['queries']
    run = json.load(open(sys.argv[1], encoding='utf-8'))
    rows = score(run, queries)
    for r in rows:
        print(f'{r[0]}  {r[1]:8}  {r[2]}')
    n = {s: sum(1 for r in rows if r[1] == s) for s in ('pass', 'fail', 'not-run')}
    print(f"\n{run.get('engine')} {run.get('date')}: {n['pass']} pass, {n['fail']} fail, {n['not-run']} not run, of {len(rows)}")


if __name__ == '__main__':
    main()
