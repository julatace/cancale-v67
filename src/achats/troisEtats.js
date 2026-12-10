// ════════════════════════════════════════════════════════════════════════════
//  ACHATS EN TROIS ÉTATS (10 déc. 2026) — module PUR (exécuté par scripts/audit-achats-trois-etats.cjs, avec mutations).
//  Julien : « je veux un achat finalisé, achat en cours et achat annulé. Ce n'est pas encore le cas, il y a des achats annulés
//  dans les achats à retirer. Et oui, mais aussi les retirer, ou avec les en cours ».
//  TROIS cases, et seulement trois. Chaque achat est dans UNE case (la somme des trois = le total montré) :
//    · « cours »     — payé, en route, au point relais (les colis à retirer d'abord, avec le point, le code, la date), litige ;
//    · « finalises » — arrivé / commande finalisée (SA ligne le dit : son statut lu, jamais deviné) ;
//    · « annules »   — annulé, remboursé, colis reparti chez le vendeur, à renvoyer (un retour) : par SON n° de transaction
//                      (le bloc « Annulés et retours », src/annulesRetours.js) ou par SA ligne.
//  ⚠️ UN ACHAT ANNULÉ N'EST JAMAIS « À RETIRER » : un colis du point relais dont le n° de transaction (SON identité, posée par
//  `rangeeRetrait` — jamais le titre, le lieu ou la date) est celui d'un achat annulé sort des colis à retirer. Un colis sans
//  identité reste ce que la règle des points dit (src/retraitPreuves.js, inchangée) : compté, ou « à vérifier » — jamais caché.
//  Aucune règle d'état ici : le statut de chaque ligne vient de `categorieAchat` (src/achatsColis.js) sur `etapeAchat`, les
//  annulés de `achatAnnule` (src/registres.js) et des retours prouvés ; les autres sites publient leur case (`etat3`).
// ════════════════════════════════════════════════════════════════════════════

export const CASES_ACHATS = Object.freeze(['cours', 'finalises', 'annules']);
export const CASE_DEFAUT = 'cours';
const CLE_CASE = 'vrm_achats_case';

// Les statuts de ligne (`categorieAchat`) qui ferment un achat sans qu'il l'ait eu : annulé, reparti, à renvoyer (sauf litige).
const STATUTS_ANNULES = new Set(['annule', 'retourne', 'renvoyer']);

// La case d'UNE tuile de la vitrine (src/natif/ecrans/AchatsVitrine.jsx) : { cle, site, cat, ligne: { statut, etape } | null, etat3 }.
// `annulesTx` : Set des n° de transaction annulés par identité (le bloc « Annulés et retours »).
export function caseDeTuile(t, annulesTx = null) {
  if (!t) return null;
  if (t.etat3 && CASES_ACHATS.includes(t.etat3)) return t.etat3;   // un autre site : SA lecture dit la case
  const l = t.ligne;
  if (l) {
    if (annulesTx && annulesTx.has(String(t.cle))) return 'annules';
    const s = l.statut;
    if (STATUTS_ANNULES.has(s) && !(s === 'renvoyer' && l.etape && l.etape.litige)) return 'annules';
    if (s === 'arrive') return 'finalises';
    return 'cours';
  }
  return 'cours';   // un autre site sans case lue : en cours (« pas su » n'est jamais « finalisé »)
}

// Le partage complet. `tuiles` : TOUS les achats (Vinted et autres sites) ; `colis` : les colis des points (`colisVitrine`) —
// { cle, tx, compte } ; `annulesTx` : Set | null. Rend { cours, finalises, annules, retirer, verif, n: {…}, total }.
//   · retirer : les colis COMPTÉS à retirer (la règle des points), hors ceux d'un achat annulé par SON n° ;
//   · verif   : les colis « à vérifier » de la même règle, hors annulés — sous En cours, repliés, jamais « à retirer » ;
//   · un achat dont le colis est au point (retirer ou verif) est montré PAR SON COLIS (une fois) : sa tuile s'efface ;
//   · n.cours = colis à retirer + colis à vérifier + tuiles en cours ; total = n.cours + n.finalises + n.annules.
export function troisCases({ tuiles = [], colis = [], annulesTx = null } = {}) {
  const annules = new Set(annulesTx ? [...annulesTx].map(String) : []);
  const cases = new Map();
  for (const t of tuiles || []) { const c = caseDeTuile(t, annules); if (!c) continue; cases.set(t, c); if (c === 'annules' && t.ligne) annules.add(String(t.cle)); }
  const horsAnnule = (c) => !(c && c.tx && annules.has(String(c.tx)));
  const retirer = (colis || []).filter((c) => c && c.compte && horsAnnule(c));
  const verif = (colis || []).filter((c) => c && !c.compte && horsAnnule(c));
  const txColis = new Set([...retirer, ...verif].map((c) => (c.tx ? String(c.tx) : '')).filter(Boolean));
  const out = { cours: [], finalises: [], annules: [] };
  for (const [t, c] of cases) { if (t.ligne && txColis.has(String(t.cle))) continue; out[c].push(t); }
  const n = { cours: retirer.length + verif.length + out.cours.length, finalises: out.finalises.length, annules: out.annules.length };
  return { ...out, retirer, verif, n, total: n.cours + n.finalises + n.annules, annulesTx: annules };
}

// SON dernier choix (une commodité de CE navigateur : jamais une donnée) ; rien de lisible ⇒ « En cours ».
export function lireCaseAchats() {
  try { const v = typeof localStorage !== 'undefined' ? localStorage.getItem(CLE_CASE) : null; return CASES_ACHATS.includes(v) ? v : CASE_DEFAUT; } catch (_) { return CASE_DEFAUT; }
}
export function ecrireCaseAchats(v) {
  try { if (CASES_ACHATS.includes(v) && typeof localStorage !== 'undefined') localStorage.setItem(CLE_CASE, v); } catch (_) { /* rien : le choix vaut pour cette visite */ }
}
