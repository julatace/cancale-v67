// ════════════════════════════════════════════════════════════════════════════
//  « OFFRES ACCEPTÉES SEULES » — UN écran, un interrupteur par site et par compte (4 déc. 2026, chantier F1)
// ════════════════════════════════════════════════════════════════════════════
// Une offre au-dessus de SON prix mini est acceptée seule, quand IL l'a allumé, sur Vinted, Leboncoin, Vestiaire et eBay.
// Tout est ÉTEINT par défaut ; allumer demande SA confirmation (« une offre acceptée vend la paire ») ; éteindre ne
// demande rien (§2.10). Pas de prix mini ⇒ rien (chaque moteur le tient lui-même : `autoAccepterOffres` sur Vinted,
// `oasDecision` avec `plancherDe === 'mini'` sur Leboncoin / Vestiaire, `seuilMiniEbay` sur eBay).
// Les CLÉS écrites (la même source que les moteurs, §11) :
//   · Vinted    `vinted_offres_auto` (true / false — un réglage pour tous ses comptes, la ligne `vrm_reglages_auto`) ;
//   · Leboncoin `vrm_offres_auto_sites.comptes['lbc:{compte}'].accepter` (au prix mini, `pct: 100`) ;
//   · Vestiaire `vrm_offres_auto_sites.comptes['vc:{compte}'].accepter` ;
//   · eBay      le moteur `seuil` des automatismes eBay du compte (route `autoregler`, confirmation vérifiée au serveur).
// Ce fichier est la RÈGLE seule (aucun accès réseau, aucun React) ; scripts/audit-offres-un-ecran.cjs l'exécute.
// ════════════════════════════════════════════════════════════════════════════
import { oasCle, oasReglage, oasAvecReglage, OAS_CLE } from '../offresAutoSites.js';
import { reglagesCompte } from '../ebay/automatismes.js';

export const SITES_OAS = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);
export const CLE_VINTED = 'vinted_offres_auto';
export { OAS_CLE };

// L'état d'UN interrupteur : true · false · null (pas su : la lecture a raté) · undefined (en cours).
// `ebay` : { [ref]: reglages | null | undefined }.
export function lignesOffresAuto({ vinted, oas, comptesLbc, comptesVc, comptesEbay, ebay } = {}) {
  const out = [];
  out.push({ site: 'vinted', cle: CLE_VINTED, compte: '', nom: '', actif: vinted === true ? true : vinted === false ? false : null });
  for (const [site, liste] of [['leboncoin', comptesLbc], ['vestiaire', comptesVc]]) {
    if (liste === undefined) { out.push({ site, cle: '', compte: '', nom: '', actif: undefined, attente: true }); continue; }
    if (!Array.isArray(liste)) { out.push({ site, cle: '', compte: '', nom: '', actif: null, pasLu: true }); continue; }
    if (!liste.length) { out.push({ site, cle: '', compte: '', nom: '', actif: false, aucun: true }); continue; }
    for (const c of liste) {
      const cle = c && !c.nonIdentifie ? oasCle(site, c.id) : '';
      out.push({ site, cle, compte: c ? String(c.id || '') : '', nom: c && c.nom ? String(c.nom) : '', nonIdentifie: !cle,
        actif: !cle ? false : oas === undefined ? undefined : oas === null ? null : oasReglage(oas, cle).accepter.actif });
    }
  }
  if (comptesEbay === undefined) out.push({ site: 'ebay', cle: '', compte: '', nom: '', actif: undefined, attente: true });
  else if (!Array.isArray(comptesEbay)) out.push({ site: 'ebay', cle: '', compte: '', nom: '', actif: null, pasLu: true });
  else if (!comptesEbay.length) out.push({ site: 'ebay', cle: '', compte: '', nom: '', actif: false, aucun: true });
  else for (const c of comptesEbay) {
    const ref = String((c && (c.ref || c.id)) || 'principal');
    const r = ebay ? ebay[ref] : undefined;
    out.push({ site: 'ebay', cle: 'ebay:' + ref, compte: ref, nom: c && c.nom ? String(c.nom) : '', principal: !!(c && c.principal),
      actif: r === undefined ? undefined : r === null ? null : reglagesCompte(r).seuil.actif });
  }
  return out;
}

// SON geste sur une rangée. `allumer` : la position voulue ; `confirme` : SON « Oui » (exigé pour allumer, jamais pour
// éteindre). Rend { refus } ou ce qu'il faut écrire : { cle, valeur } (une clé de l'app) · { ebay: { compte, reglages } }.
export function gesteOffresAuto(l, allumer, { oas = null, confirme = false } = {}) {
  if (!l || typeof allumer !== 'boolean') return { refus: 'invalide' };
  if (typeof l.actif !== 'boolean') return { refus: 'pas-su' };              // jamais une écriture sur un état pas lu
  if (l.actif === allumer) return { refus: 'deja' };
  if (allumer && confirme !== true) return { refus: 'confirmer' };
  if (l.site === 'vinted') return { cle: CLE_VINTED, valeur: allumer };
  if (l.site === 'leboncoin' || l.site === 'vestiaire') {
    if (!/^(lbc|vc):/.test(String(l.cle))) return { refus: 'invalide' };
    const r = oasAvecReglage(oas, l.cle, 'accepter', allumer ? { actif: true, pct: 100 } : { actif: false }, confirme === true);
    return r.refus ? { refus: r.refus } : { cle: OAS_CLE, valeur: r.v };
  }
  if (l.site === 'ebay') {
    if (!/^ebay:/.test(String(l.cle))) return { refus: 'invalide' };
    return { ebay: { compte: l.compte, reglages: { seuil: { actif: allumer } }, confirme: allumer } };
  }
  return { refus: 'invalide' };
}
