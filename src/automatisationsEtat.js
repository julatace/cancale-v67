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
