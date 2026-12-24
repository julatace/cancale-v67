// ════════════════════════════════════════════════════════════════════════════
// LE JOURNAL DES ERREURS, SANS DONNÉE PERSONNELLE (22 déc. 2026, avant le lancement)
// ════════════════════════════════════════════════════════════════════════════
// But : que le propriétaire de l'installation (Julien) voie un défaut AVANT qu'un
// client le lui dise. Toute erreur non attrapée de l'app (window.onerror,
// unhandledrejection, filets React) et de l'extension (service worker, scripts
// des pages) arrive ici par `POST /api/compte?mode=erreurs`.
//
// ⚠️ Rien n'est envoyé par e-mail ni par notification (décision de Julien, 22 déc. :
//    « le même mail 4 ou 5 fois, c'est débile ») : le journal se LIT, dans
//    Réglages → Administration → « Erreurs récentes ». Aucun service tiers.
//
// CE QUI EST GARDÉ : le message, chiffres et identifiants retirés ; les cadres de
// pile de NOTRE code (fichier:ligne:colonne, sans adresse ni paramètre) ; la
// version ; le nom de l'écran ; la famille du navigateur ; d'où elle vient.
// CE QUI NE L'EST JAMAIS : un e-mail, un pseudo (ses pseudos Vinted sont relus et
// retirés), un titre, une adresse (URL), un jeton, un montant, un chiffre.
// Le serveur ne croit pas le navigateur : il RE-NETTOIE tout (liste blanche).
//
// OÙ : UNE ligne par vendeur, `erreurs_journal_<uid>` (owner = le vendeur, RLS :
// elle est à lui, elle part avec son export et sa suppression), écrite par
// comparer-et-échanger sur `data.rev`. Une même erreur (signature = origine +
// message nettoyé + fichier du premier cadre à nous) est UNE entrée qui compte.
// Bornes : 200 occurrences par jour et par vendeur, 20 erreurs NOUVELLES par
// jour, 40 entrées gardées (la plus ancienne vue part). Au-delà : 429, rien écrit.
// Une lecture ratée n'écrit RIEN (503) : le navigateur garde sa file et rejoue.
// ════════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { proprietaireInstallation } from './signalement.js';

export const PREFIXE_JOURNAL = 'erreurs_journal_';
export const PAR_JOUR = 200;            // occurrences acceptées par vendeur et par jour (Paris)
export const NOUVELLES_PAR_JOUR = 20;   // signatures nouvelles par vendeur et par jour
export const GARDEES = 40;              // entrées gardées dans la ligne
export const PAR_ENVOI = 10;            // erreurs par requête
export const JOURS_LISTE = 14;          // ce que le propriétaire voit
export const SOURCES = Object.freeze(['app', 'extension-fond', 'extension-page']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });
export const jourParis = (ms) => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
export const idJournal = (uid) => PREFIXE_JOURNAL + String(uid).toLowerCase().replace(/-/g, '');

const echapperRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// LE message : tout ce qui peut être une donnée tombe. Idempotent.
// `pseudos` : les pseudos de SES comptes (relus en base), retirés où qu'ils soient.
export function nettoyerMessage(texte, pseudos = []) {
  let s = String(texte == null ? '' : texte).slice(0, 2000);
  try { s = s.replace(/%[0-9a-f]{2}/gi, (m) => { try { return decodeURIComponent(m); } catch (_) { return m; } }); } catch (_) {}
  s = s.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '{email}');   // l'e-mail d'abord (son pseudo en fait partie)
  for (const p of pseudos) {
    const x = String(p || '').trim();
    if (x.length >= 3) s = s.replace(new RegExp(echapperRe(x), 'gi'), '{pseudo}');
  }
  s = s
    .replace(/eyJ[\w-]{6,}\.[\w-]{6,}(\.[\w-]+)?/g, '{jeton}')
    .replace(/\b(Bearer|Basic)\s+\S+/gi, '$1 {jeton}')
    .replace(/((?:\w*_)?(?:token|apikey|api_key|key|csrf|secret|password|session|auth|code)\w*)(\s*[=:]\s*)[^\s'"&,;)]+/gi, '$1$2{jeton}')
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '{id}')
    .replace(/\b[0-9a-f]{16,}\b/gi, '{id}')
    .replace(/\b(?:https?|wss?|chrome-extension|moz-extension|safari-web-extension|blob|data):\/?\/?[^\s'")]+/gi, '{adresse}')
    // Une valeur CITÉE (« reading 'x' », « "…" is not valid JSON ») : un nom de propriété
    // du code se garde (lettres, ≤ 24) ; tout le reste (espace, chiffre, accent, long) est une donnée.
    .replace(/(['"`«“])([^'"`»”\n]{0,300})(['"`»”])/g, (m, a, v, b) => (/^[A-Za-z_$][A-Za-z_$]{0,23}$/.test(v) ? m : `${a}{valeur}${b}`))
    .replace(/[€$£]\s*\d[\d\s.,]*|\d[\d\s.,]*\s*(?:€|eur\b|euros?\b|usd\b|gbp\b)/gi, '{montant}')
    .replace(/\d+/g, '#')
    .replace(/\s+/g, ' ')
    .trim();
  return s.slice(0, 240);
}

// LES cadres de pile : seulement NOTRE code, réduit à « fichier:ligne:colonne ».
// App : /assets/*.js, /src/** (développement) sur NOS adresses seulement (vrm.center, localhost) ;
// extension : chrome-extension://<id>/<fichier>.js, gardé seulement pour une erreur DE l'extension
// (l'id d'une extension installée à la main change d'un ordinateur à l'autre : c'est l'extension
// elle-même qui écarte les cadres d'une autre extension, `pileErreurExt`).
export const ORIGINES_APP = /^https?:\/\/(vrm\.center|www\.vrm\.center|localhost(:\d+)?|127\.0\.0\.1(:\d+)?)$/i;
const RE_CADRE = /(?:at\s+(?:([\w$.<>\[\] ]{1,60}?)\s+\()?|^([\w$.<>]{0,60})@)?((?:https?:\/\/[^/\s)]+|(?:chrome|moz|safari-web)-extension:\/\/[a-z0-9-]+)(\/[^\s):?#]*?))(?:\?[^\s):]*)?:(\d{1,7}):(\d{1,7})\)?\s*$/i;
export function cadresAMoi(pile, { maxCadres = 6, extension: deLExtension = false } = {}) {
  const out = [];
  for (const brut of String(pile == null ? '' : pile).split('\n').slice(0, 40)) {
    const l = brut.trim();
    if (!l) continue;
    const m = l.match(RE_CADRE);
    if (!m) continue;
    const chemin = m[4] || '';
    const extension = /-extension:\/\//i.test(m[3]);
    const app = !deLExtension && !extension && ORIGINES_APP.test(m[3].slice(0, m[3].length - chemin.length)) && /^\/(assets|src)\/[\w./-]+\.(m?js|jsx)$/i.test(chemin);
    const ext = deLExtension && extension && /^\/[\w./-]+\.js$/i.test(chemin);
    if (!app && !ext) continue;                          // une page tierce, une autre extension : pas à nous
    const fichier = chemin.replace(/^\/assets\//, '').replace(/^\//, '').replace(/-[A-Za-z0-9_]{6,}(\.m?js)$/, '$1').slice(0, 60);
    if (!/^[\w./-]+$/.test(fichier)) continue;
    const fn = String(m[1] || m[2] || '').trim();
    const nom = /^[A-Za-z_$][\w$.]{0,40}$/.test(fn) ? fn + ' ' : '';
    out.push(`${nom}${fichier}:${Number(m[5])}:${Number(m[6])}`);
    if (out.length >= maxCadres) break;
  }
  return out;
}

const NAVS = ['Chrome', 'Edge', 'Firefox', 'Safari', 'Orion', 'Opera', 'Vivaldi', 'autre'];
export function familleNavigateur(n) {
  const m = String(n || '').match(/^(?:(iOS|Android|Mac|Windows|Linux) )?(\w+)$/);
  if (!m) return 'autre';
  const fam = NAVS.includes(m[2]) ? m[2] : 'autre';
  return m[1] ? `${m[1]} ${fam}` : fam;
}
const versionPropre = (v) => (/^[\w.+-]{1,40}$/.test(String(v || '')) ? String(v).replace(/\d{9,}/g, '#') : null);
const ecranPropre = (e) => (/^[a-z][\w-]{0,39}$/i.test(String(e || '')) ? String(e) : null);

// FNV-1a : la même erreur au même endroit garde la même signature, quel que soit le déploiement.
export function signature(source, message, cadres) {
  const lieu = String((cadres && cadres[0]) || '').replace(/^\S+ (?=\S)/, '').replace(/:\d+:\d+$/, '');
  let h = 0x811c9dc5;
  const t = `${source}|${message}|${lieu}`;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}

// LA règle : une erreur reçue ⇒ ce qui peut être rangé (ou null). Idempotente.
export function normaliserErreur(e, { pseudos = [] } = {}) {
  if (!e || typeof e !== 'object' || Array.isArray(e)) return null;
  const source = SOURCES.includes(e.source) ? e.source : null;
  if (!source) return null;
  const message = nettoyerMessage(e.message, pseudos);
  if (!message) return null;
  const pile = Array.isArray(e.pile) ? e.pile.join('\n') : e.pile;
  const cadres = cadresAMoi(pile, { extension: source !== 'app' });
  return { sig: signature(source, message, cadres), source, message, cadres, version: versionPropre(e.version), ecran: ecranPropre(e.ecran), navigateur: familleNavigateur(e.navigateur) };
}

async function lireJson(fetcher, adresse, service) {
  try {
    const r = await fetcher(adresse, { headers: sbCle(service) });
    if (!r.ok) return undefined;
    const j = await r.json().catch(() => null);
    return Array.isArray(j) ? j : undefined;
  } catch (_) { return undefined; }
}

const ajouterBorne = (l, v, max = 3) => { const a = (Array.isArray(l) ? l : []).filter((x) => x !== v); if (v) a.push(v); return a.slice(-max); };

// POST : ranger les erreurs de SA session (l'identité vient du jeton, jamais du corps).
export async function recevoirErreurs({ utilisateur, corps, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const { url, service } = cfg(env);
  if (!utilisateur || !UUID.test(String(utilisateur.id || ''))) return { code: 401, corps: { ok: false, raison: 'session' } };
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const liste = corps && Array.isArray(corps.erreurs) ? corps.erreurs.slice(0, PAR_ENVOI) : null;
  if (!liste || !liste.length) return { code: 400, corps: { ok: false, raison: 'corps' } };
  const owner = String(utilisateur.id).toLowerCase();
  // Ses pseudos, pour les retirer d'un message. Pas su ⇒ rien n'est écrit (le navigateur rejoue).
  const comptes = await lireJson(fetcher, `${url}/rest/v1/vinted_accounts?owner=eq.${owner}&select=login`, service);
  if (comptes === undefined) return { code: 503, corps: { ok: false, raison: 'base' } };
  const pseudos = [...comptes.map((c) => c && c.login), String(utilisateur.email || '').split('@')[0]].filter((x) => x && String(x).length >= 3);
  const recues = liste.map((e) => normaliserErreur(e, { pseudos })).filter(Boolean);
  if (!recues.length) return { code: 400, corps: { ok: false, raison: 'corps' } };
  const id = idJournal(owner);
  const jour = jourParis(maintenant);
  const iso = new Date(maintenant).toISOString();
  for (let essai = 0; essai < 3; essai++) {
    const lu = await lireJson(fetcher, `${url}/rest/v1/app_data?owner=eq.${owner}&id=eq.${id}&select=id,data&limit=1`, service);
    if (lu === undefined) return { code: 503, corps: { ok: false, raison: 'base' } };      // lecture ratée : rien d'écrit
    const ligne = lu[0] || null;
    const d = (ligne && ligne.data && typeof ligne.data === 'object') ? ligne.data : {};
    const rev = Number.isInteger(Number(d.rev)) ? Number(d.rev) : 0;
    const memeJour = d.jour === jour;
    let recusJour = memeJour ? (Number(d.recusJour) || 0) : 0;
    let nouvellesJour = memeJour ? (Number(d.nouvellesJour) || 0) : 0;
    const sigs = { ...(d.signatures && typeof d.signatures === 'object' ? d.signatures : {}) };
    let pris = 0, refusees = 0;
    for (const e of recues) {
      if (recusJour >= PAR_JOUR) { refusees++; continue; }
      const avant = sigs[e.sig];
      if (!avant && nouvellesJour >= NOUVELLES_PAR_JOUR) { refusees++; continue; }
      if (!avant) nouvellesJour++;
      recusJour++; pris++;
      sigs[e.sig] = {
        source: e.source, message: e.message, cadres: e.cadres,
        n: ((avant && Number(avant.n)) || 0) + 1,
        premier: (avant && avant.premier) || iso, dernier: iso,
        versions: ajouterBorne(avant && avant.versions, e.version),
        ecrans: ajouterBorne(avant && avant.ecrans, e.ecran),
        navigateurs: ajouterBorne(avant && avant.navigateurs, e.navigateur),
      };
    }
    if (!pris) return { code: 429, corps: { ok: false, raison: 'trop', parJour: PAR_JOUR } };
    const gardees = Object.entries(sigs).sort((a, b) => String(b[1].dernier).localeCompare(String(a[1].dernier))).slice(0, GARDEES);
    const data = { v: 1, rev: rev + 1, jour, recusJour, nouvellesJour, dernier: iso, signatures: Object.fromEntries(gardees) };
    let rep;
    try {
      rep = ligne
        ? await fetcher(`${url}/rest/v1/app_data?owner=eq.${owner}&id=eq.${id}&data->>rev=eq.${rev}`, { method: 'PATCH', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ data, updated_at: iso }) })
        : await fetcher(`${url}/rest/v1/app_data?on_conflict=owner,id`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify([{ owner, id, data, updated_at: iso }]) });
    } catch (_) { return { code: 503, corps: { ok: false, raison: 'base' } }; }
    if (!rep || !rep.ok) return { code: 503, corps: { ok: false, raison: 'base' } };
    const j = await rep.json().catch(() => null);
    if (!Array.isArray(j)) return { code: 503, corps: { ok: false, raison: 'base' } };
    if (j.length !== 1) continue;   // un autre envoi a écrit entre-temps : on relit
    return { code: 200, corps: { ok: true, pris, refusees } };
  }
  return { code: 503, corps: { ok: false, raison: 'concurrence' } };
}

// GET : le PROPRIÉTAIRE seul. Toutes les lignes, regroupées par signature — combien de
// fois, sur combien de comptes (jamais lesquels), première et dernière fois, versions,
// écrans. Pas su ⇒ 503 (jamais une liste vide qui aurait l'air de « aucune erreur »).
export async function listerErreurs({ utilisateur, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now(), proprio: proprioDonne }) {
  const { url, service } = cfg(env);
  const moi = String((utilisateur && utilisateur.id) || '').toLowerCase();
  if (!UUID.test(moi)) return { code: 401, corps: { ok: false, raison: 'session' } };
  if (!service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const proprio = proprioDonne !== undefined ? proprioDonne : await proprietaireInstallation({ env, fetcher });
  if (!proprio || proprio !== moi) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
  const depuis = new Date(maintenant - JOURS_LISTE * 86400000).toISOString();
  const lignes = [];
  for (let page = 0; page < 20; page++) {
    const l = await lireJson(fetcher, `${url}/rest/v1/app_data?id=like.${PREFIXE_JOURNAL}*&updated_at=gte.${encodeURIComponent(depuis)}&select=owner,signatures:data->signatures&order=id.asc&limit=500&offset=${page * 500}`, service);
    if (l === undefined) return { code: 503, corps: { ok: false, raison: 'base' } };
    lignes.push(...l);
    if (l.length < 500) break;
  }
  const parSig = new Map();
  for (const l of lignes) {
    if (!l || !UUID.test(String(l.owner || '')) || !l.signatures || typeof l.signatures !== 'object') continue;
    for (const [sig, e] of Object.entries(l.signatures)) {
      if (!e || typeof e !== 'object' || String(e.dernier || '') < depuis) continue;
      const a = parSig.get(sig) || { sig, source: e.source, message: e.message, cadres: [], n: 0, comptes: new Set(), premier: e.premier, dernier: e.dernier, versions: [], ecrans: [], navigateurs: [] };
      a.n += Number(e.n) || 0;
      a.comptes.add(l.owner);
      if (String(e.premier) < String(a.premier)) a.premier = e.premier;
      if (String(e.dernier) >= String(a.dernier)) { a.dernier = e.dernier; a.cadres = Array.isArray(e.cadres) ? e.cadres.slice(0, 6) : []; a.message = e.message; }
      for (const k of ['versions', 'ecrans', 'navigateurs']) for (const v of (Array.isArray(e[k]) ? e[k] : [])) a[k] = ajouterBorne(a[k], v, 4);
      parSig.set(sig, a);
    }
  }
  const erreurs = [...parSig.values()]
    .sort((x, y) => String(y.dernier).localeCompare(String(x.dernier)))
    .slice(0, 50)
    .map((a) => ({ sig: a.sig, source: a.source, message: a.message, cadres: a.cadres, n: a.n, comptes: a.comptes.size, premier: a.premier, dernier: a.dernier, versions: a.versions, ecrans: a.ecrans, navigateurs: a.navigateurs }));
  return { code: 200, corps: { ok: true, jours: JOURS_LISTE, erreurs } };
}
