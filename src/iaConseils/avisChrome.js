// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LE SECOND AVIS DE L'IA DE CHROME (22 déc. 2026, lot ia-trois-idees)
//  Gratuite, sur l'appareil, sans clé (src/iaNavigateur.js, CLAUDE.md §2.9). Elle ne sert QUE de second avis :
//    · arnaque : sur une conversation DOUTEUSE (un seul signal faible) — confirmer ou écarter ;
//    · photo   : départager deux photos de couverture trop proches pour les règles.
//  Jamais appelée si le modèle n'est pas DÉJÀ prêt ('disponible') : on ne déclenche aucun téléchargement sans son geste.
//  Jamais d'IA en ligne ici. Sortie contrainte par un schéma, puis VALIDÉE par notre code (un mot hors liste ⇒ null).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { etatModele, ouvrirSession, demanderJSON, fermerSession, imageDisponible, ouvrirSessionImage, demanderJSONImage } from '../iaNavigateur.js';

const VERDICTS = ['arnaque', 'normal', 'incertain'];
const SCHEMA_ARNAQUE = { type: 'object', properties: { verdict: { type: 'string', enum: VERDICTS } }, required: ['verdict'] };
const SYSTEME_ARNAQUE = 'You check messages a buyer sent to a second-hand seller. Answer "arnaque" only if the buyer clearly tries a known scam '
  + '(pay or talk outside the platform, fake payment or delivery problem, asks for an SMS code, ship without the platform label). '
  + 'Answer "normal" if it is an ordinary buyer message. Otherwise "incertain". Reply with JSON only.';

const memo = new Map();   // une conversation (clé + nombre de messages) ⇒ un seul appel par page

// Le verdict de l'IA de Chrome sur les messages de l'autre personne : 'arnaque' · 'normal' · null (pas prête, panne, incertain).
export async function avisArnaqueChrome(cle, messages, { w, langue = 'fr' } = {}) {
  const recus = (Array.isArray(messages) ? messages : []).filter((m) => m && m.deMoi === false).map((m) => String(m.t || '').slice(0, 600)).slice(-6);
  if (!recus.length) return null;
  const k = `${cle}|${recus.length}`;
  if (memo.has(k)) return memo.get(k);
  const p = (async () => {
    if ((await etatModele({ langue, w })) !== 'disponible') return null;
    const s = await ouvrirSession({ systeme: SYSTEME_ARNAQUE, langue, w });
    if (!s) return null;
    try {
      const r = await demanderJSON(s, recus.map((t, i) => `${i + 1}. ${t}`).join('\n'), SCHEMA_ARNAQUE);
      const v = r.ok && r.objet ? r.objet.verdict : null;
      return v === 'arnaque' || v === 'normal' ? v : null;
    } finally { fermerSession(s); }
  })().catch(() => null);
  memo.set(k, p);
  return p;
}

const SCHEMA_PHOTO = { type: 'object', properties: { meilleure: { type: 'integer', minimum: 1, maximum: 2 }, vue: { type: 'string', enum: ['face', 'troisQuarts', 'profil', 'detail', 'autre'] } }, required: ['meilleure'] };
const SYSTEME_PHOTO = 'You pick the best cover photo for a second-hand listing. Prefer: sharp, well lit, the whole item in frame, plain background, '
  + 'front or three-quarter view. Never prefer a photo because it hides a defect. Reply with JSON only.';

// Départager deux photos (canvas, Blob ou ImageBitmap). Rend 0 ou 1 (l'index préféré) · null (pas prête, panne, réponse hors forme).
export async function departagerPhotosChrome(a, b, { w } = {}) {
  if (!a || !b) return null;
  try {
    if (!(await imageDisponible({ w })) || (await etatModele({ w })) !== 'disponible') return null;
    const s = await ouvrirSessionImage({ systeme: SYSTEME_PHOTO, w });
    if (!s) return null;
    try {
      const r = await demanderJSONImage(s, 'Photo 1 then photo 2. Which is the better cover?', [a, b], SCHEMA_PHOTO);
      const m = r.ok && r.objet ? Number(r.objet.meilleure) : NaN;
      return m === 1 ? 0 : m === 2 ? 1 : null;
    } finally { fermerSession(s); }
  } catch (_) { return null; }
}
