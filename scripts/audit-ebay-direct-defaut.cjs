// ════════════════════════════════════════════════════════════════════════════
//  eBAY EN DIRECT ALLUMÉ PAR DÉFAUT (18 déc. 2026, lot ebay-direct-defaut), EXÉCUTÉ.
//        node scripts/audit-ebay-direct-defaut.cjs [--src dossier] [--sans-mutation]
//
//  Julien : « Active les notifications eBay en temps réel ». Le VRAI code serveur est chargé et exécuté contre une
//  fausse base PostgREST à état et un faux eBay (OAuth, GetUser, Set/GetNotificationPreferences, GetBestOffers…).
//  Données INVENTÉES. Exigé :
//    C. CONNEXION : le vrai retour du consentement (`api/ebay.js ?mode=callback`) relie le compte ET l'abonne aux
//       notifications d'eBay avec le jeton de CE compte ; la route est écrite chez le NEUTRE ; noté « auto ».
//    H. LA VEILLE DE L'HEURE (`veilleEbayVendeur`, la vraie) : un compte jamais choisi est allumé avec SON jeton ;
//       rejouée, plus aucun appel SetNotificationPreferences (UNE fois par compte) ; la relecture des 15 min ne
//       l'allume pas (elle saute ce compte désormais en direct).
//    O. SON « éteint » (posé par son toucher, ou noté avant le 18 déc. sans `choix`) n'est JAMAIS rallumé, ni par
//       l'heure, ni par une reconnexion ; aucun jeton d'un autre compte n'est jamais utilisé pour un compte.
//    E. eBay refuse : rien n'est noté allumé, la route est remise comme avant, l'essai raté est NOTÉ (l'écran le dit),
//       l'heure d'après réessaie et réussit.
//    P. UNE notification par événement : une offre reçue en direct puis relue par la veille de l'heure ⇒ une seule.
//    U. L'écran : `sousDirect` dit « VRM l'allume dans l'heure » / « nouvel essai » / « Allumé par VRM ».
//    M. MUTATIONS : chaque règle affaiblie sur une copie ⇒ au moins un contrôle ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const SANS_MUTATION = process.argv.includes('--sans-mutation');

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };

const V1 = '11111111-1111-4111-8111-111111111111';
const V2 = '22222222-2222-4222-8222-222222222222';
const NEUTRE = '00000000-0000-0000-0000-000000000000';
process.env.EBAY_APP_ID = 'app-de-banc'; process.env.EBAY_CERT_ID = 'cert-de-banc'; process.env.EBAY_DEV_ID = 'dev-de-banc';
process.env.EBAY_RUNAME = 'runame-de-banc';
process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc';
delete process.env.VAPID_PRIVATE_KEY;

const cleDe = (eias) => crypto.createHash('sha256').update('vrm-ebay-compte|' + String(eias)).digest('hex').slice(0, 16);
// Un compte eBay inventé par nom : son refresh, son jeton d'accès, son EIASToken.
const EIAS = (n) => `nY+sHZ2PrBmdj6wVnY+sEZ2PrA2dj6wFk4Gl${n.toUpperCase()}j6x9nY+seQ==`;
const ACC = (n) => 'acc-r-' + n;
const EVTS = ['FixedPriceTransaction', 'AuctionCheckoutComplete', 'BestOffer', 'AskSellerQuestion'];

// ── LE FAUX eBAY ─────────────────────────────────────────────────────────────
let prefs = {};              // jeton → 'Enable' | 'Disable'
let sets = [];               // { token, actif, app }
let setsPlus = [];           // (23 déc.) { token, actif } — le second appel, les événements en plus
let refuserSet = new Set();  // jetons dont SetNotificationPreferences est refusé
let offresServies = {};      // jeton → [{id, titre, eur}]
const xmlRep = (s) => new Response(s, { status: 200, headers: { 'content-type': 'text/xml' } });
function fauxEbay(u, o) {
  if (u.pathname === '/identity/v1/oauth2/token') {
    const b = new URLSearchParams(String(o.body || ''));
    if (b.get('grant_type') === 'authorization_code') { const n = String(b.get('code')).replace(/^code-/, ''); return rep({ access_token: ACC(n), refresh_token: 'r-' + n, refresh_token_expires_in: 47304000, expires_in: 7200 }); }
    const r = String(b.get('refresh_token') || ''); return rep({ access_token: 'acc-' + r, expires_in: 7200 });
  }
  if (u.pathname === '/ws/api.dll') {
    const h = o.headers || {}; const appel = h['X-EBAY-API-CALL-NAME']; const tok = h['X-EBAY-API-IAF-TOKEN']; const n = String(tok).replace(/^acc-r-/, '');
    if (appel === 'GetUser') return xmlRep(`<GetUserResponse><Ack>Success</Ack><User><UserID>pseudo_${n}</UserID><EIASToken>${EIAS(n)}</EIASToken><Site>France</Site></User></GetUserResponse>`);
    if (appel === 'SetNotificationPreferences') {
      const corps = String(o.body || ''); const actif = /<EventEnable>Enable<\/EventEnable>/.test(corps);
      // (23 déc.) Le SECOND appel (les événements en plus, lot idees-dix) est compté à part : `sets` reste celui des quatre d'origine.
      if (/MyMessagesM2MMessage/.test(corps) && !/FixedPriceTransaction/.test(corps)) { setsPlus.push({ token: tok, actif }); return xmlRep('<SetNotificationPreferencesResponse><Ack>Success</Ack></SetNotificationPreferencesResponse>'); }
      sets.push({ token: tok, actif, app: /ApplicationDeliveryPreferences/.test(corps) });
      if (refuserSet.has(tok)) return xmlRep('<SetNotificationPreferencesResponse><Ack>Failure</Ack><Errors><SeverityCode>Error</SeverityCode><LongMessage>Refus de banc</LongMessage></Errors></SetNotificationPreferencesResponse>');
      prefs[tok] = actif ? 'Enable' : 'Disable';
      return xmlRep('<SetNotificationPreferencesResponse><Ack>Success</Ack></SetNotificationPreferencesResponse>');
    }
    if (appel === 'GetNotificationPreferences') return xmlRep(`<GetNotificationPreferencesResponse><Ack>Success</Ack><UserDeliveryPreferenceArray>${EVTS.map((e) => `<NotificationEnable><EventType>${e}</EventType><EventEnable>${prefs[tok] || 'Disable'}</EventEnable></NotificationEnable>`).join('')}</UserDeliveryPreferenceArray></GetNotificationPreferencesResponse>`);
    if (appel === 'GetBestOffers') {
      const l = offresServies[tok] || [];
      return xmlRep(`<GetBestOffersResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${l.length ? `<ItemBestOffersArray>${l.map((x) => `<ItemBestOffers><Item><ItemID>110099999999</ItemID><Title>${x.titre}</Title></Item><BestOffers><BestOffer><BestOfferID>${x.id}</BestOfferID><ExpirationTime>${new Date(Date.now() + 86400000).toISOString()}</ExpirationTime><Price currencyID="EUR">${x.eur}</Price><Status>Pending</Status></BestOffer></BestOffers></ItemBestOffers>`).join('')}</ItemBestOffersArray>` : ''}</GetBestOffersResponse>`);
    }
    if (appel === 'GetMemberMessages') return xmlRep('<GetMemberMessagesResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><PaginationResult><TotalNumberOfPages>0</TotalNumberOfPages></PaginationResult></GetMemberMessagesResponse>');
    return xmlRep('<Response><Ack>Failure</Ack></Response>');
  }
  if (/post-order/.test(u.pathname)) return new Response(null, { status: 204 });
  return rep({ errors: [{ message: 'non servi' }] }, 500);
}

// ── LA FAUSSE BASE ──────────────────────────────────────────────────────────
let lignes = [];
const copie = (x) => JSON.parse(JSON.stringify(x));
const ligne = (owner, id) => lignes.find((r) => r.owner === owner && r.id === id);
const chemin = (r, src) => { if (src === 'id' || src === 'owner') return r[src]; if (src === 'data') return r.data; let v = r.data; for (const s of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[s]; return v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v); };
const filtrer = (sp) => lignes.filter((r) => { for (const [k, v] of sp.entries()) { if (['select', 'order', 'on_conflict', 'limit', 'offset'].includes(k)) continue; if (k === 'or') { const ids = [...String(v).matchAll(/id\.eq\.([a-z0-9_]+)/g)].map((m) => m[1]); if (!ids.includes(r.id)) return false; continue; } const m = /^(eq|is|like)\.(.*)$/s.exec(v); if (!m) return false; const x = chemin(r, k); if (m[1] === 'eq' && !(x != null && String(x) === m[2])) return false; if (m[1] === 'is' && !(m[2] === 'null' && x == null)) return false; if (m[1] === 'like' && !(x != null && new RegExp('^' + m[2].replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(String(x)))) return false; } return true; });
const projette = (r, sel) => { if (!sel) return r; const o = {}; for (const p of sel.split(',')) { const m = /^(?:([^:]+):)?(.+)$/.exec(p.trim()); o[m[1] || m[2].split(/->>|->/).pop()] = copie(chemin(r, m[2]) === undefined ? null : chemin(r, m[2])); } return o; };
const rep = (c, s = 200) => new Response(c == null ? null : JSON.stringify(c), { status: s, headers: { 'content-type': 'application/json' } });
global.fetch = async (url, o = {}) => {
  const u = new URL(String(url)); const m = (o.method || 'GET').toUpperCase();
  if (u.hostname.endsWith('ebay.com')) return fauxEbay(u, o);
  if (u.pathname === '/rest/v1/rpc/vrm_acces_pour') return rep(true);
  if (u.pathname.startsWith('/rest/v1/rpc/')) return rep(null, 404);
  if (u.pathname !== '/rest/v1/app_data') return rep([], 200);
  const sp = u.searchParams;
  if (m === 'GET') return rep(filtrer(sp).map((r) => projette(r, sp.get('select'))));
  if (m === 'PATCH') { const l = filtrer(sp); const c = JSON.parse(o.body); for (const r of l) r.data = c.data; return rep(l.map((r) => ({ id: r.id }))); }
  if (m === 'POST') {
    const rows = [].concat(JSON.parse(o.body)); const fusion = sp.get('on_conflict') === 'owner,id'; const ignore = /ignore-duplicates/.test(String((o.headers || {}).Prefer || ''));
    const out = [];
    for (const nv of rows) { const own = nv.owner; const ex = ligne(own, nv.id); if (ex && !fusion) return rep({ message: 'duplicate' }, 409); if (ex && ignore) continue; if (ex) ex.data = nv.data; else lignes.push({ owner: own, id: nv.id, data: nv.data }); out.push({ id: nv.id }); }
    return /return=representation/.test(String((o.headers || {}).Prefer || '')) ? rep(out, 201) : rep(null, 201);
  }
  if (m === 'DELETE') { const l = filtrer(sp); lignes = lignes.filter((r) => !l.includes(r)); return rep(null, 204); }
  return rep(null, 405);
};

const fauxRes = () => { const r = { code: 0, corps: null, entetes: {}, status(n) { r.code = n; return r; }, json(b) { r.corps = b; return r; }, setHeader(k, v) { r.entetes[k] = v; }, end() { return r; } }; return r; };
const direct = (owner) => ((ligne(owner, 'ebay_direct') || {}).data) || {};
const routes = () => (((ligne(NEUTRE, 'ebay_direct_routes') || {}).data) || {}).routes || {};
const journal = (owner) => { const d = (ligne(owner, 'push_journal') || {}).data; const l = d && (d.entrees || d.items || d.liste || d.notifs); return Array.isArray(l) ? l : []; };

async function main() {
  const api = await import(pathToFileURL(path.join(RACINE, 'api/ebay.js')).href);
  const VE = await import(pathToFileURL(path.join(RACINE, 'api/_lib/ebay-veille.js')).href);
  const { contexteVendeur } = await import(pathToFileURL(path.join(RACINE, 'api/_lib/owner.js')).href);
  const { sendPushToAll } = await import(pathToFileURL(path.join(RACINE, 'api/_lib/push.js')).href);
  const veille = (owner, opt = {}) => contexteVendeur.run({ owner }, () => VE.veilleEbayVendeur(owner, { pousser: (n) => sendPushToAll(n), budgetMs: 20000, ...opt }));

  // ── C. LA CONNEXION (le vrai retour du consentement) ─────────────────────
  const nonce = crypto.randomBytes(16).toString('hex');
  const ts = Date.now().toString(36);
  const mac = crypto.createHmac('sha256', 'vrm-ebay-consentement|' + process.env.EBAY_CERT_ID).update(V1 + '|' + ts + '|' + nonce).digest('hex').slice(0, 40);
  const res = fauxRes();
  await api.default({ method: 'GET', query: { mode: 'callback', code: 'code-un', state: `${ts}.${V1}.${mac}` }, headers: { cookie: 'vrm_ebay_etat=' + nonce } }, res);
  dit(res.code === 302 && /ebay=connecte/.test(String(res.entetes.Location || '')), 'C. le retour du consentement relie le compte', `${res.code} ${res.entetes.Location || ''}`);
  const s1 = sets.filter((x) => x.actif);
  dit(s1.length === 1 && s1[0].token === ACC('un') && s1[0].app, 'C. à la connexion, eBay est abonné avec le jeton de CE compte (et l\'adresse de VRM)', JSON.stringify(sets));
  const cUn = cleDe(EIAS('un'));
  dit(routes()['k:' + cUn] && routes()['k:' + cUn].owner === V1, 'C. la route est écrite chez le NEUTRE, à CE vendeur', JSON.stringify(Object.keys(routes())));
  const ab1 = (direct(V1).abonnements || {}).principal;
  dit(!!ab1 && ab1.actif === true && ab1.choix === 'auto', 'C. noté « allumé par VRM » (choix auto)', JSON.stringify(ab1 || null));

  // ── H. LA VEILLE DE L'HEURE ──────────────────────────────────────────────
  // V2 : deux comptes reliés AVANT (jamais abonnés) ; le second, le vendeur l'a ÉTEINT lui-même.
  const cDeux = cleDe(EIAS('deux')), cTrois = cleDe(EIAS('trois')), cQuatre = cleDe(EIAS('quatre'));
  lignes.push(
    { owner: V2, id: 'ebay_comptes', data: { comptes: [{ cle: cDeux, pseudo: 'pseudo_deux', principal: true, ajouteLe: 1 }, { cle: cTrois, pseudo: 'pseudo_trois', principal: false, ajouteLe: 1 }, { cle: cQuatre, pseudo: 'pseudo_quatre', principal: false, ajouteLe: 1 }], rev: 1 } },
    { owner: V2, id: 'ebay_tokens', data: { refresh_token: 'r-deux' } },
    { owner: V2, id: 'ebay_tokens_' + cTrois, data: { refresh_token: 'r-trois' } },
    { owner: V2, id: 'ebay_tokens_' + cQuatre, data: { refresh_token: 'r-quatre' } },
    { owner: V2, id: 'ebay_direct', data: { abonnements: { [cTrois]: { actif: false, at: 5, pseudo: 'pseudo_trois', choix: 'vendeur' }, [cQuatre]: { actif: false, at: 4, pseudo: 'pseudo_quatre' } }, rev: 1 } },
  );
  sets = [];
  // La relecture des 15 min n'allume rien.
  await veille(V2, { rapide: true });
  dit(sets.length === 0, 'H. la relecture des 15 min n\'allume rien (seule la veille de l\'heure le fait)', JSON.stringify(sets));
  let r = await veille(V2);
  const onDeux = sets.filter((x) => x.actif && x.token === ACC('deux'));
  dit(onDeux.length === 1, 'H. la veille de l\'heure allume le compte jamais choisi, avec SON jeton', JSON.stringify(sets));
  dit((direct(V2).abonnements || {}).principal && direct(V2).abonnements.principal.choix === 'auto' && routes()['k:' + cDeux] && routes()['k:' + cDeux].owner === V2, 'H. noté auto, route du compte écrite', JSON.stringify(direct(V2).abonnements));
  dit(r && r.directAllume && r.directAllume.allumes === 1 && r.directAllume.choisis === 2, 'H. la veille rend des NOMBRES (1 allumé, 2 choisis par lui)', JSON.stringify(r && r.directAllume));
  sets = [];
  await veille(V2);
  dit(sets.length === 0, 'H. rejouée : plus aucun appel à eBay pour l\'abonnement (UNE fois par compte)', JSON.stringify(sets));
  // Désormais en direct, la relecture des 15 min saute ce compte (le filet de l'heure reste).
  dit(VE.compteEnDirect(direct(V2), { principal: true }) === true, 'H. le compte allumé compte « en direct » pour la relecture des 15 min');

  // ── O. SON « ÉTEINT » ────────────────────────────────────────────────────
  dit(!sets.concat(onDeux).some((x) => x.token === ACC('trois') || x.token === ACC('quatre')) && !routes()['k:' + cTrois] && !routes()['k:' + cQuatre], 'O. son « éteint » (posé par lui, ou noté sans choix avant le 18 déc.) n\'est jamais rallumé', JSON.stringify(sets));
  // Il éteint le compte allumé par VRM : plus jamais rallumé, ni par l'heure ni par une reconnexion.
  const TR = await import(pathToFileURL(path.join(RACINE, 'api/_lib/ebay-direct-route.js')).href);
  const ctxDeux = { owner: V2, compte: { cle: cDeux, pseudo: 'pseudo_deux', principal: true, suffixe: '' } };
  const off = await contexteVendeur.run({ owner: V2 }, () => TR.abonnementDirect.regler({ actif: false, confirme: true }, ctxDeux));
  dit(off.status === 200 && direct(V2).abonnements.principal.choix === 'vendeur' && direct(V2).abonnements.principal.actif === false, 'O. son toucher « éteint » est noté comme SON choix', JSON.stringify(off.body));
  sets = [];
  await veille(V2);
  const reco = TR.abonnementDirect.allumerParDefaut ? await contexteVendeur.run({ owner: V2 }, () => TR.abonnementDirect.allumerParDefaut(ctxDeux, { connexion: true })) : null;
  dit(sets.length === 0 && reco && reco.raison === 'choisi', 'O. ni l\'heure suivante ni une reconnexion ne le rallument', JSON.stringify({ sets, reco }));
  dit(prefs[ACC('deux')] === 'Disable' && !routes()['k:' + cDeux], 'O. chez eBay il reste éteint, sa route est retirée');

  // ── E. eBAY REFUSE ───────────────────────────────────────────────────────
  const cCinq = cleDe(EIAS('cinq'));
  lignes.push({ owner: V1, id: 'ebay_tokens_' + cCinq, data: { refresh_token: 'r-cinq' } });
  ligne(V1, 'ebay_comptes').data.comptes.push({ cle: cCinq, pseudo: 'pseudo_cinq', principal: false, ajouteLe: 2 });
  // Un AUTRE vendeur avait reçu ce compte eBay : sa route doit être remise si eBay refuse.
  ligne(NEUTRE, 'ebay_direct_routes').data.routes['k:' + cCinq] = { owner: V2, cle: cCinq, pseudo: 'pseudo_cinq', at: 1 };
  const routesAvant = JSON.stringify(routes());
  refuserSet = new Set([ACC('cinq')]); sets = [];
  r = await veille(V1);
  const ab5 = (direct(V1).abonnements || {})[cCinq];
  dit(sets.some((x) => x.token === ACC('cinq')) && !ab5 && JSON.stringify(routes()) === routesAvant, 'E. eBay refuse : rien noté allumé, la table de routage remise comme avant', JSON.stringify({ ab5, r: Object.keys(routes()) }));
  const es5 = (direct(V1).essais || {})[cCinq];
  dit(!!es5 && es5.raison === 'refus' && r.directAllume && r.directAllume.echecs === 1, 'E. l\'essai raté est NOTÉ (l\'écran le dit), compté en échec', JSON.stringify({ es5, d: r && r.directAllume }));
  dit(!sets.some((x) => x.token === ACC('un')), 'E. le compte déjà allumé à la connexion n\'est pas rappelé');
  refuserSet = new Set(); sets = [];
  await veille(V1);
  const ab5b = (direct(V1).abonnements || {})[cCinq];
  dit(sets.filter((x) => x.actif).length === 1 && sets[0].token === ACC('cinq') && ab5b && ab5b.choix === 'auto' && !(direct(V1).essais || {})[cCinq], 'E. l\'heure d\'après réessaie, réussit, et efface l\'essai raté', JSON.stringify({ sets, ab5b }));
  dit(sets.every((x) => x.token !== ACC('deux') && x.token !== ACC('trois')), 'O. jamais le jeton d\'un autre compte ou d\'un autre vendeur');

  // ── P. UNE NOTIFICATION PAR ÉVÉNEMENT ─────────────────────────────────────
  // Une offre reçue EN DIRECT (signée) sur le compte « cinq », puis la même offre relue par la veille de l'heure.
  const tsn = new Date().toISOString();
  const sig = crypto.createHash('md5').update(tsn + process.env.EBAY_DEV_ID + process.env.EBAY_APP_ID + process.env.EBAY_CERT_ID).digest('base64');
  const corps = `<GetBestOffersResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Timestamp>${tsn}</Timestamp><Ack>Success</Ack><NotificationEventName>BestOffer</NotificationEventName><RecipientUserID>pseudo_cinq</RecipientUserID><EIASToken>${EIAS('cinq')}</EIASToken>`
    + '<BestOfferArray><BestOffer><BestOfferID>5077777777</BestOfferID><ExpirationTime>2099-12-06T09:00:00.000Z</ExpirationTime><Price currencyID="EUR">60.0</Price><Status>Pending</Status></BestOffer></BestOfferArray><Item><ItemID>110099999999</ItemID><Title>Article de banc</Title></Item></GetBestOffersResponse>';
  const env = '<?xml version="1.0" encoding="UTF-8"?><soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"><soapenv:Header><ebl:RequesterCredentials xmlns:ebl="urn:ebay:apis:eBLBaseComponents"><ebl:NotificationSignature>' + sig + '</ebl:NotificationSignature></ebl:RequesterCredentials></soapenv:Header><soapenv:Body>' + corps + '</soapenv:Body></soapenv:Envelope>';
  const j0 = journal(V1).length;
  const rd = fauxRes();
  await api.default({ method: 'POST', query: { mode: 'direct' }, headers: { 'content-type': 'text/xml' }, body: env }, rd);
  dit(rd.code === 200 && journal(V1).length === j0 + 1, 'P. l\'offre arrive EN DIRECT chez le vendeur du compte allumé : une notification', `${rd.code} ${JSON.stringify(rd.corps)} n=${journal(V1).length - j0}`);
  offresServies[ACC('cinq')] = [{ id: '5077777777', titre: 'Article de banc', eur: '60.0' }];
  offresServies[ACC('un')] = [{ id: '5088888888', titre: 'Autre article', eur: '50.0' }];
  await veille(V1);
  const apres = journal(V1).length - j0;
  dit(apres === 2, 'P. la veille de l\'heure relit la même offre : elle se tait (le filet ne sonne que l\'offre jamais vue)', `notifications=${apres} (attendu 2 : l'offre en direct + une autre jamais vue)`);
  await veille(V1);
  dit(journal(V1).length - j0 === 2, 'P. rejouée encore : aucune seconde notification', `n=${journal(V1).length - j0}`);

  // ── U. L'ÉCRAN ───────────────────────────────────────────────────────────
  const fr = (await import(pathToFileURL(path.join(RACINE, 'src/i18n/langues/fr/ebayDirect.js')).href)).default;
  const srcJsx = fs.readFileSync(path.join(RACINE, 'src/ebay/EnDirectEbay.jsx'), 'utf8');
  dit(!!fr['edirect.bientot'] && !!fr['edirect.essai'] && !!fr['edirect.auto'] && /export function sousDirect/.test(srcJsx)
    && /choix === 'auto' \? tr\('edirect\.auto'\)/.test(srcJsx) && /l\.essai \? tr\('edirect\.essai'\) : tr\('edirect\.bientot'\)/.test(srcJsx),
    'U. l\'écran dit « VRM l\'allume dans l\'heure », « nouvel essai », « Allumé par VRM » (par tr())');
  for (const l of ['en', 'es', 'it', 'de']) {
    const t = (await import(pathToFileURL(path.join(RACINE, `src/i18n/langues/${l}/ebayDirect.js`)).href)).default;
    dit(!!t['edirect.bientot'] && !!t['edirect.essai'] && !!t['edirect.auto'], `U. traduit (${l})`);
  }
}

// ── M. LES MUTATIONS ────────────────────────────────────────────────────────
const MUTATIONS = [
  ['pas allumé à la connexion', 'if (r.ok && r.compte && r.compte.cle) await allumerALaConnexion(etat.vendeur, r.compte);', '', 'api/ebay.js'],
  ['son « éteint » rallumé', "if (c === 'vendeur') return { oui: false, raison: 'choisi' };", '', 'api/_lib/ebay-temps-reel.js'],
  ['rallumé à chaque heure', "if (c === CHOIX_AUTO && ab.actif === true && !connexion) return { oui: false, raison: 'deja' };", '', 'api/_lib/ebay-temps-reel.js'],
  ['la veille de l\'heure n\'allume rien', '  if (!rapide) {\n    try {\n      let f = allumer;', '  if (false) {\n    try {\n      let f = allumer;', 'api/_lib/ebay-veille.js'],
  ['un essai raté pas noté', "if (raison !== 'choisi') {\n      try { await modifierDonnee(LIGNE_DIRECT", "if (false) {\n      try { await modifierDonnee(LIGNE_DIRECT", 'api/_lib/ebay-temps-reel.js'],
  ['route pas remise après un refus', 'if (auto && actif) { try { await remettreRoute(routesAvant); } catch (_) {} }', '', 'api/_lib/ebay-temps-reel.js'],
  ['le jeton du principal pour tous', "jeton: (ctx) => accessToken(ctx.owner, (ctx.compte && ctx.compte.suffixe) || ''),", "jeton: (ctx) => accessToken(ctx.owner, ''),", 'api/_lib/ebay-direct-route.js'],
  // Deux gardes tiennent « une seule notification » : la clé posée par le direct dans le mémo de la veille, et
  // l'idempotence du jour des notifications (`cleDuJour`). Les deux retirées ⇒ la veille resonne.
  ['la veille ne se tait plus après le direct', 'if (vus[kv]) return undefined; vus[kv] = now;', 'return undefined;', 'api/_lib/ebay-temps-reel.js',
    [['const cleIdem = duVendeur && !maj ? cleDuJour(', 'const cleIdem = false ? cleDuJour(', 'api/_lib/push.js']]],
];
function mutations() {
  const src = path.join(__dirname, '..');
  for (const [nom, de0, vers0, fichier0, autres = []] of MUTATIONS) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mut-direct-defaut-'));
    try {
      fs.cpSync(path.join(src, 'api'), path.join(dir, 'api'), { recursive: true });
      fs.symlinkSync(path.join(src, 'src'), path.join(dir, 'src'));
      fs.symlinkSync(fs.realpathSync(path.join(src, 'node_modules')), path.join(dir, 'node_modules'));
      fs.copyFileSync(path.join(src, 'package.json'), path.join(dir, 'package.json'));
      let introuvable = false;
      for (const [de, vers, fichier] of [[de0, vers0, fichier0], ...autres]) {
        const f = path.join(dir, fichier);
        const t = fs.readFileSync(f, 'utf8');
        if (!t.includes(de)) { introuvable = true; break; }
        fs.writeFileSync(f, t.split(de).join(vers));
      }
      if (introuvable) { dit(false, `M. mutation « ${nom} » introuvable`); continue; }
      const r = spawnSync(process.execPath, [__filename, '--src', dir, '--sans-mutation'], { encoding: 'utf8', timeout: 180000 });
      const rouges = (String(r.stdout).match(/^❌/gm) || []).length;
      dit(r.status !== 0 && rouges > 0, `M. mutation « ${nom} » ⇒ l'audit passe au rouge`, `${rouges} contrôle(s) rouge(s)`);
    } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
  }
}

main().then(() => { if (!SANS_MUTATION) mutations(); }).catch((e) => dit(false, 'l\'audit a levé', String((e && e.stack) || e).slice(0, 600))).finally(() => {
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
});
