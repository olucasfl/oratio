-- Lote 2 — correções aceitas pelo Lucas em 2026-12-18.
-- Sagrado Coração: versículo + oração final, fonte única A12 (Orações Aparecida, Ed. Santuário), aceita pelo Lucas;
--   invocações NÃO foram alteradas; erros de digitação da fonte corrigidos (vírgula depois de "Filho diletíssimo").
-- Demais itens: erros de digitação/gramática. Benedictus: "entranháveis" não é palavra; usado o Compêndio (vatican.va, PT).
-- Idempotente. Rode no SQL Editor do Supabase (sem BEGIN).

UPDATE "GeneralPrayer" SET content = replace(content,
  E'tende piedade de nós.\n\nAmém.',
  E'tende piedade de nós.\n\nJesus, manso e humilde de coração,\nfazei o nosso coração semelhante ao vosso.\n\nOremos:\nÓ Deus onipotente e eterno, olhai para o coração de vosso Filho diletíssimo, e para os louvores e as satisfações que vos oferece em nome dos pecadores, e, deixando-vos aplacar, perdoai aos que imploram a vossa misericórdia, em nome do mesmo vosso Filho Jesus Cristo, que vive e reina para sempre.\n\nAmém.')
WHERE title = 'Ladainha do Sagrado Coração de Jesus' AND content NOT LIKE '%manso e humilde%';

UPDATE "GeneralPrayer" SET content = replace(replace(replace(replace(replace(replace(replace(content,
  'Sagrada família', 'Sagrada Família'),
  'sagrada família', 'Sagrada Família'),
  'Sede nos forte muro', 'Sede-nos forte muro'),
  'esperam em vos,', 'esperam em vós,'),
  'morrem no senhor', 'morrem no Senhor'),
  'irmãos mortos. concedei', 'irmãos mortos; concedei'),
  'se tem consagrado', 'se têm consagrado')
WHERE title = 'Ladainha da Sagrada Família';

UPDATE "GeneralPrayer" SET content = replace(content, 'redentor do mundo tende', 'Redentor do mundo, tende')
WHERE title = 'Ladainha do Preciosíssimo Sangue de Cristo';

UPDATE "GeneralPrayer" SET content = replace(content,
  E'graças aos entranháveis sentimentos de misericórdia do nosso Deus,\ncom que nos visitou como sol nascente,',
  E'graças ao coração misericordioso do nosso Deus,\ncom que nos visitou como sol nascente,')
WHERE title = 'Benedictus';
