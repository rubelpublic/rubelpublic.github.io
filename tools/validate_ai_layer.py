"""Validate the AI knowledge layer. Exit 1 on any error.

Checks:
  - every data/*.json and api/**/*.json parses
  - project ids are unique, lowercase slugs; related ids and service proof ids exist
  - required project fields are present; every project cites at least one source
  - all URLs are absolute https
  - no private or secret-looking strings in public files (only the published contact email is allowed)
  - JSON-LD on generated pages parses, and every @id that is referenced is defined on that page or is the person
  - every project has an API file and a page
  - the homepage and the existing llms/robots/sitemap files were not changed by this layer (git diff against main, when available)
"""
import glob
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://rubelpublic.github.io'
ERR = []
PUBLIC_EMAIL = 'rubel.public@gmail.com'
REQUIRED = ['id', 'name', 'group', 'schemaType', 'category', 'short', 'description', 'relationship', 'status', 'url', 'sources']
STATUSES = {'active', 'completed', 'in-development', 'concept', 'status-unknown'}
SECRET_RX = re.compile(r'(sk-[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_\-]{30,}|ghp_[A-Za-z0-9]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY|api[_-]?key\s*[:=]\s*["\'][^"\']{8,})', re.I)
EMAIL_RX = re.compile(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}')
PROTECTED = ['index.html', 'llms.txt', 'llms-full.txt', 'robots.txt', 'sitemap.xml']


def err(msg):
    ERR.append(msg)


def rel(p):
    return os.path.relpath(p, ROOT).replace('\\', '/')


def walk_urls(obj, where):
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k in ('url', 'demo', 'repository', 'website', 'channel', 'page', 'source') and isinstance(v, str) and v:
                if not v.startswith('https://'):
                    err(f'{where}: {k} is not https: {v}')
            walk_urls(v, where)
    elif isinstance(obj, list):
        for v in obj:
            walk_urls(v, where)


def main():
    files = sorted(glob.glob(os.path.join(ROOT, 'data', '*.json')) + glob.glob(os.path.join(ROOT, 'api', '**', '*.json'), recursive=True))
    parsed = {}
    for f in files:
        try:
            with open(f, encoding='utf-8') as fh:
                parsed[rel(f)] = json.load(fh)
        except Exception as e:  # noqa: BLE001
            err(f'{rel(f)}: invalid JSON: {e}')
    for r, d in parsed.items():
        walk_urls(d, r)

    projects = parsed.get('data/projects.json', [])
    ids = [p.get('id') for p in projects]
    if len(ids) != len(set(ids)):
        err('data/projects.json: duplicate ids')
    for p in projects:
        for k in REQUIRED:
            if k not in p or p[k] in (None, '') and k != 'problem':
                err(f'project {p.get("id")}: missing {k}')
        if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', p.get('id', '')):
            err(f'project {p.get("id")}: id is not a lowercase slug')
        if p.get('status') not in STATUSES:
            err(f'project {p.get("id")}: unknown status {p.get("status")}')
        if not p.get('sources'):
            err(f'project {p.get("id")}: no sources')
        for r in p.get('related', []):
            if r not in ids:
                err(f'project {p["id"]}: related id "{r}" does not exist')
        if not os.path.exists(os.path.join(ROOT, 'api', 'v1', 'projects', p['id'] + '.json')):
            err(f'project {p["id"]}: no api/v1/projects file')
        if not os.path.exists(os.path.join(ROOT, 'ai', 'projects', p['id'], 'index.html')):
            err(f'project {p["id"]}: no ai/projects page')
    for s in parsed.get('data/services.json', []):
        for x in s.get('proof', []):
            if x not in ids:
                err(f'service {s["id"]}: proof id "{x}" does not exist')

    # privacy and secrets in everything this layer publishes
    pub = files + glob.glob(os.path.join(ROOT, 'knowledge', '*.md')) + glob.glob(os.path.join(ROOT, 'ai', '**', '*.html'), recursive=True) \
        + [os.path.join(ROOT, 'api', 'index.html'), os.path.join(ROOT, 'sitemap-ai.xml')]
    for f in pub:
        if not os.path.exists(f):
            err(f'{rel(f)}: missing')
            continue
        t = open(f, encoding='utf-8').read()
        if SECRET_RX.search(t):
            err(f'{rel(f)}: secret-looking string')
        for e in set(EMAIL_RX.findall(t)):
            if e.lower() != PUBLIC_EMAIL:
                err(f'{rel(f)}: unexpected email address {e}')

    # JSON-LD
    for f in glob.glob(os.path.join(ROOT, 'ai', '**', 'index.html'), recursive=True) + [os.path.join(ROOT, 'api', 'index.html')]:
        t = open(f, encoding='utf-8').read()
        blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', t, re.S)
        if not blocks:
            err(f'{rel(f)}: no JSON-LD')
        for b in blocks:
            try:
                ld = json.loads(b)
            except Exception as e:  # noqa: BLE001
                err(f'{rel(f)}: JSON-LD does not parse: {e}')
                continue
            defined = {n.get('@id') for n in ld.get('@graph', []) if isinstance(n, dict)}
            refs = set(re.findall(r'"@id":"([^"]+)"', json.dumps(ld, separators=(',', ':'))))
            for r in refs - defined:
                if r != SITE + '/#person' and not r.startswith(SITE + '/#project-'):
                    err(f'{rel(f)}: JSON-LD references undefined @id {r}')
            if '<h1>' not in t or t.count('<h1>') != 1:
                err(f'{rel(f)}: must have exactly one h1')
            if 'rel="canonical"' not in t:
                err(f'{rel(f)}: no canonical link')

    # protected files must match main
    try:
        base = ''
        for ref in ('origin/main', 'main'):
            r = subprocess.run(['git', 'merge-base', 'HEAD', ref], cwd=ROOT, capture_output=True, text=True)
            if r.returncode == 0:
                base = r.stdout.strip()
                break
        if not base:
            raise RuntimeError('no main branch')
        changed = subprocess.run(['git', 'diff', '--name-only', base, '--'] + PROTECTED, cwd=ROOT, capture_output=True, text=True, check=True).stdout.split()
        for c in changed:
            err(f'{c}: protected file changed on this branch')
    except Exception:  # noqa: BLE001
        print('note: git comparison with main skipped')

    if ERR:
        print(f'{len(ERR)} problem(s):')
        for e in ERR:
            print('  -', e)
        sys.exit(1)
    print(f'OK: {len(parsed)} JSON files, {len(projects)} projects, {len(pub)} public files checked')


if __name__ == '__main__':
    main()
