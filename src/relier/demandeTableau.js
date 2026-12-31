// ── (30 déc., v18-relier-unique) LA demande du tableau « Relier achats et ventes » ─────────────────────────────────────────
// Julien : « quand on relie, je veux que ça ouvre le tableau avec les deux colonnes […] pas qu'il y ait 50 000 manières de
// relier. Il y en a une seule ». Tout « Relier » hors de l'écran Achats passe par ici : l'écran Achats prend la demande à son
// arrivée (`vrm:relier-ouvrir`, 15 s) et ouvre LE tableau posé sur l'article — `a:{annonce}`, `v:{vente}`, `ea:{fiche préparée}`
// (des identités, jamais un titre) ; `achat` : l'achat PROPOSÉ, choisi à gauche. Rien n'est relié sans SON toucher puis « Oui ».
// Module minuscule exprès : il ne tire aucune règle au chargement.
export const cibleFichePreparee = (id) => (id == null || String(id) === '' ? '' : 'ea:' + String(id));
export function demanderTableauRelier(demande) {
  try {
    window.__vrmRelierCible = { cible: '', achat: '', retour: '', filtre: '', rouvrirFiche: '', ...(demande || {}), at: Date.now() };
    window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=achats' }));
    setTimeout(() => { try { window.dispatchEvent(new Event('vrm:relier-ouvrir')); } catch (_) {} }, 300);
  } catch (_) {}
}
