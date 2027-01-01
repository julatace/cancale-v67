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

// (22 déc., achats-ia ; unifié le 23 déc., train app 6) UNE règle, UNE source : `iaPermise` (plan-regle.js,
// `OFFRE_MINIMALE.ia`) sur le plan COURANT de l'app — `iaOuverte` (src/abonnement/porteIa.js ← planVentes ← la réponse
// du serveur), que porteIa.js POSE ici à son chargement (ce module n'importe rien : les bancs le copient seul).
// Gratuit et Extension (10 €) sans IA ; porte pas encore posée ou plan « pas su » ⇒ FERMÉ ; le propriétaire
// (`illimite`) et l'ancien solo gardés (audit-ia-offre-app). Aucune liste recopiée, aucun second « plan courant ».
let _porteIA = () => false;
export function poserPorteIA(f) { if (typeof f === 'function') _porteIA = f; }
export const iaPermiseParOffre = () => { try { return _porteIA() === true; } catch (_) { return false; } };
import { etatEnLigne } from './iaEnLigne.js';
// (27 déc., Julien : « On doit voir tout ce que l'IA fait ») LE TÉMOIN : ce que l'IA de CHROME a écrit ici est dit à celui que
// l'app pose (src/ia/temoin.js ⇒ le journal « Ce que l'IA a fait »). L'IA en ligne, elle, est notée par le serveur. Jamais attendu.
let _temoin = null;
export function poserTemoinIA(f) { _temoin = typeof f === 'function' ? f : null; }
const texteEntree = (e) => (typeof e === 'string' ? e : (Array.isArray(e) ? e : []).flatMap((m) => (m && Array.isArray(m.content) ? m.content.filter((c) => c && c.type === 'text').map((c) => c.value) : [m && m.content])).filter((x) => typeof x === 'string').join('\n'));
const imagesEntree = (e) => (Array.isArray(e) ? e : []).reduce((n, m) => n + (m && Array.isArray(m.content) ? m.content.filter((c) => c && c.type === 'image').length : 0), 0);
// Ce que CETTE session de Chrome fait (la sorte, l'article) : dit au journal, jamais deviné.
export function marquerSession(s, dit) { try { if (s && typeof s === 'object') s.vrmDit = dit; } catch (_) { /* rien */ } return s; }
export function direTemoin(entree, sortie, plus = null) { try { if (_temoin && typeof sortie === 'string' && sortie) _temoin({ donnees: texteEntree(entree), images: imagesEntree(entree), sortie, ...(plus || {}) }); } catch (_) { /* jamais bloquant */ } }

// L'API du modèle, ou null. `w` remplaçable (audits, bancs).
// (22 déc.) LA PORTE DU PLAN d'abord : Gratuit et Extension (10 €) n'ont AUCUNE IA (`iaPermise`, plan-regle.js) — null,
// comme un navigateur sans IA : chaque appelant retombe sur ses règles. `porte` remplaçable (audits).
export function apiModele(w = (typeof window !== 'undefined' ? window : null), porte = iaPermiseParOffre) {
  try {
    if (!porte()) return null;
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
export async function etatModele({ langue = 'fr', w, n, porte } = {}) {
  if (!chromePermisIci(n)) return 'absente';   // (22 déc. soir) l'IA de Chrome : à l'ordinateur seulement
  const api = porte ? apiModele(w, porte) : apiModele(w);   // (24 déc.) `porte` : celle des annonces offertes (src/abonnement/porteIaOffertes.js)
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
  if (!session.vrmTemoin) direTemoin(texte, sortie, session.vrmDit || null);
  const o = extraireJson(sortie);
  return o ? { ok: true, objet: o } : { ok: false, raison: 'forme' };
}

export function fermerSession(session) { try { if (session && typeof session.destroy === 'function') session.destroy(); } catch (_) {} }

// ── LA PHOTO (9 déc., lot modeles-fiche-photo) ──────────────────────────────────────────────────────────────────────
// L'entrée IMAGE du Prompt API (multimodale) : DEMANDÉE à l'API, jamais supposée. true seulement si elle se dit
// disponible ou téléchargeable ICI ; « pas su » = false.
export async function imageDisponible({ w, porte } = {}) {
  const api = porte ? apiModele(w, porte) : apiModele(w);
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
  if (!session.vrmTemoin) direTemoin([{ role: 'user', content: contenu }], sortie, session.vrmDit || null);
  const o = extraireJson(sortie);
  return o ? { ok: true, objet: o } : { ok: false, raison: 'forme' };
}

// ── (22 déc., lot ia-en-ligne ; revue du 22 déc.) QUEL MOTEUR ? — L'INTERFACE PARTAGÉE (stable) ───────────────────────
// Julien : l'IA de Chrome reste GRATUITE et illimitée ; l'IA en ligne (src/iaEnLigne.js) est un complément des offres
// payées. L'ordre, et rien d'autre :
//   1. l'IA de Chrome SEULEMENT si `availability()` vaut `available` (prête ICI : 'pret') — téléchargeable ou en
//      téléchargement ne suffit pas (un téléchargement de plusieurs Go n'est pas une réponse) ;
//   2. sinon l'IA en ligne si l'abonné a du CRÉDIT pour cette sorte (lu par `etatEnLigne`, 'credit') ;
//   3. sinon les règles.
//   Chrome qui échoue en cours d'appel ⇒ l'IA en ligne si elle est permise (`apiAvecRepli`).
// États (chaînes stables) :
//   chrome  : 'absent' | 'telechargeable' | 'telechargement' | 'pret'
//   enLigne : 'pas-abonne' | 'credit' | 'epuise' | 'pas-branchee' | 'pas-su' (lecture ratée : jamais « crédit »)
//   moteur  : 'chrome' | 'en-ligne' | 'regles'
const CHROME_DE = { disponible: 'pret', telechargeable: 'telechargeable', telechargement: 'telechargement', absente: 'absent' };
export const etatChromeCourt = (etat) => (CHROME_DE[etat] || (['pret', 'absent'].includes(etat) ? etat : 'absent'));
// L'état de l'IA en ligne pour une sorte ('annonce' | 'categorie' | 'reponse'), à partir de la réponse
// d'`etatEnLigne` (`null` = pas su). Illimité : 'credit' (le plafond caché, s'il est atteint, se dit à la demande).
export function etatIaEnLigne(etat, sorte = 'annonce') {
  if (etat == null || typeof etat !== 'object' || etat.ok !== true) return 'pas-su';
  if (etat.actif !== true) return 'pas-abonne';
  if (etat.branche !== true) return 'pas-branchee';
  if (etat.illimite === true) return 'credit';
  const c = sorte === 'reponse' ? etat.reponses : etat.annonces;
  if (!c || !Number.isFinite(Number(c.total)) || !Number.isFinite(Number(c.utilise))) return 'pas-su';
  return Number(c.utilise) < Number(c.total) ? 'credit' : 'epuise';
}
// Pur : aucun réseau. `etatChrome` : la sortie d'`etatModele` (ou sa forme courte) ; `enLigne` : la réponse
// d'`etatEnLigne` (objet), un état court ('credit'…), ou `true` (déjà vérifié « crédit » par l'appelant).
export function choisirMoteur({ etatChrome = 'absente', enLigne = null, sorte = 'annonce' } = {}) {
  if (etatChromeCourt(etatChrome) === 'pret') return 'chrome';
  const e = enLigne === true ? 'credit' : typeof enLigne === 'string' ? enLigne : etatIaEnLigne(enLigne, sorte);
  if (e === 'credit') return 'en-ligne';
  return 'regles';
}
// L'état des deux moteurs et le choix, en UNE fonction partagée (les écrans, les modules annonce / réponses).
// `lireEnLigne` : remplaçable (audits, bancs) ; par défaut `etatEnLigne({ fetcher, entetes })` de src/iaEnLigne.js.
// (22 déc. soir) L'IA de CHROME seulement à l'ordinateur : un téléphone ou une tablette (iPhone, iPad qui se dit Mac,
// Android) ⇒ Chrome « absente » ; l'IA en ligne, elle, reste ouverte par le plan. Pas de navigateur lisible ⇒ pas d'appareil fermé.
export function chromePermisIci(n = (typeof navigator !== 'undefined' ? navigator : null)) {
  try {
    if (!n) return true;
    if (n.userAgentData && n.userAgentData.mobile === true) return false;
    const ua = String(n.userAgent || '');
    if (/iPhone|iPad|iPod|Android|Mobile/i.test(ua)) return false;
    if (/Macintosh/.test(ua) && Number(n.maxTouchPoints) > 1) return false;
    return true;
  } catch (_) { return true; }
}
export async function etatMoteurs({ sorte = 'annonce', langue = 'fr', w, n, entetes, fetcher, lireEnLigne } = {}) {
  const lire = lireEnLigne || ((o) => etatEnLigne(o));
  const [brut, enLigneBrut] = await Promise.all([
    etatModele({ langue, w, n }).catch(() => 'absente'),
    Promise.resolve().then(() => lire({ entetes, fetcher })).catch(() => null),
  ]);
  const chrome = etatChromeCourt(brut);   // `etatModele` rend « absente » hors ordinateur (chromePermisIci)
  const enLigne = etatIaEnLigne(enLigneBrut, sorte);
  return { chrome, enLigne, moteur: choisirMoteur({ etatChrome: chrome, enLigne, sorte }), etatEnLigne: enLigneBrut == null ? null : enLigneBrut };
}
// Une API « comme Chrome » qui commence par Chrome et, si Chrome échoue en cours d'appel (création ou `prompt` qui
// rejette), passe à l'IA en ligne quand elle est PERMISE (`enLignePermise` : l'état 'credit'). La sortie passe toujours
// par les validations de l'appelant. `apiChrome` : `apiModele(w)` ; `fabriqueEnLigne()` : rend `apiEnLigne({...})`.
// `surRepli()` : prévenu une fois (l'écran peut dire « IA en ligne »).
const estAbandon = (e, o) => !!((o && o.signal && o.signal.aborted) || (e && (e.name === 'AbortError' || e.name === 'TimeoutError')));
export function apiAvecRepli({ apiChrome = apiModele(), fabriqueEnLigne = null, enLignePermise = false, surRepli = null, temoin = null } = {}) {   // `temoin` : { sorte, article } du journal
  const repliOk = enLignePermise === true && typeof fabriqueEnLigne === 'function';
  return {
    availability: async (o) => { try { if (apiChrome && typeof apiChrome.availability === 'function') { const a = await apiChrome.availability(o); if (a === 'available') return a; } } catch (_) {} return repliOk ? 'available' : 'unavailable'; },
    async create(opts = {}) {
      let sc = null;
      try { sc = apiChrome ? await apiChrome.create(opts) : null; } catch (_) { sc = null; }
      let se = null, passe = !sc;
      const enLigne = async () => {
        if (!repliOk) return null;
        if (!se) { se = await fabriqueEnLigne().create(opts); if (surRepli) { try { surRepli(); } catch (_) {} } }
        return se;
      };
      if (!sc && !repliOk) throw new Error('aucun-moteur');
      return {
        vrmTemoin: true,   // cette session dit elle-même ce que Chrome a écrit (demanderJSON ne le redit pas)
        async prompt(entree, o = {}) {
          if (sc && !passe) {
            // (29 déc., revue automatisations n° 29) Un ABANDON voulu par l'appelant (son délai, son annulation : `o.signal` levé, ou
            //    une AbortError) n'est PAS une panne de l'IA de Chrome : il remonte tel quel — jamais de repli en ligne (un crédit
            //    consommé pour une demande abandonnée), et la session garde l'IA de Chrome pour la suite.
            try { const s1 = await sc.prompt(entree, o); direTemoin(entree, s1, temoin); return s1; } catch (e) { if (!repliOk || estAbandon(e, o)) throw e; passe = true; }
          }
          if (estAbandon(null, o)) { const e = new Error('abandon'); e.name = 'AbortError'; throw e; }
          const s2 = await enLigne();
          if (!s2) throw new Error('aucun-moteur');
          return s2.prompt(entree, o);
        },
        destroy() { try { if (sc && sc.destroy) sc.destroy(); } catch (_) {} try { if (se && se.destroy) se.destroy(); } catch (_) {} },
      };
    },
  };
}
