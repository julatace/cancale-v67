// ════════════════════════════════════════════════════════════════════════════
//  LA LANGUE DE L'ANNONCE (22 déc. 2026, décision de Julien — sa CORRECTION du même jour)
//  · Tout ce que VOIT le vendeur (questions, cartes de défauts, raisons, guide photo, « Prêt à publier ») : SA langue VRM (`tr()`).
//  · L'ANNONCE (titre, description, mots-clés) : PAR DÉFAUT la langue VRM du VENDEUR (`vrm_langue`).
//  · Réglage ÉTEINT par défaut (`vrm_annonce_langue_site` = true) : « Écrire l'annonce dans la langue du site Vinted du compte »
//    (vinted.it ⇒ italien, vinted.de ⇒ allemand, vinted.es ⇒ espagnol, vinted.co.uk ⇒ anglais, vinted.fr / .be ⇒ français).
//    Site inconnu ⇒ la langue du vendeur. Jamais deviné d'après l'acheteur.
// ════════════════════════════════════════════════════════════════════════════
export const LANGUES_ANNONCE = Object.freeze(['fr', 'en', 'es', 'it', 'de']);
export const CLE_LANGUE_SITE = 'vrm_annonce_langue_site';
const PAR_SITE = { fr: 'fr', be: 'fr', lu: 'fr', it: 'it', de: 'de', at: 'de', es: 'es', 'co.uk': 'en', uk: 'en', ie: 'en', com: 'en' };

// Le domaine (« www.vinted.de », « https://vinted.co.uk/… », « vinted.it ») ⇒ 'de' | 'en' | … ; inconnu ⇒ ''.
export function langueDuSite(domaine) {
  const d = String(domaine || '').toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
  const m = d.match(/vinted\.([a-z.]+)$/); if (!m) return '';
  return PAR_SITE[m[1]] || '';
}
// `vendeur` : la langue VRM du vendeur ; `reglage` : le réglage (true = langue du site) ; `domaine` : le site du compte.
export function langueAnnonce({ vendeur = 'fr', reglage = false, domaine = '' } = {}) {
  const lv = LANGUES_ANNONCE.includes(vendeur) ? vendeur : 'fr';
  if (reglage !== true) return lv;
  return langueDuSite(domaine) || lv;
}
export const NOM_LANGUE = Object.freeze({ fr: 'français', en: 'English', es: 'español', it: 'italiano', de: 'Deutsch' });
