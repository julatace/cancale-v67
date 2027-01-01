// ═══════════════════════════════════════════════════════════════════════════
// SE CONNECTER SUR L'ORDINATEUR EN SCANNANT UN QR AVEC L'IPHONE (14 nov., lot 119)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « Connexion sur l'ordinateur en scannant un QR avec ton iPhone, sans
// retaper ton mot de passe. » Le flux « un appareil DÉJÀ connecté approuve » :
//
//   1. L'ORDINATEUR (pas connecté) demande un ticket : `creer`. Le ticket est
//      SIGNÉ par le serveur (HMAC) et porte : un identifiant au hasard (128 bits),
//      son expiration (≤ 2 min), le nom que l'ordinateur se donne (« Mac de … »)
//      et l'EMPREINTE d'un secret que seul l'ordinateur garde (en mémoire, jamais
//      dans le QR, jamais rangé). Aucune écriture en base à cette étape : un
//      inconnu ne remplit pas la base en demandant des QR.
//   2. Le QR porte le ticket SEUL (pas le secret). L'iPhone CONNECTÉ le scanne :
//      `voir` (avec SA session) rend « Connecter “Mac de …” ? ».
//   3. C'est SON CLIC qui approuve : `approuver` (avec SA session). La ligne
//      `qrc_{id}` est CRÉÉE (insertion seule : une seconde approbation du même
//      ticket est refusée) au nom du propriétaire NEUTRE, état `approuve`, avec
//      l'identité vérifiée par Supabase (jamais un champ envoyé par le téléphone).
//      ⚠️ Double vérification : un compte qui a un facteur TOTP VÉRIFIÉ ne peut
//      approuver que depuis une session `aal2` (le niveau lu dans SON jeton).
//   4. L'ordinateur attend (`attendre`, ticket + secret) : tant que rien n'est
//      approuvé ⇒ « en attente », RIEN d'autre. Approuvé ⇒ la ligne passe à
//      `consomme` par comparer-et-échanger (un seul gagnant), PUIS la session est
//      fabriquée côté serveur par la voie de Supabase (lien magique généré par
//      l'administration, aussitôt échangé, comme `session-extension`) : une
//      session NEUVE, à elle, ni le jeton de l'iPhone ni aucun mot de passe.
//      ⚠️ Cette session est `aal1` : un compte avec double vérification passe par
//      l'écran du code sur l'ordinateur (`PorteMfa`) — la MFA n'est jamais sautée.
//   Rejoué (déjà consommé) ⇒ refusé. Expiré ⇒ refusé. Mauvais secret ⇒ refusé.
//   Refusé sur l'iPhone ⇒ l'ordinateur le dit, rien n'est créé.
//
// ⚠️ (29 déc., revue sécurité — QRLjacking) Le demandeur ne choisit plus RIEN de ce que l'iPhone
// affiche : l'appareil (navigateur · système) vient de SON en-tête User-Agent, le lieu (ville, pays)
// et l'heure sont CONSTATÉS par le serveur (en-têtes Vercel) et signés dans le ticket. L'ordinateur
// montre un CODE à deux chiffres qui n'est PAS dans le QR (seule son empreinte HMAC y est) : l'iPhone
// doit le taper (correspondance de nombre — approuver suppose d'avoir vu CET écran). Un mauvais code
// ou un pays différent de celui de l'iPhone ⇒ le ticket est BRÛLÉ (refusé), rien n'est connecté.
//
// Pur à l'injection près : `routeQrConnexion` reçoit le dépôt (la base) et
// l'authentification (Supabase) en paramètres — scripts/audit-confort-securite.cjs
// l'EXÉCUTE avec des doublures, api/compte.js avec les vraies.
import { createHmac, createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const QR_DUREE_MS = 120000;           // ≤ 2 min, de la création à la récupération
export const PREFIXE_LIGNE_QR = 'qrc_';
const ID_OK = /^[A-Za-z0-9_-]{22}$/;
const b64u = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64u = (s) => Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64');
const sha = (s) => createHash('sha256').update(String(s)).digest('hex');
const egal = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

// Le nom que l'ordinateur se donne : du texte court, sans balise ni retour.
export function nomAppareilPropre(v) {
  const t = String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
  return t || 'Ordinateur';
}

// L'appareil tel que le SERVEUR le voit (User-Agent), jamais un texte du demandeur.
export function appareilDeUa(ua) {
  const u = String(ua || '');
  const nav = /Edg\//.test(u) ? 'Edge' : /OPR\/|Opera/.test(u) ? 'Opera' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\/|CriOS/.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : '';
  const sys = /iPad/.test(u) ? 'iPad' : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : /Macintosh|Mac OS X/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : /CrOS/.test(u) ? 'ChromeOS' : /Linux/.test(u) ? 'Linux' : '';
  return [nav, sys].filter(Boolean).join(' · ') || 'Ordinateur';
}
// Le lieu CONSTATÉ (en-têtes posés par Vercel, jamais par le navigateur) : pays ISO à 2 lettres, ville.
export function lieuDeEntetes(h = {}) {
  const g = (k) => { const v = h && (h[k] != null ? h[k] : h[k.toLowerCase()]); return Array.isArray(v) ? v[0] : v; };
  const p = String(g('x-vercel-ip-country') || '').trim().toUpperCase();
  let v = String(g('x-vercel-ip-city') || '');
  try { v = decodeURIComponent(v); } catch (_) { /* tel quel */ }
  v = v.replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 30);
  return { pays: /^[A-Z]{2}$/.test(p) ? p : '', ville: v };
}
const empreinteCode = (cle, i, code) => b64u(createHmac('sha256', cle).update(`vrm:qr-code:${i}:${String(code)}`).digest()).slice(0, 22);

// ── LE TICKET (signé, sans état) ────────────────────────────────────────────
export function creerTicket({ cle, ua = '', lieu = {}, maintenant = Date.now(), alea = randomBytes } = {}) {
  if (!cle) return null;
  const i = b64u(alea(16));
  const secret = b64u(alea(32));
  const code = String(10 + (Buffer.from(alea(2)).readUInt16BE(0) % 90));   // 10 à 99, jamais dans le QR
  const corps = { i, e: maintenant + QR_DUREE_MS, a: appareilDeUa(ua), h: sha(secret), t: maintenant, p: String(lieu.pays || ''), v: String(lieu.ville || ''), k: empreinteCode(cle, i, code) };
  const charge = b64u(JSON.stringify(corps));
  const sig = b64u(createHmac('sha256', cle).update(charge).digest());
  return { ticket: `${charge}.${sig}`, secret, code, exp: corps.e, appareil: corps.a };
}

// Rend le contenu du ticket, ou { refus } : 'ticket' (abîmé / signature) · 'expire'.
export function lireTicket(ticket, { cle, maintenant = Date.now() } = {}) {
  const t = String(ticket || '');
  if (!cle || t.length > 900 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(t)) return { refus: 'ticket' };
  const [charge, sig] = t.split('.');
  const attendu = b64u(createHmac('sha256', cle).update(charge).digest());
  if (!egal(sig, attendu)) return { refus: 'ticket' };
  let c = null;
  try { c = JSON.parse(deB64u(charge).toString('utf8')); } catch (_) { return { refus: 'ticket' }; }
  if (!c || !ID_OK.test(String(c.i)) || !Number.isFinite(c.e) || typeof c.h !== 'string' || typeof c.k !== 'string') return { refus: 'ticket' };
  if (!(maintenant < c.e)) return { refus: 'expire' };
  if (c.e - maintenant > QR_DUREE_MS + 5000) return { refus: 'ticket' };   // une expiration plus longue que permise
  return { id: c.i, exp: c.e, appareil: nomAppareilPropre(c.a), h: c.h, k: c.k, creeAt: Number.isFinite(c.t) ? c.t : null, pays: /^[A-Z]{2}$/.test(String(c.p || '')) ? c.p : '', ville: String(c.v || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 30) };
}

export const ligneQr = (id) => PREFIXE_LIGNE_QR + String(id);

// Le niveau d'assurance d'un jeton déjà vérifié par Supabase (`aal1` · `aal2`).
export function aalDe(jeton) {
  try {
    const p = String(jeton || '').split('.')[1];
    const j = JSON.parse(deB64u(p).toString('utf8'));
    return typeof j.aal === 'string' ? j.aal : null;
  } catch (_) { return null; }
}
// (29 déc., revue sécurité v18) L'heure d'émission d'un jeton déjà vérifié par Supabase (ms), ou null (pas lisible).
export function emisDe(jeton) {
  try {
    const p = String(jeton || '').split('.')[1];
    const j = JSON.parse(deB64u(p).toString('utf8'));
    return Number.isFinite(j.iat) ? j.iat * 1000 : null;
  } catch (_) { return null; }
}
export const aDoubleVerif = (u) => (Array.isArray(u && u.factors) ? u.factors : []).some((f) => f && f.factor_type === 'totp' && f.status === 'verified');

// ── LA ROUTE ────────────────────────────────────────────────────────────────
// depot : { lire(id) → { data } | null (absente) | undefined (pas su),
//           inserer(id, data) → true · false (existe déjà) · null (pas su),
//           remplacerSi(id, etatAvant, data) → true (gagné) · false (devancé) · null (pas su) }
// auth  : { utilisateur(jeton) → { id, email, emailConfirme, factors } | null (refusé) | undefined (pas su),
//           session(uid, email) → { access_token, refresh_token, expires_in, user } | null }
// Rend { status, body }.
// ua, lieu : ce que le SERVEUR constate de la requête en cours (User-Agent, en-têtes Vercel).
export async function routeQrConnexion({ corps = {}, jeton = '', cle, depot, auth, maintenant = Date.now(), alea, ua = '', lieu = {} } = {}) {
  const action = String((corps && corps.action) || '');
  if (!cle) return { status: 503, body: { erreur: 'non-configure' } };

  if (action === 'creer') {
    const t = creerTicket({ cle, ua, lieu, maintenant, alea });   // corps.appareil n'est plus lu
    return { status: 200, body: { ok: true, ticket: t.ticket, secret: t.secret, code: t.code, exp: t.exp, appareil: t.appareil } };
  }

  const tk = lireTicket(corps.ticket, { cle, maintenant });
  if (tk.refus) return { status: tk.refus === 'expire' ? 410 : 400, body: { erreur: tk.refus } };
  const id = ligneQr(tk.id);

  if (action === 'voir' || action === 'approuver' || action === 'refuser') {
    const u = await auth.utilisateur(jeton);
    if (u === undefined) return { status: 503, body: { erreur: 'pas-su' } };
    if (!u) return { status: 401, body: { erreur: 'session' } };
    if (action === 'voir') {
      const l = await depot.lire(id);
      if (l === undefined) return { status: 503, body: { erreur: 'pas-su' } };
      const ici = String((lieu && lieu.pays) || '');
      return { status: 200, body: { ok: true, appareil: tk.appareil, exp: tk.exp, creeAt: tk.creeAt, pays: tk.pays, ville: tk.ville, memePays: tk.pays && ici ? tk.pays === ici : null, deja: !!l } };
    }
    if (action === 'approuver') {
      if (!u.email || !u.emailConfirme) return { status: 409, body: { erreur: 'email' } };
      // La double vérification : approuver demande le même niveau qu'entrer dans l'app.
      if (aDoubleVerif(u) && aalDe(jeton) !== 'aal2') return { status: 403, body: { erreur: 'mfa' } };
      // Le code affiché sur l'ordinateur, tapé sur l'iPhone ; le pays de la demande = celui de l'iPhone.
      // Raté ⇒ le ticket est BRÛLÉ (ligne « refusé »), un second essai est impossible.
      const code = String((corps && corps.code) || '').replace(/\D/g, '').slice(0, 2);
      const ici = String((lieu && lieu.pays) || '');
      const raison = !egal(empreinteCode(cle, tk.id, code), tk.k) ? 'code' : (tk.pays && ici && tk.pays !== ici) ? 'pays' : '';
      if (raison) {
        const b = await depot.inserer(id, { etat: 'refuse', raison, uid: '', email: '', at: maintenant, exp: tk.exp, appareil: tk.appareil, rev: 1 });
        if (b === null) return { status: 503, body: { erreur: 'pas-su' } };
        if (b === false) return { status: 409, body: { erreur: 'deja' } };
        return { status: 403, body: { erreur: raison } };
      }
    }
    const etat = action === 'approuver' ? 'approuve' : 'refuse';
    const r = await depot.inserer(id, { etat, uid: action === 'approuver' ? u.id : '', email: action === 'approuver' ? u.email : '', at: maintenant, exp: tk.exp, appareil: tk.appareil, rev: 1 });
    if (r === null) return { status: 503, body: { erreur: 'pas-su' } };
    if (r === false) return { status: 409, body: { erreur: 'deja' } };
    return { status: 200, body: { ok: true, etat } };
  }

  if (action === 'attendre') {
    if (!egal(sha(String(corps.secret || '')), tk.h)) return { status: 403, body: { erreur: 'secret' } };
    const l = await depot.lire(id);
    if (l === undefined) return { status: 503, body: { erreur: 'pas-su' } };
    if (!l) return { status: 200, body: { ok: true, etat: 'attente', exp: tk.exp } };   // rien approuvé : rien d'autre
    const d = l.data || {};
    if (d.etat === 'refuse') return { status: 200, body: { ok: true, etat: 'refuse' } };
    if (d.etat !== 'approuve' || !d.uid) return { status: 410, body: { erreur: 'deja' } };   // consommé : un rejeu est refusé
    // UN seul gagnant : la ligne passe à `consomme` AVANT toute session.
    const g = await depot.remplacerSi(id, 'approuve', { ...d, etat: 'consomme', consommeAt: maintenant, rev: (Number(d.rev) || 0) + 1 });
    if (g === null) return { status: 503, body: { erreur: 'pas-su' } };
    if (!g) return { status: 410, body: { erreur: 'deja' } };
    const s = await auth.session(d.uid, d.email);
    if (!s || !s.access_token || !s.user || s.user.id !== d.uid) return { status: 502, body: { erreur: 'session' } };
    return { status: 200, body: { ok: true, etat: 'connecte', session: s } };
  }
  return { status: 400, body: { erreur: 'action' } };
}

// ── LE DÉPÔT RÉEL (PostgREST, clé de service, propriétaire NEUTRE) ──────────
export function depotPostgrest({ url, entetes, owner, fetcher }) {
  const base = `${url}/rest/v1/app_data`;
  return {
    async lire(id) {
      try {
        const r = await fetcher(`${base}?id=eq.${encodeURIComponent(id)}&owner=eq.${owner}&select=data`, { headers: entetes });
        if (!r.ok) return undefined;
        const j = await r.json();
        return Array.isArray(j) ? (j[0] || null) : undefined;
      } catch (_) { return undefined; }
    },
    async inserer(id, data) {
      try {
        const r = await fetcher(base, { method: 'POST', headers: { ...entetes, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify([{ id, owner, data, updated_at: new Date().toISOString() }]) });
        if (r.status === 409) return false;
        return r.ok ? true : null;
      } catch (_) { return null; }
    },
    async remplacerSi(id, etatAvant, data) {
      try {
        const r = await fetcher(`${base}?id=eq.${encodeURIComponent(id)}&owner=eq.${owner}&data->>etat=eq.${encodeURIComponent(etatAvant)}`, { method: 'PATCH', headers: { ...entetes, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ data, updated_at: new Date().toISOString() }) });
        if (!r.ok) return null;
        const j = await r.json();
        return Array.isArray(j) ? j.length === 1 : null;
      } catch (_) { return null; }
    },
  };
}

// La clé de signature : `QR_CONNEXION_SECRET` si posée, sinon dérivée de la clé de
// service (jamais écrite nulle part, jamais rendue). Aucune ⇒ '' (la route dit 503).
export function cleSignature(nom, env = process.env) {
  const propre = String(env[nom] || '').trim();
  if (propre.length >= 32) return propre;
  const service = String(env.SUPABASE_SERVICE_KEY || '').trim();
  return service ? createHmac('sha256', service).update('vrm:' + nom).digest('hex') : '';
}
