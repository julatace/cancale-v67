// api/_lib/mention-tva.js
// ════════════════════════════════════════════════════════════════════════════
// LA MENTION À CÔTÉ DE CHAQUE PRIX (24 déc. 2026, proposition 65, validée par Julien : « TTC ou TVA non applicable à
// côté du prix, c'est obligatoire ou c'est absent, ok, oui, on fait »).
// Code de la consommation (art. L112-1, arrêté du 3 déc. 1987) : un prix proposé à un particulier s'affiche TTC ; un
// micro-entrepreneur en franchise de TVA écrit « TVA non applicable, art. 293 B du CGI ».
// LA SOURCE est public/legal/editeur.js (`tva`), la même que les pages légales et le serveur (api/_lib/mentions-legales.js) :
//   · le champ dit la franchise (« 293 B ») ⇒ 'franchise' ;
//   · tout le reste — un n° de TVA, un champ vide, le fichier pas lu (« pas su ») ⇒ 'ttc'. JAMAIS une franchise devinée.
// Les mots (5 langues) : clés `tva.mention.ttc` et `tva.mention.franchise` (src/i18n) ; l'extension a les siennes.
// JS pur : l'app, le serveur et les audits l'importent tels quels.
// ════════════════════════════════════════════════════════════════════════════
export const MENTIONS_TVA = Object.freeze(['ttc', 'franchise']);
export function mentionTvaDe(editeur) {
  const t = editeur && typeof editeur.tva === 'string' ? editeur.tva : '';
  return /293\s*B/i.test(t) && /non\s+applicable/i.test(t) ? 'franchise' : 'ttc';
}
