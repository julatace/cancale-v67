// ════════════════════════════════════════════════════════════════════════════
//  L'IA DE TON NAVIGATEUR — gratuite, sur l'appareil, sans aucune clé (28 nov. 2026, lot ia-sans-cle)
//  Julien (28 nov.) : « je ne veux pas avoir à mettre de clé, ni pour moi ni pour les utilisateurs, débrouille-toi ».
//  CLAUDE.md §2.9 : d'abord ce que le navigateur fait seul. Ici : l'API Prompt intégrée à Chrome (« Built-in AI »,
//  Gemini Nano), le global `LanguageModel` (l'ancien `window.ai.languageModel` est aussi reconnu). Le modèle tourne
//  SUR L'APPAREIL : rien ne part chez un tiers, rien ne se paie, aucune clé n'existe.
//
//  · `etatModele()` : 'disponible' (prêt) · 'telechargeable' (Chrome peut le télécharger, une fois, sur SON toucher)
//    · 'telechargement' (en cours) · 'absente' (Safari, Firefox, Orion, ancien Chrome, appareil trop petit).
//    « Pas su » (une exception) vaut 'absente' : jamais une promesse sur ce qu'on n'a pas vu.
//  · `ouvrirSession()` : crée la session (déclenche le téléchargement si besoin — il faut un geste de l'utilisateur),
//    la progression passe par `surProgres(0…1)`.
//  · `demanderJSON()` : un tour, sortie CONTRAINTE par un schéma JSON (`responseConstraint`) ; rend l'objet lu ou
//    null. L'appelant le VALIDE toujours avec son propre code (jamais affiché tel quel).
//  Sans modèle : chaque fonction a son moteur par règles (assistant guidé), et l'écran le dit.
// ════════════════════════════════════════════════════════════════════════════

// L'API du modèle, ou null. `w` remplaçable (audits, bancs).
export function apiModele(w = (typeof window !== 'undefined' ? window : null)) {
  try {
    if (!w) return null;
    if (w.LanguageModel && typeof w.LanguageModel.create === 'function') return w.LanguageModel;
    const anc = w.ai && w.ai.languageModel;
    if (anc && typeof anc.create === 'function') return anc;
  } catch (_) {}
  return null;
}

const LANGUES_MODELE = ['en', 'es', 'ja', 'fr', 'de', 'it'];
const optionsLangue = (langue) => {
  const l = LANGUES_MODELE.includes(langue) ? langue : 'en';
  return { expectedInputs: [{ type: 'text', languages: [l] }], expectedOutputs: [{ type: 'text', languages: [l] }] };
};
const ETATS = { available: 'disponible', readily: 'disponible', downloadable: 'telechargeable', 'after-download': 'telechargeable', downloading: 'telechargement' };

// L'état du modèle pour CETTE langue ; si la langue n'est pas prise en charge, l'état sans contrainte de langue
// (la sortie est de toute façon validée, et la consigne dit la langue).
export async function etatModele({ langue = 'fr', w } = {}) {
  const api = apiModele(w);
  if (!api) return 'absente';
  try {
    if (typeof api.availability === 'function') {
      let a = await api.availability(optionsLangue(langue));
      if (a === 'unavailable' || a === 'no') a = await api.availability();
      return ETATS[a] || 'absente';
    }
    if (typeof api.capabilities === 'function') { const c = await api.capabilities(); return ETATS[c && c.available] || 'absente'; }
  } catch (_) {}
  return 'absente';
}

// Ouvre une session. `systeme` : la consigne. `surProgres(x)` : 0…1 pendant un téléchargement. Rend la session ou null.
export async function ouvrirSession({ systeme = '', langue = 'fr', surProgres = null, signal, w } = {}) {
  const api = apiModele(w);
  if (!api) return null;
  const monitor = (m) => { try { m.addEventListener('downloadprogress', (e) => { if (surProgres) surProgres(Math.max(0, Math.min(1, Number(e.loaded) || 0))); }); } catch (_) {} };
  const base = { initialPrompts: systeme ? [{ role: 'system', content: systeme }] : [], monitor, ...(signal ? { signal } : {}) };
  try { return await api.create({ ...base, ...optionsLangue(langue) }); }
  catch (_) { try { return await api.create(base); } catch (_e) { return null; } }
}

// Le premier objet JSON d'un texte (le modèle peut l'entourer de ```json). L'objet ou null.
export function extraireJson(texte) {
  const t = String(texte == null ? '' : texte);
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b <= a || b - a > 40000) return null;
  try { const o = JSON.parse(t.slice(a, b + 1)); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (_) { return null; }
}

// Un tour, sortie contrainte par `schema`. Rend { ok: true, objet } ou { ok: false, raison: 'panne'|'forme' }.
export async function demanderJSON(session, texte, schema, { signal } = {}) {
  if (!session || typeof session.prompt !== 'function') return { ok: false, raison: 'panne' };
  let sortie;
  try { sortie = await session.prompt(String(texte || ''), { ...(schema ? { responseConstraint: schema } : {}), ...(signal ? { signal } : {}) }); }
  catch (_) { return { ok: false, raison: 'panne' }; }
  const o = extraireJson(sortie);
  return o ? { ok: true, objet: o } : { ok: false, raison: 'forme' };
}

export function fermerSession(session) { try { if (session && typeof session.destroy === 'function') session.destroy(); } catch (_) {} }

// ── LA PHOTO (9 déc., lot modeles-fiche-photo) ──────────────────────────────────────────────────────────────────────
// L'entrée IMAGE du Prompt API (multimodale) : DEMANDÉE à l'API, jamais supposée. true seulement si elle se dit
// disponible ou téléchargeable ICI ; « pas su » = false.
export async function imageDisponible({ w } = {}) {
  const api = apiModele(w);
  if (!api || typeof api.availability !== 'function') return false;
  try {
    const a = await api.availability({ expectedInputs: [{ type: 'text' }, { type: 'image' }] });
    return a === 'available' || a === 'downloadable' || a === 'downloading';
  } catch (_) { return false; }
}
// Une session qui lit les images, ou null.
export async function ouvrirSessionImage({ systeme = '', surProgres = null, w } = {}) {
  const api = apiModele(w);
  if (!api) return null;
  const monitor = (m) => { try { m.addEventListener('downloadprogress', (e) => { if (surProgres) surProgres(Math.max(0, Math.min(1, Number(e.loaded) || 0))); }); } catch (_) {} };
  try { return await api.create({ initialPrompts: systeme ? [{ role: 'system', content: systeme }] : [], monitor, expectedInputs: [{ type: 'text' }, { type: 'image' }] }); }
  catch (_) { return null; }
}
// Un tour texte + images, sortie contrainte par `schema`. Rend { ok: true, objet } ou { ok: false, raison: 'panne'|'forme' }.
export async function demanderJSONImage(session, texte, images, schema) {
  if (!session || typeof session.prompt !== 'function') return { ok: false, raison: 'panne' };
  const contenu = [{ type: 'text', value: String(texte || '') }, ...(Array.isArray(images) ? images : []).slice(0, 3).map((b) => ({ type: 'image', value: b }))];
  let sortie;
  try { sortie = await session.prompt([{ role: 'user', content: contenu }], schema ? { responseConstraint: schema } : {}); }
  catch (_) { return { ok: false, raison: 'panne' }; }
  const o = extraireJson(sortie);
  return o ? { ok: true, objet: o } : { ok: false, raison: 'forme' };
}

// ── (22 déc., lot ia-en-ligne ; revu le 22 déc., annonce-complete) QUEL MOTEUR ? — LA SEULE PORTE ─────────────────────
// Julien : l'IA de Chrome reste GRATUITE et illimitée ; l'IA en ligne (src/iaEnLigne.js) est un complément des offres
// payées, AUSSI sur téléphone (aucune exclusion d'appareil avant ce choix). L'ordre :
//   · Chrome seulement s'il est PRÊT ('disponible') ;
//   · sinon l'IA en ligne si elle est active (abonné payé, branchée, `enLigneActive`) — Chrome téléchargeable, en
//     téléchargement ou en panne compris ;
//   · sinon 'telecharger' si Chrome peut télécharger son modèle (proposé, sur SON toucher ; les règles en attendant) ;
//   · sinon les règles.
// `etatChrome` : la sortie d'`etatModele` ; `enLigne` : un booléen. Pur : aucun réseau (src/publier/moteurIA.js l'appelle).
export function choisirMoteur({ etatChrome = 'absente', enLigne = false } = {}) {
  if (etatChrome === 'disponible') return 'chrome';
  if (enLigne === true) return 'en-ligne';
  if (etatChrome === 'telechargeable' || etatChrome === 'telechargement') return 'telecharger';
  return 'regles';
}
