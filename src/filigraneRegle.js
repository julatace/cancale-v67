// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LE FILIGRANE D'UN ARTICLE QUI PART — LA RÈGLE (1er janv. 2027, lot v25-publier ; docs/passation/2027-01-01-publier-regles-filigrane.md)
//  Julien : « Faut pas que tu oublies le filigrane dans n'importe quelle situation. » Deux filigranes, jamais confondus :
//   · `reco`    : la marque INVISIBLE à clé (src/enAttente/filigraneCle.js), dans les photos du DOSSIER : elle reconnaît l'article.
//                 Réglage général « Marquer mes photos » (`vrm_marquer_photos`, allumé par défaut), offre Tout VRM ;
//   · `visible` : SON nom ou SON logo (src/filigraneVisible.js), par compte vendeur Vinted, éteint par défaut. L'extension le pose
//                 au moment d'envoyer, jamais dans le dossier : une photo rangée reste propre (eBay, autre compte, nouvel essai).
//  L'EXCEPTION d'un article (`fiche.filigrane` = { reco?, visible? }, chacun 'avec' | 'sans') gagne sur le réglage général ; absente ⇒
//  l'article suit le général. L'offre, elle, ne se contourne jamais par une exception.
//  Module PUR (aucun DOM, aucun import) : exécuté tel quel par scripts/audit-filigrane-chemins.cjs.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export const CHOIX_FILIGRANE = Object.freeze(['avec', 'sans']);
export const SORTES_FILIGRANE = Object.freeze(['reco', 'visible']);
export const choixFiligrane = (v) => (CHOIX_FILIGRANE.includes(v) ? v : '');

// L'exception rangée sur la fiche, propre : { reco?, visible? } ou null (aucune).
export function exceptionFiligrane(brut) {
  const o = brut && typeof brut === 'object' && !Array.isArray(brut) ? brut : {};
  const out = {};
  for (const k of SORTES_FILIGRANE) if (choixFiligrane(o[k])) out[k] = o[k];
  return Object.keys(out).length ? out : null;
}
// La marque de reconnaissance est-elle VOULUE sur cet article ? `general` : le réglage ; `offre` : SON offre la comprend.
export function marqueVoulue({ general = true, offre = false, exception = null } = {}) {
  if (!offre) return false;
  const e = exceptionFiligrane(exception);
  return e && e.reco ? e.reco === 'avec' : general !== false;
}
// Le filigrane visible est-il VOULU sur les photos Vinted de cet article ? `general` : le réglage de CE compte est allumé et montre
// quelque chose (`fvVisible`).
export function visibleVoulu({ general = false, exception = null } = {}) {
  const e = exceptionFiligrane(exception);
  return e && e.visible ? e.visible === 'avec' : general === true;
}
// Ce que l'extension de ce navigateur sait faire du filigrane visible de CET article.
//   `pose`    : extSait('filigranevisible') — elle le pose (5.824.0) ;
//   `parArticle` : elle lit l'exception d'un article (capacité 'filigranearticle', pas encore publiée).
// Rend '' (rien ne s'y oppose) ou la raison : 'ext-pose' (trop ancienne : elle enverrait SANS lui) · 'ext-article' (elle ignorerait
// l'exception) · 'vide' (« avec » demandé, mais ni texte ni logo réglés pour ce compte).
export function refusVisible({ general = false, montrable = general, exception = null, pose = 'ok', parArticle = false } = {}) {
  const e = exceptionFiligrane(exception), veut = visibleVoulu({ general, exception });
  if (veut && !montrable) return 'vide';
  if (veut && pose === 'retard') return 'ext-pose';
  if (e && e.visible && (e.visible === 'avec') !== (general === true) && !parArticle) return 'ext-article';
  return '';
}

// SITE PAR SITE, ce qui est posé (dit à l'écran, jamais deviné) : eBay refuse les filigranes visibles sur ses photos ; l'extension ne
// les pose pas encore sur Leboncoin et Vestiaire.
export const VISIBLE_PAR_SITE = Object.freeze({ vinted: true, ebay: false, leboncoin: false, vestiaire: false });
