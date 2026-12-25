// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  L'AIDE DE L'EXTENSION, CONSULTABLE HORS LIGNE (23 déc., idée 8 de « Les 8 » — validée par Julien)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Les questions qu'on se pose devant l'extension (« Pourquoi elle s'est arrêtée ? », « Captcha », « Plafonds »…), écrites
// d'après le VRAI comportement du code (chaque réponse cite une règle de background.js / CLAUDE.md §3 — la passation
// docs/passation/2026-12-23-ext-conseils.md dit d'où vient chaque chiffre). Aucune IA, aucun réseau : du texte.
// UNE SOURCE, deux endroits :
//   · l'app : Paramètres → Aide → « Aide de l'extension » (./AideExtension.jsx), textes par tr() (clés `aidext.<id>.q|r`) ;
//   · le panneau de l'extension : Paramètres → L'extension → Aide — le bloc <aide-extension-donnees> de
//     vinted-sync-extension/vrm-ui.js est RECOPIÉ de ces textes (5 langues) par `node scripts/audit-ext-conseils.cjs --recopie` ;
//     l'audit refuse une copie qui diffère.
// LE DÉLAI DE RÉPONSE : une seule constante (`REPONSE_SOUS_HEURES`), affichée « Réponse sous 24 h » ; le lien Discord
// seulement si src/contact.js en a un (`discordLien()`), sinon rien.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
export const REPONSE_SOUS_HEURES = 24;

// L'ordre d'affichage. Chaque id a sa question et sa réponse (`aidext.<id>.q`, `aidext.<id>.r`) dans les 5 langues.
// (24 déc., sans-meilleure-heure — décision de Julien du 23 déc.) la question `heures` (« meilleure heure ») est RETIRÉE : ne pas la remettre.
export const QUESTIONS = Object.freeze(['arret', 'captcha', 'ralentir', 'plafonds', 'compte', 'republier', 'programmer', 'favoris', 'offres', 'baisse', 'passu', 'importer']);

// Minuscules, sans accents ni ponctuation (« Pourquoi s'est-elle arrêtée ? » ⇒ « pourquoi s est elle arretee »).
export const normaliser = (t) => String(t == null ? '' : t).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// La recherche : chaque mot tapé (2 lettres au moins) doit se trouver au DÉBUT d'un mot de la question ou de la réponse.
// La question compte plus que la réponse (rang). Rien tapé ⇒ toutes, dans l'ordre. `entrees` : [{ id, q, r }].
export function chercher(entrees, texte) {
  const L = Array.isArray(entrees) ? entrees : [];
  const mots = normaliser(texte).split(' ').filter((m) => m.length >= 2);
  if (!mots.length) return L.slice();
  const out = [];
  L.forEach((e, i) => {
    const q = ' ' + normaliser(e.q) + ' ', r = ' ' + normaliser(e.r) + ' ';
    let score = 0;
    for (const m of mots) { if (q.includes(' ' + m)) score += 3; else if (r.includes(' ' + m)) score += 1; else return; }
    out.push({ e, score, i });
  });
  return out.sort((a, b) => b.score - a.score || a.i - b.i).map((x) => x.e);
}
