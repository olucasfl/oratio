# Plano: Latim nas orações

Spec: `docs/specs/latim.md` (rascunho). Ordem: **auditar o português → fontes → dados → tela**.
Nada de latim entra antes de a Fase 0 fechar.

## Inventário (levantado em 2026-12-18)

| Onde mora o texto | O quê | Visível aqui? |
|---|---|---|
| `src/utils/rosaryPrayers.ts` (frontend) | Sinal da Cruz, Credo, Pai Nosso, Ave Maria, Glória, Jaculatória de Fátima, Salve Rainha | ✅ |
| `oratio-api/src/modules/rosary/*Builder.ts` (backend) | Passos dos 10 "terços": Terço, Sagrado Coração, Sete Dores, São José, Espírito Santo, Misericórdia, São Bento, São Miguel, Lágrimas de Maria, Via Sacra | ✅ leitura (clone irmão) — **não publicável daqui** |
| Banco: `GeneralPrayer` / `PrayerCategory` | Biblioteca de orações (inclui Ladainhas) | ❌ fora do repo |
| Banco: `Prayer` | Orações da Consagração (33 dias) | ❌ fora do repo |
| `src/data/quaresmaSaoMiguel.ts` | Quaresma de São Miguel | ✅ |

## Fase 0 — Auditoria do português ("forma mais tradicional")

Só **lista**; não muda nada. Cada achado vira pergunta ao Lucas (RULES §3).

Achados iniciais em `rosaryPrayers.ts` — **a conferir contra o Compêndio do Catecismo (PT) e o Missal**:

- [ ] **Glória ao Pai**: termina em "agora e sempre. Amém." — conferir se a forma oficial/tradicional acrescenta "e por todos os séculos".
- [ ] **Salve Rainha**: erro de digitação em "A vós suspiramos,gemendo" (falta espaço) — correção trivial, mas é texto publicado: **perguntar**.
- [ ] **Jaculatória de Fátima**: a redação varia entre versões em circulação — conferir com o texto do Santuário de Fátima.
- [ ] **Credo**, **Pai Nosso**, **Ave Maria**, **Sinal da Cruz**: aparentam a forma tradicional brasileira; conferir uma a uma.
- [ ] Builders do backend e biblioteca do banco: auditar quando o Lucas passar a lista/export (Decisão 2 da spec).

Saída: tabela "oração × forma atual × forma tradicional/oficial × fonte × decisão do Lucas".

## Fase 1 — Mapa de fontes oficiais

Por oração: fonte primária + segunda fonte, ambas oficiais. Candidatas (a confirmar uma a uma;
URL e data entram no arquivo de dados):

- `vatican.va` — *Compêndio do Catecismo da Igreja Católica* (orações fundamentais; a versão
  inglesa responde em `…/archive/compendium_ccc/documents/archive_2005_compendium-ccc_en.html`;
  **a URL da versão latina ainda não foi localizada** — achar antes de contar com ela).
- `vatican.va` — *Rosarium Virginis Mariae* em latim (confirmado acessível:
  `…/john-paul-ii/la/apost_letters/2002/documents/hf_jp-ii_apl_20021016_rosarium-virginis-mariae.html`).
- `vatican.va` — Liturgia: *Ordo Missae* / Missale Romanum (Pater noster, Gloria Patri, Symbolum),
  Ladainha Lauretana em latim.
- Sem fonte oficial achada → a oração não ganha latim (registrado).

## Fase 2 — Dados

- [ ] `src/data/latim.ts` (ou coluna no backend, conforme Decisão 1): `{ chave, texto, fonte, segundaFonte, consultadoEm }`.
- [ ] Teste: toda entrada tem fonte, 2ª fonte e data; chave existe numa oração conhecida.
- [ ] Uma oração por commit, "aceito" na mensagem.

## Fase 3 — Tela

- [ ] Componente `LanguageToggle` (PT | LA), `aria-pressed`, `lang="la"` no texto.
- [ ] `RosaryPage`: seletor em todos os passos; aviso quando o passo não tem latim.
- [ ] Páginas de oração da biblioteca: seletor só quando há latim.
- [ ] Share-sheet no idioma exibido. Testes de comportamento (BDD da spec).

## Fase 4 — Fechamento

- [ ] `docs/ARCHITECTURE.md` + `docs/specs/INDEX.md` + `CLAUDE.md` atualizados.
- [ ] Se houver chave nova de armazenamento: `/pwa-cache-guardrail` antes.
