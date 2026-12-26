// LES CHEMINS DU PANNEAU DE L'EXTENSION (26 déc.) — un seul endroit pour les bancs.
//  · 12 déc. : « Automatisations » n'est plus un onglet : Paramètres → un GROUPE (`data-auto-groupe`) → une rangée
//    (`data-auto-choix`). File d'actions et Santé ne sont plus des pages non plus.
//  · 12 déc. : Paramètres est un MENU de sous-pages (`data-par-sous-b`).
//  Chaque pas est un VRAI toucher ; un pas introuvable rend `false` (le banc le dit), jamais une page forcée.
'use strict';
const GROUPE = { favoris: 'favoris', lot: 'favoris', favfiltres: 'favoris', offres: 'offres', paliers: 'offres', relance: 'offres', agent: 'offres', reponses: 'offres',
  baisse: 'baisse', cycle: 'baisse', brouillons: 'baisse', sauvegarde: 'baisse', dressing: 'baisse', retirer: 'ailleurs', stockauto: 'apresvente' };
const groupeDe = (choix) => (/^av-/.test(choix) ? 'apresvente' : GROUPE[choix]);
async function toucher(pg, sel, attente) {
  const fait = await pg.evaluate((s) => { const r = document.getElementById('vrm-badge').shadowRoot; const l = Array.from(r.querySelectorAll(s)); const b = l.find((x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden');   /* jamais un bouton caché */ if (!b) return false; b.click(); return true; }, sel);
  await pg.waitForTimeout(attente || 250);
  return fait;
}
async function ouvrirParametres(pg) {
  const sel = '.side6 [data-onglet-b="parametres"]';
  return (await toucher(pg, sel)) || ((await toucher(pg, '[data-vx-plus]')) && toucher(pg, sel));   // au téléphone : dans la feuille « Plus »
}
async function ouvrirGroupe(pg, groupe) { return (await ouvrirParametres(pg)) && toucher(pg, `[data-auto-groupe="${groupe}"]`); }
async function ouvrirAuto(pg, choix) { return (await ouvrirGroupe(pg, groupeDe(choix))) && toucher(pg, `[data-auto-choix="${choix}"]`); }
async function ouvrirSous(pg, sous) { return (await ouvrirParametres(pg)) && toucher(pg, `[data-par-sous-b="${sous}"]`); }
module.exports = { toucher, ouvrirParametres, ouvrirGroupe, ouvrirAuto, ouvrirSous, groupeDe };
