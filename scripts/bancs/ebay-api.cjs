// BANC de api/ebay.js — la route OAuth eBay, EXÉCUTÉE (§4.10 : `npm run build`
// ne compile pas `api/`, `node --check` ne voit ni un mensonge sur un échec, ni
// un en-tête d'auth mal formé). On lance la vraie route avec un FAUX eBay et un
// FAUX Supabase (global.fetch moqué) et on vérifie :
//   • sans clés → 503 honnête (jamais un 200) ;
//   • l'URL de consentement porte client_id + redirect_uri + les bons scopes ;
//   • l'échange envoie bien `authorization_code` et l'en-tête Basic base64(App:Cert) ;
//   • un refus eBay REMONTE (jamais 200) ;
//   • « connecté » n'est répondu QUE si le refresh_token a VRAIMENT été rangé ;
//   • AUCUN jeton (access/refresh) ni le Cert ne fuit dans une réponse.
const path = require('path');
const RACINE = path.join(__dirname, '..', '..');
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };

const APP = 'davidfou-VRM-PRD-xxxx', CERT = 'PRD-secret-cert-value-zzzz', RU = 'David_Fournier-david-VRM-abcde';
const REFRESH = 'v^1.1#i^1#REFRESHTOKENSECRET', ACCESS = 'v^1.1#i^1#ACCESSTOKEN';

const PROPRIO = '11111111-1111-1111-1111-111111111111';
process.env.VRM_OWNER_UID = PROPRIO;
let ebayBody = null, ebayAuth = null, supaWrites = [], supaHasRow = false, supaReadOk = true, ebayMode = 'ok', finMode = 'ok';
function poserFetch() {
  global.fetch = async (url, opts = {}) => {
    const u = String(url); const h = opts.headers || {};
    // ⚠️ Depuis le 5 octobre la route exige la session du PROPRIÉTAIRE
    //    (`vendeurExige` + VRM_OWNER_UID) : le faux service d'identité la
    //    reconnaît. Sans lui, ce banc mesurait le refus 401, plus la route.
    if (u.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: PROPRIO, email: 'p@exemple.test' }), { status: 200 });
    if (u.includes('identity/v1/oauth2/token')) {
      ebayBody = String(opts.body || ''); ebayAuth = h.Authorization || h.authorization || '';
      if (ebayMode === 'badkey') return new Response(JSON.stringify({ error: 'invalid_client', error_description: 'client authentication failed' }), { status: 401 });
      if (ebayMode === 'down') return new Response('boom', { status: 500 });
      if (ebayBody.includes('client_credentials')) return new Response(JSON.stringify({ access_token: ACCESS, expires_in: 7200 }), { status: 200 });
      if (ebayBody.includes('authorization_code')) return new Response(JSON.stringify({ access_token: ACCESS, refresh_token: REFRESH, expires_in: 7200, refresh_token_expires_in: 47304000 }), { status: 200 });
      if (ebayBody.includes('refresh_token')) return new Response(JSON.stringify({ access_token: ACCESS, expires_in: 7200 }), { status: 200 });
      return new Response('{}', { status: 200 });
    }
    if (u.includes('/sell/account/v1/privilege')) {
      if (limMode === 'quota') return new Response(JSON.stringify({ errors: [{ errorId: 2001, message: 'Too many requests. The request limit has been reached for the resource.' }] }), { status: 429 });
      return new Response(JSON.stringify({ sellingLimit: { quantity: 10, amount: { value: '1000', currency: 'EUR' } }, sellerRegistrationCompleted: true }), { status: 200 });
    }
    if (u.includes('/sell/finances/v1/seller_funds_summary')) {
      if (finMode === 'quota') return new Response(JSON.stringify({ errors: [{ errorId: 2001, message: 'Too many requests. The request limit has been reached for the resource.' }] }), { status: 429 });
      if (finMode === 'scope') return new Response(JSON.stringify({ errors: [{ errorId: 1100, message: 'Access denied: insufficient permissions' }] }), { status: 403 });
      return new Response(JSON.stringify({ totalFunds: { value: '250.94', currency: 'EUR' }, availableFunds: { value: '227.54', currency: 'EUR' }, processingFunds: { value: '12.40', currency: 'EUR' }, fundsOnHold: { value: '11.00', currency: 'EUR' } }), { status: 200 });
    }
    if (u.includes('/rest/v1/app_data')) {
      if (opts.method === 'POST') { supaWrites.push(String(opts.body || '')); return new Response('', { status: supaWriteOk ? 201 : 500 }); }
      // GET status
      if (!supaReadOk) return new Response('err', { status: 522 });
      return new Response(JSON.stringify(supaHasRow ? [{ refresh_token: REFRESH }] : []), { status: 200 });
    }
    return new Response('{}', { status: 200 });
  };
}
let supaWriteOk = true, limMode = 'ok';
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.end = () => r; return r; };
const noSecret = (o) => { const s = JSON.stringify(o || {}); return !s.includes(CERT) && !s.includes(REFRESH) && !s.includes(ACCESS); };

(async () => {
  const mod = await import('file://' + path.join(RACINE, 'api', 'ebay.js'));
  // Chaque appel porte la session du propriétaire (forme d'un JWT : trois morceaux).
  const handler = (req, res) => mod.default({ query: {}, headers: { authorization: 'Bearer eyJh.banc-proprio.sig' }, ...req }, res);
  poserFetch();

  // ── 1. SANS CLÉS : rien n'est promis ────────────────────────────────────────
  delete process.env.EBAY_APP_ID; delete process.env.EBAY_CERT_ID; delete process.env.EBAY_RUNAME;
  { const res = faireRes(); await handler({ method: 'GET', query: {} }, res);
    dit(res.code === 200 && res.corps && res.corps.ready === false, 'sans clés : GET dit ready:false', 'ready=' + (res.corps && res.corps.ready)); }
  { const res = faireRes(); await handler({ method: 'POST', body: { action: 'apptoken' } }, res);
    dit(res.code === 503 && res.corps && res.corps.reason === 'no-key', 'sans clés : POST → 503 honnête (jamais un 200 qui ment)', `HTTP ${res.code}`); }

  // ── 2. CLÉS POSÉES ──────────────────────────────────────────────────────────
  process.env.EBAY_APP_ID = APP; process.env.EBAY_CERT_ID = CERT; process.env.SUPABASE_SERVICE_KEY = 'svc-key';
  { const res = faireRes(); await handler({ method: 'GET', query: {} }, res);
    dit(res.corps && res.corps.ready === true && res.corps.canConsent === false, 'clés posées mais pas de RuName : ready:true, canConsent:false'); }

  // ── 3. URL DE CONSENTEMENT ──────────────────────────────────────────────────
  { const res = faireRes(); await handler({ method: 'POST', body: { action: 'authurl' } }, res);
    dit(res.code === 503 && res.corps && res.corps.reason === 'no-runame', 'authurl sans RuName → 503 honnête'); }
  process.env.EBAY_RUNAME = RU;
  { const res = faireRes(); await handler({ method: 'GET', query: {} }, res);
    dit(res.corps && res.corps.canConsent === true, 'avec RuName : canConsent:true'); }
  { const res = faireRes(); await handler({ method: 'POST', body: { action: 'authurl', state: 'x' } }, res);
    const u = res.corps && res.corps.url || '';
    dit(res.code === 200 && u.includes('auth.ebay.com') && u.includes('client_id=' + encodeURIComponent(APP)) && u.includes('redirect_uri=' + encodeURIComponent(RU)) && /sell\.inventory/.test(decodeURIComponent(u)),
      'authurl : URL de consentement complète (client_id + redirect_uri + scopes vendeur)', u.slice(0, 60) + '…'); }

  // ── 4. JETON APPLICATIF : les clés marchent, l'en-tête Basic est correct ────
  ebayMode = 'ok';
  { const res = faireRes(); await handler({ method: 'POST', body: { action: 'apptoken' } }, res);
    const attendu = 'Basic ' + Buffer.from(`${APP}:${CERT}`).toString('base64');
    dit(res.code === 200 && res.corps && res.corps.works === true, 'apptoken : les clés sont validées');
    dit(ebayAuth === attendu, 'l\'échange porte l\'en-tête Basic base64(App:Cert)', ebayAuth ? 'ok' : '(aucun)');
    dit(/grant_type=client_credentials/.test(ebayBody || ''), 'et le grant_type client_credentials');
    dit(noSecret(res.corps), 'apptoken ne renvoie AUCUN jeton ni le Cert'); }

  // ── 5. UN REFUS eBAY REMONTE (jamais 200) ───────────────────────────────────
  ebayMode = 'badkey';
  { const res = faireRes(); await handler({ method: 'POST', body: { action: 'apptoken' } }, res);
    dit(res.code === 401 && res.corps && res.corps.ok === false, 'clés refusées par eBay (401) → remonte, pas 200', `HTTP ${res.code}`); }
  ebayMode = 'down';
  { const res = faireRes(); await handler({ method: 'POST', body: { action: 'apptoken' } }, res);
    dit(res.code === 502 && res.corps && res.corps.ok === false, 'eBay en panne (5xx) → 502, pas 200'); }

  // ── 6. PLUS D'ÉCHANGE DE CODE HORS DU RETOUR SIGNÉ (17 octobre) ─────────────
  // `exchange` rangeait les jetons d'un code reçu sans state signé ni nonce. Le
  // seul chemin est le retour de consentement (banc ebay-callback.cjs).
  ebayMode = 'ok'; supaWrites = []; supaWriteOk = true; ebayBody = null;
  { const res = faireRes(); await handler({ method: 'POST', body: { action: 'exchange', code: 'C123' } }, res);
    dit(res.code === 400 && res.corps && res.corps.connected !== true, 'exchange refusé (400), jamais « connecté »', `HTTP ${res.code}`);
    dit(supaWrites.length === 0, 'aucun jeton rangé', supaWrites.length + ' écriture(s)');
    dit(!/grant_type=authorization_code/.test(ebayBody || ''), 'aucun code échangé chez eBay'); }

  // ── 8. ÉTAT DU COMPTE ───────────────────────────────────────────────────────
  supaHasRow = true; supaReadOk = true;
  { const res = faireRes(); await handler({ method: 'POST', body: { action: 'status' } }, res);
    dit(res.code === 200 && res.corps && res.corps.connected === true, 'status : compte relié → connected:true');
    dit(noSecret(res.corps), 'status ne renvoie pas le jeton'); }
  supaHasRow = false;
  { const res = faireRes(); await handler({ method: 'POST', body: { action: 'status' } }, res);
    dit(res.corps && res.corps.connected === false, 'status : aucun compte → connected:false'); }
  supaReadOk = false;
  { const res = faireRes(); await handler({ method: 'POST', body: { action: 'status' } }, res);
    dit(res.code === 503 && res.corps && res.corps.reason === 'store-unreachable', 'base injoignable → 503, jamais « pas connecté » inventé (§ pas su ≠ non)'); }

  // ── 9. SOLDE À VIRER (getSellerFundsSummary) ────────────────────────────────
  // Le compte est relié (refresh rangé) ; eBay renvoie le solde. On lit les
  // montants qu'eBay LABELLISE, jamais un calcul de notre part (§5.14).
  supaHasRow = true; supaReadOk = true; ebayMode = 'ok'; finMode = 'ok'; supaWrites = []; ebayBody = null;
  { const res = faireRes(); await handler({ method: 'POST', body: { action: 'finances' } }, res);
    dit(res.code === 200 && res.corps && res.corps.ok === true && res.corps.dispo === 227.54, 'finances : « disponible à virer » = ce qu\'eBay renvoie (227,54 €)', 'dispo=' + (res.corps && res.corps.dispo));
    dit(res.corps && res.corps.enAttente === 12.40 && res.corps.retenu === 11.00, 'et « en attente » / « retenu » restent DISTINCTS (§5.14 escrow≠dispo)', `att=${res.corps && res.corps.enAttente} ret=${res.corps && res.corps.retenu}`);
    dit(!/scope=/.test(ebayBody || ''), 'le RAFRAÎCHISSEMENT ne redemande AUCUN scope (n\'ajoute pas un droit non accordé → ne casse pas les accès)', ebayBody ? 'body sans scope' : '(aucun appel)');
    dit(supaWrites.some(w => w.includes('ebay_finances')), 'le solde est rangé (ebay_finances) pour le tableau de bord');
    dit(noSecret(res.corps), 'finances ne renvoie AUCUN jeton'); }

  // ── 10. DROIT « paiements » PAS ENCORE ACCORDÉ (jeton d'avant) → 403 ─────────
  // On n'invente aucun chiffre : on dit « reconnecte-toi ». « Pas su » ≠ « 0 € ».
  finMode = 'scope';
  { const res = faireRes(); await handler({ method: 'POST', body: { action: 'finances' } }, res);
    dit(res.code === 200 && res.corps && res.corps.ok === false && res.corps.reason === 'scope', 'accès paiements manquant (403) → reason:scope, jamais un solde inventé', `HTTP ${res.code} reason=${res.corps && res.corps.reason}`);
    dit(res.corps && res.corps.dispo == null, 'et AUCUN montant n\'est renvoyé (pas de 0 € trompeur)'); }

  // ── 11. (12 déc., lot ebay) eBAY PLAFONNE LES APPELS (HTTP 429) : dit en clair, jamais « eBay n'a pas rendu… » ────────────
  // Avant : `limites` répondait « eBay n'a pas rendu tes limites de vente. » (HTTP 429), le vendeur ne savait pas quoi faire.
  limMode = 'ok'; finMode = 'ok';
  { const res = faireRes(); await handler({ method: 'POST', body: { action: 'limites' } }, res);
    dit(res.corps && res.corps.ok === true && res.corps.quantite === 10 && res.corps.reason !== 'quota', 'limites lues : aucun « quota » inventé', JSON.stringify(res.corps || {}).slice(0, 120)); }
  limMode = 'quota';
  { const res = faireRes(); await handler({ method: 'POST', body: { action: 'limites' } }, res);
    dit(res.corps && res.corps.ok === false && res.corps.reason === 'quota' && /Réessaie dans une heure/.test(res.corps.error || ''), 'eBay plafonne (429) : reason:quota et LE geste (réessayer dans une heure)', JSON.stringify(res.corps || {}).slice(0, 160));
    dit(res.corps && res.corps.quantite == null, 'et aucune limite inventée'); }
  finMode = 'quota';
  { const res = faireRes(); await handler({ method: 'POST', body: { action: 'finances' } }, res);
    dit(res.corps && res.corps.ok === false && res.corps.reason === 'quota' && res.corps.dispo == null, 'finances plafonnées (429) : reason:quota, aucun solde inventé', JSON.stringify(res.corps || {}).slice(0, 160)); }
  limMode = 'ok'; finMode = 'scope';
  { const res = faireRes(); await handler({ method: 'POST', body: { action: 'finances' } }, res);
    dit(res.corps && res.corps.reason === 'scope', 'un droit manquant reste « scope » (le drapeau d\'une requête ne déborde pas sur la suivante)', res.corps && res.corps.reason); }

  console.log(ko ? ('\n' + ko + ' controle(s) non conforme(s).')
    : '\nLa route eBay s\'authentifie avec les clés cachées, range le jeton côté serveur, lit le solde sans jamais l\'inventer, et ne ment jamais sur un échec.');
  process.exit(ko ? 1 : 0);
})();
