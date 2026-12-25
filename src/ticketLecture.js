// ═══════════════════════════════════════════════════════════════════════════
// LIRE LA PHOTO D'UN TICKET — SUR L'APPAREIL, SANS RÉSEAU, SANS CLÉ (22 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Les règles : src/ticketPrixAchat.js. Ici, l'image devient du texte ou des lignes, et RIEN ne part :
//   1. l'IA de Chrome sur image (Prompt API, Gemini Nano, `src/iaNavigateur.js`), si elle se dit disponible
//      (ou téléchargeable par Chrome lui-même) : sortie contrainte `SCHEMA_TICKET`, relue par `normaliserLecture` ;
//   2. sinon le détecteur de texte du navigateur (`TextDetector`, Shape Detection API), s'il existe : aucun téléchargement ;
//   3. sinon « Lecture impossible ici » — il saisit les prix (la saisie en série existante).
// ⚠️ PAS d'OCR téléchargé (Tesseract) : mesuré le 22 déc. ≈ 4,8 Mo par lecture à froid (tesseract.min.js 67 Ko + worker
//    124 Ko + cœur WASM 3,9 Mo + français 0,7 Mo) venus d'un CDN tiers — un appel réseau, refusé pour ce geste.
// ⚠️ JAMAIS d'IA en ligne, jamais `fetch`, jamais d'envoi de la photo : `audit-ticket-prix-achat` exécute ce module avec un
//    `fetch` piégé et cherche tout appel réseau dans le source.
// ─────────────────────────────────────────────────────────────────────────────
import { imageDisponible, ouvrirSessionImage, demanderJSONImage, fermerSession } from './iaNavigateur.js';
import { SCHEMA_TICKET, CONSIGNE_TICKET, normaliserLecture, lectureDepuisTexte } from './ticketPrixAchat.js';

const TROP = Symbol('delai');
const borne = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(TROP), ms))]);

// Le texte des blocs du détecteur, rangés en LIGNES (même hauteur ⇒ même ligne, de gauche à droite) : sur un ticket le
// libellé et son prix arrivent souvent en deux blocs.
export function lignesDesBlocs(blocs) {
  const B = (Array.isArray(blocs) ? blocs : []).map((b) => {
    const r = (b && b.boundingBox) || {};
    const y = Number(r.y) || 0, h = Number(r.height) || 0, x = Number(r.x) || 0;
    return { t: String((b && b.rawValue) || '').trim(), y: y + h / 2, h: h || 10, x };
  }).filter((b) => b.t);
  B.sort((a, b) => a.y - b.y || a.x - b.x);
  const lignes = [];
  for (const b of B) {
    const der = lignes[lignes.length - 1];
    if (der && Math.abs(der.y - b.y) <= Math.max(der.h, b.h) / 2) der.mots.push(b);
    else lignes.push({ y: b.y, h: b.h, mots: [b] });
  }
  return lignes.map((l) => l.mots.sort((a, b) => a.x - b.x).map((m) => m.t).join(' ')).join('\n');
}

// Lit l'image (ImageBitmap, élément image, Blob). Rend { moteur: 'ia' | 'texte' | null, lecture, raison } :
//   raison null (lu) · 'rien' (un moteur a lu, aucune ligne d'article) · 'impossible' (aucun moteur ici) · 'delai'.
export async function lireTicket(image, { w = (typeof window !== 'undefined' ? window : null), aujourdhui = new Date(), delai = 90000, surProgres = null } = {}) {
  let essaye = false, tropLong = false;
  try {
    if (image && await imageDisponible({ w })) {
      essaye = true;
      const session = await ouvrirSessionImage({ systeme: CONSIGNE_TICKET, surProgres, w });
      if (session) {
        try {
          const r = await borne(demanderJSONImage(session, 'Lis ce ticket.', [image], SCHEMA_TICKET), delai);
          if (r === TROP) tropLong = true;
          else if (r && r.ok) {
            const lecture = normaliserLecture(r.objet, aujourdhui);
            if (lecture.lignes.length) return { moteur: 'ia', lecture, raison: null };
          }
        } finally { fermerSession(session); }
      }
    }
  } catch (_) { /* IA refusée : le détecteur */ }
  try {
    if (image && w && typeof w.TextDetector === 'function') {
      essaye = true;
      const blocs = await borne(new w.TextDetector().detect(image), delai);
      if (blocs === TROP) tropLong = true;
      else {
        const lecture = lectureDepuisTexte(lignesDesBlocs(blocs), aujourdhui);
        if (lecture.lignes.length) return { moteur: 'texte', lecture, raison: null };
      }
    }
  } catch (_) { /* détecteur absent ou refusé */ }
  return { moteur: null, lecture: null, raison: tropLong ? 'delai' : essaye ? 'rien' : 'impossible' };
}
