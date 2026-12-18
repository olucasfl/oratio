-- Lote 1 (Orações Básicas) — correções aceitas pelo Lucas em 2026-12-18.
-- RODAR NO SQL EDITOR DO SUPABASE (o agente não altera o banco). Rode dentro de uma transação:
-- confira o número de linhas afetadas de cada UPDATE (deve ser 1) e só então COMMIT.
-- Ajuste o nome da tabela se for diferente (aqui: "GeneralPrayer", colunas title/content).
BEGIN;

-- Digitação
UPDATE "GeneralPrayer" SET content = replace(content, 'acalmiai', 'acalmai') WHERE title = 'Oração Contra a Ansiedade';
UPDATE "GeneralPrayer" SET content = replace(content, 'afim de que', 'a fim de que') WHERE title = 'Oração de Comunhão Espiritual';
UPDATE "GeneralPrayer" SET content = replace(content, E'in saeculorum saecula.\n\nAmém.', E'in saeculorum saecula.\n\nAmen.') WHERE title = 'Veni Creator Spiritus';

-- Credo: "de onde há de vir a julgar"
UPDATE "GeneralPrayer" SET content = replace(content, 'onde há de vir a julgar', 'de onde há de vir a julgar') WHERE title = 'Credo';

-- Santo Anjo do Senhor: "hoje e sempre"
UPDATE "GeneralPrayer" SET content = replace(content, 'sempre me rege,', 'hoje e sempre me rege,') WHERE title = 'Santo Anjo do Senhor';

-- Triságio Angélico -> Oração do Anjo de Fátima (o texto é o da Oração do Anjo)
UPDATE "GeneralPrayer" SET title = 'Oração do Anjo de Fátima' WHERE title = 'Triságio Angélico';

-- Anima Christi: versão B (Jornal O São Paulo), escolhida pelo Lucas
UPDATE "GeneralPrayer" SET content = E'Alma de Cristo, santificai-me.\nCorpo de Cristo, salvai-me.\nSangue de Cristo, inebriai-me.\nÁgua do lado de Cristo, lavai-me.\nPaixão de Cristo, confortai-me.\nÓ bom Jesus, ouvi-me.\nDentro de vossas chagas, escondei-me.\nNão permitais que me separe de vós.\nDo espírito maligno, defendei-me.\nNa hora da morte,\nchamai-me e mandai-me ir para vós,\npara que com vossos Santos vos louve\npor todos os séculos dos séculos.\n\nAmém.' WHERE title = 'Anima Christi';

-- Veni Creator: completa o bloco em latim com as 3 estrofes que faltavam
-- (Tu septiformis / Hostem repellas / Per te sciamus). A tradução continua só com as 4 estrofes
-- originais — não há tradução oficial conferida das estrofes novas.
UPDATE "GeneralPrayer" SET content = replace(content,
  E'et spiritalis unctio.\n\nAccende lumen sensibus,',
  E'et spiritalis unctio.\n\nTu septiformis munere,\ndigitus paternae dexterae,\ntu rite promissum Patris,\nsermone ditans guttura.\n\nAccende lumen sensibus,')
WHERE title = 'Veni Creator Spiritus';
UPDATE "GeneralPrayer" SET content = replace(content,
  E'virtute firmans perpeti.\n\nDeo Patri sit gloria,',
  E'virtute firmans perpeti.\n\nHostem repellas longius\npacemque dones protinus;\nductore sic te praevio\nvitemus omne noxium.\n\nPer Te sciamus da Patrem\nnoscamus atque Filium,\nteque utriusque Spiritum\ncredamus omni tempore.\n\nDeo Patri sit gloria,')
WHERE title = 'Veni Creator Spiritus';

-- Conferir antes de confirmar:
SELECT title, left(content, 60) AS inicio FROM "GeneralPrayer"
 WHERE title IN ('Oração Contra a Ansiedade','Oração de Comunhão Espiritual','Veni Creator Spiritus','Credo','Santo Anjo do Senhor','Oração do Anjo de Fátima','Anima Christi');
-- COMMIT;   -- se estiver tudo certo
-- ROLLBACK; -- se algo estranho
