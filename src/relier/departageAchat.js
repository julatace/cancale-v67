// ════════════════════════════════════════════════════════════════════════════
//  « RELIER » — QUAND LES RÈGLES HÉSITENT, LA PHOTO DÉPARTAGE (22 déc. 2026, lot achats-ia)
// ════════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : « relier les achats, mettre un peu d'IA dedans, que ça me coûte le moins possible » ; puis : « l'IA
// seulement quand c'est sur le Google Chrome […] sur téléphone, on ne propose pas » ; CLAUDE.md §2.9 (28 nov.) : AUCUNE clé,
// AUCUNE IA serveur. Récit et mesures : docs/passation/2026-12-22-achats-ia.md.
//
// L'ORDRE DE COÛT, toujours le même, et chaque étape seulement si la précédente n'a PAS tranché :
//   1. les RÈGLES gratuites (src/relier/prochesRelier.js, src/liaisonAchat.js : marque, modèle, taille, couleur, date de retrait,
//      défauts, prix) — elles tranchent quand une proposition devance nettement les autres ; alors RIEN d'autre ne tourne ;
//   2. la MESURE D'IMAGE locale (src/empreintePhoto.js : couleurs, forme, empreinte perceptuelle — sur l'appareil, sans IA) ;
//   3. l'IA DE CHROME (API Prompt sur image, src/iaNavigateur.js), seulement si elle est DÉJÀ PRÊTE (« available » : jamais un
//      téléchargement lancé sans lui) et seulement SUR ORDINATEUR ; au téléphone, on s'arrête à l'étape 2.
//   Il n'y a PAS d'étape « IA en ligne » (`IA_EN_LIGNE = false`, audit-relier-ia) : coût pour Julien et pour les vendeurs, 0 €.
//
// ⚠️ Ce module ne RELIE rien et ne rend jamais une proposition « sûre » (§5) : il ne fait que RE-CLASSER des suggestions qui
// ont déjà passé tous les filtres durs (même marque, un mot du modèle, rien de contradictoire). Le résultat est un ORDRE et une
// raison (« photos proches »), jamais `meilleure`, jamais « C'est le même » : c'est TOUJOURS son toucher sur « Relier » qui relie.
// 50 articles identiques ⇒ des photos identiques ⇒ l'image ne tranche pas, et même si l'IA de Chrome en désigne un, il reste
// une suggestion parmi d'autres, sans duel ni « très probable ».
// Module PUR (les lectures de photos et l'IA sont INJECTÉES) : exécuté par scripts/audit-relier-ia.cjs (avec mutations) et
// mesuré par scripts/mesure-relier-ia.cjs.

import { apiModele } from '../iaNavigateur.js';

export const ETAPES = Object.freeze(['regles', 'image', 'iaChrome']);
export const IA_EN_LIGNE = false;          // §2.9 et décision du 22 déc. : jamais d'IA en ligne pour relier
export const MAX_CANDIDATS_IMAGE = 5;      // les photos lues : la cible + 5 suggestions au plus
export const MAX_CANDIDATS_IA = 2;         // l'IA de Chrome compare la cible à 2 photos (l'API prend 3 images par tour)
export const SEUIL_IMAGE = 0.78;           // la ressemblance minimale pour qu'une photo départage (src/empreintePhoto.js SEUILS.proche)
export const ECART_IMAGE = 0.05;           // l'avance exigée sur la 2e photo ; en dessous, les photos sont « à égalité »

// Les règles hésitent-elles ? Aucune proposition mise en avant (`meilleure`) et au moins deux suggestions dont les scores
// sont à moins de `ecart` l'une de l'autre (ou un score inconnu : pas su ⇒ on hésite).
export function reglesHesitent(suggestions, ecart) {
  const l = Array.isArray(suggestions) ? suggestions : [];
  if (l.length < 2 || l.some((s) => s && s.meilleure)) return false;
  const a = Number(l[0] && l[0].score), b = Number(l[1] && l[1].score);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return true;
  return a - b < ecart;
}

// L'IA de Chrome est-elle PRÊTE ici ? Sur ORDINATEUR seulement (pointeur fin, écran large), et le modèle image déjà
// « available » (jamais « downloadable » : le téléchargement reste SON geste ailleurs). Toute erreur ⇒ false.
export function surOrdinateur(w = (typeof window !== 'undefined' ? window : null)) {
  try {
    if (!w) return false;
    const grossier = typeof w.matchMedia === 'function' && w.matchMedia('(pointer: coarse)').matches;
    return !grossier && Number(w.innerWidth) >= 1024;
  } catch (_) { return false; }
}
export async function iaChromePrete({ w = (typeof window !== 'undefined' ? window : null) } = {}) {
  if (!surOrdinateur(w)) return false;
  try {
    const api = apiModele(w);   // (22 déc.) par la porte commune : l'offre Extension (10 €) et le Gratuit n'ont aucune IA
    if (!api || typeof api.availability !== 'function') return false;
    const a = await api.availability({ expectedInputs: [{ type: 'text' }, { type: 'image' }] });
    return a === 'available';
  } catch (_) { return false; }
}

// La question posée à l'IA de Chrome, et la forme exigée de sa réponse.
export const QUESTION_IA = 'Image 1 is the item to match. Image 2 is candidate A, image 3 is candidate B. Which candidate shows the SAME physical shoe pair as image 1 (same colours, same wear, same defects, same details)? Answer "A", "B", or "aucun" if you cannot tell.';
export const SCHEMA_IA = { type: 'object', properties: { meme: { type: 'string', enum: ['A', 'B', 'aucun'] } }, required: ['meme'], additionalProperties: false };

// ── LA CASCADE ──────────────────────────────────────────────────────────────
// hesite : les règles hésitent (`reglesHesitent`) · cible : { photo } · candidats : [{ cle, photo }] dans l'ordre des règles ·
// empreinteDe(url) → Promise<empreinte | null> (null = photo pas lue) · similarite(e1, e2) → [0, 1] ·
// iaChrome : null | { pret: () => Promise<bool>, comparer: (photoCible, [photoA, photoB]) → Promise<{ meme: 'A'|'B'|'aucun' } | null> }.
// Rend { etape: 'regles' | 'image' | 'iaChrome' | 'aucune', ordre: [cles], tete: cle | '', appels: { image, iaChrome, enLigne: 0 },
//        sims: { [cle]: score } }. `appels.image` = photos lues ; `appels.iaChrome` = tours demandés à l'IA de Chrome.
export async function departager({ hesite, cible, candidats, empreinteDe, similarite, iaChrome = null } = {}) {
  const liste = (Array.isArray(candidats) ? candidats : []).filter((c) => c && c.cle != null);
  const ordre0 = liste.map((c) => String(c.cle));
  const appels = { image: 0, iaChrome: 0, enLigne: 0 };
  const res = (etape, ordre = ordre0, tete = '', sims = {}) => ({ etape, ordre, tete, appels, sims });
  // 1. Les règles ont tranché (ou il n'y a rien à départager) : aucune photo lue, aucune IA.
  if (!hesite || liste.length < 2) return res('regles');
  // 2. La mesure d'image locale.
  const photoC = cible && typeof cible.photo === 'string' ? cible.photo : '';
  if (!photoC || typeof empreinteDe !== 'function' || typeof similarite !== 'function') return res('aucune');
  const top = liste.slice(0, MAX_CANDIDATS_IMAGE);
  let eC = null;
  try { appels.image++; eC = await empreinteDe(photoC); } catch (_) { eC = null; }
  if (!eC) return res('aucune');
  const sims = {};
  const notes = [];
  for (const c of top) {
    if (!c.photo) continue;
    let e = null;
    try { appels.image++; e = await empreinteDe(c.photo); } catch (_) { e = null; }
    if (!e) continue;                                   // photo pas lue : « pas su », ni classée ni écartée
    let s = 0; try { s = Number(similarite(eC, e)) || 0; } catch (_) { s = 0; }
    sims[String(c.cle)] = Math.round(s * 1000) / 1000;
    notes.push({ cle: String(c.cle), s, photo: c.photo });
  }
  if (notes.length < 2) return res('aucune', ordre0, '', sims);
  notes.sort((x, y) => y.s - x.s || ordre0.indexOf(x.cle) - ordre0.indexOf(y.cle));
  const devant = (cle) => [cle, ...ordre0.filter((k) => k !== cle)];
  if (notes[0].s >= SEUIL_IMAGE && notes[0].s - notes[1].s >= ECART_IMAGE) return res('image', devant(notes[0].cle), notes[0].cle, sims);
  // 3. L'IA de Chrome, seulement si elle est prête (ordinateur, modèle déjà là) — sur les deux photos les plus proches.
  if (!iaChrome || typeof iaChrome.pret !== 'function' || typeof iaChrome.comparer !== 'function') return res('aucune', ordre0, '', sims);
  let pret = false;
  try { pret = !!(await iaChrome.pret()); } catch (_) { pret = false; }
  if (!pret) return res('aucune', ordre0, '', sims);
  const duo = notes.slice(0, MAX_CANDIDATS_IA);
  let r = null;
  try { appels.iaChrome++; r = await iaChrome.comparer(photoC, duo.map((n) => n.photo)); } catch (_) { r = null; }
  const m = r && typeof r === 'object' ? r.meme : null;
  const i = m === 'A' ? 0 : m === 'B' ? 1 : -1;
  if (i < 0 || !duo[i]) return res('aucune', ordre0, '', sims);
  return res('iaChrome', devant(duo[i].cle), duo[i].cle, sims);
}
