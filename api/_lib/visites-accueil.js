// ═══════════════════════════════════════════════════════════════════════════
// LES VISITES DE L'ACCUEIL PUBLIC, CÔTÉ SERVEUR (5 déc. 2026, Administration lot 2)
// `POST /api/compte?mode=visite` — SANS session (un visiteur n'en a pas)
// ═══════════════════════════════════════════════════════════════════════════
// La règle (listes fermées) : src/visitesAccueil.js — la même que la page (§11).
//   · Le corps repasse par `normaliserVisite` : (événement, page, provenance) dans
//     leurs listes, sinon RIEN n'est rangé (400). Aucun autre champ n'est lu.
//   · Rien du visiteur n'est rangé : ni IP, ni en-tête, ni cookie, ni identifiant.
//     L'anti-abus est EN MÉMOIRE (`garde`), par instance : au plus `MAX_MINUTE`
//     événements par minute pour tout le monde — rien n'en est écrit.
//   · Un COMPTE de plus dans l'agrégat du jour de Paris : ligne `visites_jour_AAAA-MM-JJ`
//     du PROPRIÉTAIRE de l'installation, `{ rev, n: { "e|p|d": nombre } }`, écrite par
//     comparer-et-échanger (4 essais) ; une lecture ratée n'écrit rien (503).
//   · La lecture (Administration, propriétaire seul) : `lireVisites`.
// ═══════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { proprietaireInstallation } from './signalement.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { normaliserVisite, cleVisite, lireCleVisite } from '../../src/visitesAccueil.js';

export const PREFIXE_VISITES = 'visites_jour_';
export const MAX_MINUTE = 300;
export const MAX_CASE = 1000000;
const ESSAIS = 4;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });
const jourParis = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });

// L'anti-abus en mémoire : une fenêtre d'une minute, un compteur — aucune donnée du visiteur.
export function creerGarde(max = MAX_MINUTE) {
  let minute = -1, n = 0;
  return (maintenant = Date.now()) => { const m = Math.floor(maintenant / 60000); if (m !== minute) { minute = m; n = 0; } if (n >= max) return false; n++; return true; };
}
const gardeDefaut = creerGarde();

export function compterVisite(data, v) {
  const d = data && typeof data === 'object' ? data : {};
  const n = {};
  for (const [k, x] of Object.entries(d.n && typeof d.n === 'object' ? d.n : {})) if (lireCleVisite(k) && Number.isInteger(x) && x > 0) n[k] = x;
  const k = cleVisite(v);
  n[k] = Math.min(MAX_CASE, (n[k] || 0) + 1);
  return { v: 1, jour: d.jour, rev: (Number.isSafeInteger(d.rev) ? d.rev : 0) + 1, n };
}

export async function recevoirVisite({ corps, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now(), garde = gardeDefaut }) {
  const { url, service } = cfg(env);
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  let c = corps;
  if (typeof c === 'string' || (c && typeof Buffer !== 'undefined' && Buffer.isBuffer(c))) { try { const t = String(c); c = t.length > 2000 ? null : JSON.parse(t); } catch (_) { c = null; } }
  const v = normaliserVisite(c);
  if (!v) return { code: 400, corps: { ok: false, raison: 'visite' } };
  if (!garde(maintenant)) return { code: 429, corps: { ok: false, raison: 'trop' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return { code: 503, corps: { ok: false, raison: 'destinataire-inconnu' } };
  const jour = jourParis(maintenant), id = PREFIXE_VISITES + jour;
  for (let essai = 0; essai < ESSAIS; essai++) {
    let avant;
    try {
      const r = await fetcher(`${url}/rest/v1/app_data?owner=eq.${proprio}&id=eq.${id}&select=data&limit=1`, { headers: sbCle(service) });
      if (!r.ok) return { code: 503, corps: { ok: false, raison: 'base' } };
      const j = await r.json().catch(() => null);
      if (!Array.isArray(j)) return { code: 503, corps: { ok: false, raison: 'base' } };
      avant = j[0] && j[0].data && typeof j[0].data === 'object' ? j[0].data : null;
    } catch (_) { return { code: 503, corps: { ok: false, raison: 'base' } }; }
    const data = compterVisite(avant ? { ...avant, jour } : { jour }, v);
    const at = new Date(maintenant).toISOString();
    let rep;
    try {
      rep = avant === null
        ? await fetcher(`${url}/rest/v1/app_data?on_conflict=owner,id`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify([{ owner: proprio, id, data, updated_at: at }]) })
        : await fetcher(`${url}/rest/v1/app_data?owner=eq.${proprio}&id=eq.${id}&data->>rev=${Number.isSafeInteger(avant.rev) ? 'eq.' + avant.rev : 'is.null'}`, { method: 'PATCH', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ data, updated_at: at }) });
    } catch (_) { return { code: 503, corps: { ok: false, raison: 'base' } }; }
    if (!rep.ok) return { code: 503, corps: { ok: false, raison: 'base' } };
    const j = await rep.json().catch(() => null);
    if (Array.isArray(j) && j.length === 1) return { code: 200, corps: { ok: true } };
  }
  return { code: 503, corps: { ok: false, raison: 'concurrence' } };
}

// Les 14 derniers jours (propriétaire seul — l'appelant a passé la porte) : par jour, les
// totaux par événement, et les vues par provenance. `null` = pas su.
export function resumerVisites(rows) {
  if (!Array.isArray(rows)) return null;
  const jours = [];
  for (const r of rows) {
    const m = /^visites_jour_(\d{4}-\d{2}-\d{2})$/.exec(String((r && r.id) || ''));
    if (!m) continue;
    const n = r.data && typeof r.data === 'object' && r.data.n && typeof r.data.n === 'object' ? r.data.n : {};
    const j = { jour: m[1], vue: 0, essayer: 0, connexion: 0, provenances: {} };
    for (const [k, x] of Object.entries(n)) { const v = lireCleVisite(k); if (!v || !Number.isInteger(x) || x <= 0) continue; j[v.e] += x; if (v.e === 'vue') j.provenances[v.d] = (j.provenances[v.d] || 0) + x; }
    jours.push(j);
  }
  return jours.sort((a, b) => a.jour.localeCompare(b.jour));
}
