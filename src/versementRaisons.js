// ════════════════════════════════════════════════════════════════════════════
//  POURQUOI CES VENTES N'ONT PAS DE DATE DE VERSEMENT ? (11 nov., lot DJ7)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « Compta : 1756 ventes sans date de versement ». Le CA déclaré est
// daté au jour du VERSEMENT (§5) ; une vente sans date n'est dans aucun mois.
// Ce module ne DATE rien : il range les ventes « à dater » de `ventesDeclarables`
// par RAISON (ce qui manque, prouvé par ce que la base contient), et compte les
// ventes datées, dont celles datées par le relevé du porte-monnaie (par leur
// n° de transaction seulement, src/versementReleve.js).
// MESURÉ le 11 nov. (lecture seule) : 1 751 des ventes sans date sont d'un seul
// compte, dont le détail de transaction n'a JAMAIS été relu (51 relus sur
// 1 789 finalisées) ; aucun relevé de porte-monnaie rangé ne porte de vente.
// ⇒ La raison est « détail pas encore relu » : l'extension relit le détail toute seule
//   (`capterDatesVersement`), onglet vinted.fr ouvert sur ce compte — aucun geste (15 nov.).
// Règle PURE : l'écran Ventes la publie (`vinted_urssaf_mois.aDater.raisons`,
// `.datees`), « Déclarer » la lit (§11 : un propriétaire, les autres lisent).

// Les raisons, de la plus utile à la moins utile (l'ordre de la publication).
// ⚠️ (15 nov.) Plus aucun `geste` : l'écran ne demande plus rien (ni « Ouvrir Vinted », ni
//    « Dater à la main ») — l'extension récupère les dates ; les raisons restent publiées
//    pour mesurer (audits, contrôle), jamais pour pousser un geste.
export const RAISONS_A_DATER = {
  'vinted-detail': {},           // détail de la transaction pas encore lu (l'extension le lit)
  'vinted-attente': {},          // lu : Vinted ne la dit pas (encore) finalisée
  'vinted-passu': {},            // les états des transactions n'ont pas été lus
  leboncoin: {},                 // Leboncoin : la date de vente pas encore relevée par l'extension
  vestiaire: {},
  ebay: {},
  importee: {},                  // (11 nov.) importée sans date de versement dans son fichier
};

const r2 = (x) => Math.round(x * 100) / 100;
const txDe = (o) => (o && o.transaction_id != null ? String(o.transaction_id) : (o && o.id != null ? String(o.id) : ''));

// aDater : lignes « à dater » de `ventesDeclarables` (Vinted porte `o`).
// etat(tx) : `undefined` = pas su · `null` = aucune transaction rangée · `{ s }` = état lu.
// compteDe(o) : { uid, nom } du compte de la vente (ou null).
export function raisonsADater(aDater, { etat, compteDe } = {}) {
  const par = new Map();
  const ajoute = (cle, l, compte) => {
    const q = par.get(cle) || { cle, n: 0, ca: 0, comptes: [] };
    q.n += 1; q.ca += Number(l.eur) || 0;
    if (compte && compte.uid) {
      let c = q.comptes.find((x) => x.uid === compte.uid);
      if (!c) { c = { uid: compte.uid, nom: compte.nom || '', n: 0 }; q.comptes.push(c); }
      c.n += 1;
    }
    par.set(cle, q);
  };
  for (const l of (aDater || [])) {
    if (!l || !Number.isFinite(Number(l.eur))) continue;
    if (l.importee) ajoute('importee', l);
    else if (l.plateforme === 'Vinted') {
      const tx = txDe(l.o);
      const e = typeof etat === 'function' && tx ? etat(tx) : undefined;
      const compte = typeof compteDe === 'function' ? compteDe(l.o) : null;
      if (e === undefined) ajoute('vinted-passu', l, compte);
      else if (e === null) ajoute('vinted-detail', l, compte);
      else ajoute('vinted-attente', l, compte);
    } else if (l.plateforme === 'Leboncoin') ajoute('leboncoin', l);
    else if (l.plateforme === 'Vestiaire') ajoute('vestiaire', l);
    else ajoute('ebay', l);
  }
  const ordre = Object.keys(RAISONS_A_DATER);
  return [...par.values()]
    .map((q) => ({ ...q, ca: r2(q.ca), comptes: q.comptes.sort((a, b) => b.n - a.n) }))
    .sort((a, b) => ordre.indexOf(a.cle) - ordre.indexOf(b.cle));
}

// Les ventes DATÉES (une date de versement lue) : combien, et combien par le relevé.
// parReleve : Set des n° de transaction datés par le relevé (`versementsParReleve`).
// (14 nov., lot dates-versement) `sources` : Map tx → 'transaction' | 'releve' |
// 'conversation' | 'email' (`sourcesDeVersement`, la règle `datesDeVersement` d'App.jsx) :
// combien sont datées par la conversation de la vente et par l'e-mail qui porte son n°.
export function venteDatees(lignes, parReleve, sources) {
  let n = 0, releve = 0, conversation = 0, email = 0;
  const src = sources instanceof Map ? sources : null;
  for (const l of (lignes || [])) {
    if (!l || !l.ts) continue;                 // déclarée sans date : pas « datée »
    n += 1;
    if (l.plateforme !== 'Vinted') continue;
    const tx = txDe(l.o);
    if (parReleve && parReleve.has(tx)) releve += 1;
    const s = src ? src.get(tx) : null;
    if (s === 'conversation') conversation += 1;
    else if (s === 'email') email += 1;
  }
  return { n, releve, conversation, email };
}
// La source de chaque date de la carte tx → date (`datesDeVersement`) : toujours une Map.
export function sourcesDeVersement(map) {
  const s = map && map.__vrmSources;
  return s instanceof Map ? s : new Map();
}
// (14 nov.) Le rythme de la relecture de fond, onglet vinted.fr ouvert sur le compte.
// ⚠️ (15 nov.) L'ESTIMATION EST EN HEURES DE VINTED OUVERT, plus en jours : « environ 7 jours »
//    (1 741 ÷ 288) supposait vinted.fr ouvert 24 h sur 24 sur CE compte — mesuré le 15 nov.,
//    son grand compte n'avait pas été ouvert depuis deux jours. Le vrai délai dépend du temps
//    où l'onglet est ouvert : on dit ce temps-là (la même règle que la carte de l'extension,
//    `VERSEMENT_PAR_HEURE_ESTIME`), jamais une date de fin.
// ⚠️ (15 nov., extension 5.390) 18 PAR HEURE : l'argent a tout le budget de lecture (20/h) et
//    20 détails par visite ; 2 de marge pour la réserve des codes, preuves et relevés. La même
//    valeur que `VERSEMENT_PAR_HEURE_ESTIME` (background.js) — audit-versements-auto les compare.
export const VERSEMENTS_PAR_HEURE = 18;
export const heuresPourDater = (n) => (Number.isFinite(Number(n)) && Number(n) > 0 ? Math.max(1, Math.ceil(Number(n) / VERSEMENTS_PAR_HEURE)) : 0);

// ══ (15 nov.) LA LIGNE DISCRÈTE, À LA PLACE DE « 1 741 VENTES À DATER » ═══════════════
// Julien : « Enlève les 1741 ventes à dater, cela n'a aucun sens. Le but est que
// l'extension récupère ces infos, pas que ça soit à nous de le faire. »
// La règle §5 ne bouge pas (une vente sans date de versement n'est dans aucun mois, le
// total dit « au moins ») ; l'écran ne demande plus RIEN : une seule ligne, sans bouton,
// « Dates de versement : l'extension les récupère (≈ N restantes · environ X h avec
// vinted.fr ouvert) », et RIEN quand tout est daté. Lit la publication de Ventes
// (`vinted_urssaf_mois.aDater`, §11) : `n` = les ventes sans date ; les heures se comptent
// sur celles que l'extension lit une par une (`vinted-detail`) — sans raisons publiées
// (ligne d'avant), sur toutes. Rend `null` (rien à dire) ou { n, heures }.
export function ligneDatesVersement(ad) {
  const n = ad && typeof ad === 'object' && Number.isInteger(Number(ad.n)) ? Number(ad.n) : 0;
  if (!(n > 0)) return null;
  const raisons = Array.isArray(ad.raisons) ? ad.raisons.filter((r) => r && Number(r.n) > 0) : [];
  const lues = raisons.length ? raisons.filter((r) => r.cle === 'vinted-detail').reduce((t, r) => t + Number(r.n), 0) : n;
  // (1er déc.) La PROGRESSION, quand l'écran connaît le total (ventes datées + à dater) : « 400 / 1 825 ».
  const total = Number.isInteger(Number(ad.total)) && Number(ad.total) > n ? Number(ad.total) : null;
  return { n, heures: heuresPourDater(lues), ...(total ? { total, faites: total - n } : {}) };
}
