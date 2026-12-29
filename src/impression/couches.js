// ── LES COUCHES DE L'IMPRESSION (16 nov., lot tampons-parametres) ──────────────
// Un bordereau s'imprime seul depuis la FICHE d'une vente (rangée ⇒ fiche ⇒ « ⋯ » ⇒
// « Imprimer le bordereau ») : la fiche est à 9000, sa feuille « ⋯ » à 9100
// (src/design/fiche-d.css). « Bordereau prêt » était à 1250 : il s'ouvrait SOUS la
// fiche, invisible, et son « Imprimer » ne se touchait pas (banc tampons-apercu, B3).
// Ordre d'origine (les nombres ont monté de 10 000 le 28 déc., voir plus bas) : fiche 9000 < « ⋯ » 9100 < Bordereau prêt 9200 < l'aperçu avant impression
// 9300 (« Déplacer le tampon » l'ouvre PAR-DESSUS « Bordereau prêt ») < la
// visionneuse du PDF 9500 (« Imprimer » sur ordinateur) < « Mon compte » 10000 <
// confirmations 20000 (Z_CONFIRMATION, App.jsx).
// ⚠️ (28 déc., v18) Au téléphone la fiche d'une vente est une page poussée (18000, natif.css `.n-poussee`) et son « ⋯ » une feuille
// (19000, `.n-feuille-couche`) : à 9200, « Bordereau prêt » s'ouvrait DERRIÈRE elles (« Imprimer » ne faisait rien, à l'écran). Le même
// ordre, au-dessus de ces deux couches et sous la visionneuse (19999, src/Visionneuse.jsx) et les confirmations (20000).
export const Z_BORD_PRET = 19200;
export const Z_APERCU_IMPRESSION = 19300;
// (22 déc.) La carte « une seule face » s'ouvre PAR-DESSUS la visionneuse (9500) au premier « Imprimer », sous
// « Mon compte » (10000) et les confirmations (20000).
export const Z_AIDE_RECTO = 19700;
