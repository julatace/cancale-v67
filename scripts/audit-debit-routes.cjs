// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE FREIN PAR VENDEUR DES ROUTES COÛTEUSES (24 déc., prop. 43 « charge », lancement)
//      node scripts/audit-debit-routes.cjs [--prouve]
//
//  On EXÉCUTE les vraies routes (`api/compte.js`, `api/vinted-proxy.js`, `api/ebay.js`) avec un faux réseau
//  (service de connexion + base qui rend vide ; aucune requête ne sort). Données inventées.
//   R1  un vendeur qui boucle sur `/api/compte?mode=abonnement` prend un 429 propre (Retry-After, `reessayerDans`,
//       une phrase qui dit QUOI FAIRE et DANS COMBIEN DE TEMPS) ; un AUTRE vendeur est servi juste après ;
//   R2  la porte ne double pas la vérification de session : UNE requête = UN appel au service de connexion ;
//   R3  le webhook Stripe (`mode=webhook`, sans session) n'est JAMAIS freiné, même 500 fois de suite ;
//       les routes appelées par eBay (`mode=deletion|callback|direct`) non plus ; `api/email-inbound.js` n'a aucun frein ;
//   R4  la porte des gestes (`mode=permis`) refuse SANS `ok` (une extension installée lit `ok:false` comme « pas dans
//       ton offre » et arrêterait ses moteurs ; sans `ok` elle prend son repli de serveur muet) ;
//   R5  sans session, jeton refusé, service de connexion muet : rien n'est compté, jamais un 429 sur une supposition ;
//   R6  `mode=demarrage` (lecture au nom du jeton, RLS) : compté par empreinte du jeton, AUCUN appel de connexion ajouté ;
//   R7  le relais vers Vinted et la route eBay de l'app : 429 au-delà de leur plafond, un autre vendeur servi ;
//   R8  l'export de toutes ses données : 3 par minute ;
//   R9  au plus 12 fonctions `api/` (aucune ajoutée).
//  `--prouve` : chaque mutation rougit (§6.1).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver } = require('./_mutations-audit.cjs');

const MUTATIONS = {
  'porte retirée de /api/compte': [['api/compte.js', '  if (await porteDebitCompte(req, res, mode, { utilisateurDe, jetonDe })) return;\n', '']],
  'vérification refaite à chaque appel': [['api/_lib/session.js', '  if (memo && memo.jeton === jeton) return memo.p;', '']],
  'permis refusé avec ok:false': [['api/_lib/debit-vendeur.js', "  permis: { regle: 'compte-permis', sansOk: true },", "  permis: { regle: 'compte-permis' },"]],
  'webhook Stripe freiné': [['api/_lib/debit-vendeur.js', "  'mes-donnees': { regle: 'mes-donnees' },", "  'mes-donnees': { regle: 'mes-donnees' }, webhook: { regle: 'compte', verifie: false },"], ['api/_lib/debit-vendeur.js', "const MODES_JAMAIS_FREINES = Object.freeze(['webhook']);", 'const MODES_JAMAIS_FREINES = Object.freeze([]);']],
  'compté sans session prouvée': [['api/_lib/debit-vendeur.js', "    if (!u || !u.id) return false;\n    qui = String(u.id);", "    qui = u && u.id ? String(u.id) : 'inconnu';"]],
  'phrase sans délai': [['api/_lib/debit-vendeur.js', "rien n'est perdu. Réessaie dans ${quand}.", "rien n'est perdu."]],
  'relais Vinted sans frein': [['api/vinted-proxy.js', "  { const d = prendreDebit('vinted-proxy', u.id); if (!d.ok) return refuserTropVite(res, d); }\n", '']],
  'eBay sans frein': [['api/ebay.js', "  { const d = prendreDebit('ebay', owner); if (!d.ok) return refuserTropVite(res, d); }\n", '']],
  'démarrage vérifié (un appel de plus)': [['api/_lib/debit-vendeur.js', "  demarrage: { regle: 'compte-demarrage', verifie: false },", "  demarrage: { regle: 'compte-demarrage' },"]],
};

if (process.argv.includes('--prouve')) prouver(__filename, R, MUTATIONS);
else {
  let ok = 0, ko = 0;
  const vrai = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : '')); } };

  // ── Le faux réseau : AUCUNE requête ne sort. ──────────────────────────────
  process.env.SUPABASE_URL = 'http://127.0.0.1:9';
  process.env.SUPABASE_KEY = 'cle-publique-banc';
  process.env.SUPABASE_SERVICE_KEY = 'cle-service-banc';
  for (const k of Object.keys(process.env)) if (/^RELANCES_SMTP|^VAPID|^STRIPE|^EBAY_|^ANTHROPIC|^DISCORD|^IA_EN_LIGNE/.test(k)) delete process.env[k];
  const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
  const jeton = (o, n = 0) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ sub: o, n })).toString('base64url')}.signature-banc`;
  const reseau = { auth: 0, authEnPanne: false, sortis: [] };
  globalThis.fetch = async (u, o = {}) => {
    const url = String(u && u.url ? u.url : u);
    const h = {}; const src = (o && o.headers) || {};
    if (typeof src.forEach === 'function') src.forEach((v, k) => { h[String(k).toLowerCase()] = v; }); else for (const [k, v] of Object.entries(src)) h[k.toLowerCase()] = v;
    if (!/^http:\/\/127\.0\.0\.1:9\//.test(url)) { reseau.sortis.push(url); return new Response(JSON.stringify({ error: 'réseau coupé (banc)' }), { status: 503 }); }
    if (/\/auth\/v1\/user$/.test(url)) {
      reseau.auth++;
      if (reseau.authEnPanne) return new Response('{}', { status: 503 });
      const t = String(h.authorization || '').replace(/^Bearer\s+/i, '');
      let sub = ''; try { sub = JSON.parse(Buffer.from(t.split('.')[1] || '', 'base64url').toString()).sub || ''; } catch (_) { sub = ''; }
      if (!/^[0-9a-f-]{36}$/.test(sub) || t.endsWith('.refuse')) return new Response(JSON.stringify({ message: 'jeton invalide' }), { status: 401 });
      return new Response(JSON.stringify({ id: sub, email: 'vendeur@exemple.invalid', email_confirmed_at: '2026-12-01T00:00:00Z' }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return new Response('[]', { status: 200, headers: { 'content-type': 'application/json', 'content-range': '*/0' } });
  };
  const fauxRes = () => ({ code: 200, corps: null, entetes: {},
    setHeader(k, v) { this.entetes[String(k).toLowerCase()] = v; return this; }, getHeader(k) { return this.entetes[String(k).toLowerCase()]; },
    status(c) { this.code = c; return this; }, json(x) { this.corps = x; return this; }, send(x) { this.corps = x; return this; },
    end(x) { if (x !== undefined) this.corps = x; return this; }, write() { return true; }, writeHead(c) { this.code = c; return this; } });
  const routes = {};
  const route = async (nom) => (routes[nom] = routes[nom] || (await import(path.join(R, 'api', nom + '.js'))).default);
  async function appeler(nom, { method = 'GET', query = {}, jet = '', body = null } = {}) {
    const h = await route(nom);
    const res = fauxRes();
    const req = { method, query, headers: Object.assign({ host: 'vrm.center' }, jet ? { authorization: 'Bearer ' + jet } : {}), body: body == null ? undefined : body, socket: { remoteAddress: '127.0.0.1' } };
    if (body != null) { const txt = JSON.stringify(body); req.on = (ev, f) => { if (ev === 'data') f(Buffer.from(txt)); if (ev === 'end') f(); return req; }; }
    else req.on = (ev, f) => { if (ev === 'end') f(); return req; };
    try { await h(req, res); } catch (e) { return { code: 500, corps: String(e && e.stack || e).slice(0, 300), entetes: {} }; }
    let corps = res.corps; if (typeof corps === 'string') { try { corps = JSON.parse(corps); } catch (_) {} }
    return { code: res.code, corps, entetes: res.entetes };
  }
  const tropVite = (r) => r.code === 429 && r.corps && r.corps.erreur === 'trop-vite';
  const propre = (r) => tropVite(r) && Number(r.corps.reessayerDans) > 0 && String(r.entetes['retry-after']) === String(r.corps.reessayerDans)
    && /Réessaie dans \d+ (s|min)/.test(String(r.corps.message || '')) && /ferme les pages VRM/.test(String(r.corps.message || ''));

  (async () => {
    const D = await import(path.join(R, 'api', '_lib', 'debit-vendeur.js'));
    // Les plafonds attendus (ceux de la décision) : lus dans le module s'ils y sont, sinon ces valeurs (le code d'avant
    // n'en a aucune : le banc doit y rougir sur la RÈGLE, pas planter).
    const ATTENDUS = { compte: 60, 'compte-permis': 90, 'compte-demarrage': 30, 'vinted-proxy': 30, ebay: 120, 'mes-donnees': 3 };
    const limite = (regle) => (D.DEBITS[regle] && D.DEBITS[regle].parMinute) || ATTENDUS[regle];

    // R1 + R2 — abonnement : A boucle, B est servi ; une requête = un appel de connexion.
    D._viderDebits();
    const nA = limite('compte');
    let premierRefus = -1, auth0 = reseau.auth, rA = null;
    for (let i = 0; i < nA + 1; i++) { rA = await appeler('compte', { query: { mode: 'abonnement' }, jet: jeton(A) }); if (tropVite(rA) && premierRefus < 0) premierRefus = i; }
    vrai(premierRefus === nA, `R1 A boucle sur mode=abonnement : servi ${nA} fois dans la minute, refusé à la ${nA + 1}e`, { premierRefus });
    vrai(propre(rA), 'R1 le 429 dit quoi faire et dans combien de temps (Retry-After = reessayerDans, phrase)', rA && rA.corps);
    const authParRequete = (reseau.auth - auth0) / (nA + 1);
    vrai(authParRequete === 1, 'R2 la porte ne double pas la vérification : 1 appel au service de connexion par requête', { authParRequete });
    const rB = await appeler('compte', { query: { mode: 'abonnement' }, jet: jeton(B) });
    vrai(!tropVite(rB), 'R1 un AUTRE vendeur est servi juste après', rB.code);
    // Un autre mode de A a son propre compteur (compté PAR MODE).
    const rAf = await appeler('compte', { query: { mode: 'factures' }, jet: jeton(A) });
    vrai(!tropVite(rAf), 'R1 un autre mode du même vendeur garde son compteur', rAf.code);

    // R3 — le webhook Stripe : jamais freiné (sans session, 500 fois).
    D._viderDebits();
    let webhook429 = 0;
    for (let i = 0; i < 500; i++) { const r = await appeler('compte', { method: 'POST', query: { mode: 'webhook' }, body: { type: 'invoice.paid' } }); if (r.code === 429) webhook429++; }
    vrai(webhook429 === 0, 'R3 le webhook Stripe n’est jamais freiné (500 envois)', { webhook429 });
    // … même s'il porte une session (un relais mal réglé) : le mode n'a pas de frein.
    let webhookJeton429 = 0;
    for (let i = 0; i < limite('compte') + 5; i++) { const r = await appeler('compte', { method: 'POST', query: { mode: 'webhook' }, jet: jeton(A), body: {} }); if (r.code === 429) webhookJeton429++; }
    vrai(webhookJeton429 === 0, 'R3 … même avec une session posée', { webhookJeton429 });
    let ebayEntrant429 = 0;
    for (const mode of ['deletion', 'callback', 'direct']) for (let i = 0; i < 150; i++) { const r = await appeler('ebay', { method: 'POST', query: { mode }, body: {} }); if (tropVite(r)) ebayEntrant429++; }
    vrai(ebayEntrant429 === 0, 'R3 les routes appelées par eBay (deletion, callback, direct) ne sont jamais freinées', { ebayEntrant429 });
    const srcInbound = fs.readFileSync(path.join(R, 'api', 'email-inbound.js'), 'utf8');
    vrai(!/debit-vendeur|porteDebitCompte|prendreDebit\(/.test(srcInbound), 'R3 api/email-inbound.js n’a aucun frein (un e-mail refusé serait rejoué ou perdu)');

    // R4 — permis : refusé sans `ok`.
    D._viderDebits();
    let rP = null;
    for (let i = 0; i < limite('compte-permis') + 1; i++) rP = await appeler('compte', { method: 'POST', query: { mode: 'permis' }, jet: jeton(A), body: { sorte: 'offre', site: 'vinted', verifier: true } });
    vrai(tropVite(rP) && !('ok' in rP.corps) && propre(rP), 'R4 mode=permis refusé SANS `ok` (repli « serveur muet » de l’extension), avec la phrase', rP && rP.corps);

    // R5 — sans session, jeton refusé, connexion muette : rien n'est compté.
    D._viderDebits();
    let r5 = 0;
    for (let i = 0; i < limite('compte') + 5; i++) { if (tropVite(await appeler('compte', { query: { mode: 'abonnement' } }))) r5++; }
    for (let i = 0; i < limite('compte') + 5; i++) { if (tropVite(await appeler('compte', { query: { mode: 'abonnement' }, jet: jeton(A) + '.refuse' }))) r5++; }
    reseau.authEnPanne = true;
    for (let i = 0; i < limite('compte') + 5; i++) { if (tropVite(await appeler('compte', { query: { mode: 'abonnement' }, jet: jeton(A) }))) r5++; }
    reseau.authEnPanne = false;
    vrai(r5 === 0, 'R5 sans session / jeton refusé / connexion muette : jamais un 429 sur une supposition', { r5 });
    const apresR5 = await appeler('compte', { query: { mode: 'abonnement' }, jet: jeton(A) });
    vrai(!tropVite(apresR5), 'R5 … et rien n’a été compté pour A pendant ce temps');

    // R6 — démarrage : par empreinte du jeton, aucun appel de connexion.
    D._viderDebits();
    const a6 = reseau.auth; let ref6 = -1;
    for (let i = 0; i < limite('compte-demarrage') + 1; i++) { const r = await appeler('compte', { query: { mode: 'demarrage', ids: 'main' }, jet: jeton(A) }); if (tropVite(r) && ref6 < 0) ref6 = i; }
    vrai(reseau.auth === a6, 'R6 mode=demarrage : aucun appel au service de connexion ajouté', { appels: reseau.auth - a6 });
    vrai(ref6 === limite('compte-demarrage'), `R6 … et freiné au-delà de ${limite('compte-demarrage')} par minute pour CE jeton`, { ref6 });
    const r6b = await appeler('compte', { query: { mode: 'demarrage', ids: 'main' }, jet: jeton(B) });
    vrai(!tropVite(r6b), 'R6 un autre vendeur démarre');

    // R7 — relais Vinted, eBay de l'app.
    D._viderDebits();
    let ref7 = -1;
    for (let i = 0; i < limite('vinted-proxy') + 1; i++) { const r = await appeler('vinted-proxy', { method: 'POST', jet: jeton(A), body: { uid: '123', endpoint: '/api/v2/users/current' } }); if (tropVite(r) && ref7 < 0) ref7 = i; }
    vrai(ref7 === limite('vinted-proxy'), `R7 relais Vinted : refusé à la ${limite('vinted-proxy') + 1}e requête de la minute`, { ref7 });
    vrai(!tropVite(await appeler('vinted-proxy', { method: 'POST', jet: jeton(B), body: { uid: '123', endpoint: '/api/v2/users/current' } })), 'R7 relais Vinted : un autre vendeur servi');
    let ref7e = -1, rE = null;
    for (let i = 0; i < limite('ebay') + 1; i++) { rE = await appeler('ebay', { method: 'POST', query: {}, jet: jeton(A), body: { action: 'status' } }); if (tropVite(rE) && ref7e < 0) ref7e = i; }
    vrai(ref7e === limite('ebay') && rE.corps && rE.corps.reason === 'trop-vite' && rE.corps.error, `R7 eBay de l’app : refusé à la ${limite('ebay') + 1}e, avec \`reason\` et \`error\` (écrans eBay)`, { ref7e, corps: rE && rE.corps });
    vrai(!tropVite(await appeler('ebay', { method: 'POST', query: {}, jet: jeton(B), body: { action: 'status' } })), 'R7 eBay : un autre vendeur servi');

    // R8 — export de toutes ses données.
    D._viderDebits();
    let ref8 = -1;
    for (let i = 0; i < 5; i++) { const r = await appeler('compte', { query: { mode: 'mes-donnees' }, jet: jeton(A) }); if (tropVite(r) && ref8 < 0) ref8 = i; }
    vrai(ref8 === limite('mes-donnees'), `R8 mes-donnees : ${limite('mes-donnees')} par minute`, { ref8 });

    // R9 — 12 fonctions au plus.
    const fonctions = fs.readdirSync(path.join(R, 'api')).filter((f) => f.endsWith('.js'));
    vrai(fonctions.length <= 12, `R9 ${fonctions.length} fonctions api/ (≤ 12)`);
    vrai(reseau.sortis.length === 0, 'aucune requête n’est sortie du banc', reseau.sortis.slice(0, 3));

    console.log(`\n${ok} ✅ · ${ko} ❌`);
    process.exit(ko ? 1 : 0);
  })().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exit(1); });
}
