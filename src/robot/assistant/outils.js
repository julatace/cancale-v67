// ══════════════════════════════════════════════════════════════════════════════
//  « DEMANDER AU ROBOT » — LES OUTILS : UNE LISTE FERMÉE DE LECTURES (22 déc. 2026, robot-ia)
// ══════════════════════════════════════════════════════════════════════════════
//  Chaque outil LIT un chiffre déjà défini par l'app — jamais un calcul neuf (§5 « une seule règle par notion ») :
//   · vendu, ventes, recu, benefice, declarer, urssafapayer, aposter, retirer, attente, enligne, dorment, stock :
//     `valeurChiffre(id, …)` (src/design/carteChiffres.js), LA règle de la carte des chiffres de Ma journée et d'Argent,
//     sur les MÊMES sources (`useSourcesCarte` de la coque) et la même sélection (« tous les sites ») ; l'appelant passe
//     `lire(id, periode)` qui l'appelle (et `sansCompteSur`) ;
//   · colis-article : la liste PUBLIÉE par Colis (`vrm_colis_aposter.liste` : le titre court, le N°, le jour limite) —
//     une RECHERCHE qui propose (comme la loupe), jamais une identité : rien n'est relié, rien n'est fait ;
//   · dorment au-delà de 30 jours : les seuils publiés par Annonces (`vrm_stats_stock.dort.seuils`, `stockQuiDort`) ;
//   · aide : les fiches d'aide existantes (src/uneQuestion.js `reponsesQuestion`), passées par l'appelant.
//  « Pas su » ⇒ valeur null (« — ») et la raison ; jamais 0. Aucune action : chaque réponse porte un `ouvrir` (l'écran
//  où le chiffre vit) et RIEN d'autre. PUR : scripts/audit-robot-ia.cjs l'exécute.
// ══════════════════════════════════════════════════════════════════════════════
import { OUTILS_IDS } from './comprendre.js';

// L'écran où chaque chiffre vit (les `aller` de la carte des chiffres, CHIFFRES[id].aller, + les nôtres).
export const OUVRIR = Object.freeze({
  vendu: 'cat_ventes', ventes: 'cat_ventes', recu: 'compta', benefice: 'compta', declarer: 'compta', urssafapayer: 'compta',
  aposter: 'cat_bord', retirer: 'retraits', 'colis-article': 'cat_bord', attente: 'cat_ventes', enligne: 'annonces', dorment: 'annonces', stock: 'annonces',
});
export const UNITE = Object.freeze({ vendu: 'eur', recu: 'eur', benefice: 'eur', declarer: 'eur', urssafapayer: 'eur', attente: 'eur', stock: 'eur' });
// Les périodes que chaque chiffre accepte (CHIFFRES[id].periodes) ; un chiffre sans période ⇒ null.
export const PERIODES_OUTIL = Object.freeze({ vendu: ['jour', 'semaine', 'mois', 'annee'], ventes: ['jour', 'semaine', 'mois', 'annee'], recu: ['mois'], benefice: ['mois', 'annee'], declarer: ['mois', 'annee'] });
export const SEUILS_DORT = Object.freeze([30, 60, 90]);
const FRAIS_COLIS_MS = 12 * 3600e3;   // la fraîcheur des publications de colis (PUB_COLIS_MAX_MS)
const FRAIS_STOCK_MS = 3 * 86400e3;

// Les questions à proposer (quand on ne sait pas, et à l'ouverture) : les clés de textes, l'outil qu'elles touchent.
export const QUESTIONS_PROPOSEES = Object.freeze(['vendu', 'aposter', 'dorment', 'urssafapayer', 'recu', 'aide']);

const periodeOk = (outil, p) => { const l = PERIODES_OUTIL[outil]; return l ? (l.includes(p) ? p : (l.includes('mois') ? 'mois' : l[0])) : null; };
export const seuilDort = (jours) => { const j = Number(jours); if (!Number.isFinite(j) || j <= 30) return 30; return SEUILS_DORT.filter((s) => s <= j).pop() || 30; };

// Le fait lu ⇒ la réponse.
function depuisChiffre(outil, x, periode) {
  if (!x || typeof x !== 'object') return { outil, etat: 'passu', valeur: null, unite: UNITE[outil] || 'n', partiel: false, raison: 'pasSu', x: null, periode, ouvrir: OUVRIR[outil] };
  if (x.valeur == null || !Number.isFinite(Number(x.valeur))) return { outil, etat: 'passu', valeur: null, unite: UNITE[outil] || 'n', partiel: false, raison: x.hors ? 'hors' : (x.raison || 'pasSu'), x, periode, ouvrir: OUVRIR[outil] };
  return { outil, etat: 'ok', valeur: Number(x.valeur), unite: UNITE[outil] || 'n', partiel: !!x.partiel, raison: '', x, periode, ouvrir: OUVRIR[outil] };
}

// La recherche d'un colis à envoyer par un mot de SON titre : { n, colis: [{ nom, num, jour, estimee }] } ou null (pas su).
export function chercherColis(pub, mot, maintenant) {
  if (!pub || typeof pub !== 'object' || !Array.isArray(pub.liste)) return null;
  if (Number.isFinite(Number(pub.at)) && maintenant - Number(pub.at) >= FRAIS_COLIS_MS) return null;
  const m = String(mot || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  if (!m) return null;
  const mots = m.split(/\s+/).filter(Boolean);
  const nrm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const colis = pub.liste.filter((c) => c && mots.every((w) => nrm(c.nom).split(/[^a-z0-9]+/).some((x) => x === w || (w.length >= 4 && x.startsWith(w)))))
    .map((c) => ({ nom: String(c.nom || ''), num: String(c.num || ''), jour: String(c.jour || ''), estimee: !!c.estimee, retard: !!c.retard }));
  return { n: colis.length, colis: colis.slice(0, 5) };
}

// ── LA RÉPONSE ───────────────────────────────────────────────────────────────────────────────────────────────────────
// `choix` = { outil, periode, jours, mot } (./comprendre.js). `sources` :
//   lire(id, periode) → le résultat de `valeurChiffre` (ou undefined / null) ;
//   colisPub          → `vrm_colis_aposter` (pour colis-article) ;
//   stockPub          → `vrm_stats_stock` (pour dorment au-delà de 30 jours) ;
//   aide(q)           → { meilleure, autres } de `reponsesQuestion` ;
//   question          → le texte tapé (pour l'aide).
export function repondre(choix, sources = {}, maintenant = Date.now()) {
  const outil = choix && OUTILS_IDS.includes(choix.outil) ? choix.outil : null;
  if (!outil) return { outil: null, etat: 'inconnu', valeur: null, propositions: QUESTIONS_PROPOSEES.slice() };
  if (outil === 'aide') {
    let R = null;
    try { R = sources.aide ? sources.aide(sources.question || '') : null; } catch (_) { R = null; }
    const m = R && R.meilleure;
    if (!m) return { outil: null, etat: 'inconnu', valeur: null, propositions: QUESTIONS_PROPOSEES.slice() };
    return { outil: 'aide', etat: 'aide', valeur: null, aide: m, autres: (R.autres || []).slice(0, 3), ouvrir: (m.f && m.f.ecran) || (m.x && m.x.ecran) || null };
  }
  if (outil === 'colis-article') {
    const r = chercherColis(sources.colisPub, choix.mot, maintenant);
    if (!r) return { outil, etat: 'passu', valeur: null, unite: 'n', partiel: false, raison: 'colis', mot: choix.mot, ouvrir: OUVRIR[outil] };
    return { outil, etat: 'ok', valeur: r.n, unite: 'n', partiel: false, raison: '', mot: choix.mot, colis: r.colis, ouvrir: OUVRIR[outil] };
  }
  if (outil === 'dorment') {
    const s = seuilDort(choix.jours);
    if (s > 30) {
      const p = sources.stockPub;
      const frais = p && typeof p === 'object' && Number.isFinite(Number(p.at)) && maintenant - Number(p.at) < FRAIS_STOCK_MS;
      const d = frais && p.dort && p.dort.seuils ? p.dort.seuils[s] : null;
      if (!d || !Number.isFinite(Number(d.n))) return { outil, etat: 'passu', valeur: null, unite: 'n', partiel: false, raison: 'publication', seuil: s, ouvrir: OUVRIR[outil] };
      const partiel = Number(p.dort.datesConnues) < Number(p.dort.total);
      if (partiel && !(Number(d.n) > 0)) return { outil, etat: 'passu', valeur: null, unite: 'n', partiel: false, raison: 'partiel', seuil: s, ouvrir: OUVRIR[outil] };
      return { outil, etat: 'ok', valeur: Number(d.n), unite: 'n', partiel, raison: '', seuil: s, ouvrir: OUVRIR[outil] };
    }
    let x; try { x = sources.lire ? sources.lire('dorment', null) : null; } catch (_) { x = null; }
    return { ...depuisChiffre(outil, x, null), seuil: 30 };
  }
  const periode = periodeOk(outil, choix.periode || 'mois');
  let x; try { x = sources.lire ? sources.lire(outil, periode) : null; } catch (_) { x = null; }
  return depuisChiffre(outil, x, periode);
}

// La clé de la phrase (≤ 8 mots, src/i18n/langues/*/robotIA.js `rbia.r.*`) et ses variables.
export function phraseReponse(r) {
  if (!r) return { cle: 'rbia.inconnu', v: {} };
  if (r.etat === 'inconnu') return { cle: 'rbia.inconnu', v: {} };
  if (r.etat === 'aide') return { cle: 'rbia.r.aide', v: {} };
  const base = r.outil === 'dorment' ? 'rbia.r.dorment' : r.outil === 'colis-article' ? 'rbia.r.colisArticle' : 'rbia.r.' + r.outil;
  const v = { periode: r.periode || '', seuil: r.seuil || '', mot: r.mot || '' };
  if (r.etat === 'passu') return { cle: r.outil === 'colis-article' ? base + '.passu' : base, v };   // le libellé ; le chiffre dit « — » et la raison dessous
  if (r.outil === 'colis-article') return { cle: r.valeur === 0 ? base + '.aucun' : r.valeur === 1 ? base + '.un' : base + '.n', v: { ...v, n: r.valeur } };
  return { cle: base, v: { ...v, n: r.valeur } };
}
