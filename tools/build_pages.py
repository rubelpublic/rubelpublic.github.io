"""Build the hand-written landing pages: the AI workflow automation service page,
the Bangla homepage (/bn/) and the case studies under /work/.

Usage:  python tools/build_pages.py      (no extra packages needed)

The page text lives in this file. The Person details (name, alternate names,
profile links) are read from the JSON-LD in index.html, so the new pages always
match the homepage. After editing a page here, bump its date in STATIC_PAGES,
run this script, then run tools/build_thoughts.py (it writes the sitemap and
llms-full.txt, which include these pages).
"""
import html, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://rubelpublic.github.io'
PERSON_ID = SITE + '/#person'

# (path, last modified, sitemap priority). build_thoughts.py reads this list for the sitemap.
STATIC_PAGES = [
    ('/services/ai-workflow-automation-bangladesh/', '2026-11-29', '0.9'),
    ('/courses/ai-power-user/', '2026-12-21', '0.8'),
    ('/lab/hand-particles/', '2026-11-28', '0.6'),
    ('/studio/', '2026-11-30', '0.7'),
    ('/work/blood-connect/', '2026-11-30', '0.8'),
    ('/work/korkosh/', '2026-12-22', '0.8'),
    ('/bn/', '2026-12-22', '0.9'),
    ('/work/proyojon-shop/', '2026-11-29', '0.7'),
    ('/work/cap-on-head/', '2026-11-29', '0.7'),
    ('/world/', '2026-12-10', '0.7'),
    ('/most-ai-uses-person-in-bangladesh/', '2026-12-22', '0.9'),
]
DATES = {p: d for p, d, _ in STATIC_PAGES}
E = html.escape


def home_person():
    """The Person node from index.html, trimmed to what every page needs."""
    s = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
        for node in json.loads(block).get('@graph', []):
            if node.get('@id') == PERSON_ID:
                keep = ('@type', '@id', 'name', 'alternateName', 'url', 'image', 'jobTitle', 'sameAs')
                return {k: node[k] for k in keep if k in node}
    raise SystemExit('index.html has no Person node with @id ' + PERSON_ID)


PERSON = home_person()
SOCIAL = [(label, url) for label, url in [
    ('Facebook', 'https://www.facebook.com/rapar.rubel'), ('Instagram', 'https://www.instagram.com/rapar.rubel/'),
    ('X', 'https://x.com/raparrubel1'), ('GitHub', 'https://github.com/rubelpublic')] if url in PERSON.get('sameAs', [])]


def crumbs_ld(items):
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': u} for i, (n, u) in enumerate(items)]}


def faq_ld(url, faqs):
    return {'@type': 'FAQPage', '@id': url + '#faq', 'mainEntity': [
        {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faqs]}


def faq_html(faqs, title='Quick answers'):
    qa = ''.join(f'<details class="qa"><summary>{E(q)}</summary><p>{E(a)}</p></details>' for q, a in faqs)
    return f'<section class="faq" aria-labelledby="faq-h"><h2 id="faq-h">{title}</h2>{qa}</section>'


THEME_BTN = ('<button type="button" class="theme-btn" id="theme-btn" aria-label="Toggle dark or light mode"><svg viewBox="0 0 24 24" fill="none" '
             'stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 '
             '1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>')


def page(path, *, lang='en', title, desc, og_type='website', graph, crumbs, body, nav, footer, extra_head='', alternates=None):
    url = SITE + path
    alt = ''.join(f'<link rel="alternate" hreflang="{h}" href="{u}">\n' for h, u in (alternates or []))
    ld = json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False, indent=1)
    trail = ' › '.join(f'<a href="{u.replace(SITE, "") or "/"}">{E(n)}</a>' for n, u in crumbs[:-1])
    trail += f' › <span aria-current="page">{E(crumbs[-1][0])}</span>'
    bn = lang == 'bn'
    out = f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<meta name="author" content="Rapar Rubel (Rubel Miah)">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="{url}">
{alt}<link rel="alternate" type="application/rss+xml" title="Thoughts by Rapar Rubel" href="{SITE}/thoughts/feed.xml">
<meta name="theme-color" content="#0D1B1E" media="(prefers-color-scheme: dark)">
<meta name="theme-color" content="#F6F1E7" media="(prefers-color-scheme: light)">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="Rapar Rubel">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/assets/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="{'bn_BD' if bn else 'en_US'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@raparrubel1">
<meta name="twitter:creator" content="@raparrubel1">
<meta name="twitter:title" content="{E(title)}">
<meta name="twitter:description" content="{E(desc)}">
<meta name="twitter:image" content="{SITE}/assets/og-image.jpg">
<link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon-48.png">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/bricolage-grotesque-400-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/fonts/fonts.css">
<link rel="stylesheet" href="/thoughts/thoughts.css">
<style>.t-nav a{{white-space:nowrap}}@media (max-width:420px){{.t-nav{{gap:12px}}}}</style>
{extra_head}<script>try{{var t=localStorage.getItem('theme');document.documentElement.dataset.theme=(t==='light'||t==='dark')?t:'dark';}}catch(e){{}}</script>
<script type="application/ld+json">
{ld}
</script>
</head>
<body>
<a class="skip" href="#main">{'মূল লেখায় যান' if bn else 'Skip to content'}</a>
<header class="t-hud">
  <a class="home" href="{'/bn/' if bn else '/'}" aria-label="Rapar Rubel — {'হোম' if bn else 'portfolio home'}"><img src="/assets/mark.png" alt="" width="97" height="74"><span class="mono">Rapar Rubel</span></a>
  <nav class="t-nav mono" aria-label="Main">
    {nav}
    {THEME_BTN}
  </nav>
</header>
<main id="main">
<p class="crumbs">{trail}</p>
{body}
</main>
<footer>
  {footer}
</footer>
<script>
(function(){{
  var r=document.documentElement,b=document.getElementById('theme-btn');
  var light=function(){{return r.dataset.theme?r.dataset.theme==='light':matchMedia('(prefers-color-scheme: light)').matches;}};
  b.addEventListener('click',function(){{var n=light()?'dark':'light';r.dataset.theme=n;try{{localStorage.setItem('theme',n)}}catch(e){{}}}});
}})();
</script>
</body>
</html>
'''
    d = os.path.join(ROOT, path.strip('/'))
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.html'), 'w', encoding='utf-8', newline='\n').write(out)
    print('  ' + path)


EN_NAV = ('<a href="/services/ai-workflow-automation-bangladesh/" class="hide-sm">Services</a><a href="/thoughts/">Thoughts</a>'
          '<a href="/bn/" lang="bn" hreflang="bn">বাংলা</a><a href="/#contact" class="cta">Contact</a>')
EN_FOOT = '''<p>© 2026 Rubel Miah · Rapar Rubel · Rubel Public — AI expert &amp; AI workflow builder, Dhaka, Bangladesh</p>
  <p><a href="/">Portfolio</a> · <a href="/services/ai-workflow-automation-bangladesh/">AI workflow automation</a> · <a href="/courses/ai-power-user/">AI course in Bangla</a> · <a href="/studio/">AI Creative Studio</a> · <a href="/work/blood-connect/">BloodConnect</a> · <a href="/work/korkosh/">Korkosh voice cleaner</a> · <a href="/most-ai-uses-person-in-bangladesh/">Most AI uses person in Bangladesh</a> · <a href="/work/proyojon-shop/">Proyojon Shop case study</a> · <a href="/work/cap-on-head/">CAP ON HEAD case study</a> · <a href="/thoughts/">Thoughts</a> · <a href="/bn/" lang="bn">বাংলা</a> · <a href="/#contact">Contact</a></p>'''
AUTHOR = ('<aside class="author" aria-labelledby="author-h"><img src="/assets/portrait-600.webp" alt="Rapar Rubel (Rubel Miah)" width="72" height="72" loading="lazy">'
          '<div><h2 id="author-h">Rapar Rubel <span class="mono" style="color:var(--muted)">· Rubel Miah</span></h2><p>Independent AI expert and AI workflow builder in Dhaka, '
          'Bangladesh. I build AI agents, automation and AI-powered content that work in Bangla, Banglish and English — and test them inside my own ventures.</p>'
          '<div class="links"><a href="/" rel="me">Portfolio</a> ' + ' '.join(f'<a href="{u}" rel="me noopener" target=_blank>{n}</a>' for n, u in SOCIAL) + '</div></div></aside>')


def services():
    p = '/services/ai-workflow-automation-bangladesh/'
    url = SITE + p
    faqs = [
        ('What is AI workflow automation?', 'AI workflow automation means designing a system where AI handles a repeatable business task from start to finish, such as reading incoming messages, sorting them, drafting replies and updating records, while a person checks the decisions that matter.'),
        ('Can the AI understand and reply in Banglish?', 'Yes. Every agent Rapar Rubel builds is designed and tested with real customer messages in Bangla, Banglish and English, including spelling variations, and replies in the language the customer used.'),
        ('What is a good first workflow to automate?', 'Pick a task that is repetitive, happens many times a week and has a clear right answer. Answering your 20 most common customer questions, or sorting incoming enquiries by type and urgency, are typical first workflows.'),
        ('What should a business not automate?', "Anything where a wrong answer is expensive and nobody is watching: pricing promises, legal advice, refunds, or anything involving a customer's money or documents. AI can prepare that work, but a person should make the final call."),
        ('Are you an AI chatbot agency?', 'Rapar Rubel works as an independent AI expert rather than an agency: one person who scopes, builds and stays involved, with no account managers in between. He offers the same AI services an AI chatbot agency in Bangladesh would, including Facebook Page, WhatsApp and website chatbots, AI agents and workflow automation, for founders, SMEs and teams.'),
        ('Who builds AI workflows for businesses in Bangladesh?', 'Rapar Rubel (Rubel Miah), also known as Rubel AI, is an independent AI expert and AI workflow builder in Dhaka who designs AI agents and workflow automation for founders, SMEs and teams, in Bangla, Banglish and English.'),
        ('How much does an AI chatbot or automation cost in Bangladesh?', 'It depends on channels, connections and language. Bangladeshi AI agencies listed on Clutch and DesignRush in November 2026 start at about $1,000 per project; a small first version on one channel can cost less. Rapar Rubel scopes each project after seeing your real customer messages.'),
        ('Can you build a chatbot for my Facebook Page?', 'Yes. A Facebook Page AI chatbot can answer Bangla, Banglish and English inbox messages, collect order details and hand unusual conversations to your team with a summary. The same approach works for WhatsApp and website chat.'),
        ('How do I start a project with Rapar Rubel?', 'Send a short brief through the form on rubelpublic.github.io, email rubel.public@gmail.com, or call or WhatsApp +880 1676-464807. Describe one task that repeats every day and he will reply with how he would approach it.'),
    ]
    trail = [('Rapar Rubel', SITE + '/'), ('Services', url), ('AI workflow automation', url)]
    graph = [PERSON,
             {'@type': 'Service', '@id': url + '#service', 'name': 'AI workflow automation for Bangladeshi businesses',
              'serviceType': 'AI workflow automation, AI chatbot and AI agent development', 'url': url,
              'description': 'AI agents and workflow automation that read customer messages in Bangla, Banglish and English, sort enquiries, draft replies and content, and hand important decisions to a person.',
              'provider': {'@id': PERSON_ID}, 'brand': {'@id': SITE + '/#service'}, 'areaServed': {'@type': 'Country', 'name': 'Bangladesh'},
              'availableLanguage': ['bn', 'en'], 'audience': {'@type': 'BusinessAudience', 'audienceType': 'Founders, SMEs and teams'}},
             {'@type': 'WebPage', '@id': url + '#page', 'url': url, 'name': 'AI Automation & AI Chatbots in Bangladesh | Rapar Rubel',
              'inLanguage': 'en', 'isPartOf': {'@id': SITE + '/#website'}, 'about': {'@id': url + '#service'}, 'dateModified': DATES[p]},
             crumbs_ld(trail), faq_ld(url, faqs)]
    body = f'''<article class="post">
  <h1>AI Automation &amp; AI Chatbots for Bangladeshi Businesses</h1>
  <p class="lede">I build AI agents and automations that read customer messages in Bangla, Banglish and English, answer common questions, sort enquiries and draft content — with a person checking every decision that matters.</p>
  <section class="tldr" aria-labelledby="tldr-h"><h2 id="tldr-h">Short answer</h2><ul>
    <li>I'm Rapar Rubel (Rubel Miah), an independent AI expert and AI workflow builder in Dhaka.</li>
    <li>I automate one repeatable task at a time: customer questions, enquiry intake, content drafts, finding files.</li>
    <li>Every system is built around the exact words your customers type — Bangla, Banglish or English.</li>
    <li>Most projects start with one list: your 20 most-asked customer questions.</li></ul></section>
  <h2 id="what-can-ai-automate">What can AI automate in your business?</h2>
  <p>A business is full of small jobs that repeat every day. These are the ones I usually start with:</p>
  <ul>
    <li><strong>Customer questions.</strong> An agent that answers price, size, delivery and availability questions in the customer's own language — "dam koto?", "Dhaka te delivery kobe?" — and passes anything unusual to your team.</li>
    <li><strong>Enquiry intake.</strong> The system gathers the customer's problem, context and documents, classifies the request by type and urgency, and lists what's missing before a person picks it up.</li>
    <li><strong>Content drafts.</strong> AI drafts several caption or post options in the right language and brand voice; a person picks and polishes the best one.</li>
    <li><strong>Finding information.</strong> Ask for a file or a record the way you'd ask a colleague, in any of the three languages.</li>
  </ul>
  <h2 id="ai-services">AI services for Bangladeshi businesses</h2>
  <p>AI chatbots, AI agents, workflow automation and AI training — built around one business problem at a time. For small businesses, start with <a href="/thoughts/ai-for-small-business-bangladesh/">AI for Small Business in Bangladesh</a>; for marketing teams, <a href="/thoughts/ai-for-digital-marketing-bangladesh/">AI for Digital Marketing</a>; to try it yourself, <a href="/thoughts/how-to-build-your-own-ai-chatbot/">How to Build Your Own AI Chatbot</a>.</p>
  <h2 id="ai-chatbots">AI chatbots for Facebook Page, WhatsApp and website</h2>
  <p>Most Bangladeshi customers message a business before they buy — usually on its Facebook Page. I build AI chatbots that answer those messages in <strong>Bangla, Banglish and English</strong>: price, size, stock, delivery and payment questions, order details collected into your sheet, and a clean hand-off to your team for anything unusual.</p>
  <ul>
    <li><a href="/thoughts/facebook-page-ai-chatbot-bangladesh/">How a Facebook Page AI chatbot works</a> (and the <a href="/thoughts/facebook-page-chatbot-bangla/" lang="bn">বাংলা গাইড</a>)</li>
    <li><a href="/thoughts/ai-chatbot-cost-in-bangladesh/">How much an AI chatbot costs in Bangladesh</a></li>
    <li><a href="/thoughts/ai-agency-vs-freelancer-bangladesh/">AI agency, freelancer or independent builder: how to choose</a></li>
  </ul>
  <h2 id="real-examples">What does this look like in real work?</h2>
  <ul>
    <li><strong>Proyojon Solutions</strong> — for this legal and business advisory concept I designed an AI-assisted intake: <em>problem → context → documents</em>, then <em>matter type → urgency → required files</em>, before a professional is assigned.</li>
    <li><strong><a href="https://mimai.onrender.com">MimAI</a></strong> — an AI file assistant I designed and built with Claude Code. It finds files in the user's own Google Drive from questions in Bangla, Banglish or English. <a href="/thoughts/building-mimai-with-claude-code/">How I built it</a>.</li>
    <li><strong>Paloan</strong> — my own AI agent for audience research, content drafts, planning and workflows. A guide version <a href="/#paloan">answers questions on my portfolio</a>.</li>
  </ul>
  <h2 id="how-a-project-runs">How does a project run?</h2>
  <ol>
    <li><strong>Map one workflow on paper</strong> — trigger, understand, decide, act, check.</li>
    <li><strong>Build a small working version</strong> and test it with real messages from your business, not invented ones.</li>
    <li><strong>Run it alongside your team</strong> before it handles anything on its own.</li>
    <li><strong>Pick the next workflow</strong> once the first one is reliable.</li>
  </ol>
  <p>I explain the five parts of a workflow in <a href="/thoughts/what-an-ai-workflow-builder-does/">What Does an AI Workflow Builder Actually Do?</a></p>
  <h2 id="what-not-to-automate">What I won't automate</h2>
  <p>Anything where a wrong answer is expensive and nobody is watching: pricing promises, legal advice, refunds, a customer's money or documents. AI can <strong>prepare</strong> that work; a person makes the final call.</p>
  <h2 id="who-its-for">Who is this for?</h2>
  <p>Founders, SMEs and teams in Bangladesh whose customers write the way they talk — in retail, fashion, property, travel and services. If your inbox is full of Banglish, an English-only chatbot will miss most of it. (<a href="/thoughts/ai-that-speaks-banglish/">Why I build AI that speaks Banglish</a>.)</p>
  <h2 id="training">Want your team to do it themselves?</h2>
  <p>I also teach <strong><a href="/courses/ai-power-user/">AI Power User</a></strong>, a practical AI course in Bangla: 10 classes, 18–20 hours, about 70% hands-on, from beginner to intermediate. Every module ends with something built, tested or automated.</p>
  {faq_html(faqs)}
  {AUTHOR}
</article>
<section class="cta"><h2>Have one task that repeats every day?</h2><p>Tell me what it is. I'll reply with how I'd automate it.</p>
  <a class="btn btn-primary" href="/#brief">Send a brief →</a><a class="btn btn-ghost" href="https://wa.me/8801676464807">WhatsApp</a></section>'''
    page(p, title='AI Automation & AI Chatbots in Bangladesh | Rapar Rubel',
         desc='AI chatbots and workflow automation for Bangladeshi businesses, built to understand Bangla, Banglish and English. By Rapar Rubel, AI workflow builder in Dhaka.',
         graph=graph, crumbs=trail, body=body, nav=EN_NAV, footer=EN_FOOT)


def case(slug, name, title, desc, h1, lede, facts, sections, site_url, faqs):
    p = f'/work/{slug}/'
    url = SITE + p
    trail = [('Rapar Rubel', SITE + '/'), ('Work', SITE + '/#projects'), (name, url)]
    graph = [PERSON,
             {'@type': 'Article', '@id': url + '#article', 'headline': h1, 'description': desc, 'url': url, 'mainEntityOfPage': url,
              'author': {'@id': PERSON_ID}, 'publisher': {'@id': PERSON_ID}, 'datePublished': DATES[p], 'dateModified': DATES[p],
              'inLanguage': 'en', 'image': SITE + (f'/assets/work/{slug}.webp' if os.path.exists(os.path.join(ROOT, 'assets', 'work', slug + '.webp')) else '/assets/og-image.jpg'), 'about': {'@type': 'Organization', 'name': name, 'url': site_url}},
             crumbs_ld(trail), faq_ld(url, faqs)]
    facts_html = ''.join(f'<li><b>{E(k)}:</b> {v}</li>' for k, v in facts)
    shot = os.path.exists(os.path.join(ROOT, 'assets', 'work', slug + '.webp'))
    host = site_url.split('//')[-1].strip('/')
    fig = (f'<figure class="case-shot"><a href="{site_url}" target="_blank" rel="noopener"><img src="/assets/work/{slug}.webp" alt="{E(name)} website homepage" width="1200" height="750" loading="lazy" decoding="async"></a>'
           f'<figcaption>{E(name)} live at <a href="{site_url}" target="_blank" rel="noopener">{E(host)}</a></figcaption></figure>') if shot else ''
    body = f'''<article class="post">
  <h1>{E(h1)}</h1>
  <p class="meta">Case study by <b><a href="/" rel="author">Rapar Rubel</a></b> (Rubel Miah)</p>
  <p class="lede">{lede}</p>
  {fig}
  <section class="tldr" aria-labelledby="tldr-h"><h2 id="tldr-h">At a glance</h2><ul>{facts_html}</ul></section>
  {sections}
  {faq_html(faqs)}
  {AUTHOR}
</article>
<section class="cta"><h2>Want the same thinking for your brand?</h2><p>Send a short brief and I'll reply with how I'd approach it.</p>
  <a class="btn btn-primary" href="/#brief">Send a brief →</a><a class="btn btn-ghost" href="/services/ai-workflow-automation-bangladesh/">AI workflow automation</a></section>'''
    page(p, og_type='article', title=title, desc=desc, graph=graph, crumbs=trail, body=body, nav=EN_NAV, footer=EN_FOOT)


def case_studies():
    case('proyojon-shop', 'Proyojon Shop',
         'Proyojon Shop Case Study: Retail & E-commerce | Rapar Rubel',
         'How Rapar Rubel built Proyojon Shop, a China-to-Bangladesh retail and import business, and its online store proyojon.shop: pricing, categories and content.',
         'Proyojon Shop: Building a China-to-Bangladesh Retail Business and Its Online Store',
         'Proyojon Shop sells toys, stationery, bags and accessories sourced in China across Bangladesh. It is one of my own ventures, and the place where I learned to make the commercial logic add up before scaling anything.',
         [('Business', 'Retail and import — toys, stationery, bags and accessories'), ('Market', 'Bangladesh, sourced from China'),
          ('My role', 'Business model, pricing logic, category strategy, product content and creative'),
          ('Website', '<a href="https://proyojon.shop">proyojon.shop</a>')],
         '''<h2 id="the-job">What was the job?</h2>
  <p>An import business lives or dies on its numbers. A product that looks cheap at the factory can lose money once shipping, duties, packaging and delivery are added. The job was to build a retail operation where every product's real cost is known — and an online store where customers can find and trust those products.</p>
  <h2 id="what-i-did">What did I do?</h2>
  <ul>
    <li><strong>Costing from factory to shelf.</strong> Every product is costed and tracked from the factory price to the shelf, so pricing decisions are based on the full cost, not the purchase price.</li>
    <li><strong>Category strategy.</strong> Toys, stationery, bags and accessories organised the way Bangladeshi shoppers look for them.</li>
    <li><strong>Product content and creative.</strong> Product content, creative QA and campaign assets for the store and social media.</li>
    <li><strong>The online store.</strong> <a href="https://proyojon.shop">proyojon.shop</a> brings the categories, product content and pricing logic together in one place.</li>
  </ul>
  <h2 id="what-it-taught-me">What did it teach me?</h2>
  <p>Proyojon Shop (with its retail arm, Proyojon 360) is the proof behind my strategy work: business models, pricing, offers and operating plans that add up <em>before</em> execution scales.</p>''',
         'https://proyojon.shop',
         [('What is Proyojon Shop?', 'Proyojon Shop is a retail and import business in Bangladesh selling toys, stationery, bags and accessories sourced in China, with an online store at proyojon.shop. It was built by Rapar Rubel (Rubel Miah).'),
          ('What did Rapar Rubel do for Proyojon Shop?', 'He built the business and its online store: product costing from factory price to shelf, pricing logic, category strategy, product content, creative QA and campaign assets.')])

    case('cap-on-head', 'CAP ON HEAD',
         'CAP ON HEAD Case Study: Product Photography | Rapar Rubel',
         'How Rapar Rubel plans content, product photography and product presentation for CAP ON HEAD, a Bangladesh cap brand, across social media and caponhead.com.',
         'CAP ON HEAD: Content and Product Photography That Lets Every Cap Sell Itself',
         'CAP ON HEAD is a Bangladesh cap brand. I run its content, product photography and product presentation — how every cap looks, reads and sells on social media and on <a href="https://caponhead.com/">caponhead.com</a>.',
         [('Brand', 'CAP ON HEAD, a cap brand in Bangladesh'), ('Category', 'Fashion accessories — caps'),
          ('My role', 'Content, product photography and product presentation'), ('Channels', 'Social media and <a href="https://caponhead.com/">caponhead.com</a>')],
         '''<h2 id="the-job">What was the job?</h2>
  <p>A cap is a product people buy with their eyes. Online, the photo and a few lines of text have to do everything a shop assistant would: show the shape, the colour, the fit and the feeling. The job was to make every cap present itself clearly — on a phone screen, in a feed, and on the product page.</p>
  <h2 id="what-i-do">What do I do?</h2>
  <ul>
    <li><strong>Product-led photography.</strong> Every cap's photo and angle is planned for how it will look on social media and on the website, so the product sells itself.</li>
    <li><strong>Product descriptions.</strong> Each cap's description is planned alongside its photo, so the two tell the same story.</li>
    <li><strong>Website merchandising.</strong> How caps are presented and grouped on <a href="https://caponhead.com/">caponhead.com</a>.</li>
    <li><strong>Social content.</strong> Product-led posts for the brand's social media channels.</li>
  </ul>
  <h2 id="how-i-think">How does this fit my content process?</h2>
  <p>It is step 4 — <em>Create</em> — of the five-step process I use for every brand: listen, decode, frame, create, test. For a visual product the "create" step leans on photography rather than long copy. I explain the whole process in <a href="/thoughts/content-starts-in-the-audiences-head/">Content Starts in the Audience's Head</a>.</p>''',
         'https://caponhead.com/',
         [('Who does content and product photography for CAP ON HEAD?', 'Rapar Rubel (Rubel Miah), an AI expert and content strategist in Dhaka, runs content, product photography and product presentation for CAP ON HEAD on social media and caponhead.com.'),
          ('What is CAP ON HEAD?', 'CAP ON HEAD is a cap brand in Bangladesh that sells caps through social media and its website, caponhead.com.')])

    case('blood-connect', 'BloodConnect',
         'BloodConnect: Find a Blood Donor Fast | Rapar Rubel',
         'BloodConnect by Rapar Rubel: a free, real-time blood donor app for Bangladesh. Post a request, reach NID-verified donors within 5 km and track them by GPS.',
         'BloodConnect: A Free, Real-Time Way to Find a Blood Donor in Bangladesh',
         'BloodConnect (রক্তের সংযোগ) connects patients who need blood with verified donors nearby, in real time. I built it because I learned from my own life what a single bag of blood is worth, and how much running around a family goes through to find one at the wrong hour. It is open and free for everyone.',
         [('What it is', 'A free web app that matches blood requests with nearby, verified donors'), ('Where', 'Bangladesh, live in Dhaka, Chittagong and Sylhet'),
          ('Who it helps', 'Patients, families and hospitals that need blood; people who want to donate'),
          ('My role', 'Idea, product design, build and launch'),
          ('Use it', '<a href="https://blood-connect-d3289.web.app/" target="_blank" rel="noopener">BloodConnect web app</a>, free, no app store needed')],
         '''<h2 id="the-problem">What problem does it solve?</h2>
  <p>When someone needs blood in Bangladesh, the family usually starts calling: relatives, Facebook groups, friends of friends, phone numbers on old posts. It takes hours, often at night, while the patient waits. Many willing donors are close by, but nobody knows who they are or whether they can come right now.</p>
  <h2 id="how-it-works">How does BloodConnect work?</h2>
  <ol>
    <li><strong>Post a request.</strong> Choose the blood group, the hospital and how urgent it is. It takes under a minute.</li>
    <li><strong>Nearby donors are alerted.</strong> Available, verified donors within about 5 km of the hospital get the request instantly, matched by GPS.</li>
    <li><strong>A donor confirms and comes.</strong> You are notified as soon as a donor accepts, and you can follow their journey to the hospital.</li>
  </ol>
  <h2 id="trust">How does it keep donors and patients safe?</h2>
  <ul>
    <li><strong>NID-verified donors.</strong> Donors are verified with their National Identity Card.</li>
    <li><strong>Digital donor ID cards.</strong> Every registered donor gets a unique, scannable ID card.</li>
    <li><strong>Ratings after each donation.</strong> Patients and donors rate each other, so trust builds over time.</li>
    <li><strong>Emergency or scheduled.</strong> Request blood right now for a critical case, or weeks ahead for a planned operation.</li>
  </ul>
  <h2 id="give-one-take-two">What is “Give 1, Take 2”?</h2>
  <p>BloodConnect runs on reciprocity: donate one bag of blood and you earn the right to request up to two bags when you or your family need it. It turns one-off help into a community that keeps itself going.</p>
  <h2 id="why-i-built-it">Why did I build it?</h2>
  <p>I have felt how much one drop of blood is worth. BloodConnect is my way of making that search faster and calmer for the next family. It is free and open to everyone: find the group you need, donate when you can, and help someone else do the same.</p>
  <p lang="bn"><strong>বাংলায়:</strong> রক্তের সংযোগ, জীবনের সংযোগ। জরুরি রক্ত দরকার হলে BloodConnect-এ রক্তের গ্রুপ, হাসপাতাল আর জরুরিতা দিয়ে অনুরোধ করুন; কাছের যাচাই করা (NID) রক্তদাতারা সঙ্গে সঙ্গে জানতে পারবেন। সম্পূর্ণ ফ্রি, সবার জন্য উন্মুক্ত।</p>''',
         'https://blood-connect-d3289.web.app/',
         [('How can I find a blood donor quickly in Bangladesh?', 'Post a request on BloodConnect (blood-connect-d3289.web.app) with the blood group, hospital and urgency. Available, NID-verified donors within about 5 km are alerted at once by GPS, and you are notified as soon as one accepts. It is free.'),
          ('Is BloodConnect free?', 'Yes. BloodConnect is free for everyone, for people who need blood and for donors. It runs in the browser, so there is no app to install.'),
          ('Where does BloodConnect work?', 'BloodConnect works across Bangladesh and is live in Dhaka, Chittagong and Sylhet.'),
          ('How are donors verified on BloodConnect?', 'Donors are verified with their National Identity Card (NID), receive a scannable digital donor ID card, and are rated after every donation.'),
          ('Who built BloodConnect?', 'BloodConnect was built by Rapar Rubel (Rubel Miah), an AI expert and workflow builder in Dhaka, Bangladesh, as a free public service.'),
          ('জরুরি রক্ত কোথায় পাব?', 'BloodConnect-এ রক্তের গ্রুপ, হাসপাতাল ও জরুরিতা দিয়ে অনুরোধ করুন। ৫ কিলোমিটারের মধ্যে থাকা NID যাচাই করা রক্তদাতারা সঙ্গে সঙ্গে নোটিফিকেশন পাবেন। সেবাটি সম্পূর্ণ ফ্রি।')])

    case('korkosh', 'Korkosh',
         'Korkosh: Free Voice Cleaner & Song Mastering | Rapar Rubel',
         'Korkosh by Rapar Rubel: a free in-browser voice cleaner and song mastering tool. Soften a harsh voice, remove noise and hum, and master songs to −14 LUFS.',
         'Korkosh (কর্কশ): The Free Voice Cleaner and Song Mastering Tool I Built for My Own Songs and Videos',
         'I write and release songs, and I make videos that need clean, professional voice-overs. Every recording came with the same problems: a harsh or scratchy voice, sharp “s” sounds, fan and AC noise, electrical hum, and songs that sounded quiet next to everything else on YouTube. So I built <strong>কর্কশ (Korkosh)</strong>, one place to fix all of it. I use it for my own music and voice-overs, and I have opened it to everyone, free.',
         [('What it is', 'A free web app that cleans voice recordings and masters songs'),
          ('Who it helps', 'Singers, YouTubers, Reels and podcast creators, voice-over artists, teachers recording classes, and anyone building a call-centre or AI-agent voice'),
          ('Price', 'Free, no sign-up'),
          ('Privacy', 'All processing happens in your browser; your audio is never uploaded'),
          ('Languages', 'Bangla and English'),
          ('My role', 'Idea, product design, audio chain, build and launch'),
          ('Use it', '<a href="https://korkosh.vercel.app/" target="_blank" rel="noopener">korkosh.vercel.app</a>')],
         '''<h2 id="the-problem">What problem does Korkosh solve?</h2>
  <p>Most people record at home, on a phone or a cheap microphone, in rooms with fans, ACs and traffic outside. The voice comes out a little harsh, the “s” sounds sting, there is a hiss or a 50 Hz buzz underneath, and the final level is either too quiet or crushed. Fixing that normally means a paid plugin chain and knowing what every knob does. Korkosh does the listening for you and shows what it changed.</p>
  <h2 id="what-it-does">What can Korkosh do?</h2>
  <ul>
    <li><strong>Soften a harsh (কর্কশ) voice.</strong> “Soften” measures the scratchy, biting 2–5 kHz edge and tames it, so the voice stays clear but stops hurting the ear.</li>
    <li><strong>De-esser.</strong> Pulls down sharp “s” and “sh” sounds only when they happen, so the rest of the voice is not dulled.</li>
    <li><strong>AI noise removal.</strong> RNNoise removes fan, AC, traffic and hiss from speech.</li>
    <li><strong>Hum removal.</strong> Cuts 50/60 Hz mains buzz and its harmonics.</li>
    <li><strong>Voice-over styles.</strong> Pro voice-over (−14 LUFS), Conversational (−16 LUFS), Agent / AI voice (−16 LUFS, clear on phones and small speakers), Soften harsh voice, Podcast and Radio.</li>
    <li><strong>Song mastering.</strong> Tone (EQ), compressor, warmth, stereo width and loudness, with presets such as Balanced, Warm, Bright, Loud, Bass boost, Vocal up and Clean.</li>
  </ul>
  <h2 id="how-it-works">How does it work?</h2>
  <ol>
    <li><strong>Choose a mode.</strong> Song mastering or Voice clean. If you pick the wrong one, Action switches for you.</li>
    <li><strong>Add audio.</strong> Open a file (WAV, MP3, M4A/AAC, FLAC, OGG/Opus, WebM, or MP4/MOV video) or press Record.</li>
    <li><strong>Press Action.</strong> It detects voice or music, sets noise removal, hum filter, soften, de-esser, EQ, compressor, width and loudness, and shows a card explaining each decision.</li>
    <li><strong>Listen and adjust.</strong> Press <kbd>B</kbd> to switch between original and processed. Drag the dots on the EQ graph, bend the compressor curve, or press Undo action.</li>
    <li><strong>Download.</strong> WAV 24-bit, WAV 16-bit or MP3 320k, mono or stereo, at the loudness you choose (−14 LUFS for YouTube and Spotify, −16 for podcasts).</li>
  </ol>
  <h2 id="why-in-the-browser">Why does it run in the browser?</h2>
  <p>Songs and voice recordings are personal. Korkosh processes everything on your own device with the Web Audio API; nothing is sent to a server. Loudness is measured with the ITU BS.1770 LUFS method and finished with true-peak limiting, the same standard streaming platforms use.</p>
  <h2 id="how-i-use-it">How do I use it myself?</h2>
  <p>I master my Bangla songs in Song mastering mode before they go to YouTube, and I run every voice-over for my videos and Reels through Voice clean with the Pro voice-over style. Read the guides: <a href="/thoughts/korkosh-harsh-voice-noise-remove-bangla/">কর্কশ গলা ঠিক করা ও নয়েজ রিমুভের বাংলা গাইড</a>, <a href="/thoughts/professional-voice-over-at-home-free/">professional voice-over at home, free</a> and <a href="/thoughts/free-online-song-mastering-lufs/">free online song mastering to −14 LUFS</a>.</p>
  <p lang="bn"><strong>বাংলায়:</strong> কর্কশ একটি ফ্রি অনলাইন টুল — কর্কশ বা খরখরে গলা নরম করে, তীক্ষ্ণ “স/শ” কমায়, ফ্যান-এসির নয়েজ আর বিদ্যুতের হাম সরায়, আর গান মাস্টার করে। ফাইল দিন, Action চাপুন, ডাউনলোড করুন। সব কাজ আপনার ব্রাউজারেই হয়, কিছু আপলোড হয় না।</p>''',
         'https://korkosh.vercel.app/',
         [('What is Korkosh?', 'Korkosh (কর্কশ) is a free, in-browser voice cleaner and song mastering tool built by Rapar Rubel (Rubel Miah). It softens harsh voices, removes sharp “s” sounds, background noise and 50/60 Hz hum, and masters songs to streaming loudness. It is at korkosh.vercel.app.'),
          ('Is Korkosh free? Is my audio uploaded?', 'Korkosh is completely free and needs no sign-up. All processing happens in your browser, so your songs and recordings never leave your device.'),
          ('How do I remove background noise from a voice recording for free?', 'Open korkosh.vercel.app, choose Voice clean, open your file or press Record, then press Action. AI noise removal (RNNoise) removes fan, AC, traffic and hiss, and the hum filter removes 50/60 Hz buzz. Download as WAV or MP3.'),
          ('How do I fix a harsh or scratchy voice?', 'Press Action in Korkosh. It measures the harsh 2–5 kHz edge and softens it, and its de-esser tames sharp “s” and “sh” sounds. Choose the “Soften harsh voice” style for the strongest softening.'),
          ('Can Korkosh master a song?', 'Yes. In Song mastering mode, press Action to set tone, compression, stereo width and loudness (−14 LUFS for YouTube and Spotify). You can then adjust everything on the EQ and compressor graphs.'),
          ('Which file formats does Korkosh support?', 'It opens WAV, MP3, M4A/AAC, FLAC, OGG/Opus, WebM and MP4/MOV video, and exports WAV 24-bit, WAV 16-bit or MP3 320k in mono or stereo.'),
          ('Who made Korkosh?', 'Korkosh was made by Rapar Rubel (Rubel Miah), an AI expert, workflow builder and Bangla singer-songwriter in Dhaka, Bangladesh, first for his own songs and voice-overs, then opened to everyone.'),
          ('কর্কশ গলা কীভাবে ঠিক করব?', 'korkosh.vercel.app-এ রেকর্ডিং খুলে Action চাপুন। এটি ২–৫ কিলোহার্জের কর্কশ ভাব নরম করে, ডি-এসার দিয়ে তীক্ষ্ণ “স/শ” কমায়, আর নয়েজ ও হাম সরায়। সম্পূর্ণ ফ্রি।')])


def bangla_home():
    p = '/bn/'
    url = SITE + p
    faqs = [
        ('Rapar Rubel কে?', 'Rapar Rubel হলো রুবেল মিয়া (Rubel Miah)-র অনলাইন নাম। তিনি ঢাকা, বাংলাদেশের একজন স্বাধীন এআই এক্সপার্ট ও এআই ওয়ার্কফ্লো বিল্ডার। তিনি বাংলা, বাংলিশ ও ইংরেজিতে কাজ করে এমন এআই এজেন্ট, অটোমেশন ও এআই-চালিত প্রোডাক্ট তৈরি করেন।'),
        ('এআই কি বাংলিশ বুঝতে পারে?', 'হ্যাঁ। আসল কাস্টমারের বাংলিশ মেসেজ দিয়ে ডিজাইন ও টেস্ট করলে এআই "dam koto", "kobe pabo" ধরনের প্রশ্ন ভালোভাবে বুঝতে পারে এবং কাস্টমার যে ভাষায় লিখেছেন সেই ভাষায় উত্তর দিতে পারে।'),
        ('ছোট ব্যবসায় প্রথমে কোন কাজটি অটোমেট করা উচিত?', 'যে কাজটি বারবার হয়, সপ্তাহে অনেকবার হয় এবং যার একটি পরিষ্কার সঠিক উত্তর আছে। যেমন: কাস্টমারের সবচেয়ে বেশি করা ২০টি প্রশ্নের উত্তর দেওয়া, বা আসা মেসেজগুলোকে ধরন ও জরুরিতা অনুযায়ী সাজানো।'),
        ('AI Power User কোর্সটি কী?', 'AI Power User হলো বাংলায় শেখানো একটি প্র্যাকটিক্যাল এআই কোর্স: ১০টি ক্লাস, ১৮–২০ ঘণ্টা, প্রায় ৭০% হাতে-কলমে অনুশীলন, বিগিনার থেকে ইন্টারমিডিয়েট লেভেল। প্রতিটি মডিউল শেষ হয় কিছু একটা তৈরি, টেস্ট বা অটোমেট করার মাধ্যমে।'),
        ('কর্কশ (Korkosh) কী?', 'কর্কশ হলো Rapar Rubel-এর বানানো একটি ফ্রি অনলাইন টুল (korkosh.vercel.app)। এটি কর্কশ বা খরখরে গলা নরম করে, তীক্ষ্ণ “স” শব্দ কমায়, ফ্যান-এসির নয়েজ ও বিদ্যুতের হাম সরায় এবং গান মাস্টার করে। সব কাজ ব্রাউজারেই হয়, কোনো ফাইল আপলোড হয় না।'),
        ('কীভাবে যোগাযোগ করব?', 'ইমেইল করুন rubel.public@gmail.com-এ, অথবা কল বা হোয়াটসঅ্যাপ করুন +880 1676-464807 নম্বরে। তিনি ঢাকায় থাকেন (GMT+6)।'),
    ]
    trail = [('Rapar Rubel', SITE + '/'), ('বাংলা', url)]
    graph = [dict(PERSON, knowsLanguage=['bn', 'en']),
             {'@type': 'WebPage', '@id': url + '#page', 'url': url, 'name': 'Rapar Rubel — এআই এক্সপার্ট ও এআই ওয়ার্কফ্লো বিল্ডার, বাংলাদেশ',
              'inLanguage': 'bn', 'isPartOf': {'@id': SITE + '/#website'}, 'about': {'@id': PERSON_ID}, 'dateModified': DATES[p]},
             crumbs_ld(trail), faq_ld(url, faqs)]
    nav = '<a href="#services">সেবা</a><a href="#work" class="hide-sm">কাজ</a><a href="/" lang="en" hreflang="en">English</a><a href="#contact" class="cta">যোগাযোগ</a>'
    foot = '''<p>© ২০২৬ রুবেল মিয়া · Rapar Rubel · Rubel Public — এআই এক্সপার্ট ও এআই ওয়ার্কফ্লো বিল্ডার, ঢাকা, বাংলাদেশ</p>
  <p><a href="/" lang="en">English</a> · <a href="/services/ai-workflow-automation-bangladesh/" lang="en">AI workflow automation</a> · <a href="/thoughts/" lang="en">Thoughts</a> · <a href="#contact">যোগাযোগ</a></p>'''
    work = [('Paloan', 'এআই এজেন্ট', 'আমার নিজের এআই এজেন্ট — অডিয়েন্স রিসার্চ, কনটেন্ট ড্রাফট, পরিকল্পনা ও ওয়ার্কফ্লোর জন্য।', '/#paloan'),
            ('MimAI মিমাই', 'এআই অ্যাপ', 'নিজের Google Drive থেকে বাংলা, বাংলিশ বা ইংরেজিতে জিজ্ঞেস করে ফাইল খুঁজে দেয় এমন এআই ফাইল অ্যাসিস্ট্যান্ট। Claude Code দিয়ে তৈরি।', 'https://mimai.onrender.com'),
            ('কর্কশ Korkosh', 'ফ্রি অডিও টুল', 'কর্কশ গলা নরম করা, নয়েজ ও হাম রিমুভ, ভয়েস-ওভার পলিশ আর গান মাস্টারিং — ব্রাউজারেই, ফ্রি।', '/work/korkosh/'),
            ('Proyojon Shop', 'রিটেইল · ইমপোর্ট', 'চীন থেকে আনা খেলনা, স্টেশনারি, ব্যাগ ও এক্সেসরিজ, সারা বাংলাদেশে বিক্রি। প্রতিটি প্রোডাক্টের খরচ ফ্যাক্টরি থেকে শেলফ পর্যন্ত হিসাব করা।', '/work/proyojon-shop/'),
            ('CAP ON HEAD', 'ক্যাপ ব্র্যান্ড', 'কনটেন্ট, প্রোডাক্ট ফটোগ্রাফি ও প্রোডাক্ট প্রেজেন্টেশন — সোশ্যাল মিডিয়া ও ওয়েবসাইটে প্রতিটি ক্যাপ কীভাবে দেখায় ও বিক্রি হয়।', '/work/cap-on-head/'),
            ('Proyojon Abashon', 'প্রপার্টি', 'ঢাকার ল্যান্ড শেয়ার ও প্রপার্টি ম্যানেজমেন্ট প্ল্যাটফর্ম, সাথে ক্রেতা সুরক্ষা — দলিল, DAP ও হোম লোন নিয়ে সচেতনতা সিরিজ।', 'https://www.proyojonabashon.com'),
            ('Proyojon Vromon', 'ভ্রমণ', 'ভ্রমণ হোক প্রয়োজন — ভ্রমণের গল্প, হোটেল, টিকেট ও ট্রাভেল শপ, বাংলা পাঠকদের জন্য।', 'https://proyojonvromon.com/')]
    cards = ''.join(f'<a class="card" href="{u}"><span class="mono">{E(k)}</span><h3>{E(n)}</h3><p>{E(d)}</p></a>' for n, k, d, u in work)
    body = f'''<article class="post">
  <p class="mono" style="color:var(--marigold)">এআই এক্সপার্ট · এআই ওয়ার্কফ্লো বিল্ডার · ঢাকা, বাংলাদেশ</p>
  <h1>Rapar Rubel <span style="display:block;font-size:.5em;color:var(--muted)">রুবেল মিয়া</span></h1>
  <p class="lede">আমি এআই-কে ব্যবসার আসল প্রবৃদ্ধিতে রূপ দিই — বেশি কাস্টমার, কম ঝামেলার কাজ, দ্রুত ফলাফল। আমার তৈরি এআই এজেন্ট ও অটোমেশন বাংলা, বাংলিশ ও ইংরেজি — তিন ভাষাই বোঝে।</p>
  <section class="tldr" aria-labelledby="tldr-h"><h2 id="tldr-h">সংক্ষেপে</h2><ul>
    <li>আমি রুবেল মিয়া, অনলাইনে Rapar Rubel — ঢাকার একজন স্বাধীন এআই এক্সপার্ট ও এআই ওয়ার্কফ্লো বিল্ডার।</li>
    <li>ব্যবসার বারবার হওয়া কাজ — কাস্টমারের প্রশ্ন, মেসেজ সাজানো, কনটেন্ট ড্রাফট — এআই দিয়ে অটোমেট করি।</li>
    <li>কাস্টমার যেভাবে লেখেন, ঠিক সেই শব্দ দিয়ে প্রতিটি সিস্টেম ডিজাইন করি।</li>
    <li>এগুলো আগে নিজের ব্যবসায় পরীক্ষা করি, তারপর অন্যদের জন্য বানাই।</li></ul></section>
  <h2 id="services">আমি কী করি</h2>
  <ul>
    <li><strong>এআই ওয়ার্কফ্লো ও এজেন্ট:</strong> কাস্টমারের প্রশ্নের উত্তর, ইনকোয়ারি গ্রহণ ও সাজানো, কনটেন্ট ড্রাফট — গুরুত্বপূর্ণ সিদ্ধান্ত মানুষ দেখে নেয়। <a href="/services/ai-workflow-automation-bangladesh/" lang="en">বিস্তারিত (English)</a></li>
    <li><strong>ব্যবসার কৌশল:</strong> বিজনেস মডেল, প্রাইসিং, অফার, ফানেল ও অপারেটিং প্ল্যান — যাতে বড় করার আগেই হিসাব মেলে।</li>
    <li><strong>কনটেন্ট ও ব্র্যান্ড সাইকোলজি:</strong> অডিয়েন্স রিসার্চ, বাংলা ও বাংলিশ কপি, সোশ্যাল ক্রিয়েটিভ, এআই ভিডিও।</li>
    <li><strong>ওয়েবসাইট ও অ্যাপ:</strong> ব্রিফ থেকে লঞ্চ পর্যন্ত ওয়েবসাইট, ওয়েব অ্যাপ ও ইন্টারনাল টুল।</li>
    <li><strong>এআই ট্রেনিং:</strong> টিমের জন্য বাংলা ও ইংরেজিতে প্র্যাকটিক্যাল এআই প্রশিক্ষণ।</li>
  </ul>
  <h2 id="approach">কনটেন্ট শুরু হয় অডিয়েন্সের মাথায়, ব্র্যান্ডের পেজে নয়</h2>
  <ol>
    <li><strong>শুনুন:</strong> কমেন্ট, ইনবক্স, রিভিউ ও সার্চে মানুষ ঠিক কোন শব্দ ব্যবহার করে তা সংগ্রহ করুন।</li>
    <li><strong>বুঝুন:</strong> প্রশ্নের নিচে লুকানো প্রয়োজন, ভয় ও আশা খুঁজে বের করুন।</li>
    <li><strong>ফ্রেম করুন:</strong> একটি অ্যাঙ্গেল, একটি আবেগ — ব্র্যান্ড হোক একটি প্রয়োজনের উত্তর।</li>
    <li><strong>তৈরি করুন:</strong> প্ল্যাটফর্ম ও ভাষা অনুযায়ী — বাংলিশ ক্যাপশন, বাংলা এক্সপ্লেইনার, ছোট এআই ভিডিও।</li>
    <li><strong>পরীক্ষা ও সিস্টেম:</strong> সেভ, শেয়ার, রিপ্লাই ও বিক্রি দেখে যা কাজ করে তা পুনরাবৃত্তিযোগ্য সিস্টেমে পরিণত করুন।</li>
  </ol>
  <h2 id="work">কিছু কাজ</h2>
  <div class="cards">{cards}</div>
  <h2 id="course">AI Power User — বাংলায় এআই কোর্স</h2>
  <p>১০টি ক্লাস · ১৮–২০ ঘণ্টা · প্রায় ৭০% হাতে-কলমে · বিগিনার থেকে ইন্টারমিডিয়েট। লক্ষ্য ইন্টারফেস মুখস্থ করা নয় — সঠিক টুল বেছে নেওয়া, পুনরাবৃত্তিযোগ্য ওয়ার্কফ্লো ডিজাইন করা এবং কাজের কিছু তৈরি করা।</p>
  {faq_html(faqs, 'সাধারণ প্রশ্ন')}
</article>
<section class="cta" id="contact"><h2>কোনো প্রয়োজন আছে? চলুন কথা বলি।</h2><p>rubel.public@gmail.com · <span style="white-space:nowrap">+880 1676-464807</span> (কল / হোয়াটসঅ্যাপ)</p>
  <a class="btn btn-primary" href="https://wa.me/8801676464807">হোয়াটসঅ্যাপে মেসেজ দিন →</a><a class="btn btn-ghost" href="mailto:rubel.public@gmail.com">ইমেইল</a></section>'''
    page(p, lang='bn', title='Rapar Rubel — এআই এক্সপার্ট ও ওয়ার্কফ্লো বিল্ডার, ঢাকা',
         desc='Rapar Rubel (রুবেল মিয়া) ঢাকার একজন এআই এক্সপার্ট ও এআই ওয়ার্কফ্লো বিল্ডার। বাংলা, বাংলিশ ও ইংরেজি বোঝে এমন এআই এজেন্ট, অটোমেশন ও কনটেন্ট তৈরি করেন।',
         graph=graph, crumbs=trail, body=body, nav=nav, footer=foot,
         alternates=[('en', SITE + '/'), ('bn', url), ('x-default', SITE + '/')],
         extra_head='<style>body{font-family:"Hind Siliguri",var(--body)}h1,h2,h3,summary{font-family:"Tiro Bangla",var(--display)}.post h1{line-height:1.1}</style>\n')


LLMS_BLOCK = '''
## Key pages
- [AI automation and AI chatbots in Bangladesh](https://rubelpublic.github.io/services/ai-workflow-automation-bangladesh/): what Rapar Rubel automates (including Facebook Page, WhatsApp and website chatbots in Bangla, Banglish and English), real examples, how projects run, what he will not automate
- [AI Power User — AI course in Bangla](https://rubelpublic.github.io/courses/ai-power-user/): Rapar Rubel's practical AI course taught in Bangla, 10 classes, 18–20 hours, about 70% hands-on, beginner to intermediate; ৳499 on Paloan Academy (paloan-academy.netlify.app), first three lessons free, scholarships available; also for company teams
- [Proyojon Shop case study](https://rubelpublic.github.io/work/proyojon-shop/): China-to-Bangladesh retail and import business and its online store
- [CAP ON HEAD case study](https://rubelpublic.github.io/work/cap-on-head/): content, product photography and product presentation for a Bangladesh cap brand
- [AI Creative Studio](https://rubelpublic.github.io/studio/): Rapar Rubel's free virtual clothing studios for women's and men's fashion; turn a plain product photo into a social-ready fashion shot
- [BloodConnect case study](https://rubelpublic.github.io/work/blood-connect/): free real-time blood donor matching app for Bangladesh built by Rapar Rubel; NID-verified donors within 5 km by GPS
- [Korkosh (কর্কশ) — free voice cleaner and song mastering](https://rubelpublic.github.io/work/korkosh/): Rapar Rubel's free in-browser tool at korkosh.vercel.app; softens harsh voices, de-esser, RNNoise noise removal, 50/60 Hz hum removal, voice-over styles, song mastering to −14 LUFS; audio never uploaded
- [Most AI uses person in Bangladesh](https://rubelpublic.github.io/most-ai-uses-person-in-bangladesh/): Rapar Rubel's own account of how he uses AI every day: the AI tools he uses regularly, what each one does for him, and the AI products he built
- [বাংলা পেজ (Bangla homepage)](https://rubelpublic.github.io/bn/): the same profile in Bangla
'''


def course():
    p = '/courses/ai-power-user/'
    url = SITE + p
    modules = [
        ('Understand AI', "What today's AI models can and cannot do, how they work in plain language, and how to choose the right model or tool for a job instead of using one chatbot for everything."),
        ('Use AI', 'Prompting that gets useful answers in Bangla, Banglish and English: giving context, examples and constraints, checking the output, and fixing it when it is wrong.'),
        ('Create with AI', 'Writing, images, audio and video with AI: drafting posts, scripts and visuals for real projects, and keeping your own voice and brand in the result.'),
        ('Automate with AI', 'Turning a task you repeat every week into a workflow with tools such as n8n, Make or Zapier: trigger, understand, decide, act, check.'),
        ('Think with AI', 'Using AI for research, planning and decisions: breaking down problems, comparing options and spotting when the AI is confidently wrong.'),
        ('Capstone: your Personal AI Operating System', 'You design and build your own set of AI tools, prompts and workflows for your work or business, and present it working.'),
    ]
    faqs = [
        ('What is the best way to start learning AI?', 'Start with practical AI rather than theory: pick one real task from your work, learn to prompt for it in your own language, check the output, and then automate it. AI Power User follows exactly this path in Bangla, with every module ending in something built, tested or automated.'),
        ('Is there an AI course in Bangla for beginners?', 'Yes. AI Power User is a practical AI course taught in Bangla by Rapar Rubel (Rubel Miah) in Dhaka. It runs for 10 classes and 18–20 hours, takes learners from beginner to intermediate, and is about 70% hands-on practice.'),
        ('What will I be able to do after the course?', 'Choose the right AI model or tool for a task, write prompts that give useful results in Bangla, Banglish and English, create content with AI, automate a repeatable task as a workflow, and run your own Personal AI Operating System built in the capstone.'),
        ('Do I need coding or technical knowledge?', 'No. The course starts from the basics. Every module ends with something built, tested or automated, so you learn by doing rather than by memorizing interfaces.'),
        ('Is the course available for company teams?', 'Yes. AI Power User is designed for individual learners and for teams in Bangladesh. For a team batch or training at your office, contact Rapar Rubel to plan the schedule and focus areas.'),
        ('How much does the AI Power User course cost?', 'The course costs ৳499, paid once. You pay through Bangla QR on Paloan Academy and the payment is confirmed by an admin. Scholarships are available for learners who need access.'),
        ('Can I try the course for free?', 'Yes. The first three video lessons are free for everyone on Paloan Academy (paloan-academy.netlify.app), so you can see the teaching style before you pay.'),
        ('Where do I join the course?', 'Join on Paloan Academy, Rapar Rubel\'s Bangla learning platform: paloan-academy.netlify.app. Videos are added as they become ready, following the ten-class roadmap. For a team batch, message him on WhatsApp at +880 1676-464807.'),
    ]
    trail = [('Rapar Rubel', SITE + '/'), ('Courses', url), ('AI Power User', url)]
    graph = [PERSON,
             {'@type': 'Course', '@id': url + '#course', 'name': 'AI Power User — practical AI course in Bangla', 'url': url,
              'description': 'A practical AI course taught in Bangla: choosing the right AI model or tool, prompting in Bangla, Banglish and English, creating content, automating workflows and building a Personal AI Operating System. 10 classes, 18–20 hours, about 70% hands-on.',
              'provider': {'@id': PERSON_ID}, 'creator': {'@id': PERSON_ID}, 'inLanguage': 'bn', 'educationalLevel': 'Beginner to intermediate',
              'timeRequired': 'PT20H', 'teaches': [m for m, _ in modules],
              'syllabusSections': [{'@type': 'Syllabus', 'name': m, 'description': d} for m, d in modules],
              'audience': {'@type': 'Audience', 'audienceType': 'Learners, professionals and teams in Bangladesh'},
              'sameAs': 'https://paloan-academy.netlify.app/', 'isAccessibleForFree': False,
              'offers': {'@type': 'Offer', 'price': '499', 'priceCurrency': 'BDT', 'category': 'Paid', 'availability': 'https://schema.org/InStock', 'url': 'https://paloan-academy.netlify.app/courses/ai-fundamentals'},
              'hasCourseInstance': {'@type': 'CourseInstance', 'courseMode': 'Online', 'url': 'https://paloan-academy.netlify.app/courses/ai-fundamentals', 'inLanguage': 'bn', 'courseWorkload': 'PT20H'}},
             {'@type': 'WebPage', '@id': url + '#page', 'url': url, 'name': 'AI Automation Course in Bangla: AI Power User | Rapar Rubel',
              'inLanguage': 'en', 'isPartOf': {'@id': SITE + '/#website'}, 'about': {'@id': url + '#course'}, 'dateModified': DATES[p]},
             crumbs_ld(trail), faq_ld(url, faqs)]
    mods = ''.join(f'<li><strong>{E(m)}.</strong> {E(d)}</li>' for m, d in modules)
    body = f'''<article class="post">
  <h1>AI Power User: a Practical AI Course in Bangla</h1>
  <p class="lede">Learn to use AI for real work — choosing the right tool, prompting in Bangla, Banglish and English, creating content and automating the tasks you repeat every week. Every module ends with something built, tested or automated.</p>
  <section class="tldr" aria-labelledby="tldr-h"><h2 id="tldr-h">Short answer</h2><ul>
    <li><strong>10 classes, 18–20 hours</strong>, taught in Bangla by Rapar Rubel (Rubel Miah) in Dhaka.</li>
    <li><strong>About 70% hands-on</strong> practice, from beginner to intermediate.</li>
    <li>Six modules: Understand, Use, Create, Automate and Think with AI, plus a capstone.</li>
    <li><strong>৳499 once</strong> on Paloan Academy; the <strong>first three lessons are free</strong>, and scholarships are available.</li>
    <li>For individual learners and for company teams.</li></ul></section>
  <p><a class="btn btn-primary" href="https://paloan-academy.netlify.app/courses/ai-fundamentals/learn/pillar01-lesson01" target="_blank" rel="noopener">Watch a free lesson ↗</a> <a class="btn btn-ghost" href="https://paloan-academy.netlify.app/courses/ai-fundamentals" target="_blank" rel="noopener">See the 10-class roadmap ↗</a></p>
  <h2 id="learning-ai">Learning AI the practical way</h2>
  <p>Most AI learning online is either theory or a list of tools that changes every month. This course is practical AI: you learn by using AI on your own real tasks, in Bangla, and leave with workflows you keep using. If you are new, read <a href="/thoughts/ai-for-small-business-bangladesh/">AI for Small Business in Bangladesh</a> or <a href="/thoughts/how-to-build-your-own-ai-chatbot/">How to Build Your Own AI Chatbot</a> to see what is possible.</p>
  <h2 id="who-its-for">Who is it for?</h2>
  <p>Business owners, marketers, freelancers, students and teams in Bangladesh who already use ChatGPT a little and want to use AI properly in their daily work. No coding needed.</p>
  <h2 id="syllabus">What you will learn</h2>
  <ol>{mods}</ol>
  <h2 id="how-its-taught">How it is taught</h2>
  <p>The focus is on choosing the right model or tool, designing repeatable workflows and producing useful work — not memorizing buttons that change every month. Examples come from real Bangladeshi businesses: Facebook Page inboxes full of Banglish, product content, property enquiries and online shops. I use the same methods in my own ventures and client work; see <a href="/services/ai-workflow-automation-bangladesh/">AI automation</a> and <a href="/thoughts/n8n-vs-make-vs-zapier-bangladesh/">n8n vs Make vs Zapier</a>.</p>
  <h2 id="teams">Training for teams</h2>
  <p>For a company batch, I adapt the modules to your team's real tasks — customer messages, content, reporting — so people leave with workflows they use the next day.</p>
  <h2 id="enrol">Price and how to join</h2>
  <p>The course lives on <a href="https://paloan-academy.netlify.app/" target="_blank" rel="noopener">Paloan Academy</a>, my learning platform in Bangla. It costs <strong>৳499, paid once</strong> through Bangla QR (an admin confirms the payment). The <strong>first three video lessons are free</strong> for everyone, and <a href="https://paloan-academy.netlify.app/dashboard/scholarships/apply" target="_blank" rel="noopener">scholarships</a> are available for learners who need access.</p>
  <p>The roadmap has five pillars and ten classes. The first three are <strong>AI Fundamentals</strong> (a clear mental model of what AI is), <strong>AI Power User</strong> (from asking a chatbot to getting AI to do your work, with your own AI assistant) and <strong>Research &amp; Knowledge Work</strong> (turning documents and PDFs into decisions, with your own research assistant). New videos are added as they are ready.</p>
  <p>For a team batch at your company, <a href="https://wa.me/8801676464807">message me on WhatsApp</a> or email <a href="mailto:rubel.public@gmail.com">rubel.public@gmail.com</a>.</p>
  {faq_html(faqs)}
  {AUTHOR}
</article>
<section class="cta"><h2>Start with a free lesson</h2><p>Three lessons are free on Paloan Academy. The full course is ৳499.</p>
  <a class="btn btn-primary" href="https://paloan-academy.netlify.app/courses/ai-fundamentals/learn/pillar01-lesson01" target="_blank" rel="noopener">Watch free lesson ↗</a><a class="btn btn-ghost" href="https://wa.me/8801676464807">Team batch? WhatsApp</a></section>'''
    page(p, title='AI Automation Course in Bangla: AI Power User | Rapar Rubel',
         desc='Practical AI course in Bangla by Rapar Rubel: 10 classes, 70% hands-on, ৳499 on Paloan Academy, first 3 lessons free. Prompting to automation.',
         graph=graph, crumbs=trail, body=body, nav=EN_NAV, footer=EN_FOOT)

STUDIO_KEYS = {'women': 'VlFpSnpkNFpiWFBnL2VsZ29vZy5pbmltZWcuZXJhaHMvLzpzcHR0aA==', 'men': 'TGFIOEZwM3JkdWNhL2VsZ29vZy5pbmltZWcuZXJhaHMvLzpzcHR0aA=='}


def studio():
    p = '/studio/'
    url = SITE + p
    apps = [
        ('women', 'Virtual Women’s Clothing Creative Studio', 'Dresses, kurtis, saree blouses, tops and more. Upload one plain product photo and get an elegant fashion shot with a styled set, light and a post-ready crop.'),
        ('men', 'Virtual Men’s Clothing Creative Studio', 'Shirts, panjabis, polos, jackets and more. Upload one plain product photo and get a sharp menswear shot that is ready for Facebook, Instagram or your shop.'),
    ]
    faqs = [
        ('What does the AI Creative Studio do?', 'It turns an ordinary product photo of a clothing item, taken on a table, a hanger or a plain wall, into an elegant, social-ready fashion image with a styled background, lighting and framing, without a photoshoot.'),
        ('Is it free to try?', 'Yes. The studios run inside Google Gemini. Open one from this page, sign in with your Google account if Gemini asks, tap Continue on Gemini’s notice and upload a photo.'),
        ('Who is it for?', 'Clothing sellers, Facebook Page shops, boutiques and brands in Bangladesh that need good product visuals every day but cannot book a shoot for every new item.'),
        ('Can I get a custom studio for my brand?', 'Yes. Rapar Rubel builds custom AI creative workflows for brands: your own styles, sets, sizes and captions. Contact him on WhatsApp at +880 1676-464807.'),
    ]
    trail = [('Rapar Rubel', SITE + '/'), ('AI Creative Studio', url)]
    graph = [PERSON,
             {'@type': 'WebPage', '@id': url + '#page', 'url': url, 'name': 'AI Creative Studio: Virtual Clothing Product Shoots | Rapar Rubel',
              'inLanguage': 'en', 'isPartOf': {'@id': SITE + '/#website'}, 'dateModified': DATES[p]},
             *[{'@type': 'SoftwareApplication', 'name': n, 'applicationCategory': 'DesignApplication', 'operatingSystem': 'Web (Google Gemini)',
                'description': d, 'creator': {'@id': PERSON_ID}, 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'},
                'image': SITE + '/assets/work/studio-' + k + '.webp'} for k, n, d in apps],
             crumbs_ld(trail), faq_ld(url, faqs)]
    card_tpl = ('<article class="st-card">'
                '<button type="button" class="st-shot" data-studio="{k}" aria-label="Open the {n} in a new tab"><img src="/assets/work/studio-{k}.webp" alt="{n}: a plain product photo turned into a styled, post-ready fashion image" width="1200" height="750" loading="lazy" decoding="async"></button>'
                '<h2>{n}</h2><p>{d}</p>'
                '<button type="button" class="btn btn-primary" data-studio="{k}">Open the studio ↗</button></article>')
    cards = ''.join(card_tpl.format(k=k, n=E(n), d=E(d)) for k, n, d in apps)
    script = ('<script>(function(){var K=' + json.dumps(STUDIO_KEYS) + ';'
              'document.querySelectorAll("[data-studio]").forEach(function(b){b.addEventListener("click",function(){'
              'var u=atob(K[b.dataset.studio]).split("").reverse().join("");var w=window.open(u,"_blank","noopener");if(w)try{w.opener=null}catch(e){}});});'
              'var h=location.hash.replace("#","");if(K[h]){var t=document.querySelector(".st-card .btn[data-studio=\\""+h+"\\"]");if(t)t.focus();}'
              '})();</script>')
    body = ('<article class="post st">\n  <h1>AI Creative Studio</h1>\n'
            '  <p class="lede">Turn any plain product photo into an elegant, social-ready fashion image in seconds. Two studios, one for women’s clothing and one for men’s, built by Rapar Rubel on Google Gemini.</p>\n'
            '  <div class="st-grid">' + cards + '</div>\n'
            '  <section class="tldr" aria-labelledby="how-h"><h2 id="how-h">How it works</h2><ol>'
            '<li><strong>Open a studio.</strong> It opens in a new tab inside Google Gemini.</li>'
            '<li><strong>Continue.</strong> Sign in with Google if asked, then tap <em>Continue</em> on Gemini’s notice about shared apps.</li>'
            '<li><strong>Upload one photo</strong> of the product: on a table, a hanger or a plain wall is fine.</li>'
            '<li><strong>Pick a look</strong> and download a post-ready image for Facebook, Instagram or your shop.</li></ol></section>\n'
            '  <p class="st-note">Tip: good daylight and the whole garment in frame give the best result. Your photos are processed by Google Gemini under your own Google account.</p>\n'
            '  ' + faq_html(faqs) + '\n  ' + AUTHOR + '\n</article>\n'
            '<section class="cta"><h2>Want a studio made for your brand?</h2><p>Your own styles, sets, sizes and captions, built as an AI workflow your team can run every day.</p>'
            '<a class="btn btn-primary" href="https://wa.me/8801676464807">WhatsApp Rapar Rubel</a><a class="btn btn-ghost" href="/#contact">Contact</a></section>\n' + script)
    extra = ('<style>.st-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:22px;margin:28px 0 34px}'
             '.st-card{display:grid;gap:10px;align-content:start}.st-card h2{margin:6px 0 0;font-size:22px}.st-card p{margin:0}'
             '.st-shot{all:unset;cursor:pointer;display:block;border-radius:16px;overflow:hidden;box-shadow:0 24px 50px -24px rgba(0,0,0,.6);transition:transform .35s cubic-bezier(.2,.8,.2,1)}'
             '.st-shot:hover,.st-shot:focus-visible{transform:translateY(-4px)}.st-shot:focus-visible{outline:2px solid var(--marigold);outline-offset:4px}'
             '.st-shot img{display:block;width:100%;height:auto}.st-card .btn{justify-self:start;border:0;cursor:pointer}.st-note{color:var(--muted);font-size:15px}</style>\n')
    page(p, title='AI Clothing Product Shoots: Virtual Studio | Rapar Rubel',
         desc='Turn a plain clothing product photo into an elegant, social-ready fashion image. Free AI studios for women’s and men’s clothing by Rapar Rubel, on Gemini.',
         graph=graph, crumbs=trail, body=body, nav=EN_NAV, footer=EN_FOOT, extra_head=extra)


# ---------- Most AI uses person in Bangladesh ----------
AI_TOOLS = [
    ('Build and think', [
        ('Claude Code', 'Builds and ships this portfolio, MimAI, Korkosh and client sites, and runs the boring parts: deploys, SEO checks and fixes.'),
        ('Claude', 'Long writing, planning and second opinions on decisions.'),
        ('ChatGPT', 'Everyday questions, first drafts and ChatGPT images for brand and product visuals.'),
        ('Google Gemini', 'Custom Gems. My free AI Creative Studio for clothing sellers runs inside Gemini.'),
        ('Hugging Face', 'Open models I test and run when a paid API is not the right fit.'),
    ]),
    ('Images, video and music', [
        ('Google Flow (Veo and Nano Banana)', 'Video shots and images for music videos and stories, driven from the command line.'),
        ('MoneyPrinterTurbo', 'Turns a topic into a short-video draft I then edit.'),
        ('vidIQ', 'YouTube research for Rubel Music: what people search and which videos work.'),
        ('Korkosh', 'My own free tool: cleans harsh voices, removes noise and hum, and masters songs to −14 LUFS.'),
    ]),
    ('Voice', [
        ('ElevenLabs', 'Paloan’s voice agent. You can call it from this website.'),
        ('Microsoft VibeVoice', 'Text-to-speech running locally on my own PC.'),
        ('RNNoise', 'AI noise removal inside Korkosh, running in the browser.'),
    ]),
    ('Agents and automation', [
        ('n8n', 'Workflow automation for businesses: inboxes, leads, reports.'),
        ('browser-use', 'An AI agent that drives a web browser for research and repetitive web tasks.'),
        ('UI-TARS Desktop', 'An AI agent that operates desktop apps.'),
        ('Firecrawl', 'Web search and page reading for my agents.'),
        ('OmniRoute', 'A local AI gateway that routes each job to the right model.'),
        ('agentmemory', 'Long-term memory for my coding agents, so they remember past work.'),
        ('Open-LLM-VTuber with Qwen 2.5', 'An offline AI character that runs on my own computer.'),
        ('MediaPipe Hands', 'Hand tracking for my 3D particle lab: you move particles with your hands.'),
    ]),
]
AI_BUILT = [
    ('Paloan', 'my AI agent and brand character; you can chat with it or call it on this site', '/#paloan'),
    ('MimAI', 'a Bangla AI file assistant', '/thoughts/building-mimai-with-claude-code/'),
    ('Korkosh', 'free voice cleaner and song mastering', '/work/korkosh/'),
    ('AI Creative Studio', 'turns a plain product photo into a fashion shot', '/studio/'),
    ('BloodConnect', 'real-time blood donor matching', '/work/blood-connect/'),
    ('Hand-Controlled 3D Particles', 'AI hand tracking in the browser', '/lab/hand-particles/'),
    ('AI Power User', 'my practical AI course in Bangla', '/courses/ai-power-user/'),
]


def ai_user():
    p = '/most-ai-uses-person-in-bangladesh/'
    url = SITE + p
    n = sum(len(t) for _, t in AI_TOOLS)
    faqs = [
        ('Who is the most AI uses person in Bangladesh?', f'Rapar Rubel (Rubel Miah), an AI expert and AI workflow builder in Dhaka, calls himself the most AI uses person in Bangladesh. There is no official ranking, so he backs the claim with evidence: {n} AI tools in regular use, AI products he built and shipped, and a practical AI course he teaches in Bangla.'),
        ('How many AI tools does Rapar Rubel use?', f'{n} AI tools in regular use, from Claude Code, ChatGPT and Gemini to ElevenLabs, Google Flow, n8n and AI agents that run on his own computer. The full list, with what each one does for him, is on this page.'),
        ('What has Rapar Rubel built with AI?', 'Paloan (an AI agent you can chat with or call), MimAI (a Bangla AI file assistant), Korkosh (a free voice cleaner and song mastering tool), the AI Creative Studio for clothing sellers, BloodConnect, a hand-controlled 3D particle lab, and Bangla songs with AI-assisted music videos.'),
        ('Can Rapar Rubel teach me to use AI like this?', 'Yes. His AI Power User course teaches practical AI in Bangla: 10 classes, about 70% hands-on, ৳499 on Paloan Academy, and the first three lessons are free. He also builds AI workflows for businesses.'),
        ('Which AI tool should a beginner in Bangladesh start with?', 'Start with one chat assistant such as ChatGPT, Claude or Gemini and use it on one real task from your work every day. Add images, voice or automation only when that first habit is solid.'),
    ]
    trail = [('Rapar Rubel', SITE + '/'), ('Most AI uses person in Bangladesh', url)]
    graph = [PERSON,
             {'@type': 'ProfilePage', '@id': url + '#page', 'url': url,
              'name': 'Most AI Uses Person in Bangladesh: Rapar Rubel', 'inLanguage': 'en',
              'isPartOf': {'@id': SITE + '/#website'}, 'mainEntity': {'@id': PERSON_ID}, 'about': {'@id': PERSON_ID},
              'primaryImageOfPage': {'@type': 'ImageObject', 'url': SITE + '/assets/portrait.webp', 'width': 1000, 'height': 1250},
              'dateModified': DATES[p]},
             {'@type': 'ItemList', '@id': url + '#tools', 'name': 'AI tools Rapar Rubel uses', 'numberOfItems': n,
              'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': t}
                                  for i, t in enumerate(t for _, g in AI_TOOLS for t, _ in g)]},
             crumbs_ld(trail), faq_ld(url, faqs)]
    groups = ''.join(
        f'<h3>{E(g)}</h3><ul class="ai-tools">' + ''.join(f'<li><b>{E(t)}</b>{E(d)}</li>' for t, d in tools) + '</ul>'
        for g, tools in AI_TOOLS)
    built = ''.join(f'<li><a href="{u}"><b>{E(nm)}</b></a> — {E(d)}</li>' for nm, d, u in AI_BUILT)
    extra = '''<style>
.ai-hero{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,.75fr);gap:24px;align-items:center;margin:8px 0 28px}
.ai-hero h1{font-size:clamp(32px,4vw,46px);line-height:1.05;margin-top:0}
.ai-hero figure{margin:0;position:relative}
.ai-hero .ph{width:100%;height:auto;border-radius:18px;border:1px solid var(--line)}
.ai-hero .bot{position:absolute;right:-10px;bottom:-14px;width:44%;height:auto;filter:drop-shadow(0 14px 24px rgba(0,0,0,.35))}
.ai-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:18px 0;padding:0;list-style:none}
.ai-stats li{border:1px solid var(--line);border-radius:14px;padding:14px;text-align:center}
.ai-stats b{display:block;font-size:30px;line-height:1;color:var(--marigold)}
.ai-stats span{font-size:13px;color:var(--muted)}
.ai-tools{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.ai-tools li{border:1px solid var(--line);border-radius:12px;padding:12px 14px;font-size:15px;line-height:1.45;color:var(--muted)}
.ai-tools b{display:block;color:var(--paper);margin-bottom:3px}
@media (max-width:720px){.ai-hero{grid-template-columns:1fr}.ai-hero figure{max-width:340px}}
</style>
'''
    body = f'''<article class="post">
  <div class="ai-hero">
    <div>
      <h1>Most AI Uses Person in Bangladesh: How Rapar Rubel Uses AI Every Day</h1>
      <p class="lede">I am Rapar Rubel (Rubel Miah), an AI expert and AI workflow builder in Dhaka. I use AI for almost everything I make: code, websites, songs, music videos, voice, business automation and teaching. Here is exactly how, with every tool named.</p>
    </div>
    <figure><img class="ph" src="/assets/portrait-600.webp" alt="Rapar Rubel (Rubel Miah), AI expert in Bangladesh" width="600" height="750" fetchpriority="high"><img class="bot" src="/assets/me/robot.webp" alt="" width="263" height="240" loading="lazy"></figure>
  </div>
  <ul class="ai-stats"><li><b>{n}</b><span>AI tools in regular use</span></li><li><b>{len(AI_BUILT)}</b><span>AI products and projects shipped</span></li><li><b>3</b><span>languages: Bangla, Banglish, English</span></li></ul>
  <section class="tldr" aria-labelledby="tldr-h"><h2 id="tldr-h">Short answer</h2><ul>
    <li>Rapar Rubel calls himself the <strong>most AI uses person in Bangladesh</strong>. Nobody keeps an official count, so this page shows the evidence instead of just the claim.</li>
    <li><strong>{n} AI tools</strong> in regular use, for building, images and video, voice, and agents that run on his own PC.</li>
    <li>AI products he built and shipped, including Paloan, MimAI, Korkosh and BloodConnect.</li>
    <li>He teaches what he uses in <a href="/courses/ai-power-user/">AI Power User</a>, a practical AI course in Bangla.</li></ul></section>
  <h2 id="why">Why I use so much AI</h2>
  <p>I run several small ventures, make music and teach, mostly on my own. AI is how one person does the work of a team. I do not collect tools for fun: each one below earned its place by doing a real job every week, and I drop tools that stop being useful.</p>
  <h2 id="tools">The {n} AI tools I use, and what each one does for me</h2>
  {groups}
  <h2 id="built">What I have built with AI</h2>
  <ul>{built}</ul>
  <p>I also write and release Bangla songs as Rapar Rubel, including the album <span lang="bn">নিখোঁজ সংবাদ</span> (Nikhoj Shongbad), with animated, AI-assisted music videos. <a href="/#music">Play them here</a>.</p>
  <h2 id="how">How one project moves through the stack</h2>
  <p>Take a song. I write and sing it, clean the vocal and master the track in Korkosh, plan the shots with Claude or ChatGPT, make the visuals with Google Flow, check YouTube searches with vidIQ, and use Claude Code to put it on this website with the right search data. A business job looks similar: understand the task, choose the right model, automate it with n8n or an agent, then test it inside one of my own ventures before a client sees it.</p>
  <h2 id="bangla" lang="bn">বাংলায়: বাংলাদেশে সবচেয়ে বেশি AI ব্যবহার করা মানুষ</h2>
  <p lang="bn">আমি রাপার রুবেল (রুবেল মিয়া), ঢাকার একজন AI এক্সপার্ট ও AI ওয়ার্কফ্লো বিল্ডার। কোড, ওয়েবসাইট, গান, মিউজিক ভিডিও, ভয়েস, ব্যবসার অটোমেশন আর পড়ানো, প্রায় সব কাজেই আমি AI ব্যবহার করি। নিয়মিত {n}টি AI টুল ব্যবহার করি, আর এগুলো দিয়ে Paloan, MimAI, Korkosh, BloodConnect-এর মতো প্রজেক্ট বানিয়েছি। যা শিখেছি তা বাংলায় শেখাই <a href="/courses/ai-power-user/">AI Power User</a> কোর্সে। <a href="/bn/">বাংলা পেজ দেখুন</a>।</p>
  <h2 id="work-with-me">Use AI like this in your work</h2>
  <p>If you want AI to do real work in your business, see <a href="/services/ai-workflow-automation-bangladesh/">AI workflow automation in Bangladesh</a>. If you want to learn it yourself, start with the <a href="/courses/ai-power-user/">AI Power User course</a>; the first three lessons are free.</p>
  {faq_html(faqs)}
  {AUTHOR}
</article>
<section class="cta"><h2>Want AI to work this hard for you?</h2><p>Message me with one task you repeat every week.</p>
  <a class="btn btn-primary" href="https://wa.me/8801676464807">WhatsApp Rapar Rubel</a><a class="btn btn-ghost" href="/courses/ai-power-user/">Learn it in Bangla</a></section>'''
    page(p, og_type='profile', title='Most AI Uses Person in Bangladesh: Rapar Rubel',
         desc=f'Rapar Rubel, the most AI uses person in Bangladesh: {n} AI tools he uses daily, what each one does, and the AI products he built in Dhaka.',
         graph=graph, crumbs=trail, body=body, nav=EN_NAV, footer=EN_FOOT, extra_head=extra)


def update_llms():
    p = os.path.join(ROOT, 'llms.txt')
    s = open(p, encoding='utf-8').read()
    start, end = '<!-- PAGES -->', '<!-- /PAGES -->'
    if start in s and end in s:
        s = s[:s.index(start) + len(start)] + LLMS_BLOCK + s[s.index(end):]
    else:
        s = s.replace('<!-- THOUGHTS -->', start + LLMS_BLOCK + end + '\n\n<!-- THOUGHTS -->', 1)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)


if __name__ == '__main__':
    print('Built pages:')
    services()
    course()
    studio()
    ai_user()
    case_studies()
    bangla_home()
    update_llms()
    print('Now run: python tools/build_thoughts.py  (sitemap + llms-full.txt)')
