// ── L'ANNUAIRE DES GROUPES, CÔTÉ SERVEUR (26 déc.) — brouillon 081, PAS APPLIQUÉ ────────────────────────────
// Toutes les règles vivent dans la BASE (supabase/migrations/081-communaute-annuaire.sql) : qui est dans l'annuaire, qui est
// compté dans une somme, jamais un total public sous 3 personnes. Cette route RELAIE avec le JETON DE L'APPELANT (jamais la clé
// de service), dans `api/compte.js?mode=communaute` (aucune fonction api/ ajoutée) :
//   ann-liste · ann-fiche · ann-ranger · ann-demander · ann-accord · ann-image (l'image part dans Storage, sous SES droits)
// TROIS ÉTATS : 200 lu/fait · 503 `non-installe` · 503 `pas-su` · 4xx un refus dit en clair.
import { rpcEquipe } from './equipe.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { RAISONS_PRO } from './groupesPro.js';

const SB_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
export const SEAU_GROUPES = 'groupes', IMAGE_MAX = 2 * 1024 * 1024;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CHEMIN_RE = /^[0-9a-f-]{36}\/(photo|banniere)-[0-9a-f]{8,32}\.(jpg|png|webp)$/;
const RAISONS = { ...RAISONS_PRO,
  introuvable: 'Ce groupe n’est plus dans l’annuaire.', sorte: 'Choisis : accompagnement ou formation.',
  lien: 'Colle un lien complet qui commence par https://', image: 'Image refusée : JPEG, PNG ou WebP, 2 Mo au plus.',
  'partage-dabord': 'Partage d’abord tes chiffres avec ton groupe.' };
export const ANNUAIRE_NON_INSTALLE = 'L’annuaire des groupes n’est pas encore activé sur ta base.';
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
// Le seau est PRIVÉ : chaque image visible part avec un lien d'UN JOUR, signé avec le JETON DE L'APPELANT (la politique de la 081
// décide, jamais la clé de service). Pas signé ⇒ '' : l'écran montre les initiales. Rend { chemin: url }.
const IMAGE_SECONDES = 86400;
async function signerImages(chemins, qui) {
  const l = [...new Set(chemins.filter((x) => CHEMIN_RE.test(String(x || ''))))], out = {};
  if (!l.length) return out;
  try {
    const r = await fetchAvecDelai(`${SB_URL}/storage/v1/object/sign/${SEAU_GROUPES}`, { method: 'POST', headers: { ...qui, 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: IMAGE_SECONDES, paths: l }) });
    const j = r.ok ? await r.json() : null;
    for (const x of Array.isArray(j) ? j : []) if (x && !x.error && l.includes(x.path) && /^\/object\/sign\/groupes\//.test(String(x.signedURL || ''))) out[x.path] = `${SB_URL}/storage/v1${x.signedURL}`;
  } catch (_) {}
  return out;
}
const sansCode = ({ code: _c, cree_par: _p, ...x }) => x;   // rien de plus que la base, même si elle en rendait plus

// Le type se lit dans les OCTETS, jamais dans ce que dit le navigateur.
export function typeImage(o) {
  if (!o || o.length < 12) return null;
  if (o[0] === 0xff && o[1] === 0xd8 && o[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (o[0] === 0x89 && o[1] === 0x50 && o[2] === 0x4e && o[3] === 0x47) return { ext: 'png', mime: 'image/png' };
  if (o.toString('latin1', 0, 4) === 'RIFF' && o.toString('latin1', 8, 12) === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  return null;
}

export async function routeAnnuaire(req, res, { corps, qui, action }) {
  const dire = (code, c) => res.status(code).json(c);
  const nonInstalle = () => dire(503, { ok: false, erreur: 'non-installe', message: ANNUAIRE_NON_INSTALLE });
  const pasSu = () => dire(503, { ok: false, erreur: 'pas-su', message: 'Je n’ai pas pu joindre la base. Rien n’a changé.' });
  const refus = (r, code = 400) => dire(r === 'session' ? 401 : r === 'abonnement' ? 403 : code, { ok: false, erreur: r, message: RAISONS[r] || `La base a refusé (${r}).` });
  const c = corps || {};
  const lecture = async (nom, args, forme) => {
    const r = await rpcEquipe(nom, args, qui);
    if (r.etat === 'absent') return nonInstalle();
    if (r.etat !== 'ok') return pasSu();
    const d = objet(r.data); if (!d) return refus('session');
    if (d.acces === false) return refus('abonnement');
    if (d.erreur) return refus(String(d.erreur), 404);
    const s = await forme(d); return s ? dire(200, { ok: true, ...s }) : pasSu();
  };
  if (action === 'ann-liste') {
    const sorte = ['accompagnement', 'formation'].includes(c.sorte) ? c.sorte : '';
    return lecture('vrm_annuaire_lister', { p_recherche: String(c.recherche || '').slice(0, 40), p_sorte: sorte, p_page: Math.max(0, Math.min(1000, Math.floor(Number(c.page) || 0))) },
      async (d) => { if (!Array.isArray(d.lignes)) return null; const u = await signerImages(d.lignes.map((x) => x.photo), qui);
        return { total: Number(d.total) || 0, page: Number(d.page) || 0, taille: Number(d.taille) || 24, lignes: d.lignes.map((x) => ({ ...sansCode(x), photo: u[x.photo] || '' })) }; });
  }
  const g = String(c.groupe || '');
  if (action !== 'ann-accord' && !UUID_RE.test(g)) return refus('introuvable', 404);
  if (action === 'ann-fiche') return lecture('vrm_annuaire_fiche', { p_groupe: g }, async (d) => { const f = objet(d.fiche); if (!f) return null; const u = await signerImages([f.photo, f.banniere], qui);
    return { fiche: { ...sansCode(f), photo: u[f.photo] || '', banniere: u[f.banniere] || '', chemins: { photo: f.photo || '', banniere: f.banniere || '' } } }; });
  if (action === 'ann-image') {
    const sorte = c.sorte === 'banniere' ? 'banniere' : c.sorte === 'photo' ? 'photo' : null;
    const m = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(c.image || ''));
    if (!sorte || !m || m[1].length > IMAGE_MAX * 1.4) return refus('image', 413);
    const octets = Buffer.from(m[1], 'base64'), t = typeImage(octets);
    if (!t || octets.length > IMAGE_MAX) return refus('image', 413);
    const { randomBytes } = await import('node:crypto');
    const chemin = `${g}/${sorte}-${randomBytes(12).toString('hex')}.${t.ext}`;
    try {
      const r = await fetchAvecDelai(`${SB_URL}/storage/v1/object/${SEAU_GROUPES}/${chemin}`, { method: 'POST', headers: { ...qui, 'Content-Type': t.mime, 'cache-control': 'max-age=31536000' }, body: octets });
      if (r.ok) return dire(200, { ok: true, chemin });
      const j = await r.json().catch(() => null);
      return r.status === 404 || /bucket not found/i.test(String((j && (j.message || j.error)) || '')) ? nonInstalle() : r.status >= 500 ? pasSu() : refus('pas-proprietaire', 403);
    } catch (_) { return pasSu(); }
  }
  let nom, args;
  if (action === 'ann-ranger') {
    nom = 'vrm_annuaire_fiche_ranger';
    args = { p_groupe: g, p_annuaire: c.annuaire === true, p_sorte: String(c.sorte || ''), p_lien: String(c.lien || '').trim().slice(0, 301), p_partenaire: c.partenaire === true, p_photo: String(c.photo || ''), p_banniere: String(c.banniere || '') };
  } else if (action === 'ann-demander') {
    const n = String(c.nom || '').trim(); if (n.length < 2 || n.length > 40 || /[@<>]/.test(n)) return refus('nom');
    nom = 'vrm_annuaire_demander'; args = { p_groupe: g, p_nom: n };
  } else if (action === 'ann-accord') {
    if (!UUID_RE.test(String(c.adhesion || ''))) return refus('adhesion', 404);
    nom = 'vrm_annuaire_accord'; args = { p_adhesion: c.adhesion, p_tous: c.tous === true };   // seul un `true` explicite allume
  } else return dire(400, { ok: false, erreur: 'action', message: 'Action inconnue.' });
  const r = await rpcEquipe(nom, args, qui);
  if (r.etat === 'absent') return nonInstalle();
  if (r.etat !== 'ok' || !objet(r.data)) return pasSu();
  if (r.data.ok !== true) return refus(String(r.data.raison || 'inconnue'), 409);
  const { ok: _ok, ...reste } = r.data;
  return dire(200, { ok: true, ...reste });
}

// « Fermer mon compte » (clé de service), AVANT la 051 et la 025 : 0 si la base n'a pas la 081, `null` si pas fini.
export async function effacerAnnuaire(owner, SERVICE) {
  if (!UUID_RE.test(String(owner || '')) || !SERVICE) return null;
  const r = await rpcEquipe('vrm_annuaire_effacer', { p_owner: owner }, sbCle(SERVICE));
  if (r.etat === 'absent') return 0;
  const d = r.etat === 'ok' ? objet(r.data) : null;
  if (!d || !Array.isArray(d.dossiers)) return null;
  try {
    for (const g of d.dossiers) {
      const h = { ...sbCle(SERVICE), 'Content-Type': 'application/json' };
      const l = await fetchAvecDelai(`${SB_URL}/storage/v1/object/list/${SEAU_GROUPES}`, { method: 'POST', headers: h, body: JSON.stringify({ prefix: `${g}/`, limit: 1000 }) });
      if (!l.ok) return null;
      const noms = (await l.json()).map((x) => `${g}/${x.name}`);
      if (noms.length && !(await fetchAvecDelai(`${SB_URL}/storage/v1/object/${SEAU_GROUPES}`, { method: 'DELETE', headers: h, body: JSON.stringify({ prefixes: noms }) })).ok) return null;
    }
  } catch (_) { return null; }
  return Number(d.n) || 0;
}
