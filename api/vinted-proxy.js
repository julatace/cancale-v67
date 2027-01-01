// api/vinted-proxy.js
// Proxy server-side vers l'API interne de Vinted.
// Pourquoi ce fichier existe : le navigateur bloque (CORS) les requêtes faites
// directement depuis cancale-v67.vercel.app vers www.vinted.fr. En passant par
// une fonction serverless Vercel (exécutée côté serveur, pas dans le navigateur),
// il n'y a plus de CORS : le front appelle "/api/vinted-proxy" (même origine),
// et c'est CE fichier qui parle à Vinted pour de vrai.
//
// Utilisation depuis App.jsx (`vintedApiCall`) :
//   fetch('/api/vinted-proxy', {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json', Authorization: 'Bearer <session VRM>' },
//     body: JSON.stringify({ uid: '<vinted_user_id>', endpoint: '/api/v2/users/current' })
//   })
//
// AUTO-REFRESH DES TOKENS (ajouté) : les access_token Vinted expirent au bout
// d'environ 2h. Quand un appel renvoie 401, ce proxy tente un refresh via
// POST /web/api/auth/refresh (host www.vinted.fr) avec le refresh_token_web,
// récupère un nouveau access_token ET un nouveau refresh_token (Vinted fait
// tourner le refresh_token à chaque refresh - l'ancien devient invalide), puis
// rejoue la requête d'origine. Les nouveaux tokens sont rangés ICI, en base
// (3 essais) ; SANS cette persistance, le refresh suivant échouerait car le
// refresh_token stocké serait déjà consommé.
// ⚠️⚠️ (12 nov., sécurité des comptes) AUCUN JETON VINTED NE SORT D'ICI. Avant, le
//    champ `refreshed` renvoyait access_token et refresh_token à la page (revue de
//    robustesse, H1) : un script de la page, une extension curieuse ou une capture
//    d'écran de la console les emportait. La page reçoit seulement `refreshed:
//    { persiste }` (rangé ou non) ; aucune fonction de l'app ne lit plus ces jetons.
//    `scripts/audit-jetons-vinted.cjs` EXÉCUTE la route et cherche les jetons dans
//    chaque réponse.

import './_lib/sans-bruit.js';
import { prendreDebit, refuserTropVite } from './_lib/debit-vendeur.js';   // (24 déc., prop. 43)
import { vendeurExige, lireCommeVendeur, modifierCommeVendeur, insererCommeVendeur, entetesVendeur, URL_SUPABASE_SESSION } from './_lib/session.js';
import { renouvelerSousBail, bailRenouv } from './_lib/renouvellement-vinted.js';   // (16 nov., H21)
import { prendrePlaceServeur } from './_lib/frein-relais-serveur.js';
import { pauseServeurEnCours, poserPauseServeur, retryAfterMs } from './_lib/pause-vinted-serveur.js';   // (29 déc.) la pause 403/429 et la vérification anti-robot
import { HOTES_API, HOTES_SITE, hoteSiteVinted } from './_lib/pays-vinted.js';
import { fetchAvecDelai } from './_lib/fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai

// ⚠️⚠️ 4 OCTOBRE — CE PROXY ÉTAIT UN RELAIS OUVERT. N'importe qui pouvait lui
// envoyer un jeton Vinted (volé ou non) et n'importe quelle adresse Vinted,
// avec n'importe quelle méthode — DELETE compris — et la requête partait de
// l'IP de Vercel, celle de VRM. C'est le schéma que le journal accuse d'avoir
// fait bloquer un compte (§3), et il ne demandait même pas d'être connecté.
// Désormais :
//   1. la SESSION VRM est exigée (401 sinon, aucune requête à Vinted) ;
//   2. les jetons ne viennent PLUS du navigateur : on lit ceux du compte
//      demandé (`uid`) en base, AU NOM du vendeur — RLS ne lui rend que ses
//      comptes, et on filtre en plus sur son `owner` quand la base est
//      cloisonnée. Un compte qui n'est pas à lui → 403, rien ne part ;
//   3. LECTURE seulement : GET, et uniquement les adresses que l'app lit
//      vraiment (`LECTURES_PERMISES`). Les gestes (offres, réponses,
//      bordereaux) passent par l'extension, dans le navigateur du vendeur,
//      avec ses garde-fous — jamais par ici.
// Lecture des comptes ratée → 503 : on ne relaie pas sur une mesure qui n'a pas
// eu lieu.
const LECTURES_PERMISES = [
  /^\/api\/v2\/my_orders\?[\w=&.%-]*$/,
  /^\/api\/v2\/inbox\?[\w=&.%-]*$/,
  /^\/api\/v2\/conversations\/\d{1,20}$/,
  /^\/api\/v2\/transactions\/\d{1,20}$/,
  /^\/api\/v2\/users\/current$/,
  /^\/api\/v2\/wardrobe\/\d{1,20}\/items\?[\w=&.%-]*$/,
  /^\/inbox-notifications\/v1\/notifications\/unread_count$/,
];
export const lecturePermise = (endpoint) => typeof endpoint === 'string' && endpoint.length <= 300 && LECTURES_PERMISES.some((re) => re.test(endpoint));

// Vinted utilise DEUX hosts differents selon l'endpoint (trouve via plusieurs
// "Copy as fetch" reels) : www.vinted.fr/api/v2/... pour les commandes/ventes,
// api.vinted.fr/... (sans /api/v2) pour d'autres services comme les notifs.
const ALLOWED_HOSTS = [...HOTES_SITE, ...HOTES_API];

// Host "site" (www.*) correspondant a un host donne. Le refresh se fait
// toujours sur le domaine site, jamais sur le sous-domaine api.*.
const siteHostFor = (h) => (h && h.startsWith('api.')) ? h.replace(/^api\./, 'www.') : (h || 'www.vinted.fr');

// Construit les headers communs a un appel Vinted pour un access_token donne.
function buildHeaders({ token, anonId, csrfToken, isApiSubdomain, hasBody }) {
  const headers = {
    'Authorization': `Bearer ${token}`,
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7',
    'locale': 'fr-FR',
    'x-anon-id': anonId || '',
    'x-csrf-token': csrfToken || '',
  };
  if (isApiSubdomain) {
    headers['platform'] = 'web';
    headers['x-next-app'] = 'marketplace-web';
  }
  if (hasBody) headers['Content-Type'] = 'application/json';
  return headers;
}

// Reconstitue l'en-tete Cookie a partir des tokens.
function buildCookie({ token, refreshToken, anonId }) {
  const parts = [`access_token_web=${token}`];
  if (refreshToken) parts.push(`refresh_token_web=${refreshToken}`);
  if (anonId) parts.push(`anon_id=${anonId}`);
  return parts.join('; ');
}

// Extrait la valeur d'un cookie depuis les en-tetes Set-Cookie de la reponse.
// Node/undici expose getSetCookie() (tableau) ; fallback sur get('set-cookie').
function readSetCookie(resHeaders, name) {
  let list = [];
  try { if (typeof resHeaders.getSetCookie === 'function') list = resHeaders.getSetCookie(); } catch { /* ignore */ }
  if ((!list || !list.length)) {
    const raw = resHeaders.get('set-cookie');
    if (raw) list = [raw];
  }
  for (const c of list) {
    const m = new RegExp(`(?:^|,\\s*)${name}=([^;]+)`).exec(c);
    if (m) return decodeURIComponent(m[1]);
  }
  return null;
}

// Tente de rafraichir les tokens. Renvoie { access_token, refresh_token } ou null.
async function refreshTokens({ siteHost, token, refreshToken, anonId, csrfToken }) {
  if (!refreshToken) return null;
  try {
    const res = await fetchAvecDelai(`https://${siteHost}/web/api/auth/refresh`, {
      method: 'POST',
      headers: {
        'Cookie': buildCookie({ token, refreshToken, anonId }),
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        'Accept': 'application/json, text/plain, */*',
        'x-anon-id': anonId || '',
        'x-csrf-token': csrfToken || '',
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
    if (!res.ok) return null;
    let json = {};
    try { json = await res.json(); } catch { json = {}; }
    // Les nouveaux tokens sont soit dans le corps JSON, soit dans Set-Cookie.
    const newAccess = json.access_token || readSetCookie(res.headers, 'access_token_web');
    const newRefresh = json.refresh_token || readSetCookie(res.headers, 'refresh_token_web') || refreshToken;
    if (!newAccess) return null;
    return { access_token: newAccess, refresh_token: newRefresh };
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Méthode non supportée, utilise POST' });
    return;
  }
  const u = await vendeurExige(req, res);
  if (!u) return;
  // (24 déc., prop. 43 « charge ») le frein PAR VENDEUR : une boucle ferait bannir l'adresse de Vercel chez Vinted, pour tous.
  { const d = prendreDebit('vinted-proxy', u.id); if (!d.ok) return refuserTropVite(res, d); }

  const { uid, endpoint, host, method, body } = req.body || {};
  if ((method && String(method).toUpperCase() !== 'GET') || body != null) {
    res.status(403).json({ erreur: 'lecture', message: 'Ce relais ne fait que lire. Les gestes passent par l\'extension.' });
    return;
  }
  if (!lecturePermise(endpoint)) {
    res.status(403).json({ erreur: 'adresse', message: 'Adresse Vinted non autorisée.' });
    return;
  }
  if (!/^\d{1,20}$/.test(String(uid || ''))) {
    res.status(400).json({ erreur: 'compte', message: 'Compte Vinted manquant.' });
    return;
  }
  const filtre = `&owner=eq.${encodeURIComponent(u.id)}`;
  const lignes = await lireCommeVendeur(req, `vinted_accounts?select=owner,access_token,refresh_token,anon_id,csrf_token,domain&vinted_user_id=eq.${encodeURIComponent(uid)}${filtre}&limit=1`);
  if (lignes === null) {
    res.status(503).json({ erreur: 'base', message: 'La base ne répond pas — réessaie dans un instant.' });
    return;
  }
  const acc = lignes[0];
  if (!acc || acc.owner !== u.id || !acc.access_token) {
    res.status(403).json({ erreur: 'compte', message: 'Ce compte Vinted n\'est pas relié à ta boutique.' });
    return;
  }
  // (29 déc., revue des garde-fous) LA PAUSE DE CE COMPTE, AVANT TOUT : posée par l'extension (un 403/429 reçu dans le
  // navigateur, ou une vérification anti-robot) ou par ce relais (un 403/429 reçu ici) — `api/_lib/pause-vinted-serveur.js`.
  // Pause en cours, vérification en cours, ou ligne illisible ⇒ rien ne part vers Vinted, aucune place n'est prise.
  const pz = await pauseServeurEnCours((chemin) => lireCommeVendeur(req, chemin), u.id, uid, Date.now());
  if (!pz.ok) {
    if (pz.raison === 'base') res.status(503).json({ erreur: 'pause-illisible', message: 'La base ne répond pas — réessaie dans un instant.' });
    else res.status(429).json({ erreur: pz.raison === 'robot' ? 'robot' : 'pause', resteMs: pz.resteMs, message: pz.raison === 'robot' ? 'Vinted a demandé une vérification sur ce compte : VRM ne lui demande plus rien jusqu’à ce que tu l’aies faite sur vinted.fr.' : 'Vinted a demandé de ralentir : VRM attend avant de lui redemander.' });
    return;
  }
  // ⚠️ 5 nov. : la réserve du COMPTE, tous appareils confondus (le frein de
  // l'app est compté par appareil) — `api/_lib/frein-relais-serveur.js`.
  // Freiné, ou réserve illisible ⇒ rien ne part vers Vinted.
  const place = await prendrePlaceServeur({
    lire: (chemin) => lireCommeVendeur(req, chemin),
    inserer: (ligne) => insererCommeVendeur(req, 'app_data', ligne),
    modifier: (chemin, corps) => modifierCommeVendeur(req, chemin, corps),
  }, u.id, uid, Date.now());
  if (!place.ok) {
    if (place.raison === 'frein') {
      res.status(429).json({ erreur: 'frein', resteMs: place.resteMs, message: 'Ce compte a déjà été relu souvent : VRM attend avant de redemander à Vinted.' });
    } else {
      res.status(503).json({ erreur: 'frein-illisible', message: 'La base ne répond pas — réessaie dans un instant.' });
    }
    return;
  }
  const token = acc.access_token, refreshToken = acc.refresh_token, anonId = acc.anon_id, csrfToken = acc.csrf_token;
  const siteDomain = hoteSiteVinted(acc.domain);
  if (!siteDomain) { res.status(400).json({ error: 'Ce pays Vinted n’est pas pris en charge.' }); return; }
  const targetHost = host && ALLOWED_HOSTS.includes(host) ? host : siteDomain;
  const url = `https://${targetHost}${endpoint}`;
  const isApiSubdomain = targetHost.startsWith('api.');

  // Effectue l'appel Vinted (LECTURE) avec un access_token donne.
  const doCall = (accessToken, refreshTok) => fetchAvecDelai(url, {
    method: 'GET',
    headers: {
      ...buildHeaders({ token: accessToken, anonId, csrfToken, isApiSubdomain, hasBody: false }),
      'Cookie': buildCookie({ token: accessToken, refreshToken: refreshTok, anonId }),
    },
  });

  try {
    let vintedRes = await doCall(token, refreshToken);
    let refreshed = null;

    // Token expire -> on tente un refresh puis on rejoue une seule fois.
    if (vintedRes.status === 401 && refreshToken) {
      // (16 nov., H21) UN renouvellement à la fois par compte (bail), la base RELUE juste avant
      // (une paire déjà changée par un autre relais est reprise sans rappeler Vinted), écriture
      // CONDITIONNELLE au refresh_token consommé, 3 essais ; ratée, elle est DITE (`persiste:false`).
      // ⚠️ Vinted vient de CONSOMMER l'ancien refresh_token : c'est ICI que les nouveaux doivent
      //    être rangés, avec SA session (RLS : seulement sa ligne), filtré sur lui. La page ne
      //    reçoit jamais les jetons (12 nov.).
      const ligneJetons = `vinted_accounts?vinted_user_id=eq.${encodeURIComponent(uid)}${filtre}`;
      const r = await renouvelerSousBail({
        ancien: { access_token: token, refresh_token: refreshToken },
        lireJetons: async () => { const l = await lireCommeVendeur(req, `${ligneJetons}&select=access_token,refresh_token&limit=1`); return l && l[0] ? l[0] : null; },
        rafraichir: (paire) => refreshTokens({ siteHost: siteHostFor(targetHost), token: paire.access_token, refreshToken: paire.refresh_token, anonId, csrfToken }),
        ecrire: (neuve, consomme) => modifierCommeVendeur(req, `${ligneJetons}&refresh_token=eq.${encodeURIComponent(consomme)}&select=vinted_user_id`,
          { access_token: neuve.access_token, refresh_token: neuve.refresh_token, updated_at: new Date().toISOString() }),
        bail: bailRenouv({ url: URL_SUPABASE_SESSION, entetes: entetesVendeur(req), owner: u.id, uid }),
      });
      if (r.jetons) {
        const nt = r.jetons;
        refreshed = { persiste: !!r.persiste };
        vintedRes = await doCall(nt.access_token, nt.refresh_token);
      }
    }

    // (29 déc.) Vinted freine CE relais (403/429) : la pause du compte est posée, comme dans l'extension — plus rien ne part
    // d'ici (ni de l'app par ici) avant sa fin.
    if (vintedRes.status === 403 || vintedRes.status === 429) {
      let ra = null; try { ra = vintedRes.headers && vintedRes.headers.get ? vintedRes.headers.get('retry-after') : null; } catch { ra = null; }
      await poserPauseServeur({
        lire: (chemin) => lireCommeVendeur(req, chemin),
        inserer: (ligne) => insererCommeVendeur(req, 'app_data', ligne),
        modifier: (chemin, corps) => modifierCommeVendeur(req, chemin, corps),
      }, u.id, uid, vintedRes.status, retryAfterMs(ra), Date.now()).catch(() => null);
    }
    const text = await vintedRes.text();
    let json;
    // Une page HTML (Cloudflare, maintenance) : 2 Ko au plus, jamais la page entière.
    try { json = JSON.parse(text); } catch { json = { raw: String(text).slice(0, 2048) }; }

    res.status(200).json({
      status: vintedRes.status,
      ok: vintedRes.ok,
      data: json,
      // Présent uniquement si un refresh a eu lieu : `{ persiste }`, JAMAIS les jetons.
      refreshed,
    });
  } catch (err) {
    res.status(500).json({ error: 'Échec de la requête vers Vinted' });
  }
}
