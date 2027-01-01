import './_lib/sans-bruit.js';
import { sbCle } from './_lib/cle.js';
import { vendeurExige } from './_lib/session.js';
import { repondreSansCleService } from './_lib/cle-service.js';
import { fetchAvecDelai } from './_lib/fetch-delai.js';
import { hoteSiteVinted } from './_lib/pays-vinted.js';
import { prendreDebit, refuserTropVite } from './_lib/debit-vendeur.js';   // (18 déc., anti-abus)
import { pauseServeurEnCours } from './_lib/pause-vinted-serveur.js';   // (29 déc.) la pause 403/429 et la vérification anti-robot du compte
import { renouvelerSousBail, bailRenouv } from './_lib/renouvellement-vinted.js';   // (16 nov., H21/H22)   // (11 nov.) chaque appel sortant a un délai
// api/vinted-refresh.js
//
// ⚠️⚠️ CETTE ROUTE ÉTAIT PUBLIQUE, ET ELLE RAFRAÎCHISSAIT TOUS LES COMPTES DE
//    TOUS LES VENDEURS. Plus rien ne l'appelle (voir plus bas : retirée exprès
//    en juillet, « un refresh en masse depuis l'IP de Vercel ressemble à du
//    multi-comptes piloté par un robot », après un compte bloqué) — mais
//    n'importe qui pouvait encore la déclencher en ouvrant son adresse, et la
//    réponse listait les identifiants Vinted de chacun. Elle exige désormais la
//    session d'un vendeur et ne touche QU'À SES comptes (audit de sécurité,
//    4 octobre — banc routes-ecriture.cjs).
// Rafraichit de facon CENTRALISEE les tokens Vinted de tous les comptes lies,
// puis les persiste dans Supabase. But : que Julien puisse consulter ses comptes
// depuis n'importe quel appareil SANS avoir a se reconnecter ni a repasser par
// l'extension - les autres applis Vinted font pareil (elles gardent la session
// vivante via le refresh_token).
//
// Appele :
//  - a l'ouverture de l'app (App.jsx, une fois au demarrage) ;
//  - par un cron Vercel (voir vercel.json) toutes les quelques heures, pour que
//    la session reste vivante meme quand l'app n'est pas ouverte.
//
// Point cle : on ne rafraichit QUE si l'access_token est expire (ou proche de
// l'expiration). Vinted fait tourner le refresh_token a chaque refresh (l'ancien
// est invalide), donc rafraichir inutilement multiplie les rotations et les
// risques de course entre appareils. On decode l'exp du JWT pour l'eviter.

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';   // (12 nov.) la base d’essai sur « Preview »
// ⚠️ CLÉ DE SERVICE QUAND ELLE EXISTE. Ces routes tournent sur le serveur, sans
// vendeur connecté : à la seconde où la base est cloisonnée (RLS), la clé
// publique ne peut plus rien lire ni écrire et l'endpoint devient muet — c'est
// LE blocage qui empêchait d'activer le multi-vendeurs. On prend donc
// `SUPABASE_SERVICE_KEY` (variable d'environnement Vercel, jamais dans le
// dépôt) si elle est définie, et on retombe sur la clé publique tant qu'elle ne
// l'est pas : le comportement d'aujourd'hui reste identique.
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxnb254enJ6amNxdGhqdGJkcHpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk1ODIyMjYsImV4cCI6MjA5NTE1ODIyNn0.QJQSKILJLEpbDvBP4w7xD-olxoUjX1H2rxrYdo63GWQ';

// Marge : on rafraichit si le token expire dans moins de 15 min.
const REFRESH_MARGIN_S = 15 * 60;

// Decode l'exp (timestamp) d'un JWT sans verifier la signature.
function jwtExp(token) {
  try {
    const payload = token.split('.')[1];
    const json = Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    return JSON.parse(json).exp || 0;
  } catch { return 0; }
}

function readSetCookie(headers, name) {
  let list = [];
  try { if (typeof headers.getSetCookie === 'function') list = headers.getSetCookie(); } catch { /* ignore */ }
  if (!list.length) { const raw = headers.get('set-cookie'); if (raw) list = [raw]; }
  for (const c of list) {
    const m = new RegExp(`(?:^|,\\s*)${name}=([^;]+)`).exec(c);
    if (m) return decodeURIComponent(m[1]);
  }
  return null;
}

// (11 nov., revue de sécurité) `domain` est une colonne que le vendeur écrit
// lui-même (RLS) : elle ne choisit qu'un site Vinted CONNU, jamais un hôte
// quelconque (le serveur aurait posté vers n'importe quelle adresse). Même liste
// que `vinted-connect`. Aucune redirection suivie, délai borné, comptes bornés.
export const hoteRefresh = (domain) => hoteSiteVinted(domain);   // '' : pays inconnu, rien n'est envoyé
const REFRESH_MAX_COMPTES = 25;
const REFRESH_DELAI_MS = 10000;
const REFRESH_PARALLELE = 4;
const REFRESH_BUDGET_MS = 40000;

async function refreshOne(acc) {
  const host = hoteRefresh(acc.domain);
  if (!host) return null;
  const cookie = [
    `access_token_web=${acc.access_token}`,
    acc.refresh_token ? `refresh_token_web=${acc.refresh_token}` : '',
    acc.anon_id ? `anon_id=${acc.anon_id}` : '',
  ].filter(Boolean).join('; ');
  const res = await fetchAvecDelai(`https://${host}/web/api/auth/refresh`, {
    method: 'POST',
    headers: {
      'Cookie': cookie,
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      'Accept': 'application/json, text/plain, */*',
      'x-anon-id': acc.anon_id || '',
      'x-csrf-token': acc.csrf_token || '',
      'Content-Type': 'application/json',
    },
    body: '{}',
    redirect: 'manual',
    signal: AbortSignal.timeout(REFRESH_DELAI_MS),
  }).catch(() => null);
  if (!res || !res.ok) return null;
  let json = {};
  try { json = await res.json(); } catch { json = {}; }
  const newAccess = json.access_token || readSetCookie(res.headers, 'access_token_web');
  const newRefresh = json.refresh_token || readSetCookie(res.headers, 'refresh_token_web') || acc.refresh_token;
  if (!newAccess) return null;
  return { access_token: newAccess, refresh_token: newRefresh };
}

// (16 nov., H22) Rend le NOMBRE de lignes écrites (0 : la paire a changé entre-temps — jamais
// écrasée), ou null (panne). L'écriture est CONDITIONNELLE au refresh_token consommé. Vinted
// vient de CONSOMMER l'ancien : une écriture ratée annoncée « refreshed » laissait le compte cassé
// sans un mot (revue du 17 octobre, `audit-routes-revue.cjs` F) — 3 essais (renouvellement-vinted.js).
async function persist(acc, tokens, filtre, consomme) {
  try {
  const cond = consomme ? `&refresh_token=eq.${encodeURIComponent(consomme)}` : '';
  const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/vinted_accounts?vinted_user_id=eq.${encodeURIComponent(acc.vinted_user_id)}${filtre}${cond}&select=vinted_user_id`, {
    method: 'PATCH',
    headers: { ...sbCle(SUPABASE_KEY), 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: JSON.stringify({ access_token: tokens.access_token, refresh_token: tokens.refresh_token, updated_at: new Date().toISOString() }),
  });
  if (!r || !r.ok) return null;
  const j = await r.json().catch(() => null);
  return Array.isArray(j) ? j.length : null;
  } catch (_) { return null; }
}
async function relireJetons(acc, filtre) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/vinted_accounts?vinted_user_id=eq.${encodeURIComponent(acc.vinted_user_id)}${filtre}&select=access_token,refresh_token&limit=1`, { headers: { ...sbCle(SUPABASE_KEY) } });
    if (!r || !r.ok) return null;
    const j = await r.json().catch(() => null);
    return Array.isArray(j) && j[0] ? j[0] : null;
  } catch (_) { return null; }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const u = await vendeurExige(req, res);
  if (!u) return;
  // (18 déc., anti-abus) chaque appel peut parler à Vinted pour chacun de SES comptes : un débit par vendeur.
  { const d = prendreDebit('vinted-refresh', u.id); if (!d.ok) return refuserTropVite(res, d); }
  // (7 nov.) Sans clé de service, la clé publique ne voit rien sous RLS : 503 dit, jamais « rien à faire ».
  if (repondreSansCleService(res)) return;
  const filtre = `&owner=eq.${encodeURIComponent(u.id)}`;
  try {
    const listRes = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/vinted_accounts?select=*${filtre}&order=vinted_user_id.asc`, {
      headers: { ...sbCle(SUPABASE_KEY) },
    });
    if (!listRes.ok) { res.status(502).json({ error: 'Lecture Supabase impossible' }); return; }
    const accounts = await listRes.json();
    if (!Array.isArray(accounts) || accounts.some(a => a.owner !== u.id)) { res.status(503).json({ error: "Propriété des comptes non confirmée. Aucun renouvellement effectué." }); return; }
    // (29 déc., revue api-sécurité) Au-delà de REFRESH_MAX_COMPTES, ce sont TOUJOURS les jetons qui expirent le plus tôt
    // qui passent (puis le n° du compte) : un ordre total, jamais l'ordre au hasard de la base — un compte ne peut plus
    // être sauté à chaque ouverture pendant que son jeton expire.
    accounts.sort((a, b) => ((a.access_token ? jwtExp(a.access_token) : 0) - (b.access_token ? jwtExp(b.access_token) : 0)) || String(a.vinted_user_id).localeCompare(String(b.vinted_user_id)));
    const now = Math.floor(Date.now() / 1000);
    const summary = [];
    // (11 nov., M39) Plusieurs comptes : REFRESH_PARALLELE à la fois (jamais tous
    // en série, la route dépassait son temps et la dernière écriture n'avait pas
    // lieu) et un budget : un compte pas commencé à temps est dit, jamais tu.
    const debut = Date.now();
    const un = async (acc, i) => {
      if (i >= REFRESH_MAX_COMPTES) return { id: acc.vinted_user_id, action: 'skip_trop_de_comptes' };
      if (!acc.refresh_token) return { id: acc.vinted_user_id, action: 'skip_no_refresh' };
      const exp = jwtExp(acc.access_token);
      if (exp && exp - now > REFRESH_MARGIN_S) return { id: acc.vinted_user_id, action: 'still_valid' };
      if (Date.now() - debut > REFRESH_BUDGET_MS) return { id: acc.vinted_user_id, action: 'skip_budget' };
      // (29 déc., revue des garde-fous) Compte en pause (403/429 reçu par l'extension ou le relais) ou en vérification
      // anti-robot : aucun renouvellement depuis le serveur. Ligne illisible ⇒ rien non plus (« pas su » ne vaut pas « oui »).
      { const pz = await pauseServeurEnCours(async (chemin) => { try { const r0 = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/${chemin}`, { headers: { ...sbCle(SUPABASE_KEY) } }); if (!r0.ok) return null; const j0 = await r0.json(); return Array.isArray(j0) ? j0 : null; } catch (_) { return null; } }, u.id, acc.vinted_user_id, Date.now());
        if (!pz.ok) return { id: acc.vinted_user_id, action: pz.raison === 'base' ? 'skip_pause_illisible' : 'skip_pause' }; }
      // (16 nov., H21/H22) Sous un BAIL par compte, base relue juste avant, écriture conditionnelle.
      const r = await renouvelerSousBail({
        ancien: acc,
        lireJetons: () => relireJetons(acc, filtre),
        rafraichir: (paire) => refreshOne({ ...acc, access_token: paire.access_token, refresh_token: paire.refresh_token }),
        ecrire: (neuve, consomme) => persist(acc, neuve, filtre, consomme),
        bail: bailRenouv({ url: SUPABASE_URL, entetes: sbCle(SUPABASE_KEY), owner: u.id, uid: acc.vinted_user_id }),
      });
      if (r.jetons && r.source === 'autre') return { id: acc.vinted_user_id, action: 'refreshed_elsewhere' };
      if (r.jetons) return { id: acc.vinted_user_id, action: r.persiste ? 'refreshed' : (r.devance ? 'refreshed_elsewhere' : 'refreshed_not_saved') };
      return { id: acc.vinted_user_id, action: r.raison === 'occupe' ? 'skip_en_cours' : 'refresh_failed' };
    };
    const resultats = new Array(accounts.length);
    let prochain = 0;
    const ouvrier = async () => { while (prochain < accounts.length) { const i = prochain++; resultats[i] = await un(accounts[i], i); } };
    await Promise.all(Array.from({ length: Math.min(REFRESH_PARALLELE, accounts.length) }, ouvrier));
    summary.push(...resultats);
    const nonRange = summary.some((x) => x.action === 'refreshed_not_saved');
    res.status(nonRange ? 502 : 200).json({ ok: !nonRange, count: accounts.length, summary });
  } catch (err) {
    res.status(500).json({ error: 'Echec du refresh global' });   // (12 nov.) jamais le détail interne
  }
}
