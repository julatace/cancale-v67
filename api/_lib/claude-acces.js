// ═══════════════════════════════════════════════════════════════════════════
// « BRANCHER CLAUDE » — L'ACCÈS DE CLAUDE AU COMPTE VRM D'UN VENDEUR (28 déc., lot v18-mcp)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « brancher Claude sur leur compte VRM, pour demander combien j'ai vendu cette semaine ». Le vendeur ajoute
// VRM comme connecteur personnalisé dans SON Claude (Réglages → Connecteurs → Ajouter un connecteur personnalisé,
// adresse https://vrm.center/mcp). C'est SON Claude qui réfléchit : aucune IA ne tourne sur la clé de Julien (§2.9).
//
// LE PROTOCOLE — OAuth 2.1 avec PKCE, comme les connecteurs de Claude l'attendent :
//   · /.well-known/oauth-protected-resource[/mcp]   la ressource (RFC 9728) : « mon serveur d'autorisation est vrm.center » ;
//   · /.well-known/oauth-authorization-server       les adresses (RFC 8414) ;
//   · /oauth/register                                l'inscription dynamique d'un client (RFC 7591), SANS état : l'identifiant
//                                                    du client est SIGNÉ et porte ses adresses de retour ;
//   · /oauth/authorize                               vérifie la demande, puis ouvre l'APP (`/?claude=<demande signée>`) : le
//                                                    vendeur, connecté à VRM (Supabase Auth), lit « Claude veut LIRE ton
//                                                    compte » et touche Autoriser ou Refuser ;
//   · /oauth/token                                   code + vérificateur PKCE (S256 seul) ⇒ jeton d'accès (1 h) + jeton de
//                                                    renouvellement (30 j, TOURNANT : un ancien rejoué coupe la connexion) ;
//   · /oauth/revoke                                  (RFC 7009) coupe la connexion d'un jeton.
//
// L'IDENTITÉ — jamais un argument d'outil : le vendeur est celui de la SESSION VRM qui a touché « Autoriser » (le serveur
//   relit l'utilisateur chez Supabase Auth), écrit dans le jeton SIGNÉ, puis RE-COMPARÉ à SA ligne `vrm_claude` à chaque
//   appel. Une signature fausse, un jeton expiré, une connexion coupée ⇒ 401.
// AU REPOS — aucun jeton en clair : la ligne `vrm_claude` du vendeur ne garde que leurs EMPREINTES (sha256) et leurs dates.
//   Écritures par comparer-et-échanger sur `data.rev` (api/_lib/cas.js), lecture ratée ⇒ rien d'écrit (503).
// LES CLIENTS ADMIS — leurs adresses de retour : claude.ai, claude.com (et leurs sous-domaines), ou la machine elle-même
//   (http://localhost, http://127.0.0.1 : Claude Desktop, Claude Code). Toute autre adresse est refusée à l'inscription :
//   un site tiers ne peut pas se faire passer pour Claude auprès du vendeur.
// LA CLÉ DE SIGNATURE — `CLAUDE_MCP_SECRET` sur Vercel ; à défaut, dérivée de la clé de service (HMAC, jamais la clé
//   elle-même). Ni l'une ni l'autre ⇒ 503, rien n'est servi.
// LA PORTÉE — `vrm.lecture` : LIRE. Aucun outil n'écrit (api/_lib/claude-mcp.js).
// Tenu par scripts/audit-claude-mcp.cjs (EXÉCUTE les routes sur une base factice, mutations comprises).
// ═══════════════════════════════════════════════════════════════════════════
import crypto from 'node:crypto';
import { modifierLigneCas } from './cas.js';
import { fetchAvecDelai } from './fetch-delai.js';

export const ORIGINE = 'https://vrm.center';
export const URL_MCP = `${ORIGINE}/mcp`;
export const URL_RESSOURCE_META = `${ORIGINE}/.well-known/oauth-protected-resource/mcp`;
export const LIGNE_CLAUDE = 'vrm_claude';
export const PORTEE = 'vrm.lecture';
export const DUREE_ACCES_MS = 3600e3;
export const DUREE_RENOUV_MS = 30 * 864e5;
export const DUREE_CODE_MS = 5 * 60e3;
export const DUREE_DEMANDE_MS = 15 * 60e3;
export const CONNEXIONS_MAX = 10;
const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RE_X = /^[0-9a-f]{24}$/;
const RE_VERIF = /^[A-Za-z0-9._~-]{43,128}$/;
const RE_DEFI = /^[A-Za-z0-9_-]{43}$/;

// ── LA CLÉ ET LES JETONS SIGNÉS ─────────────────────────────────────────────
export function cleSignature(env = process.env) {
  const propre = String((env && env.CLAUDE_MCP_SECRET) || '');
  if (propre.length >= 32) return propre;
  const service = String((env && env.SUPABASE_SERVICE_KEY) || '');
  return service ? crypto.createHmac('sha256', service).update('vrm-claude-mcp-v1').digest('base64url') : '';
}
const b64 = (o) => Buffer.from(JSON.stringify(o), 'utf8').toString('base64url');
const sig = (cle, genre, corps) => crypto.createHmac('sha256', cle).update(`${genre}.${corps}`).digest('base64url');
export const empreinte = (t) => crypto.createHash('sha256').update(String(t || ''), 'utf8').digest('hex');
const empreinteCourte = (t) => empreinte(t).slice(0, 24);
// Les quatre genres de jeton : un préfixe chacun, et la signature couvre le genre (un code ne passe jamais pour un accès).
const PREFIXES = { client: 'vrmc_', demande: 'vrmd_', code: 'vrmk_', acces: 'vrma_', renouv: 'vrmr_' };
export function emballer(cle, genre, obj) {
  const corps = b64(obj);
  return `${PREFIXES[genre]}${corps}.${sig(cle, genre, corps)}`;
}
// Rend l'objet, ou null (forme, signature, expiration). Durée constante sur la signature.
export function deballer(cle, genre, jeton, maintenant = Date.now()) {
  const p = PREFIXES[genre];
  const t = String(jeton || '');
  if (!cle || !p || !t.startsWith(p) || t.length > 4000) return null;
  const [corps, s, reste] = t.slice(p.length).split('.');
  if (!corps || !s || reste !== undefined) return null;
  const attendu = sig(cle, genre, corps);
  if (s.length !== attendu.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(attendu))) return null;
  let o; try { o = JSON.parse(Buffer.from(corps, 'base64url').toString('utf8')); } catch (_) { return null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  if (o.e != null && !(Number(o.e) > maintenant)) return null;
  return o;
}
const memeEmpreinte = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === 64 && b.length === 64
  && crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));

// ── LES ADRESSES DE RETOUR ADMISES ──────────────────────────────────────────
export function retourAdmis(u) {
  const s = String(u || '');
  if (!s || s.length > 300 || /[\s<>"'#]/.test(s)) return false;
  let x; try { x = new URL(s); } catch (_) { return false; }
  if (x.username || x.password || x.hash) return false;
  const h = x.hostname.toLowerCase();
  if (x.protocol === 'http:') return h === 'localhost' || h === '127.0.0.1' || h === '[::1]';
  if (x.protocol !== 'https:') return false;
  return h === 'claude.ai' || h === 'claude.com' || h.endsWith('.claude.ai') || h.endsWith('.claude.com');
}
const txt = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const hoteDe = (u) => { try { return new URL(u).host; } catch (_) { return ''; } };

// ── LES MÉTADONNÉES ─────────────────────────────────────────────────────────
export const metaRessource = () => ({
  resource: URL_MCP, authorization_servers: [ORIGINE], scopes_supported: [PORTEE], bearer_methods_supported: ['header'],
  resource_name: 'VRM', resource_documentation: `${ORIGINE}/aide`,
});
export const metaServeur = () => ({
  issuer: ORIGINE,
  authorization_endpoint: `${ORIGINE}/oauth/authorize`, token_endpoint: `${ORIGINE}/oauth/token`,
  registration_endpoint: `${ORIGINE}/oauth/register`, revocation_endpoint: `${ORIGINE}/oauth/revoke`,
  response_types_supported: ['code'], grant_types_supported: ['authorization_code', 'refresh_token'],
  code_challenge_methods_supported: ['S256'], token_endpoint_auth_methods_supported: ['none'],
  revocation_endpoint_auth_methods_supported: ['none'], scopes_supported: [PORTEE], service_documentation: `${ORIGINE}/aide`,
});
export const enteteNonAutorise = () => `Bearer resource_metadata="${URL_RESSOURCE_META}", scope="${PORTEE}"`;

// ── L'INSCRIPTION D'UN CLIENT (RFC 7591), sans état ─────────────────────────
export function inscrireClient(corps, cle, maintenant = Date.now()) {
  const c = corps && typeof corps === 'object' ? corps : {};
  const retours = Array.isArray(c.redirect_uris) ? c.redirect_uris.map(String) : [];
  if (!retours.length || retours.length > 5 || !retours.every(retourAdmis)) return { status: 400, body: { error: 'invalid_redirect_uri', error_description: 'Adresse de retour refusée : seules celles de Claude sont admises.' } };
  const methode = c.token_endpoint_auth_method == null ? 'none' : String(c.token_endpoint_auth_method);
  if (methode !== 'none') return { status: 400, body: { error: 'invalid_client_metadata', error_description: 'Client public seulement (token_endpoint_auth_method none).' } };
  const grants = Array.isArray(c.grant_types) ? c.grant_types.map(String) : ['authorization_code', 'refresh_token'];
  if (!grants.every((g) => g === 'authorization_code' || g === 'refresh_token')) return { status: 400, body: { error: 'invalid_client_metadata', error_description: 'grant_types non pris en charge.' } };
  const nom = txt(c.client_name, 60) || 'Claude';
  const id = emballer(cle, 'client', { r: retours, n: nom, t: Math.floor(maintenant / 1000) });
  return { status: 201, body: { client_id: id, client_id_issued_at: Math.floor(maintenant / 1000), client_name: nom, redirect_uris: retours,
    grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none', scope: PORTEE } };
}

// ── /oauth/authorize : la demande vérifiée, puis l'écran de l'app ───────────
// Rend { status: 302, location } (vers l'app, ou vers le client avec une erreur) ou { status: 400, body } quand l'adresse de
// retour elle-même n'est pas sûre (on ne redirige jamais vers une adresse non vérifiée).
export function autoriser(q, cle, maintenant = Date.now()) {
  const p = q && typeof q === 'object' ? q : {};
  const client = deballer(cle, 'client', p.client_id, maintenant);
  if (!client || !Array.isArray(client.r)) return { status: 400, body: { error: 'invalid_client', error_description: 'Client inconnu : ajoute de nouveau le connecteur dans Claude.' } };
  const retour = p.redirect_uri != null && p.redirect_uri !== '' ? String(p.redirect_uri) : (client.r.length === 1 ? client.r[0] : '');
  if (!retour || !client.r.includes(retour) || !retourAdmis(retour)) return { status: 400, body: { error: 'invalid_request', error_description: 'Adresse de retour inconnue pour ce client.' } };
  const etat = p.state == null ? '' : String(p.state);
  const erreur = (code, d) => { const u = new URL(retour); u.searchParams.set('error', code); if (d) u.searchParams.set('error_description', d); if (etat) u.searchParams.set('state', etat); u.searchParams.set('iss', ORIGINE); return { status: 302, location: u.toString() }; };
  if (etat.length > 500) return erreur('invalid_request', 'state trop long');
  if (String(p.response_type || '') !== 'code') return erreur('unsupported_response_type');
  if (String(p.code_challenge_method || '') !== 'S256' || !RE_DEFI.test(String(p.code_challenge || ''))) return erreur('invalid_request', 'PKCE S256 obligatoire');
  const portee = String(p.scope || '').trim();
  if (portee && portee.split(/\s+/).some((s) => s !== PORTEE)) return erreur('invalid_scope', `seule la portée ${PORTEE} existe`);
  if (p.resource != null && p.resource !== '' && ![URL_MCP, ORIGINE, `${ORIGINE}/`].includes(String(p.resource))) return erreur('invalid_target', 'ressource inconnue');
  const demande = emballer(cle, 'demande', { c: empreinteCourte(p.client_id), r: retour, ch: String(p.code_challenge), s: etat, n: client.n || 'Claude', e: maintenant + DUREE_DEMANDE_MS });
  return { status: 302, location: `${ORIGINE}/?claude=${encodeURIComponent(demande)}` };
}
// Ce que l'écran d'accord montre (le nom du client et l'hôte où Claude revient) — sans session, rien de secret.
export function voirDemande(demande, cle, maintenant = Date.now()) {
  const d = deballer(cle, 'demande', demande, maintenant);
  if (!d) return { status: 410, body: { ok: false, erreur: 'demande', message: 'Cette demande a expiré. Recommence depuis Claude.' } };
  return { status: 200, body: { ok: true, client: txt(d.n, 60) || 'Claude', hote: hoteDe(d.r), portee: PORTEE, lectureSeule: true } };
}

// ── LA LIGNE DU VENDEUR ─────────────────────────────────────────────────────
// data : { connexions: [{ x, client, hote, cree, renouvele, aH, aExp, rH, rExp }], codesVus: { x: exp }, rev }
// (29 déc., revue api-sécurité) La fenêtre où le jeton de renouvellement qui vient de servir peut être rejoué sans couper.
export const GRACE_RENOUV_MS = 60000;
const FRERES_MAX = 3;
// Les empreintes d'accès valables d'une connexion : la paire courante, et ses sœurs nées dans le délai de grâce.
const accesValable = (c, h, maintenant) => (Number(c.aExp) > maintenant && memeEmpreinte(c.aH, h))
  || (Array.isArray(c.freres) && c.freres.some((f) => f && Number(f.aExp) > maintenant && memeEmpreinte(f.aH, h)));
const connexionsDe = (d) => (d && Array.isArray(d.connexions) ? d.connexions.filter((c) => c && RE_X.test(String(c.x || ''))) : []);
const vivantes = (cs, maintenant) => cs.filter((c) => Number(c.rExp) > maintenant);
async function lireConnexions({ base, entetes, f, owner }) {
  try {
    const r = await f(`${base}/rest/v1/app_data?owner=eq.${encodeURIComponent(owner)}&id=eq.${LIGNE_CLAUDE}&select=c:data->connexions&limit=1`, { headers: entetes });
    if (!r || !r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j)) return undefined;
    return j[0] && Array.isArray(j[0].c) ? j[0].c : [];
  } catch (_) { return undefined; }
}
const modifier = (deps, owner, fn) => modifierLigneCas({ url: deps.base, entetes: deps.entetes, owner, id: LIGNE_CLAUDE, modifier: fn, fetcher: deps.f });
const nouveauX = () => crypto.randomBytes(12).toString('hex');
const alea = () => crypto.randomBytes(24).toString('base64url');
function paire(cle, owner, x, maintenant) {
  const a = emballer(cle, 'acces', { o: owner, x, j: alea(), e: maintenant + DUREE_ACCES_MS });
  const r = emballer(cle, 'renouv', { o: owner, x, j: alea(), e: maintenant + DUREE_RENOUV_MS });
  return { a, r, aH: empreinte(a), rH: empreinte(r), aExp: maintenant + DUREE_ACCES_MS, rExp: maintenant + DUREE_RENOUV_MS };
}
const reponseJetons = (p) => ({ access_token: p.a, token_type: 'Bearer', expires_in: Math.round(DUREE_ACCES_MS / 1000), refresh_token: p.r, scope: PORTEE });
const deps0 = (deps) => ({ base: deps.base, entetes: { apikey: deps.cle, Authorization: `Bearer ${deps.cle}` }, f: deps.fetch || fetchAvecDelai, maintenant: deps.maintenant || Date.now(), sig: cleSignature(deps.env || process.env) });

// ── L'ACCORD DU VENDEUR (l'app, SA session) ─────────────────────────────────
// deps : { base, cle, env, fetch, user (session vérifiée), corps: { demande, decision }, acces(owner) → bool|null }
export async function accorder(deps) {
  const D = deps0(deps);
  if (!deps.cle || !D.sig) return { status: 503, body: { ok: false, erreur: 'non-configure' } };
  const user = deps.user;
  if (!user || !RE_UUID.test(String(user.id || ''))) return { status: 401, body: { ok: false, erreur: 'session' } };
  const c = deps.corps && typeof deps.corps === 'object' ? deps.corps : {};
  const d = deballer(D.sig, 'demande', c.demande, D.maintenant);
  if (!d || !retourAdmis(d.r)) return { status: 410, body: { ok: false, erreur: 'demande', message: 'Cette demande a expiré. Recommence depuis Claude.' } };
  const vers = (params) => { const u = new URL(d.r); for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v); if (d.s) u.searchParams.set('state', d.s); u.searchParams.set('iss', ORIGINE); return u.toString(); };
  if (String(c.decision || '') !== 'oui') return { status: 200, body: { ok: true, redirection: vers({ error: 'access_denied' }) } };
  if (typeof deps.acces === 'function' && (await deps.acces(user.id)) === false) return { status: 402, body: { ok: false, erreur: 'abonnement', message: 'Ton abonnement VRM n’est plus actif.' } };
  const cs = await lireConnexions({ ...D, owner: user.id });
  if (cs === undefined) return { status: 503, body: { ok: false, erreur: 'base', message: 'Réessaie dans un instant.' } };
  if (vivantes(connexionsDe({ connexions: cs }), D.maintenant).length >= CONNEXIONS_MAX) return { status: 409, body: { ok: false, erreur: 'trop', max: CONNEXIONS_MAX, message: 'Coupe une connexion Claude dans Paramètres d’abord.' } };
  const code = emballer(D.sig, 'code', { o: String(user.id), x: nouveauX(), c: d.c, r: d.r, ch: d.ch, n: txt(d.n, 60), e: D.maintenant + DUREE_CODE_MS });
  return { status: 200, body: { ok: true, redirection: vers({ code }) } };
}

// ── /oauth/token ────────────────────────────────────────────────────────────
// deps : { base, cle, env, fetch, corps (formulaire décodé), maintenant }
export async function jeton(deps) {
  const D = deps0(deps);
  const err = (status, error, d) => ({ status, body: { error, ...(d ? { error_description: d } : {}) } });
  if (!deps.cle || !D.sig) return err(503, 'temporarily_unavailable');
  const c = deps.corps && typeof deps.corps === 'object' ? deps.corps : {};
  const g = String(c.grant_type || '');
  if (g === 'authorization_code') {
    const k = deballer(D.sig, 'code', c.code, D.maintenant);
    if (!k || !RE_UUID.test(String(k.o || '')) || !RE_X.test(String(k.x || ''))) return err(400, 'invalid_grant', 'code inconnu ou expiré');
    if (!c.client_id || empreinteCourte(c.client_id) !== k.c) return err(400, 'invalid_grant', 'client différent');
    if (c.redirect_uri != null && c.redirect_uri !== '' && String(c.redirect_uri) !== k.r) return err(400, 'invalid_grant', 'adresse de retour différente');
    const v = String(c.code_verifier || '');
    if (!RE_VERIF.test(v) || crypto.createHash('sha256').update(v).digest('base64url') !== k.ch) return err(400, 'invalid_grant', 'vérificateur PKCE faux');
    const p = paire(D.sig, k.o, k.x, D.maintenant);
    let refus = '';
    const ok = await modifier(D, k.o, (d) => {
      const vus = d && d.codesVus && typeof d.codesVus === 'object' ? d.codesVus : {};
      const cs = vivantes(connexionsDe(d), D.maintenant);
      // Un code ne sert qu'UNE fois : sa connexion existe déjà, ou il a déjà servi (connexion coupée depuis) ⇒ refusé.
      if (vus[k.x] || cs.some((x) => x.x === k.x)) { refus = 'invalid_grant'; return undefined; }
      if (cs.length >= CONNEXIONS_MAX) { refus = 'access_denied'; return undefined; }
      const codesVus = Object.fromEntries(Object.entries(vus).filter(([, e]) => Number(e) > D.maintenant));
      codesVus[k.x] = k.e;
      const neuve = { x: k.x, client: txt(k.n, 60) || 'Claude', hote: hoteDe(k.r), cree: new Date(D.maintenant).toISOString(), renouvele: null, aH: p.aH, aExp: p.aExp, rH: p.rH, rExp: p.rExp };
      return { ...(d || {}), connexions: [neuve, ...cs], codesVus };
    });
    if (refus) return err(400, refus, refus === 'invalid_grant' ? 'code déjà utilisé' : 'trop de connexions');
    if (ok !== true) return err(503, 'temporarily_unavailable');
    return { status: 200, body: reponseJetons(p) };
  }
  if (g === 'refresh_token') {
    const r = deballer(D.sig, 'renouv', c.refresh_token, D.maintenant);
    if (!r || !RE_UUID.test(String(r.o || '')) || !RE_X.test(String(r.x || ''))) return err(400, 'invalid_grant', 'jeton de renouvellement inconnu ou expiré');
    const h = empreinte(c.refresh_token);
    const p = paire(D.sig, r.o, r.x, D.maintenant);
    let refus = '';
    const ok = await modifier(D, r.o, (d) => {
      const cs = vivantes(connexionsDe(d), D.maintenant);
      const i = cs.findIndex((x) => x.x === r.x);
      if (i < 0) { refus = 'invalid_grant'; return undefined; }
      const ci = cs[i];
      const freres = Array.isArray(ci.freres) ? ci.freres.filter((f) => f && typeof f.rH === 'string') : [];
      const courant = memeEmpreinte(ci.rH, h) || freres.some((f) => memeEmpreinte(f.rH, h));
      // ⚠️ (29 déc., revue api-sécurité) DÉLAI DE GRÂCE : le jeton QUI VIENT d'être échangé (`prec`), rejoué moins de
      // `GRACE_RENOUV_MS` après — deux outils lancés en parallèle à l'expiration du jeton d'accès, une réponse perdue puis
      // rejouée par le client — rend une paire neuve, SŒUR de la précédente (les deux restent valables), au lieu de couper
      // la connexion sans un mot. Au-delà de la fenêtre, un ancien jeton rejoué coupe toujours (OAuth 2.1 §4.3.1).
      const grace = !courant && ci.prec && memeEmpreinte(ci.prec.h, h) && D.maintenant - Number(ci.prec.le) <= GRACE_RENOUV_MS && D.maintenant >= Number(ci.prec.le);
      // (OAuth 2.1 §4.3.1) Un ANCIEN jeton de renouvellement rejoué : quelqu'un d'autre l'a ⇒ la connexion est coupée.
      if (!courant && !grace) { refus = 'invalid_grant'; return { ...(d || {}), connexions: cs.filter((_, j) => j !== i) }; }
      const neuf = { aH: p.aH, aExp: p.aExp, rH: p.rH, rExp: p.rExp, renouvele: new Date(D.maintenant).toISOString() };
      const maj = grace
        ? { ...ci, ...neuf, freres: [...freres, { rH: ci.rH, aH: ci.aH, aExp: ci.aExp }].slice(-FRERES_MAX) }
        : { ...ci, ...neuf, prec: { h, le: D.maintenant }, freres: [] };
      return { ...(d || {}), connexions: cs.map((x, j) => (j === i ? maj : x)) };
    });
    if (refus) return err(400, refus, 'connexion coupée');
    if (ok !== true) return err(503, 'temporarily_unavailable');
    return { status: 200, body: reponseJetons(p) };
  }
  return err(400, 'unsupported_grant_type');
}

// ── /oauth/revoke (RFC 7009) : toujours 200, la connexion du jeton coupée ───
export async function revoquer(deps) {
  const D = deps0(deps);
  if (!deps.cle || !D.sig) return { status: 503, body: { error: 'temporarily_unavailable' } };
  const t = String((deps.corps && deps.corps.token) || '');
  const o = deballer(D.sig, 'renouv', t, D.maintenant) || deballer(D.sig, 'acces', t, D.maintenant);
  if (o && RE_UUID.test(String(o.o || '')) && RE_X.test(String(o.x || ''))) {
    const h = empreinte(t);
    const ok = await modifier(D, o.o, (d) => {
      const cs = connexionsDe(d);
      const sienne = (x) => memeEmpreinte(x.rH, h) || memeEmpreinte(x.aH, h) || (Array.isArray(x.freres) && x.freres.some((f) => f && (memeEmpreinte(f.rH, h) || memeEmpreinte(f.aH, h))));
      const reste = cs.filter((x) => !(x.x === o.x && sienne(x)));
      return reste.length === cs.length ? undefined : { ...(d || {}), connexions: reste };
    });
    if (ok === null) return { status: 503, body: { error: 'temporarily_unavailable' } };
  }
  return { status: 200, body: {} };
}

// ── LA VÉRIFICATION D'UN APPEL À /mcp ───────────────────────────────────────
// Rend { ok: true, owner, x } · { ok: false, status: 401 } (inconnu, expiré, coupé) · { ok: false, status: 503 } (pas su).
// Le vendeur vient du jeton SIGNÉ ET de SA ligne (l'empreinte du jeton y est) — jamais d'ailleurs.
export async function verifierAcces(deps) {
  const D = deps0(deps);
  if (!deps.cle || !D.sig) return { ok: false, status: 503 };
  const t = String(deps.jeton || '');
  const a = deballer(D.sig, 'acces', t, D.maintenant);
  if (!a || !RE_UUID.test(String(a.o || '')) || !RE_X.test(String(a.x || ''))) return { ok: false, status: 401 };
  const cs = await lireConnexions({ ...D, owner: String(a.o) });
  if (cs === undefined) return { ok: false, status: 503 };
  const c = connexionsDe({ connexions: cs }).find((x) => x.x === a.x);
  if (!c || !accesValable(c, empreinte(t), D.maintenant)) return { ok: false, status: 401 };
  return { ok: true, owner: String(a.o).toLowerCase(), x: a.x };
}

// ── PARAMÈTRES : SES connexions (SA session) ────────────────────────────────
// GET ⇒ { ok, connexions: [{ id, client, hote, cree, renouvele, expire }], adresse } · POST { action: 'couper', id } | { action: 'tout' }.
export async function connexionsVendeur(deps) {
  const D = deps0(deps);
  if (!deps.cle || !D.sig) return { status: 503, body: { ok: false, erreur: 'non-configure' } };
  const user = deps.user;
  if (!user || !RE_UUID.test(String(user.id || ''))) return { status: 401, body: { ok: false, erreur: 'session' } };
  const vue = (cs) => ({ status: 200, body: { ok: true, adresse: URL_MCP,
    connexions: vivantes(connexionsDe({ connexions: cs }), D.maintenant).map((c) => ({ id: c.x, client: txt(c.client, 60), hote: txt(c.hote, 80), cree: String(c.cree || ''), renouvele: c.renouvele ? String(c.renouvele) : null, expire: new Date(Number(c.rExp)).toISOString() })) } });
  if (deps.methode === 'GET') {
    const cs = await lireConnexions({ ...D, owner: user.id });
    if (cs === undefined) return { status: 503, body: { ok: false, erreur: 'base', message: 'Réessaie dans un instant.' } };
    return vue(cs);
  }
  if (deps.methode !== 'POST') return { status: 405, body: { ok: false } };
  const c = deps.corps && typeof deps.corps === 'object' ? deps.corps : {};
  const action = String(c.action || '');
  if (action !== 'couper' && action !== 'tout') return { status: 400, body: { ok: false, erreur: 'action' } };
  const id = String(c.id || '');
  if (action === 'couper' && !RE_X.test(id)) return { status: 400, body: { ok: false, erreur: 'id' } };
  let reste = null;
  const ok = await modifier(D, user.id, (d) => {
    const cs = connexionsDe(d);
    reste = action === 'tout' ? [] : cs.filter((x) => x.x !== id);
    return { ...(d || {}), connexions: reste };
  });
  if (ok !== true) return { status: 503, body: { ok: false, erreur: 'base', message: 'Rien n’a changé. Réessaie dans un instant.' } };
  return vue(reste || []);
}
