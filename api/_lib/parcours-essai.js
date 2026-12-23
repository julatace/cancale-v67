// api/_lib/parcours-essai.js
// ════════════════════════════════════════════════════════════════════════════
// LE PARCOURS DE DÉMARRAGE — SON ÉTAT, RANGÉ PAR LE SERVEUR (23 déc. 2026, lot accueil-parcours)
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « il faut faire un parcours pour l'utilisateur dès le début, intégré aux 3 jours gratuits » ; « la
// personne crée le compte d'abord, comme ça on a un suivi ». La règle des étapes (ce qui PROUVE chacune) vit dans
// src/parcoursEssai/regle.js ; ici, seulement ce qui doit survivre à un appareil, une déconnexion ET la fin de l'essai
// (le Gratuit ne peut plus écrire ses lignes : RLS `vrm_acces_ok`) — d'où la clé de service, sur une liste FERMÉE :
//   faits   : { <étape>: date ISO } — la PREMIÈRE fois qu'une étape a été constatée ; jamais effacée, jamais redatée ;
//   fetes   : [<étape>] — la petite fête déjà montrée (une fois, sur tout appareil) ;
//   masque  : true — il a masqué le parcours (« jamais une carte de reproche ») ; false le rouvre ;
//   recapVu : date ISO — l'écran récapitulatif de fin d'essai, montré UNE fois ; posé seulement quand l'essai est FINI.
// Ligne : app_data `vrm_parcours` du vendeur (hors SYNC_KEYS : l'app ne la réécrit jamais par sa synchro). Écrite en
// comparer-et-échanger sur `data.rev` ; une lecture ratée n'écrit RIEN (§5).
// Routes (api/compte.js) : GET /api/compte?mode=parcours · POST /api/compte?mode=parcours { faits?, fete?, masque?, recapVu? }.
// Aucun droit ne dépend de cet état : il ne sert qu'à l'affichage. scripts/audit-parcours-essai.cjs l'exécute.
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const service = () => process.env.SUPABASE_SERVICE_KEY || '';
export const LIGNE_PARCOURS = 'vrm_parcours';
// La liste FERMÉE des étapes (la même que src/parcoursEssai/regle.js, ETAPES_PARCOURS — audit-parcours-essai le compare).
export const ETAPES_PARCOURS_SERVEUR = Object.freeze(['compte', 'extension', 'dressing', 'numeros', 'benefice', 'colis', 'republier', 'favoris']);
const iso = (v) => { const t = Date.parse(typeof v === 'string' ? v : ''); return Number.isFinite(t) ? new Date(t).toISOString() : null; };
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

// La ligne propre (jamais un champ hors liste).
export function propre(d) {
  const o = objet(d) || {};
  const faits = {};
  for (const [k, v] of Object.entries(objet(o.faits) || {})) { const t = iso(v); if (ETAPES_PARCOURS_SERVEUR.includes(k) && t) faits[k] = t; }
  const fetes = Array.isArray(o.fetes) ? [...new Set(o.fetes.filter((k) => ETAPES_PARCOURS_SERVEUR.includes(k) || k === 'fin'))] : [];
  return { faits, fetes, masque: o.masque === true, recapVu: iso(o.recapVu) };
}

// Fusionner une demande dans la ligne. Rend la ligne à écrire, ou `undefined` (rien ne change).
// `essaiFini` : l'essai du compte est terminé (lu par le serveur) — seule condition pour poser `recapVu`.
export function fusionner(avant, demande, { maintenant = Date.now(), essaiFini = false } = {}) {
  const a = propre(avant), d = objet(demande) || {};
  const out = { faits: { ...a.faits }, fetes: [...a.fetes], masque: a.masque, recapVu: a.recapVu };
  for (const [k, v] of Object.entries(objet(d.faits) || {})) {
    if (!ETAPES_PARCOURS_SERVEUR.includes(k) || out.faits[k]) continue;   // une étape faite ne se redate jamais
    const t = iso(v);
    if (!t || Date.parse(t) > maintenant + 5 * 60000) continue;          // une date future (horloge fausse) : refusée
    out.faits[k] = t;
  }
  // `fete` (une) ou `fetes` (plusieurs étapes arrivées ensemble : UNE fête montrée, les autres rangées « vues »).
  for (const f of [d.fete, ...(Array.isArray(d.fetes) ? d.fetes.slice(0, 20) : [])]) if (typeof f === 'string' && (ETAPES_PARCOURS_SERVEUR.includes(f) || f === 'fin') && !out.fetes.includes(f)) out.fetes.push(f);
  if (typeof d.masque === 'boolean') out.masque = d.masque;
  if (d.recapVu === true && essaiFini && !out.recapVu) out.recapVu = new Date(maintenant).toISOString();
  return JSON.stringify(out) === JSON.stringify(a) ? undefined : out;
}

async function lire(owner) {
  const S = service();
  if (!S || !UUID.test(String(owner || ''))) return undefined;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${encodeURIComponent(owner)}&id=eq.${LIGNE_PARCOURS}&select=data&limit=1`, { headers: sbCle(S) });
    if (!r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j)) return undefined;
    return { existe: !!j[0], data: j[0] ? objet(j[0].data) || {} : null };
  } catch (_) { return undefined; }
}

async function ecrire(owner, lu, data) {
  const S = service();
  const rev = lu.data && Number.isSafeInteger(lu.data.rev) ? lu.data.rev : 0;
  const corps = { ...data, rev: rev + 1, capturedAt: new Date().toISOString() };
  try {
    if (!lu.existe) {
      const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data`, { method: 'POST', headers: { ...sbCle(S), 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify([{ id: LIGNE_PARCOURS, owner, data: corps, updated_at: corps.capturedAt }]) });
      return r.ok ? 'ok' : r.status === 409 ? 'conflit' : 'ko';
    }
    const garde = lu.data && Number.isSafeInteger(lu.data.rev) ? `&data->>rev=eq.${lu.data.rev}` : '&data->rev=is.null';
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${encodeURIComponent(owner)}&id=eq.${LIGNE_PARCOURS}${garde}`, {
      method: 'PATCH', headers: { ...sbCle(S), 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify({ data: corps, updated_at: corps.capturedAt }) });
    if (!r.ok) return 'ko';
    const j = await r.json().catch(() => null);
    return Array.isArray(j) && j.length ? 'ok' : 'conflit';
  } catch (_) { return 'ko'; }
}

const repondre = (res, code, corps) => { res.status(code).json(corps); };

// `deps` : { utilisateurDe(req), essaiDe(owner) → { debut, fin } | null | undefined }.
export async function routeParcours(req, res, corps, deps) {
  const u = await deps.utilisateurDe(req);
  if (u === undefined) return repondre(res, 503, { ok: false, raison: 'pas-su' });
  if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
  if (!service()) return repondre(res, 503, { ok: false, raison: 'pas-su' });
  const essai = await deps.essaiDe(u.id);
  const maintenant = Date.now();
  const finEssai = essai && Date.parse(essai.fin || '');
  const essaiFini = Number.isFinite(finEssai) && finEssai <= maintenant;
  const vue = (data) => ({ ok: true, parcours: propre(data), inscritLe: iso(u.created_at),
    essai: essai ? { debut: iso(essai.debut), fin: iso(essai.fin), fini: essaiFini } : (essai === null ? null : undefined) });
  if ((req.method || 'GET') === 'GET') {
    const lu = await lire(u.id);
    if (lu === undefined) return repondre(res, 503, { ok: false, raison: 'pas-su' });
    return repondre(res, 200, vue(lu.data));
  }
  for (let n = 0; n < 4; n++) {
    const lu = await lire(u.id);
    if (lu === undefined) return repondre(res, 503, { ok: false, raison: 'pas-su' });   // lecture ratée : rien n'est écrit
    const nouveau = fusionner(lu.data, corps, { maintenant, essaiFini });
    if (nouveau === undefined) return repondre(res, 200, vue(lu.data));
    const e = await ecrire(u.id, lu, nouveau);
    if (e === 'ok') return repondre(res, 200, vue(nouveau));
    if (e === 'ko') return repondre(res, 503, { ok: false, raison: 'pas-su' });
  }
  return repondre(res, 503, { ok: false, raison: 'conflit' });
}
