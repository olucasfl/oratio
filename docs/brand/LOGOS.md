# Logos do Oratio

Tudo em `public/brand/` (servido em `/brand/...`). **Fonte única:** `scripts/brand/gen-logos.py`
(SVG) + `scripts/brand/rasterize.mjs` (PNG). Não edite os SVG à mão — mude o script e gere de novo.

> Estado: **conjunto guardado, ainda não ligado ao app.** Nada aqui altera `index.html`,
> `manifest.json`, `sw.js`, `APP_VERSION` ou `CACHE_NAME`. Ligar ao app (ícone do PWA, favicon,
> abertura) é uma tarefa à parte e passa pelo `/bump-version` / `pwa-cache-guardrail`.

O desenho segue o emblema oficial (`public/icon-noBack-512.png`, `public/banner-oratio.png`): anel em
crescente aberto no alto, cruz sobre a hóstia com raios, cálice com haste e ponta, e o nome ORATIO com
o T em forma de cruz (a barra corre sobre a palavra inteira). É um **redesenho em vetor**, parecido e
não idêntico ao arquivo oficial. As letras vêm da fonte Marcellus (licença OFL), já convertidas em
curvas — os SVG não dependem de fonte instalada.

## Qual usar

| Preciso de… | Arquivo |
|---|---|
| Só o símbolo (cálice e hóstia) colorido | `symbol/symbol-gold.svg` |
| Símbolo sobre vinho (cartão, avatar) | `symbol/symbol-gold-on-wine.svg` |
| Símbolo de uma cor que herda `color` | `symbol/symbol-mono.svg` (usa `currentColor`) |
| Símbolo vinho / branco chapado | `symbol/symbol-wine.svg` · `symbol-white.svg` |
| Símbolo que troca com o tema do aparelho | `symbol/symbol-adaptive.svg` (vinho no claro, ouro no escuro) |
| Símbolo animado (abertura, carregando) | `symbol/symbol-animated.svg` |
| Só o nome | `wordmark/wordmark-{gold,wine,white,mono,adaptive}.svg` |
| Símbolo + nome, lado a lado | `lockup/horizontal-{on-dark,on-light,on-wine,mono,adaptive}.svg` |
| Símbolo + nome, empilhado | `lockup/vertical-{on-dark,on-light,on-wine,mono,adaptive}.svg` |
| Ícone do app (quadrado cheio) | `icons/app-icon.svg` · `icons/app-icon-maskable.svg` (folga de 20%) |
| Favicon (troca com o tema) | `icons/favicon.svg` |
| Ícone de notificação (branco, fundo transparente) | `icons/notification-mono.svg` |
| Banner / imagem de compartilhamento | `icons/banner.svg` · `icons/og.svg` |
| PNG prontos (1024/512/192/180, favicon, og…) | `png/` |

`on-dark` = nome em creme, para fundos escuros; `on-light` = nome em vinho, para fundos claros;
`on-wine` = já com o fundo vinho. Os `*-adaptive` usam `@media (prefers-color-scheme: dark)` dentro do
SVG, como o favicon do Weekly — funcionam em `<img>`, `<link rel="icon">` e CSS `background`, mas **não**
seguem um tema forçado pelo app (`data-theme`), só o do aparelho.

## Uso (quando for ligar)

```html
<link rel="icon" href="/brand/icons/favicon.svg" type="image/svg+xml">
<img src="/brand/lockup/horizontal-adaptive.svg" alt="Oratio" height="32">
```

Os SVG coloridos usam ids de gradiente (`g`, `h`, `bg`). Em `<img>`/`background` não há conflito; se
for colar o SVG inline no JSX, renomeie os ids para não colidirem.

## Regenerar

```bash
pip install fonttools
curl -sLo /tmp/Marcellus.ttf https://fonts.gstatic.com/s/marcellus/v14/wEO_EBrOk8hQLDvIAF8FUQ.ttf
python3 scripts/brand/gen-logos.py /tmp/Marcellus.ttf
node scripts/brand/rasterize.mjs   # se o Chromium do Playwright não for o do projeto: CHROMIUM_PATH=/caminho/do/chrome
```
