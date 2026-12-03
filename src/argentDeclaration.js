// ═══════════════════════════════════════════════════════════════════════════
// ARGENT · « CE QUE JE DÉCLARE » ET L'ÉVOLUTION PAR MOIS (3 déc., lot argent-clair)
// ═══════════════════════════════════════════════════════════════════════════
// Julien, 3 déc. : « j'ai ma déclaration d'URSSAF à faire […] je ne sais pas du tout
// quoi déclarer […] il faut que ça soit l'argent que j'ai reçu, pas l'argent que j'ai
// vendu, parce que des fois il y a des litiges […] du 1er novembre au 31 ».
//
// AUCUNE RÈGLE D'ARGENT ICI (§5 « une règle par notion ») — ce fichier RANGE ce que
// les propriétaires disent déjà, passés en argument par l'écran (et par l'audit) :
//   · « à déclarer » d'un mois = `montantPeriodeUrssaf` sur la période d'UN mois
//     (`dueDuMois`), lu dans la ligne PUBLIÉE `vinted_urssaf_mois` (datée au
//     VERSEMENT, registre « J'ai déclaré » compris) — la règle de la carte
//     « Prochaine déclaration », du rappel du 1er et du serveur ;
//   · « reçu » d'un mois       = `recuPublieEntre` (la même ligne, `recu[ym]`, sa
//     fraîcheur, ses sources nommées) — la règle de « Reçu en {mois} » ;
//   · « vendu » d'un mois      = `bilanLignes` sur les lignes de `ventesFaites`
//     (date de VENTE) — la règle de « Vendu » ;
//   · « déclaré »              = le registre `vrm_urssaf_declare` (`moisDeclare`),
//     écrit sur SON clic seulement.
// Ce que ce module décide, et seulement ça :
//   · les ventes « sans date de versement » qui pèsent sur un mois sont celles
//     VENDUES au plus tard ce mois-là (une vente de décembre ne peut pas avoir été
//     versée en novembre) — comptées, nommées, jamais ajoutées au montant ;
//   · « au moins 0 € » ne se dit jamais (§5) : un minimum nul s'écrit « — » ;
//   · un mois à 0 € que l'historique lu ne couvre pas (aucune vente lue avant lui)
//     est « — », jamais 0 ;
//   · trois états : `undefined` en lecture · `null` pas su · valeur lue.
// Exécuté par scripts/audit-argent-declaration.cjs.
import { dueDuMois, bornesDuMois, moisFini, NomMois } from './moisBoucle.js';
import { moisRecents } from './dateParis.js';

const YM = /^\d{4}-(0[1-9]|1[0-2])$/;

// Les douze mois montrés : les 11 d'avant et celui en cours (mois de Paris), du plus ancien au plus récent.
export const douzeMois = (maintenant = Date.now()) => moisRecents(12, maintenant).slice().reverse();
// Le mois proposé d'abord : le dernier mois FINI (celui qu'on déclare).
export const moisADeclarerParDefaut = (maintenant = Date.now()) => moisRecents(2, maintenant)[1];

// Les ventes finalisées SANS date de versement qui peuvent appartenir au mois `ym` :
// celles vendues au plus tard ce mois-là (`aDater.parMois` = mois de VENTE → nombre),
// plus celles dont la date de vente n'est pas sue. Publication d'avant `parMois` ⇒ toutes.
export const aDaterJusqua = (ligne, ym) => {
  const ad = ligne && ligne.aDater && typeof ligne.aDater === 'object' ? ligne.aDater : null;
  const n = ad && Number(ad.n) > 0 ? Number(ad.n) : 0;
  if (!n) return 0;
  const pm = ad.parMois && typeof ad.parMois === 'object' && !Array.isArray(ad.parMois) ? ad.parMois : null;
  if (!pm) return n;
  let dated = 0, avant = 0;
  for (const [k, v] of Object.entries(pm)) {
    const c = Number(v) > 0 ? Number(v) : 0;
    dated += c;
    if (YM.test(k) && k <= ym) avant += c;
  }
  return avant + Math.max(0, n - dated);
};

// Le chiffre à déclarer du mois `ym`.
// regle : { montantPeriodeUrssaf, moisDeclare }
export function chiffreADeclarer({ ym, ligne, declare, taux, maintenant = Date.now(), regle } = {}) {
  const due = dueDuMois(ym);
  if (!due) return null;
  const base = { ym, nom: NomMois(ym), fini: moisFini(ym, maintenant) };
  // Le registre « déclaré » : pas encore lu ⇒ undefined (on n'affirme rien).
  const deja = declare === undefined ? undefined
    : !!(declare && typeof declare === 'object' && regle.moisDeclare(declare, ym));
  const noteDeclare = deja && declare[ym] ? { ca: Number.isFinite(Number(declare[ym].ca)) ? Number(declare[ym].ca) : null, at: declare[ym].at || null } : null;
  if (ligne === undefined) return { ...base, etat: 'encours', deja, noteDeclare };
  if (!ligne || !Array.isArray(ligne.mois)) return { ...base, etat: 'passu', raison: 'absente', deja, noteDeclare };
  const M = regle.montantPeriodeUrssaf(due, ligne, taux);
  const nADater = aDaterJusqua(ligne, ym);
  const nNonComptees = ligne.nonComptees && Number(ligne.nonComptees.n) > 0 ? Number(ligne.nonComptees.n) : 0;
  const atPub = typeof ligne.at === 'number' ? ligne.at : Date.parse(ligne.at || '');
  const avantFin = !(atPub >= bornesDuMois(ym).a.getTime());
  if (M.ca == null) return { ...base, etat: 'passu', raison: avantFin ? 'avantFin' : 'absente', deja, noteDeclare, nADater, nNonComptees };
  // « au moins 0 € » ne se dit jamais : un minimum nul est « — » et la raison est nommée.
  const valeur = M.partiel && !(M.ca > 0) ? null : M.ca;
  return { ...base, etat: 'lu', valeur, partiel: !!M.partiel, apayer: valeur == null ? null : M.apayer, nADater, nNonComptees, avantFin, deja, noteDeclare };
}

// Les douze mois : reçu (au versement) et vendu (à la vente), côte à côte.
// vendu : { lignes: [{ ts, eur }], manque: [] } | null (pas su) | undefined (lecture)
// regle : { recuPublieEntre, bilanLignes }
export function serieDouzeMois({ maintenant = Date.now(), ligne, vendu, regle } = {}) {
  const yms = douzeMois(maintenant);
  const lignesV = vendu && Array.isArray(vendu.lignes) ? vendu.lignes : null;
  const premiere = lignesV && lignesV.length ? Math.min(...lignesV.map((l) => Number(l.ts)).filter(Number.isFinite)) : null;
  const venduManque = !!(vendu && Array.isArray(vendu.manque) && vendu.manque.length);
  const courant = yms[yms.length - 1];
  return yms.map((ym) => {
    const { de, a } = bornesDuMois(ym);
    // L'historique lu couvre-t-il ce mois ? (une vente lue avant son début, ou c'est le mois en cours)
    const couvert = ym === courant || (premiere != null && premiere < de.getTime());
    let recu;
    if (ligne === undefined) recu = undefined;
    else {
      const R = regle.recuPublieEntre(ligne, { ym, complet: true }, maintenant);
      const nAD = R.valeur != null ? aDaterJusqua(ligne, ym) : 0;
      const partiel = !!R.partiel || nAD > 0;
      const v = R.valeur == null ? null : (R.valeur === 0 && (!couvert || partiel)) ? null : R.valeur;
      recu = { valeur: v, partiel: v != null && partiel, raison: R.raison || '', nADater: nAD };
    }
    let vd;
    if (vendu === undefined) vd = undefined;
    else if (!lignesV) vd = { valeur: null, partiel: false };
    else {
      const B = regle.bilanLignes(lignesV, de.getTime(), a.getTime() - 1);
      const v = B.eur === 0 && (!couvert || venduManque) ? null : Math.round(B.eur * 100) / 100;
      vd = { valeur: v, partiel: v != null && venduManque, n: B.n };
    }
    return { ym, nom: NomMois(ym), courant: ym === courant, fini: moisFini(ym, maintenant), recu, vendu: vd };
  });
}
