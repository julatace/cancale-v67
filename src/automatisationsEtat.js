// ── src/automatisationsEtat.js — l'état des automatisations, en UNE ligne (20 nov.) ─────────────
// Précision de Julien (20 nov.) : « les automatisations ne doivent pas forcément être dans l'application mais plutôt
// dans l'extension ». L'écran Automatisations de l'app est RETIRÉ ; Paramètres garde UNE rangée « Automatisations ·
// dans l'extension » qui ouvre le panneau (`page: 'automatisations'`) et dit, à droite, combien sont actives — LU dans
// les réglages que l'extension lit (jamais deviné ; une clé illisible ne compte pas). Rien n'est écrit d'ici.
//   offres auto      `vinted_offres_auto` === true
//   baisse par règle `vinted_baisse_regle.comptes[*].actif` (au moins un compte)
//   paliers          `vinted_offres_paliers.actif`
// Les messages aux favoris (mode automatique) vivent côté serveur : pas comptés ici (pas lus sans réseau).
import { REGLE_CLE } from './reglesAuto.js';
import { CLE_PALIERS, reglagesPaliers } from './negociationPaliers.js';

// (21 nov., lot journee-stats) Combien de types sont comptés ici : « N sur 3 » dans Statistiques · Pilotage (la même règle).
export const AUTOMATISATIONS_COMPTEES = 3;
// (12 déc., une-verite) L'état de CHAQUE automatisme (l'écran « Automatismes » les liste) : true allumé · false éteint ·
// null pas su (clé illisible). `automatisationsActives` en est le compte — une règle, deux lectures.
export function etatAutomatisations(load) {
  const lire = (f) => { try { return f() === true; } catch (_) { return null; } };
  return [
    { cle: 'offres', actif: lire(() => load('vinted_offres_auto', false)) },
    { cle: 'baisse', actif: lire(() => { const r = load(REGLE_CLE, null); return !!(r && r.comptes && typeof r.comptes === 'object' && Object.values(r.comptes).some((c) => c && c.actif === true)); }) },
    { cle: 'paliers', actif: lire(() => reglagesPaliers(load(CLE_PALIERS, null)).actif) },
  ];
}
export function automatisationsActives(load) {
  return etatAutomatisations(load).filter((a) => a.actif === true).length;
}

// (12 déc., une-verite, après la revue de #2041) LES QUATRE GROUPES DU PANNEAU DE L'EXTENSION (`AUTO_GROUPES6`, panneau simple
// de #2013) — mêmes noms, même ordre, mêmes réglages lus : l'écran « Automatismes » de l'app dit, par groupe, allumé · éteint ·
// pas su. Un groupe est ALLUMÉ si un de ses réglages lus l'est ; ÉTEINT seulement si TOUS ses réglages sont lus éteints ; sinon
// PAS SU. Les messages aux favoris en mode automatique vivent dans la file du serveur (`groupes[].auto.reglages.actif`), pas
// lus ici ⇒ ce groupe n'est jamais dit « éteint » (« pas su » ne vaut pas « non »). Les rangées sans interrupteur du panneau
// (réponses rapides, retirée partout) ne comptent pas, comme dans son résumé.
//   favoris    : (mode auto, serveur) · lotFavoris · favoris (filtres)          → `vinted_bleam.comptes[uid][section].actif`
//   offres     : agent · `vinted_offres_auto` · `vinted_offres_paliers.actif` · relanceOffres
//   baisse     : `vinted_baisse_regle.comptes[*].actif` · cycle · brouillonsAuto · sauvegarde · dressing
//   apresvente : bordereau · msgVente · msgFinalise · msgRelais · msgEvaluation · eval5 · stockAuto
export const GROUPES_AUTOMATISMES = Object.freeze([
  { cle: 'favoris', bleam: ['lotFavoris', 'favoris'], serveur: true },
  { cle: 'offres', bleam: ['agent', 'relanceOffres'], offres: true, paliers: true },
  { cle: 'baisse', bleam: ['cycle', 'brouillonsAuto', 'sauvegarde', 'dressing'], baisse: true },
  { cle: 'apresvente', bleam: ['bordereau', 'msgVente', 'msgFinalise', 'msgRelais', 'msgEvaluation', 'eval5', 'stockAuto'] },
]);
// `bleamDe(regle, uid)` : la règle de src/reglagesAutoLigne.js (passée par l'appelant : ce fichier reste sans dépendance lourde).
export function groupesAutomatismes(load, bleamDe) {
  const etat = etatAutomatisations(load);
  const de = (k) => (etat.find((a) => a.cle === k) || {}).actif;
  let bleam = null;   // { section: true|false } sur tous les comptes, ou null (pas lu)
  try {
    const b = load('vinted_bleam', null);
    if (b && typeof b === 'object' && b.comptes && typeof b.comptes === 'object' && typeof bleamDe === 'function') {
      bleam = {};
      for (const uid of Object.keys(b.comptes)) { const r = bleamDe(b, uid); for (const s of Object.keys(r)) bleam[s] = bleam[s] === true || (r[s] && r[s].actif === true); }
    }
  } catch (_) { bleam = null; }
  return GROUPES_AUTOMATISMES.map((g) => {
    const lus = [];
    for (const s of g.bleam) lus.push(bleam ? bleam[s] === true : null);
    if (g.offres) lus.push(de('offres'));
    if (g.paliers) lus.push(de('paliers'));
    if (g.baisse) lus.push(de('baisse'));
    if (g.serveur) lus.push(null);
    const n = lus.filter((v) => v === true).length;
    const actif = n > 0 ? true : lus.every((v) => v === false) ? false : null;
    return { cle: g.cle, actif, n };
  });
}

// (15 déc., revue parfaite C) LE compte des automatismes allumés, la règle de l'écran « Automatismes » : les groupes du panneau
// allumés ; aucun allumé mais un groupe PAS SU ⇒ null (jamais « 0 »). Paramètres → Extension disait « 0 automatisme actif » quand
// l'écran « Automatismes » disait « pas encore lu par l'extension » : deux règles pour une notion. Une seule, ici.
export function automatismesAllumes(load, bleamDe) {
  let liste = null; try { liste = groupesAutomatismes(load, bleamDe); } catch (_) { liste = null; }
  if (!Array.isArray(liste)) return null;
  const on = liste.filter((a) => a.actif === true).length;
  return on > 0 || liste.every((a) => a.actif === false) ? on : null;
}
