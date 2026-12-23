// ════════════════════════════════════════════════════════════════════════════
//  LES CASES D'ACHATS (10 déc. 2026) — module PUR (exécuté par scripts/audit-achats-trois-etats.cjs, avec mutations).
//  Julien (matin) : « je veux un achat finalisé, achat en cours et achat annulé. Ce n'est pas encore le cas, il y a des achats
//  annulés dans les achats à retirer. Et oui, mais aussi les retirer, ou avec les en cours ».
//  Julien (après-midi) : « des achats annulés, en attente, en retour, des litiges aussi ; des onglets pour chaque cas […]
//  retour va avec litige ».
//  QUATRE cases. Chaque achat est dans UNE case (la somme des quatre = le total montré) :
//    · « cours »     — payé, en route, au point relais (les colis à retirer d'abord, avec le point, le code, la date) ;
//    · « finalises » — arrivé / commande finalisée (SA ligne le dit : son statut lu, jamais deviné) ;
//    · « annules »   — annulé ou remboursé SANS retour ni litige : par SON n° de transaction (les lignes « annulé » du bloc,
//                      src/annulesRetours.js) ou par SA ligne ;
//    · « retours »   — Retours et litiges : à renvoyer (retour demandé, bordereau de retour reçu), litige ouvert, colis pas
//                      retiré reparti chez le vendeur (« X € à revenir » tant qu'il n'est pas remboursé). (14 déc.) UN
//                      REPARTI REMBOURSÉ VA DANS « ANNULÉS » (Julien). Le retour se prouve par SON n° (`retoursTx` : les lignes « retour » du
//                      bloc) ou par SA ligne (`etape.retour`, `etape.litige`, `etape.nonRetire`) ; il PRIME sur l'annulation.
//  ⚠️ UN ACHAT ANNULÉ OU EN RETOUR N'EST JAMAIS « À RETIRER » : un colis du point relais dont le n° de transaction (SON identité,
//  posée par `rangeeRetrait` — jamais le titre, le lieu ou la date) est celui d'un tel achat sort des colis à retirer. Un colis
//  sans identité reste ce que la règle des points dit (src/retraitPreuves.js, inchangée) : compté, ou « à vérifier » — jamais caché.
//  Un litige SEUL (rien de renvoyé, rien de reparti) ne retire pas son colis du point : montré par son colis, sous En cours.
//  Aucune règle d'état ici : le statut de chaque ligne vient de `categorieAchat` (src/achatsColis.js) sur `etapeAchat`, les
//  annulés de `achatAnnule` (src/registres.js) et des retours prouvés ; les autres sites publient leur case (`etat3`).
//  (Le nom du fichier et de `troisCases` garde « trois » : les imports d'avant.)
// ════════════════════════════════════════════════════════════════════════════

// Les cases, SON dernier choix et la garde de la copie vivent dans src/achats/caseAchats.js (léger : lu au démarrage).
import { CASES_ACHATS, CASE_DEFAUT, lireCaseAchats, ecrireCaseAchats, copieDAutreCase } from './caseAchats.js';
export { CASES_ACHATS, CASE_DEFAUT, lireCaseAchats, ecrireCaseAchats, copieDAutreCase };

// Les statuts de ligne (`categorieAchat`) d'un retour : à renvoyer (litige compris), reparti chez le vendeur.
const STATUTS_RETOUR = new Set(['retourne', 'renvoyer']);
// SA ligne dit-elle un retour ou un litige ? (`etapeAchat` : `retour` = à renvoyer, `litige`, `nonRetire` = pas retiré, reparti —
// « retourne » tant que l'argent n'est pas revenu, « rembourse » ensuite : le retour remboursé reste un retour.)
// (14 déc., Julien : « si c'est marqué remboursé tu les classes dans achat annulé ») Un colis pas retiré, reparti ET remboursé
// (`nonRetire === 'rembourse'`, prouvé) n'est plus un retour : il est dans « Annulés ». Seul « retourne » (l'argent attendu) reste ici.
export const ligneEnRetour = (l) => !!l && (STATUTS_RETOUR.has(l.statut) || !!(l.etape && (l.etape.retour || l.etape.litige || (l.etape.nonRetire && l.etape.nonRetire !== 'rembourse'))));
// Un litige SEUL (rien de renvoyé, rien de reparti) : son colis, s'il est encore au point, reste à retirer.
const litigeSeul = (l) => !!(l && l.etape && l.etape.litige && !l.etape.nonRetire && l.statut !== 'retourne');
// La sorte d'un retour, pour l'en-tête de son groupe : 'litige' · 'renvoyer' · 'reparti'.
export const sorteRetour = (l) => (!l ? 'reparti' : l.etape && l.etape.litige ? 'litige' : l.statut === 'renvoyer' || (l.etape && l.etape.retour) ? 'renvoyer' : 'reparti');

// La case d'UNE tuile de la vitrine (src/natif/ecrans/AchatsVitrine.jsx) : { cle, site, cat, ligne: { statut, etape } | null, etat3 }.
// `annulesTx` : Set des n° de transaction annulés par identité ; `retoursTx` : Set des n° en retour par identité (le retour prime sur
// l'annulation du bloc ; l'état lu de SA ligne prime sur les deux).
export function caseDeTuile(t, annulesTx = null, retoursTx = null) {
  if (!t) return null;
  if (t.etat3 && CASES_ACHATS.includes(t.etat3)) return t.etat3;   // un autre site : SA lecture dit la case
  const l = t.ligne;
  if (l) {
    // SA ligne d'abord (son état lu) : un retour ou un litige qu'elle dit ⇒ Retours ; une commande qu'elle dit ANNULÉE ⇒ Annulés, même
    // si son colis, arrivé au point, est reparti chez le vendeur (le bloc le dit « reparti » : c'est l'effet de l'annulation, pas un
    // retour qu'il a demandé — mesuré au banc, « Canceled. Refund processed. » au point relais). Ensuite seulement les n° du bloc.
    if (ligneEnRetour(l)) return 'retours';
    if (l.statut === 'annule') return 'annules';
    if (retoursTx && retoursTx.has(String(t.cle))) return 'retours';
    if (annulesTx && annulesTx.has(String(t.cle))) return 'annules';
    if (l.statut === 'arrive') return 'finalises';
    return 'cours';
  }
  return 'cours';   // un autre site sans case lue : en cours (« pas su » n'est jamais « finalisé »)
}

// Le partage complet. `tuiles` : TOUS les achats (Vinted et autres sites) ; `colis` : les colis des points (`colisVitrine`) —
// { cle, tx, compte } ; `annulesTx`, `retoursTx` : Set | null. Rend { cours, finalises, annules, retours, retirer, verif, n, total }.
//   · retirer : les colis COMPTÉS à retirer (la règle des points), hors ceux d'un achat annulé ou en retour par SON n° ;
//   · verif   : les colis « à vérifier » de la même règle, hors ceux-là — sous En cours, repliés, jamais « à retirer » ;
//   · un achat dont le colis est au point (retirer ou verif) est montré PAR SON COLIS (une fois) : sa tuile s'efface ;
//   · n.cours = colis à retirer + colis à vérifier + tuiles en cours ; total = la somme des quatre cases.
export function troisCases({ tuiles = [], colis = [], annulesTx = null, retoursTx = null } = {}) {
  const retours = new Set(retoursTx ? [...retoursTx].map(String) : []);
  const annules = new Set(annulesTx ? [...annulesTx].map(String).filter((x) => !retours.has(x)) : []);   // le retour prime
  const fermes = new Set([...annules, ...retours]);   // les n° dont le colis n'est plus à retirer
  const cases = new Map();
  for (const t of tuiles || []) {
    const c = caseDeTuile(t, annules, retours); if (!c) continue; cases.set(t, c);
    if (!t.ligne) continue;
    const k = String(t.cle);
    if (c === 'annules') { annules.add(k); fermes.add(k); }
    else if (c === 'retours') { if (retours.has(k) || !litigeSeul(t.ligne)) fermes.add(k); retours.add(k); }
  }
  const horsFerme = (c) => !(c && c.tx && fermes.has(String(c.tx)));
  const retirer = (colis || []).filter((c) => c && c.compte && horsFerme(c));
  const verif = (colis || []).filter((c) => c && !c.compte && horsFerme(c));
  // (21 déc.) + `txLie` : l'achat que SA carte relie par une autre identité (conversation, transaction, code) sans le même n° de suivi —
  // la carte ne le NOMME pas (Julien : « pas de n°, pas d'article »), mais sa tuile ne fait pas un second colis à côté.
  const txColis = new Set([...retirer, ...verif].flatMap((c) => [c.tx ? String(c.tx) : '', c.txLie ? String(c.txLie) : '']).filter(Boolean));
  const out = { cours: [], finalises: [], annules: [], retours: [] };
  for (const [t, c] of cases) { if (t.ligne && txColis.has(String(t.cle))) continue; out[c].push(t); }
  const n = { cours: retirer.length + verif.length + out.cours.length, finalises: out.finalises.length, annules: out.annules.length, retours: out.retours.length };
  return { ...out, retirer, verif, n, total: n.cours + n.finalises + n.annules + n.retours, annulesTx: annules, retoursTx: retours };
}
