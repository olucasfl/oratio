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
 * A chave é o mesmo título usado em `rosaryPrayers` e na biblioteca de orações (`GeneralPrayer.title`). Sem entrada = sem latim (não há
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

  "Credo Niceno-Constantinopolitano": {
    texto: `Credo in unum Deum,
Patrem omnipotentem,
Factorem caeli et terrae,
visibilium omnium et invisibilium.
Et in unum Dominum Iesum Christum,
Filium Dei unigenitum
et ex Patre natum ante omnia saecula:
Deum de Deo, Lumen de Lumine,
Deum verum de Deo vero,
genitum, non factum, consubstantialem Patri:
per quem omnia facta sunt;
qui propter nos homines
et propter nostram salutem,
descendit de caelis,
et incarnatus est de Spiritu Sancto ex Maria Virgine
et homo factus est,
crucifixus etiam pro nobis sub Pontio Pilato,
passus et sepultus est,
et resurrexit tertia die secundum Scripturas,
et ascendit in caelum, sedet ad dexteram Patris,
et iterum venturus est cum gloria,
iudicare vivos et mortuos,
cuius regni non erit finis.
Credo in Spiritum Sanctum, Dominum et vivificantem,
qui ex Patre Filioque procedit,
qui cum Patre et Filio simul adoratur et conglorificatur,
qui locutus est per prophetas.
Et unam sanctam catholicam et apostolicam Ecclesiam.
Confiteor unum Baptisma in remissionem peccatorum.
Et exspecto resurrectionem mortuorum,
et vitam venturi saeculi.

Amen.`,
    fonte: BASE + "ge.html",
    segundaFonte: BASE + "en.html",
    consultadoEm: DATA,
  },

  "Magnificat": {
    texto: `Magnificat anima mea Dominum,
et exsultavit spiritus meus
in Deo salvatore meo,
quia respexit humilitatem ancillae suae.
Ecce enim ex hoc beatam me dicent omnes generationes,
quia fecit mihi magna, qui potens est,
et sanctum nomen eius,
et misericordia eius in progenies et progenies
timentibus eum.
Fecit potentiam in brachio suo,
dispersit superbos mente cordis sui;
deposuit potentes de sede
et exaltavit humiles.
Esurientes implevit bonis
et divites dimisit inanes.
Suscepit Israel puerum suum,
recordatus misericordiae,
sicut locutus est ad patres nostros,
Abraham et semini eius in saecula.

Gloria Patri et Filio
et Spiritui Sancto.
Sicut erat in principio,
et nunc et semper,
et in saecula saeculorum.
Amen.`,
    fonte: BASE + "en.html",
    segundaFonte: BASE + "sp.html",
    consultadoEm: DATA,
  },

  "Regina Caeli": {
    texto: `Regina caeli laetare, alleluia.
Quia quem meruisti portare, alleluia.
Resurrexit, sicut dixit, alleluia.
Ora pro nobis Deum, alleluia.
Gaude et laetare, Virgo Maria, alleluia.
Quia surrexit Dominus vere, alleluia.

Oremus.
Deus, qui per resurrectionem Filii tui Domini nostri Iesu Christi mundum laetificare dignatus es, praesta, quaesumus, ut per eius Genetricem Virginem Mariam perpetuae capiamus gaudia vitae.
Per Christum Dominum nostrum. Amen.`,
    fonte: BASE + "en.html",
    segundaFonte: BASE + "sp.html",
    consultadoEm: DATA,
  },

  "Angelus": {
    texto: `Angelus Domini nuntiavit Mariae.
Et concepit de Spiritu Sancto.
Ave, Maria...

Ecce ancilla Domini.
Fiat mihi secundum verbum tuum.
Ave, Maria...

Et Verbum caro factum est.
Et habitavit in nobis.
Ave, Maria...

Ora pro nobis, sancta Dei Genetrix.
Ut digni efficiamur promissionibus Christi.

Oremus.
Gratiam tuam, quaesumus, Domine, mentibus nostris infunde;
ut qui, Angelo nuntiante, Christi Filii tui incarnationem cognovimus,
per passionem eius et crucem, ad resurrectionis gloriam perducamur.
Per eundem Christum Dominum nostrum. Amen.`,
    fonte: BASE + "en.html",
    segundaFonte: BASE + "po.html",
    consultadoEm: DATA,
  },

  "Santo Anjo do Senhor": {
    texto: `Angele Dei,
qui custos es mei,
me, tibi commissum pietate superna,
illumina, custodi,
rege et guberna.

Amen.`,
    fonte: BASE + "en.html",
    segundaFonte: BASE + "po.html",
    consultadoEm: DATA,
  },

  "Anima Christi": {
    texto: `Anima Christi, sanctifica me.
Corpus Christi, salva me.
Sanguis Christi, inebria me.
Aqua lateris Christi, lava me.
Passio Christi, conforta me.
O bone Iesu, exaudi me.
Intra tua vulnera absconde me.
Ne permittas me separari a te.
Ab hoste maligno defende me.
In hora mortis meae voca me:
et iube me venire ad te,
ut cum Sanctis tuis laudem te,
in saecula saeculorum.

Amen.`,
    fonte: "https://www.vatican.va/roman_curia/tribunals/apost_penit/documents/rc_trib_appen_doc_20020826_enchiridion-indulgentiarum_lt.html",
    segundaFonte: "(fonte única aceita pelo Lucas em 2026-12-18; sem 2ª fonte oficial)",
    consultadoEm: DATA,
  },

  "Benedictus": {
    texto: `Benedictus Dominus, Deus Israel,
quia visitavit et fecit redemptionem plebi suae
et erexit cornu salutis nobis
in domo David pueri sui,
sicut locutus est per os sanctorum,
qui a saeculo sunt, prophetarum eius,
salutem ex inimicis nostris
et de manu omnium, qui oderunt nos;
ad faciendam misericordiam cum patribus nostris
et memorari testamenti sui sancti,
iusiurandum, quod iuravit ad Abraham patrem nostrum,
daturum se nobis,
ut sine timore, de manu inimicorum liberati,
serviamus illi
in sanctitate et iustitia coram ipso
omnibus diebus nostris.
Et tu, puer, propheta Altissimi vocaberis:
praeibis enim ante faciem Domini parare vias eius,
ad dandam scientiam salutis plebi eius
in remissionem peccatorum eorum,
per viscera misericordiae Dei nostri,
in quibus visitabit nos oriens ex alto,
illuminare his, qui in tenebris et in umbra mortis sedent,
ad dirigendos pedes nostros in viam pacis.

Gloria Patri et Filio
et Spiritui Sancto.
Sicut erat in principio,
et nunc et semper,
et in saecula saeculorum.
Amen.`,
    fonte: "https://www.vatican.va/archive/bible/nova_vulgata/documents/nova-vulgata_nt_evang-lucam_lt.html",
    segundaFonte: BASE + "en.html",
    consultadoEm: DATA,
  },
}
