// ═══════════════════════════════════════════════════════════════════════════
//  LES PLATEFORMES « BIENTÔT » : CACHÉES À L'ÉCRAN (30 déc. 2026, décision de Julien, lancement)
// ═══════════════════════════════════════════════════════════════════════════
// « Tu enlèves tout ce qui parle de Leboncoin et Vestiaire Collective. Tu gardes tout dans le code, mais il n'y a rien de
// visuellement présent dans l'application pour l'instant pour les utilisateurs. Hormis le fait que ça arrive. »
//
// L'INTERRUPTEUR, UN SEUL : PLATEFORMES_BIENTOT. Une plateforme listée ici
//   · n'a aucun onglet, aucune entrée de menu, aucun choix (nouveau compte, Publier partout, filtres, pastilles de compte),
//     aucune section de réglage, aucune étape de démarrage, aucune ligne de « Quoi de neuf », aucun badge — POUR TOUS,
//     le propriétaire de l'installation compris (src/plateformesOuvertesApp.js `ouvertesPour`) ;
//   · n'est NOMMÉE qu'une fois, là où une liste de plateformes est montrée (nouveau compte, Publier partout, la section
//     « Plateformes » des Réglages) : UNE ligne grisée, sans geste, « Bientôt : Leboncoin, Vestiaire Collective »
//     (src/natif/BientotLigne.jsx) ;
//   · garde ses données et son code : rien n'est effacé, rien ne sort d'un total (un total qui la compte la compte encore,
//     sans la nommer) ; l'extension ne fait rien en silence sur ses pages (copie : vinted-sync-extension/background.js et
//     vrm-ui.js, tenue identique par scripts/audit-plateformes-bientot.cjs --recopie).
// La rouvrir = la retirer de la liste ci-dessous, puis `node scripts/audit-plateformes-bientot.cjs --recopie`.
//
// Le bloc entre les balises est RECOPIÉ TEL QUEL dans l'extension : ne le modifier qu'ICI.
// <plateformes-bientot-regle>
const PLATEFORMES_BIENTOT = Object.freeze(['leboncoin', 'vestiaire']);
const NOMS_BIENTOT = Object.freeze({ leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective' });
// Le nom d'une plateforme quelle que soit l'écriture (« lbc », « vc », « plat_leboncoin », « espace_vestiaire »).
function plateformeBientotDe(site) {
  const s = String(site == null ? '' : site).trim().toLowerCase().replace(/\s+/g, '').replace(/^(plat_|espace_)/, '');
  if (s === 'leboncoin' || s === 'lbc') return 'leboncoin';
  if (s === 'vestiaire' || s === 'vc' || s === 'vestiairecollective') return 'vestiaire';
  return '';
}
function plateformeCachee(site) { const p = plateformeBientotDe(site); return !!p && PLATEFORMES_BIENTOT.includes(p); }
// </plateformes-bientot-regle>

export { PLATEFORMES_BIENTOT, NOMS_BIENTOT, plateformeBientotDe, plateformeCachee };
export const plateformeVisible = (site) => !plateformeCachee(site);
// Une liste (ou un Set) privée des plateformes cachées ; `null` (pas su) reste `null`. `cle(x)` : le site d'un élément.
export function filtrerVisibles(liste, cle = (x) => (x && typeof x === 'object' ? (x.site || x.id || x.plateforme || '') : x)) {
  if (liste == null) return liste;
  const l = [...liste].filter((x) => !plateformeCachee(cle(x)));
  return liste instanceof Set ? new Set(l) : l;
}
// Les noms montrés par la ligne « Bientôt » (dans l'ordre de l'interrupteur).
export const nomsBientot = () => PLATEFORMES_BIENTOT.map((p) => NOMS_BIENTOT[p] || p);
// Un TEXTE qui nomme une plateforme cachée (une ligne de « Quoi de neuf », une page d'aide) : il ne se montre pas.
const MOTS_CACHES = Object.freeze({ leboncoin: /leboncoin|le bon coin|\blbc\b/i, vestiaire: /vestiaire/i });
export const nommeCachee = (texte) => PLATEFORMES_BIENTOT.some((p) => MOTS_CACHES[p] && MOTS_CACHES[p].test(String(texte == null ? '' : texte)));

// (30 déc., lancement) Une liste « par plateforme » (Statistiques) : les lignes des plateformes cachées sont FONDUES en une seule
// ligne `nom` (« Autres sites ») — leur argent reste dans le total et dans la liste, sans les nommer. Rien de lu chez elles ⇒ aucune
// ligne (comme un site pas branché). Un montant pas complet (`auMoins`, ou un prix inconnu chez l'une) reste « au moins ».
export function regrouperCachees(lignes, nom) {
  const vues = [], cachees = [];
  for (const l of Array.isArray(lignes) ? lignes : []) (l && plateformeCachee(l.nom) ? cachees : vues).push(l);
  if (!cachees.length) return vues;
  const lues = cachees.filter((l) => l.ca != null && Number.isFinite(Number(l.ca)));
  if (!lues.length) return vues;
  const ca = Math.round(lues.reduce((t, l) => t + Number(l.ca) * 100, 0)) / 100;
  return [...vues, { nom, ca, note: '', auMoins: lues.some((l) => !!l.auMoins), groupe: true }];
}
