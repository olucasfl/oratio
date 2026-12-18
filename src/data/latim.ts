/* v8 ignore file -- conteúdo estático (textos de oração), sem lógica pra testar */
/**
 * Latim das orações do Terço. Fonte única da verdade — docs/specs/latim.md.
 *
 * REGRAS (RULES.md §3): nenhum texto aqui foi escrito de memória. Cada oração foi
 * conferida entre ≥2 edições do Compêndio do Catecismo (vatican.va) e aceita pelo
 * Lucas em 2026-12-18. Grafia sem acentos tônicos e com "ae" (não "æ"); as edições
 * divergem entre si nos acentos, então não os incluímos. Escolhas aceitas onde as
 * edições divergem: "Sancti", "Evae", "cotidianum".
 *
 * A chave é o mesmo título usado em `rosaryPrayers`. Sem entrada = sem latim (não há
 * botão): Sinal da Santa Cruz (a forma longa em PT não tem fonte latina oficial
 * encontrada) e Jaculatória de Fátima.
 */
export interface LatimPrayer {
  texto: string
  fonte: string
  segundaFonte: string
  consultadoEm: string
}

const BASE = "https://www.vatican.va/archive/compendium_ccc/documents/archive_2005_compendium-ccc_"
const DATA = "2026-12-18"

export const latim: Record<string, LatimPrayer> = {
  "Credo": {
    texto: `Credo in Deum, Patrem omnipotentem,
Creatorem caeli et terrae,
et in Iesum Christum, Filium Eius unicum,
Dominum nostrum,
qui conceptus est de Spiritu Sancto,
natus ex Maria Virgine,
passus sub Pontio Pilato,
crucifixus, mortuus, et sepultus,
descendit ad inferos, tertia die resurrexit a mortuis,
ascendit ad caelos, sedet ad dexteram Dei Patris omnipotentis,
inde venturus est iudicare vivos et mortuos.

Et in Spiritum Sanctum,
sanctam Ecclesiam catholicam,
sanctorum communionem,
remissionem peccatorum,
carnis resurrectionem,
vitam aeternam.

Amen.`,
    fonte: BASE + "sp.html",
    segundaFonte: BASE + "it.html",
    consultadoEm: DATA,
  },

  "Pai Nosso": {
    texto: `Pater noster, qui es in caelis:
sanctificetur Nomen Tuum;
adveniat Regnum Tuum;
fiat voluntas Tua,
sicut in caelo et in terra.
Panem nostrum cotidianum da nobis hodie;
et dimitte nobis debita nostra,
sicut et nos dimittimus debitoribus nostris;
et ne nos inducas in tentationem;
sed libera nos a Malo.`,
    fonte: BASE + "en.html",
    segundaFonte: BASE + "po.html",
    consultadoEm: DATA,
  },

  "Ave Maria": {
    texto: `Ave, Maria, gratia plena,
Dominus tecum.
Benedicta tu in mulieribus,
et benedictus fructus ventris tui, Iesus.
Sancta Maria, Mater Dei,
ora pro nobis peccatoribus,
nunc et in hora mortis nostrae.

Amen.`,
    fonte: BASE + "sp.html",
    segundaFonte: BASE + "po.html",
    consultadoEm: DATA,
  },

  "Glória ao Pai": {
    texto: `Gloria Patri,
et Filio,
et Spiritui Sancto.
Sicut erat in principio,
et nunc et semper
et in saecula saeculorum.

Amen.`,
    fonte: BASE + "sp.html",
    segundaFonte: BASE + "it.html",
    consultadoEm: DATA,
  },

  "Salve Rainha": {
    texto: `Salve, Regina,
Mater misericordiae,
vita, dulcedo et spes nostra, salve.
Ad te clamamus,
exsules filii Evae.
Ad te suspiramus, gementes et flentes
in hac lacrimarum valle.
Eia ergo, advocata nostra,
illos tuos misericordes oculos
ad nos converte.
Et Iesum, benedictum fructum ventris tui,
nobis, post hoc exsilium, ostende.
O clemens, o pia, o dulcis Virgo Maria!`,
    fonte: BASE + "en.html",
    segundaFonte: BASE + "ge.html",
    consultadoEm: DATA,
  },
}
