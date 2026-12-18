#!/usr/bin/env python3
"""
Gera o conjunto de logos do Oratio em public/brand/ (SVG) — fonte única das logos.

Desenho: o emblema oficial (anel em crescente aberto no alto, cruz sobre a hóstia
com raios, cálice, haste com ponta) redesenhado em vetor, e o nome ORATIO com o T
em forma de cruz (barra que corre sobre a palavra toda). As letras saem da fonte
Marcellus (OFL) convertidas em curvas — o SVG final não depende de fonte instalada.

Uso:   pip install fonttools
       python3 scripts/brand/gen-logos.py <caminho/Marcellus.ttf>
Depois, para os PNG:   node scripts/brand/rasterize.mjs   (usa o Playwright)
Nada aqui toca em index.html, manifest.json, sw.js, APP_VERSION ou CACHE_NAME.
"""
import math, os, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'brand')
FONT = sys.argv[1] if len(sys.argv) > 1 else 'Marcellus.ttf'

WINE, WINE_DK, WINE_DEEP = '#7d1113', '#5c0c0e', '#2a0405'
CREAM = '#f6dca0'
SW, SH = 240, 260  # caixa do símbolo

def n(x): return ('%.2f' % x).rstrip('0').rstrip('.')

# ---------------------------------------------------------------- símbolo
def symbol_shapes():
    """Devolve (anel, hóstia, resto) como listas de elementos SVG (sem fill)."""
    cx, cy, R = 120, 135, 108
    y = 58; dx = math.sqrt(R*R - (y-cy)**2)
    r2 = 100; iy = y + math.sqrt(r2*r2 - dx*dx)
    ring = '<path d="M%s %s A%s %s 0 1 0 %s %s A%s %s 0 1 1 %s %s Z"/>' % (
        n(cx-dx), y, R, R, n(cx+dx), y, r2, r2, n(cx-dx), y)
    host = '<circle cx="120" cy="108" r="38"/>'
    rays = []
    for a, ln in [(24,38),(42,30),(60,38),(78,30),(96,36),(120,20)]:
        for s in (-1, 1):
            t = math.radians(a*s); ux, uy = math.sin(t), -math.cos(t)
            px, py = -uy, ux
            r0, r1 = 48, 48+ln
            rays.append('<path d="M%s %s L%s %s L%s %s Z"/>' % (
                n(120+ux*r0+px*3), n(108+uy*r0+py*3), n(120+ux*r1), n(108+uy*r1),
                n(120+ux*r0-px*3), n(108+uy*r0-py*3)))
    cross = ('<path d="M120 2 L126.5 46 L152 46 V58 H126.5 V74 H113.5 V58 H88 V46 H113.5 Z"/>')
    cup = ('<path d="M66 146 H174 V158 H169 C167 186 142 201 120 201 C98 201 73 186 71 158 H66 Z"/>'
           '<path d="M113 199 H127 L129 214 H111 Z"/>'
           '<ellipse cx="120" cy="215" rx="15" ry="6.5"/>'
           '<path d="M112 220 H128 C128 229 142 233 152 237 H88 C98 233 112 229 112 220 Z"/>'
           '<path d="M120 259 L110 237 H130 Z"/>')
    return ring, host, ''.join(rays) + cross + cup

GOLD_DEFS = ('<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b3"/>'
             '<stop offset=".45" stop-color="#e9b835"/><stop offset="1" stop-color="#a8741a"/></linearGradient>'
             '<radialGradient id="h" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#fff6cf"/>'
             '<stop offset=".6" stop-color="#e9b835"/><stop offset="1" stop-color="#b9801a"/></radialGradient>')

def symbol_gold():
    ring, host, rest = symbol_shapes()
    return ('<g fill="url(#g)" stroke="#7a4a0c" stroke-width="1.1" stroke-linejoin="round">%s'
            '<g fill="url(#h)">%s</g>%s</g>') % (ring, host, rest)

def symbol_flat(fill):
    ring, host, rest = symbol_shapes()
    return '<g fill="%s">%s%s%s</g>' % (fill, ring, host, rest)

# ---------------------------------------------------------------- nome
def wordmark_path():
    f = TTFont(FONT); gs = f.getGlyphSet(); cm = f.getBestCmap()
    cap = 1434; gap = 80; x = 0; d = []
    def glyph(ch):
        nonlocal x
        g = gs[cm[ord(ch)]]; pen = SVGPathPen(gs)
        g.draw(TransformPen(pen, (1, 0, 0, -1, x, 0)))
        d.append(pen.getCommands()); x += g.width + gap
    stem = 125; tx = 0
    for ch in 'ORA': glyph(ch)
    tx = x + (543 - stem) / 2; x += 543 + gap       # T: só a haste (a barra é a cruz)
    for ch in 'IO': glyph(ch)
    width = x - gap
    bar_t = 125; bar_y = -(cap + 190 + bar_t)       # barra acima das letras
    top = bar_y - 640; bot = 170
    d.append('M0 %d H%d V%d H0 Z' % (bar_y, width, bar_y + bar_t))
    d.append('M%s %d h%d V%d h-%d Z' % (n(tx), top, stem, bot, stem))
    return ' '.join(d), width, top, bot

WM, WM_W, WM_TOP, WM_BOT = None, 0, 0, 0
def wm_box(): return (0, WM_TOP, WM_W, WM_BOT - WM_TOP)

# ---------------------------------------------------------------- montagem
def svg(vb, inner, defs='', extra='', title='Oratio'):
    x, y, w, h = vb
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="%s %s %s %s" role="img" aria-label="%s">%s%s%s</svg>\n'
            % (n(x), n(y), n(w), n(h), title, ('<defs>%s</defs>' % defs) if defs else '', extra, inner))

def write(rel, text):
    p = os.path.join(OUT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w').write(text)

def wm_group(fill, tx=0, ty=0, s=1):
    return '<path fill="%s" transform="translate(%s %s) scale(%s)" d="%s"/>' % (fill, n(tx), n(ty), n(s), WM)

def lockup(kind, sym_inner, wm_fill, defs, bg=None, pad=0, wm_class=None):
    """kind: 'h' (horizontal) | 'v' (vertical)."""
    wh = WM_BOT - WM_TOP
    if kind == 'h':
        s = (SH * 0.62) / wh; ww = WM_W * s; gapx = 34
        W = SW + gapx + ww; H = SH
        wm = '<path %s transform="translate(%s %s) scale(%s)" d="%s"/>' % (
            ('class="%s"' % wm_class) if wm_class else 'fill="%s"' % wm_fill,
            n(SW + gapx), n((SH - wh*s)/2 - WM_TOP*s), n(s), WM)
        inner = sym_inner + wm
    else:
        ww = SW * 1.9; s = ww / WM_W; gapy = 30; H = SH + gapy + wh*s; W = ww
        wm = '<path %s transform="translate(0 %s) scale(%s)" d="%s"/>' % (
            ('class="%s"' % wm_class) if wm_class else 'fill="%s"' % wm_fill,
            n(SH + gapy - WM_TOP*s), n(s), WM)
        inner = '<g transform="translate(%s 0)">%s</g>' % (n((W-SW)/2), sym_inner) + wm
    box = (-pad, -pad, W + 2*pad, H + 2*pad)
    extra = '<rect x="%s" y="%s" width="%s" height="%s" fill="%s"/>' % (n(box[0]), n(box[1]), n(box[2]), n(box[3]), bg) if bg else ''
    return box, inner, defs, extra

ADAPT_CSS = ('<style>.w{fill:%s}.s{fill:%s}@media (prefers-color-scheme:dark){.w{fill:%s}.s{fill:%s}}</style>'
             % (WINE_DK, WINE, CREAM, '#e9b835'))
WINE_BG = ('<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8e1315"/>'
           '<stop offset=".6" stop-color="#5c0c0e"/><stop offset="1" stop-color="#2a0405"/></linearGradient>')

def main():
    global WM, WM_W, WM_TOP, WM_BOT
    WM, WM_W, WM_TOP, WM_BOT = wordmark_path()
    wb = wm_box(); pad = 140
    svb = (0, 0, SW, SH)

    # símbolo
    write('symbol/symbol-gold.svg', svg(svb, symbol_gold(), GOLD_DEFS))
    write('symbol/symbol-mono.svg', svg(svb, symbol_flat('currentColor')))
    write('symbol/symbol-wine.svg', svg(svb, symbol_flat(WINE)))
    write('symbol/symbol-white.svg', svg(svb, symbol_flat('#ffffff')))
    write('symbol/symbol-adaptive.svg', svg(svb, '<g class="s">%s</g>' % symbol_flat('inherit').replace('fill="inherit"', ''), extra=ADAPT_CSS))
    panel = (-40, -40, SW+80, SH+80)
    write('symbol/symbol-gold-on-wine.svg', svg(panel, symbol_gold(), GOLD_DEFS + WINE_BG,
          '<rect x="-40" y="-40" width="%d" height="%d" rx="56" fill="url(#bg)"/>' % (SW+80, SH+80)))
    ring, host, rest = symbol_shapes()
    anim = ('<style>@keyframes pop{0%,12%{opacity:0;transform:scale(.7)}30%,100%{opacity:1;transform:none}}'
            '@keyframes ray{0%,35%{opacity:0}55%,100%{opacity:1}}@keyframes glow{0%,100%{opacity:.35}50%{opacity:.9}}'
            '.a{transform-box:fill-box;transform-origin:center;animation:pop 1.4s cubic-bezier(.16,1,.3,1) both}'
            '.b{animation:ray 1.8s ease-out both}.c{animation:glow 3.2s 1.8s ease-in-out infinite}'
            '@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>')
    write('symbol/symbol-animated.svg', svg(svb,
        '<g fill="url(#g)" stroke="#7a4a0c" stroke-width="1.1" stroke-linejoin="round">'
        '<g class="a" style="animation-delay:.0s">%s</g><g class="a" fill="url(#h)" style="animation-delay:.25s">%s</g>'
        '<g class="b">%s</g></g><circle class="c" cx="120" cy="108" r="60" fill="url(#h)" opacity=".0"/>' % (ring, host, rest),
        GOLD_DEFS, anim))

    # nome
    wbox = (-60, WM_TOP-60, WM_W+120, WM_BOT-WM_TOP+120)
    for nm, col in [('gold', CREAM), ('wine', WINE_DK), ('white', '#ffffff'), ('mono', 'currentColor')]:
        write('wordmark/wordmark-%s.svg' % nm, svg(wbox, wm_group(col)))
    write('wordmark/wordmark-adaptive.svg', svg(wbox, '<path class="w" d="%s"/>' % WM, extra=ADAPT_CSS))

    # conjuntos (símbolo + nome)
    for kind, nm in [('h', 'horizontal'), ('v', 'vertical')]:
        box, inner, defs, extra = lockup(kind, symbol_gold(), CREAM, GOLD_DEFS, pad=40)
        write('lockup/%s-on-dark.svg' % nm, svg(box, inner, defs))
        box, inner, defs, extra = lockup(kind, symbol_gold(), WINE_DK, GOLD_DEFS, pad=40)
        write('lockup/%s-on-light.svg' % nm, svg(box, inner, defs))
        box, inner, defs, extra = lockup(kind, symbol_gold(), CREAM, GOLD_DEFS + WINE_BG, bg='url(#bg)', pad=90)
        write('lockup/%s-on-wine.svg' % nm, svg(box, inner, defs, extra))
        box, inner, defs, extra = lockup(kind, symbol_flat('currentColor'), 'currentColor', '')
        write('lockup/%s-mono.svg' % nm, svg((-40, -40, box[2]+80, box[3]+80), inner))
        sym_ad = '<g class="s">%s</g>' % symbol_flat('inherit').replace('fill="inherit"', '')
        box, inner, defs, extra = lockup(kind, sym_ad, None, '', wm_class='w', pad=40)
        write('lockup/%s-adaptive.svg' % nm, svg(box, inner, '', ADAPT_CSS))

    # ícones do app (quadrado cheio — o iOS arredonda; o maskable deixa folga de 20%)
    def icon(scale, bg=True):
        w = 1024; s = scale*w/SH; ox = (w - SW*s)/2; oy = (w - SH*s)/2 - 8
        inner = '<g transform="translate(%s %s) scale(%s)">%s</g>' % (n(ox), n(oy), n(s), symbol_gold())
        halo = '<circle cx="512" cy="470" r="380" fill="url(#hl)"/>'
        defs = GOLD_DEFS + WINE_BG + '<radialGradient id="hl"><stop offset="0" stop-color="#b0181a" stop-opacity=".55"/><stop offset="1" stop-color="#b0181a" stop-opacity="0"/></radialGradient>'
        return svg((0, 0, w, w), halo + inner, defs, '<rect width="1024" height="1024" fill="url(#bg)"/>')
    write('icons/app-icon.svg', icon(.74))
    write('icons/app-icon-maskable.svg', icon(.56))
    write('icons/favicon.svg', svg(svb, '<g class="s">%s</g>' % symbol_flat('inherit').replace('fill="inherit"', ''), extra=ADAPT_CSS))
    write('icons/notification-mono.svg', svg(svb, symbol_flat('#ffffff')))
    # banner e imagem de compartilhamento
    for nm, (bw, bh) in {'banner': (1300, 547), 'og': (1200, 630)}.items():
        box, inner, defs, extra = lockup('h', symbol_gold(), CREAM, GOLD_DEFS + WINE_BG)
        W, H = box[2], box[3]; s = min(bw*.78/W, bh*.62/H)
        body = ('<rect width="%d" height="%d" fill="url(#bg)"/><g transform="translate(%s %s) scale(%s)">%s</g>'
                % (bw, bh, n((bw-W*s)/2), n((bh-H*s)/2), n(s), inner))
        write('icons/%s.svg' % nm, svg((0, 0, bw, bh), body, GOLD_DEFS + WINE_BG))
    print('ok ->', os.path.abspath(OUT))
main()
