#!/usr/bin/env python3
"""Versione inglese del sito.

Le pagine in en/ non si modificano a mano: le crea questo script da quelle
italiane, con le traduzioni di _note/en.json ("testo italiano": "testo inglese").

    python3 _note/en.py           crea en/ e aggiorna sitemap.xml
    python3 _note/en.py --check   controlla soltanto che en/ sia aggiornata

Se in una pagina italiana c'è un testo senza traduzione lo elenca e si ferma
senza scrivere niente: va aggiunto a en.json (uguale, se non si traduce).
Una pagina nuova va aggiunta a PAGINE con il suo indirizzo inglese.
"""
import json, os, re, sys
from html.parser import HTMLParser

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SITO = 'https://www.pleom.design/'
PAGINE = {
    'index': 'index',
    'servizi': 'services',
    'design-e-sviluppo': 'product-design-development',
    'prototipazione-rapida': 'rapid-prototyping',
    'custom-branding': 'custom-branding',
    'consulenza-produzione': 'production-consulting',
    'bridge-manufacturing': 'bridge-manufacturing',
    'progetti': 'projects',
    'progetto-sottobicchiere-giro': 'project-giro-coaster',
    'progetto-centrotavola-wedge': 'project-wedge-centrepiece',
    'progetto-decorazioni-natalizie': 'project-christmas-decorations',
    'progetto-globulo': 'project-globulo',
    'progetto-twist': 'project-twist',
    'progetto-allestimento-b2b': 'project-b2b-display',
    'progetto-portachiavi': 'project-keyrings',
    'progetto-portachiavi-custom': 'project-custom-keyrings',
    'privacy': 'privacy',
    '404': '404',
}
VUOTI = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'use', 'path', 'circle', 'line', 'rect'}
IN_RIGA = {'a', 'strong', 'b', 'em', 'br', 'code', 'span', 'sup', 'sub'}
ATTRIBUTI = {'alt', 'aria-label', 'placeholder', 'data-name', 'title'}
META = {'description', 'og:title', 'og:description', 'og:image:alt'}


def pulito(t):
    return re.sub(r'\s+', ' ', t).strip()


class Testi(HTMLParser):
    """Trova i pezzi da tradurre: [inizio, fine, testo] nel sorgente."""

    def __init__(self, s):
        super().__init__(convert_charrefs=False)
        self.s, self.pezzi, self.pila = s, [], []
        self.righe = [0]
        for m in re.finditer('\n', s):
            self.righe.append(m.end())
        self.feed(s)
        self.close()

    def qui(self):
        r, c = self.getpos()
        return self.righe[r - 1] + c

    def attributi(self, tag, attrs):
        grezzo, da = self.get_starttag_text(), self.qui()
        d = dict(attrs)
        for m in re.finditer(r'([\w:-]+)="([^"]*)"', grezzo):
            n, v = m[1], m[2]
            if v.strip() and (n in ATTRIBUTI or (tag == 'meta' and n == 'content' and (d.get('name') or d.get('property')) in META)):
                self.pezzi.append([da + m.start(2), da + m.end(2), pulito(v)])
        return da + len(grezzo)

    def handle_starttag(self, tag, attrs):
        fine = self.attributi(tag, attrs)
        if tag not in VUOTI:
            self.pila.append({'tag': tag, 'da': fine, 'testo': False, 'blocchi': False})

    def handle_startendtag(self, tag, attrs):
        self.attributi(tag, attrs)

    def handle_data(self, data):
        if data.strip() and self.pila:
            self.pila[-1]['testo'] = True

    def handle_entityref(self, name):
        self.pila[-1]['testo'] = True

    handle_charref = handle_entityref

    def handle_endtag(self, tag):
        if tag in VUOTI:
            return
        e = self.pila.pop()
        assert e['tag'] == tag, f'riga {self.getpos()[0]}: </{tag}> chiude <{e["tag"]}>'
        if self.pila and tag not in IN_RIGA:
            self.pila[-1]['blocchi'] = True
        if e['testo'] and tag not in ('script', 'style'):
            assert not e['blocchi'], f'riga {self.getpos()[0]}: testo e blocchi mescolati in <{tag}>'
            a = self.qui()
            # il pezzo più esterno comprende quelli in riga al suo interno
            self.pezzi = [p for p in self.pezzi if p[0] < e['da']]
            self.pezzi.append([e['da'], a, pulito(self.s[e['da']:a])])


def en_url(nome):
    return 'en/' + ('' if PAGINE[nome] == 'index' else PAGINE[nome])


def pagina(nome, diz, mancanti, usati):
    s = open(nome + '.html', encoding='utf-8').read()
    s = re.sub(r'[ \t]*<!--.*?-->\n?', '', s, flags=re.S)

    def tr(t):
        usati.add(t)
        if t not in diz:
            mancanti.setdefault(t, nome)
        return diz.get(t, t)

    # nel blocco dei dati per Google si traduce solo la descrizione
    s = re.sub(r'("description": ")([^"]*)(")', lambda m: m[1] + tr(m[2]) + m[3], s)
    for da, a, t in sorted(Testi(s).pezzi, reverse=True):
        s = s[:da] + tr(t) + s[a:]

    s = s.replace('<html lang="it">', '<html lang="en">').replace('content="it_IT"', 'content="en_GB"')
    it = '' if nome == 'index' else nome
    s = s.replace(f'<link rel="canonical" href="{SITO}{it}">', f'<link rel="canonical" href="{SITO}{en_url(nome)}">')
    s = s.replace(f'<meta property="og:url" content="{SITO}{it}">', f'<meta property="og:url" content="{SITO}{en_url(nome)}">')
    # menu a tendina della lingua, nel footer
    torna = '/' if nome == '404' else '../' + it
    s, n = re.subn(r'<option value="" selected>Italiano</option>\n(\s*)<option value="[^"]*" lang="en">English</option>',
                   lambda m: f'<option value="{torna}" lang="it">Italiano</option>\n{m[1]}<option value="" selected>English</option>', s)
    assert n == 1, f'{nome}: manca il menu della lingua'

    # link alle altre pagine e file del sito
    def link(m):
        v = m[2]
        if re.match(r'(https?:|mailto:|#|\.\./)', v):
            return m[0]
        p, h = (v.split('#') + [''])[:2]
        h = '#' + h if '#' in v else ''
        if p in ('./', '/'):
            return m[1] + ('/en/' if p == '/' else './') + h + '"'
        n = p.lstrip('/')
        if n in PAGINE:
            return m[1] + ('/en/' if p[0] == '/' else '') + PAGINE[n] + h + '"'
        if n.startswith('assets/'):
            return m[1] + ('' if p[0] == '/' else '../') + p + '"'
        raise SystemExit(f'{nome}: link sconosciuto "{v}" (pagina nuova? va aggiunta a PAGINE)')

    s = re.sub(r'(\s(?:href|src)=")([^"]*)"', link, s)
    s = re.sub(r'srcset="[^"]*"', lambda m: re.sub(r'(?<![\w/])assets/', '../assets/', m[0]) if nome != '404' else m[0], s)
    if nome == '404':
        s = re.sub(r'<script>if [^\n]*</script>\n', '', s)
    return s.replace('<!doctype html>\n', '<!doctype html>\n<!-- Creata da _note/en.py: non modificare qui -->\n', 1)


def sitemap():
    s = open('sitemap.xml', encoding='utf-8').read()
    s = re.sub(r'  <url><loc>[^<]*/en/[^\n]*\n', '', s)
    righe = ''
    for loc, resto in re.findall(r'<url><loc>' + re.escape(SITO) + r'([^<]*)</loc>([^\n]*)\n', s):
        righe += f'  <url><loc>{SITO}{en_url(loc or "index")}</loc>{resto}\n'
    return s.replace('</urlset>', righe + '</urlset>')


def main():
    nuove = {f[:-5] for f in os.listdir('.') if f.endswith('.html')} - set(PAGINE)
    if nuove:
        raise SystemExit('Pagine senza versione inglese, da aggiungere a PAGINE: ' + ', '.join(sorted(nuove)))
    diz = json.load(open('_note/en.json', encoding='utf-8'))
    mancanti, usati = {}, set()
    out = {f'en/{PAGINE[n]}.html': pagina(n, diz, mancanti, usati) for n in PAGINE}
    if mancanti:
        print('Testi senza traduzione, da aggiungere a _note/en.json:')
        print(json.dumps({t: '' for t in mancanti}, ensure_ascii=False, indent=1))
        sys.exit(1)
    for t in sorted(set(diz) - usati):
        print('non più usato in en.json:', t[:80])
    out['sitemap.xml'] = sitemap()
    leggi = lambda f: open(f, encoding='utf-8').read() if os.path.exists(f) else None
    vecchie = [f for f, t in out.items() if leggi(f) != t]
    extra = [f'en/{f}' for f in (os.listdir('en') if os.path.isdir('en') else []) if f'en/{f}' not in out]
    if '--check' in sys.argv:
        print('en/ è aggiornata' if not vecchie + extra else 'Da aggiornare: ' + ', '.join(vecchie + extra))
        sys.exit(bool(vecchie + extra))
    os.makedirs('en', exist_ok=True)
    for f in vecchie:
        open(f, 'w', encoding='utf-8').write(out[f])
    if extra:
        print('Pagine in en/ senza quella italiana, da cancellare:', ', '.join(extra))
    print(f'en/: {len(PAGINE)} pagine, {len(vecchie)} file aggiornati')


main()
