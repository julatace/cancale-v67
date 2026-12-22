// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LES GESTES DE L'ONGLET D'UN SITE (22 déc. 2026, lot lbc-vc-niveau — §2.11 « les mêmes gestes »)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Avant : l'onglet Vinted avait « Republier », « Favoris », « Réglages » ; Leboncoin et Vestiaire n'avaient que « Réglages ».
// Or les deux gestes existent déjà dans l'extension :
//   · Leboncoin « Republier » : le lien du panneau page « annonces », action « republier » (l'action pré-choisie du menu ;
//     avec des ids, SA confirmation « sans retour » — vrm-badge.js `lireLienPanneau`, capacité `lbcrepublier` 5.539) ;
//   · Vestiaire « J'aime » : le lien du panneau page « favoris » (messages aux J'aime, capacité `vcaimes`).
// Ils passent par LA porte (`peutAgir`, voie « panneau ») : extension connectée à CE compte VRM, un onglet du site, à jour.
// Porte fermée ⇒ le bouton reste VISIBLE, éteint, avec la raison de la porte (jamais caché, rien n'est envoyé).
// Vinted garde ses écrans de l'app (Republier, Favoris), qui jugent la porte eux-mêmes.
//
// Module PUR : `juger(site, compte, geste, par)` est la porte (src/agir/porte.js `agirMaintenant`), passée par l'écran ;
// scripts/audit-lbc-vc-niveau.cjs l'exécute avec une porte simulée.

export const GESTES_SITE = Object.freeze({
  vinted: Object.freeze([
    Object.freeze({ cle: 'republier', icone: 'repub', libelle: 'esc2.g.republier', vue: 'republier' }),
    Object.freeze({ cle: 'favoris', icone: 'coeur', libelle: 'esc2.g.favoris', vue: 'favoris' }),
    Object.freeze({ cle: 'reglages', icone: 'action', libelle: 'esc2.g.reglages', vue: 'automatisations' }),
  ]),
  leboncoin: Object.freeze([
    Object.freeze({ cle: 'republier', icone: 'repub', libelle: 'esc2.g.republier', panneau: { page: 'annonces', action: 'republier' }, geste: 'republier' }),
    Object.freeze({ cle: 'reglages', icone: 'action', libelle: 'esc2.g.reglages', vue: 'automatisations' }),
  ]),
  vestiaire: Object.freeze([
    Object.freeze({ cle: 'aimes', icone: 'coeur', libelle: 'esc2.g.aimes', panneau: { page: 'favoris' }, geste: 'favoris' }),
    Object.freeze({ cle: 'reglages', icone: 'action', libelle: 'esc2.g.reglages', vue: 'automatisations' }),
  ]),
});

// Rend [{ cle, icone, libelle, vue?, panneau?, ok, verdict }] : un geste par le panneau est `ok` seulement si la porte dit oui ;
// porte absente ou muette ⇒ éteint (« pas su » ne vaut pas « oui »). Un geste vers un écran de l'app est toujours allumé.
export function gestesSite(site, juger) {
  const L = GESTES_SITE[site] || [];
  return L.map((g) => {
    if (!g.panneau) return { ...g, ok: true, verdict: null };
    let v = null;
    try { v = typeof juger === 'function' ? juger(site, '*', g.geste, 'panneau') : null; } catch (_) { v = null; }   // le geste = celui que juge ouvrirPanneau (gesteDuPanneau)
    const ok = !!(v && v.ok === true);
    return { ...g, ok, verdict: v || { ok: false, raison: 'lecture', cle: 'agir.raison.lecture', vars: {} } };
  });
}
