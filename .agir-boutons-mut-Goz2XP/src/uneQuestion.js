// ═══════════════════════════════════════════════════════════════════════════
// « UNE QUESTION ? » — la règle (1er déc. 2026, lot aide-question)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (validé le 1er déc.) : un bouton « Une question ? », discret, partout, qui cherche dans l'aide existante (les
// fiches « Comment faire » de src/aideFiches.js, les questions fréquentes de src/aideEcrans.js, les vidéos de
// src/aideVideos.js, montrées par AideVideo) et propose LA bonne réponse en un toucher ; sinon « Écrire à VRM ». Aucune IA, aucun service :
// la recherche tolérante des fiches (`chercherAide`), et pour les questions fréquentes la même règle de mots.
// Module PUR : aucune lecture, aucune écriture.
// ═══════════════════════════════════════════════════════════════════════════
import { chercherAide, motsRequete, faqAide } from './aideFiches.js';

// Les questions fréquentes de chaque écran, à plat : { id, ecran, q, r }.
export function questionsFrequentes(AIDE_ECRANS) {
  const out = [];
  for (const [ecran, a] of Object.entries(AIDE_ECRANS || {})) (a && Array.isArray(a.questions) ? a.questions : []).forEach(([q, r], i) => out.push({ id: `q-${ecran}-${i}`, ecran, q, r }));
  return out;
}
// Une question fréquente répond-elle à la requête ? Tous les mots tapés doivent s'y trouver (début de mot accepté).
function couvre(mots, texte) {
  const sac = motsRequete(texte);
  return mots.every((m) => sac.some((w) => w === m || (m.length >= 3 && w.startsWith(m))));
}
// LA réponse et les autres : { meilleure, autres } où chaque élément est { sorte: 'fiche', f } ou { sorte: 'faq', x },
// avec `ecran` (la feuille y pose la vidéo de l'écran, s'il en a une : AideVideo). Une fiche qui trouve TOUS les mots passe avant une question
// fréquente ; une fiche « approchée » passe après. Requête vide ⇒ les plus posées (aucune « meilleure »).
export function reponsesQuestion({ fiches, AIDE_ECRANS, q, max = 6 }) {
  const mots = [...new Set(motsRequete(q))];
  const avecVideo = (e) => ({ ...e, ecran: e.sorte === 'fiche' ? e.f.ecran : e.x.ecran });
  if (!mots.length) return { meilleure: null, autres: faqAide(fiches).slice(0, 5).map((f) => avecVideo({ sorte: 'fiche', f })), vide: true };
  const fs = chercherAide(fiches, q, { max });
  const exactes = fs.filter((f) => !f.approx).map((f) => ({ sorte: 'fiche', f }));
  const approchees = fs.filter((f) => f.approx).map((f) => ({ sorte: 'fiche', f }));
  const faq = questionsFrequentes(AIDE_ECRANS).filter((x) => couvre(mots, x.q + ' ' + x.r)).map((x) => ({ sorte: 'faq', x }));
  const toutes = [...exactes, ...faq, ...approchees].slice(0, max).map(avecVideo);
  return { meilleure: toutes[0] || null, autres: toutes.slice(1), vide: false };
}
