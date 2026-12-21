// ══════════════════════════════════════════════════════════════════════════════
//  LE COMPTE RENDU DE FIABILITÉ — POUR JULIEN SEUL (19 déc. 2026, app-intelligente)
// ══════════════════════════════════════════════════════════════════════════════
//  Julien : « il faut un compte rendu pour moi, dans mes statistiques, pour voir si les utilisateurs ont des vraies
//  données chiffrées ou si l'application n'arrive pas à s'adapter à leur situation ». RIEN de ceci n'est montré au vendeur.
//
//  SA ligne : `app_data` id `vrm_fiabilite`, owner = le vendeur (`withOwner`), forme v1 (convenue avec l'Administration,
//  api/_lib/admin-technique.js `assemblerFiabilite`, qui ne lit que `select=owner,jours:data->jours`) :
//    data = { v: 1, rev, at: ISO, jours: { 'AAAA-MM-JJ' (Paris): { <notion>: { e, r? } } } }
//  · des CODES seulement (src/fiabilite/verdict.js `NOTIONS`, `RAISONS`, `/^[a-z][a-z0-9_]{0,40}$/`) ;
//  · 30 jours au plus ; dans un jour, la dernière photo de chaque notion gagne (un téléphone sans extension n'efface
//    pas la notion `extension` posée par l'ordinateur) ;
//  · lire-fusionner-réécrire, comparer-et-échanger sur `data.rev` : une lecture RATÉE n'écrit RIEN (§5) ;
//  · au plus une écriture toutes les 30 min par appareil, et seulement si la photo du jour a changé.
//  Branché une fois par la coque (`brancherRapport`, le motif de src/veilleLigne.js).
// ══════════════════════════════════════════════════════════════════════════════
import { CODE, VERDICTS, NOTIONS, RAISONS } from './verdict.js';

export const LIGNE_FIABILITE = 'vrm_fiabilite';
export const JOURS_GARDES = 30;
export const ECART_ECRITURE_MS = 30 * 60000;
const RE_JOUR = /^\d{4}-\d{2}-\d{2}$/;

// La photo propre (codes et états seulement) — la même garde que l'Administration, appliquée AVANT d'écrire.
export function photoPropre(photo) {
  const out = {};
  for (const [k, x] of Object.entries(photo && typeof photo === 'object' ? photo : {})) {
    if (!CODE.test(k) || !NOTIONS[k] || !x || !VERDICTS.includes(x.e)) continue;
    out[k] = x.r && CODE.test(String(x.r)) && RAISONS.includes(x.r) ? { e: x.e, r: x.r } : { e: x.e };
  }
  return out;
}
// La ligne d'après : le jour fusionné, les jours de plus de 30 j retirés, tout le reste rebâti. `null` = rien à écrire.
export function fusionnerRapport(d, jour, photo, maintenant = Date.now()) {
  if (!RE_JOUR.test(String(jour || ''))) return null;
  const p = photoPropre(photo);
  if (!Object.keys(p).length) return null;
  const jours0 = d && d.jours && typeof d.jours === 'object' && !Array.isArray(d.jours) ? d.jours : {};
  const avant = jours0[jour] && typeof jours0[jour] === 'object' ? photoPropre(jours0[jour]) : {};
  const jourNeuf = { ...avant, ...p };
  if (JSON.stringify(avant) === JSON.stringify(jourNeuf) && d && d.v === 1) return null;   // rien de neuf
  const cles = Object.keys(jours0).filter((j) => RE_JOUR.test(j) && j < jour).sort().slice(-(JOURS_GARDES - 1));
  const jours = {};
  for (const j of cles) { const x = photoPropre(jours0[j]); if (Object.keys(x).length) jours[j] = x; }
  jours[jour] = jourNeuf;
  return { v: 1, at: new Date(maintenant).toISOString(), jours };
}

const B = { url: '', auth: () => ({}), withOwner: (r) => r, owner: () => '', fetcher: null, dernier: 0 };
export function brancherRapport(o = {}) { Object.assign(B, o); }
const f = (...a) => (B.fetcher || fetch)(...a);
const filtre = () => (B.owner() ? `&owner=eq.${encodeURIComponent(B.owner())}` : '');

// `undefined` = lecture ratée · `null` = absente · l'objet `data`.
async function lire() {
  if (!B.url || !B.owner()) return undefined;
  try {
    const r = await f(`${B.url}/rest/v1/app_data?id=eq.${LIGNE_FIABILITE}${filtre()}&select=data`, { headers: B.auth(), cache: 'no-store' });
    if (!r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j) || j.length > 1) return undefined;
    if (!j[0]) return null;
    const d = j[0].data;
    return d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  } catch (_) { return undefined; }
}

// Envoie la photo du jour. → 'ok' · 'rien' (rien de neuf, ou trop tôt) · 'ko' (lecture ou écriture ratée : rien écrit).
export async function envoyerRapport(jour, photo, { maintenant = Date.now(), force = false } = {}) {
  if (!force && maintenant - B.dernier < ECART_ECRITURE_MS) return 'rien';
  for (let i = 0; i < 3; i++) {
    const d = await lire();
    if (d === undefined) return 'ko';
    const apres = fusionnerRapport(d, jour, photo, maintenant);
    if (!apres) { B.dernier = maintenant; return 'rien'; }
    const rev0 = d && Number.isSafeInteger(d.rev) && d.rev >= 0 ? d.rev : null;
    const data = { ...apres, rev: (rev0 || 0) + 1 };
    try {
      if (d === null) {
        const r = await f(`${B.url}/rest/v1/app_data`, { method: 'POST', headers: { ...B.auth(), 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify([B.withOwner({ id: LIGNE_FIABILITE, data })]) });
        if (r.ok) { B.dernier = maintenant; return 'ok'; }
        if (r.status !== 409) return 'ko';
        continue;
      }
      const garde = rev0 == null ? 'data->>rev=is.null' : `data->>rev=eq.${rev0}`;
      const r = await f(`${B.url}/rest/v1/app_data?id=eq.${LIGNE_FIABILITE}${filtre()}&${garde}&select=id`, { method: 'PATCH', headers: { ...B.auth(), 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ data, updated_at: new Date(maintenant).toISOString() }) });
      if (!r.ok) return 'ko';
      const j = await r.json().catch(() => null);
      if (Array.isArray(j) && j.length === 1) { B.dernier = maintenant; return 'ok'; }
      if (!Array.isArray(j)) return 'ko';
    } catch (_) { return 'ko'; }
  }
  return 'ko';
}
export const oublierRapport = () => { B.dernier = 0; };
