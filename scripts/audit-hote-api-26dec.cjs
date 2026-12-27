#!/usr/bin/env node
// ══ AUDIT — L'HÔTE D'API DE VINTED EST CELUI DE SA PAGE (26 déc., ext. 5.806) ══
// MESURÉ (VRM Observateur 2.3, 26 déc.) : sur vinted.com la page et l'outil de référence appellent `api.www.vinted.com` (95 lectures de la
// boîte sur 95 en 200) avec `x-next-app`, `platform`, `locale` ; VRM appelait `api.vinted.com` ⇒ 403 ⇒ pause de tout.
//   H1–H6 : le VRAI inject.js (son enveloppe de fetch), dans une fausse page ; F1–F4 : le VRAI background.js (`executerMain`, `pageVintedPour`).
// `--src <dossier de l'extension>` : le code d'avant doit être ROUGE. Tout est inventé.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const i = process.argv.indexOf('--src');
const EXT = i > 0 ? path.resolve(process.argv[i + 1]) : path.join(__dirname, '..', 'vinted-sync-extension');
const { faireFond } = require('./_fond-vm.cjs');
let ok = 0, ko = 0;
const dit = (b, q, d) => { if (b) { ok++; console.log('  ✅ ' + q); } else { ko++; console.log('  ❌ ' + q + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 420) : '')); } };
const essaie = async (q, fn) => { try { await fn(); } catch (e) { dit(false, q + ' a levé', String(e && e.stack).split('\n').slice(0, 3)); } };

// ── La fausse page : inject.js y pose son enveloppe ; `partis` = ce que le réseau reçoit vraiment.
function fausseInjection(hote, { lang = 'fr', perf = [] } = {}) {
  const partis = [], postes = [];
  const w = { console, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, URL, URLSearchParams, Headers, Response, Request, TextDecoder, TextEncoder, Promise, Date, Math, JSON, Map, Set, WeakMap, WeakSet, RegExp, Object, Array, String, Number, Boolean, Error, Symbol, Proxy, Reflect, Function, Uint8Array, ArrayBuffer, AbortController, Blob, FormData, parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent, structuredClone, crypto: globalThis.crypto, btoa, atob };
  w.window = w; w.self = w; w.globalThis = w; w.top = w; w.parent = w;
  w.location = new URL(`https://${hote}/inbox`); w.origin = w.location.origin;
  const rien = () => {}; const noeud = () => ({ setAttribute: rien, appendChild: rien, remove: rien, style: {}, addEventListener: rien, dispatchEvent: rien });
  w.document = { documentElement: Object.assign(noeud(), { lang }), scripts: [], cookie: '', readyState: 'complete', querySelector: () => null, querySelectorAll: () => [], addEventListener: rien, removeEventListener: rien, dispatchEvent: rien, createElement: noeud, getElementById: () => null, head: noeud(), body: noeud(), visibilityState: 'visible' };
  w.navigator = { userAgent: 'banc', language: 'fr-FR' }; w.history = { pushState: rien, replaceState: rien }; w.performance = { now: () => 0, getEntriesByType: () => perf.map((name) => ({ name })) };
  w.addEventListener = rien; w.removeEventListener = rien; w.dispatchEvent = rien; w.MutationObserver = class { observe() {} disconnect() {} }; w.CustomEvent = class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } }; w.Event = w.CustomEvent; w.MessageChannel = class { constructor() { const p = () => ({ postMessage: (d) => postes.push(d), start: rien, addEventListener: rien, close: rien }); this.port1 = p(); this.port2 = p(); } };
  w.postMessage = (d) => postes.push(d); const xhrs = []; w.XMLHttpRequest = class { constructor() { this.h = {}; xhrs.push(this); } open(m, u) { this.m = m; this.u = u; } send() {} setRequestHeader(k, v) { this.h[k] = v; } addEventListener() {} getResponseHeader() { return ''; } };
  w.fetch = async (u, o) => { partis.push({ url: String(u && u.url ? u.url : u), h: (o && o.headers) || {} , m: (o && o.method) || 'GET' }); return new Response('{"conversations":[],"pagination":{}}', { status: 200, headers: { 'content-type': 'application/json' } }); };
  vm.createContext(w); vm.runInContext(fs.readFileSync(path.join(EXT, 'inject.js'), 'utf8'), w);
  return { w, partis, postes, xhrs };
}
const VRM = { accept: 'application/json, text/plain, */*', 'x-csrf-token': 'jeton-banc-jeton-banc', 'x-anon-id': 'anon-banc' };
const PAGE = { accept: '*/*', 'x-csrf-token': 'jeton-banc-jeton-banc', 'x-next-app': 'marketplace-web', platform: 'web', locale: 'fr-FR' };
(async () => {
  console.log('\n── H. La page (inject.js)');
  await essaie('H', async () => {
    const a = fausseInjection('www.vinted.com');
    await a.w.fetch('https://api.vinted.com/messaging/main/inbox', { credentials: 'include', headers: VRM });
    const p = a.partis[0] || {};
    dit(p.url === 'https://api.www.vinted.com/messaging/main/inbox', 'H1. vinted.com : la requête de VRM part vers api.www.vinted.com', p.url);
    dit(p.h['x-next-app'] === 'marketplace-web' && p.h.platform === 'web' && p.h.locale === 'fr-FR' && p.h['x-csrf-token'] === VRM['x-csrf-token'], 'H2. avec les en-têtes de la page (x-next-app, platform, locale), les siens gardés', p.h);
    const b = fausseInjection('www.vinted.fr');
    await b.w.fetch('https://api.vinted.fr/messaging/main/inbox', { headers: VRM });
    dit(b.partis[0].url === 'https://api.vinted.fr/messaging/main/inbox', 'H3. vinted.fr, page muette : l’hôte d’avant', b.partis[0].url);
    await b.w.fetch('https://api.www.vinted.fr/messaging/main/users/unread_count', { headers: PAGE });
    dit(b.partis[1].url === 'https://api.www.vinted.fr/messaging/main/users/unread_count', 'H4. la requête de la PAGE n’est jamais touchée', b.partis[1].url);
    await b.w.fetch('https://api.vinted.fr/messaging/main/inbox', { headers: VRM });
    dit(b.partis[2].url === 'https://api.www.vinted.fr/messaging/main/inbox', 'H5. Vinted change d’hôte sur .fr ⇒ VRM suit la page, sans nouvelle version', b.partis[2].url);
    const c = fausseInjection('www.vinted.fr', { perf: ['https://api.www.vinted.fr/messaging/main/inbox'] });
    await c.w.fetch('https://api.vinted.fr/messaging/main/inbox', { method: 'POST', headers: VRM, body: '{}' });
    dit(c.partis[0].url.startsWith('https://api.www.vinted.fr/') && c.partis[0].m === 'POST', 'H6. la page avait déjà parlé avant VRM (performance) : suivie aussi, une écriture comprise', c.partis[0]);
    await c.w.fetch('https://www.leboncoin.fr/api/x', { headers: VRM });
    dit(c.partis[1].url === 'https://www.leboncoin.fr/api/x' && !c.partis[1].h['x-next-app'], 'H7. un autre site : rien n’est changé', c.partis[1]);
  });
  await essaie('X', async () => {
    const a = fausseInjection('www.vinted.fr'), env = (u, vrm) => { const x = new a.w.XMLHttpRequest(); if (vrm) x.__vrm = 1; x.open('POST', u); x.setRequestHeader('accept', 'application/json, text/plain, */*'); x.send('{}'); return x.h; };
    const api = env('https://api.www.vinted.fr/messaging/main/conversations/x/replies', true), www = env('/api/v2/transactions/1/offers', true), page = env('/api/v2/x', false);
    dit(api['x-next-app'] && api.platform === 'web' && api.locale === 'fr-FR' && www.locale === 'fr-FR' && !www['x-next-app'], 'X1 une écriture de VRM (XHR) porte les en-têtes mesurés : les trois sur l’API, `locale` seule sur www', { api, www });
    dit(!page.locale, 'X2 un XHR de la PAGE n’est jamais touché', page);
  });
  console.log('\n── F. Le fond (background.js)');
  await essaie('F', async () => {
    const UID = '515151';
    const f = faireFond({ src: path.join(EXT, 'background.js'), lignes: {}, connecte: UID, store: {}, comptes: [{ vinted_user_id: UID, login: 'banc', domain: 'www.vinted.fr' }],
      onglets: [{ id: 7, url: 'https://www.vinted.com/', status: 'complete' }], vinted: (r) => (r.hote === 'api.vinted.com' || r.hote === 'api.vinted.fr' ? { status: 403, body: {} } : { status: 200, body: { conversations: [] } }) });
    const r = await f.ctx.executerMain(7, async (u, o) => [u, o.x[0], o.y], ['https://api.vinted.fr/messaging/main/inbox', { x: ['https://api.vinted.com/a/b'], y: 'https://api.leboncoin.fr/x' }]);
    dit(r[0].result[0] === 'https://api.www.vinted.com/messaging/main/inbox' && r[0].result[1] === 'https://api.www.vinted.com/a/b' && r[0].result[2] === 'https://api.leboncoin.fr/x', 'F1. l’adresse entre dans la page avec SON hôte et SON domaine ; un autre site intact', r[0].result);
    f.ctx.activeUidForDomain = async (h) => (h === 'www.vinted.com' ? UID : null); f.ctx.compteConnecte = async () => UID;
    const pg = await f.ctx.pageVintedPour({ domain: 'www.vinted.fr', vinted_user_id: UID });
    dit(pg && pg.tabId === 7, 'F2. compte rangé « vinted.fr », onglet ouvert sur vinted.com avec CE compte : la page est trouvée', pg);
    f.ctx.activeUidForDomain = async () => '999';
    const pg2 = await f.ctx.pageVintedPour({ domain: 'www.vinted.fr', vinted_user_id: UID });
    dit(pg2 && !!pg2.refus, 'F3. un AUTRE compte sur cet onglet : refusé', pg2);
    await f.ctx.noterHoteApi('fr', 'api.www'); await f.ctx.noterHoteApi('fr', 'pirate.exemple');
    const h = await f.ctx.hotesApi();
    dit(h.fr === 'api.www' && h.com === 'api.www', 'F4. l’hôte appris de la page est gardé ; un hôte inconnu est refusé', h);
  });
  console.log('\n── L. Les conversations de la nouvelle messagerie, lues en entier (forme : `panel_formes_suivi.convmain`)');
  await essaie('L', async () => {
    const UID = '515151', U = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee', N = 9001, IT = 7001;
    const conv = (o) => Object.assign({ id: U, core_id_deprecated: N, allow_reply: true, is_unread_by_current_user: true, opposite_users: [{ type: 'user', data: { id: '828282', login_name: 'acheteur_banc', photo: null } }],
      data: { id: '1', subject: 'Article banc', current_user_side: 'seller', transaction_id: '6001', items: [{ title: 'Article banc', inventory_item_id: String(IT) }] },
      messages: [{ id: 'm1', sender_id: '828282', message_type: 'x', data: { id: 1, entity_type: 'message', created_at_ts: '2026-12-26T10:00:00Z', entity: { id: 1, user_id: 828282, body: 'Bonjour, encore disponible ?' } } },
        { id: 'm2', sender_id: '828282', message_type: 'x', data: { id: 2, entity_type: 'offer_request_message', created_at_ts: '2026-12-26T10:05:00Z', entity: { user_id: 828282, price: { amount: '40.0', currency_code: 'EUR' }, status: 10, status_title: 'En attente', offer_request_id: 3, transaction_id: 6001, current: true } } }] }, o);
    const lignes = { [`harvest_${UID}_listings`]: { capturedAt: new Date().toISOString(), payload: { items: [{ id: IT }] } } };
    let lectures = [];
    const f = faireFond({ src: path.join(EXT, 'background.js'), lignes, connecte: UID, store: {}, comptes: [{ vinted_user_id: UID, login: 'banc', domain: 'www.vinted.fr' }],
      onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], vinted: (r) => { lectures.push(r.hote + r.chemin); return { status: 200, body: /conversations\/aaaa/.test(r.chemin) ? conv() : {} }; } });
    f.ctx.__vrai = true;
    const v = f.ctx.filAncienneForme(conv());
    dit(v && v.conversation.id === N && v.conversation.messages.length === 2 && v.conversation.messages[0].entity.body.startsWith('Bonjour') && v.conversation.messages[0].created_at_ts === Date.parse('2026-12-26T10:00:00Z') / 1000 && v.conversation.opposite_user.login === 'acheteur_banc', 'L1. ramenée à la forme de VRM : n°, personne, messages, dates', v);
    // (27 déc.) Vinted ne donne plus d'ancien n° aux conversations neuves : elles gardent LEUR uuid ; ni n° inventé, ni uuid douteux.
    { const s = f.ctx.filAncienneForme(conv({ core_id_deprecated: null })); dit(s && s.conversation.id === U && f.ctx.filAncienneForme(conv({ core_id_deprecated: null, id: 'pas-un-uuid' })) === null, 'L2. sans ancien n° : son uuid (jamais un n° deviné) ; sans l’un ni l’autre : rien', s && s.conversation.id); }
    const deux = f.ctx.filAncienneForme(conv({ data: { items: [{ title: 'a', inventory_item_id: '1' }, { title: 'b', inventory_item_id: '2' }] } }));
    dit(deux && !deux.conversation.annonce_candidate && deux.conversation.transaction.is_bundle === true, 'L3. un lot : aucune annonce choisie', deux && deux.conversation.transaction);
    await f.ctx.noterFilsBoite(UID, { conversations: [{ id: N, uuid: U, unread: true, updated_at: new Date().toISOString() }, { id: 9002, uuid: U.replace('aaaa', 'bbbb'), unread: false, updated_at: new Date().toISOString() }] });
    await f.ctx.majFils(UID, (x) => { x[9002].l = Date.now() + 1000; });   // celui-là a déjà été lu (27 déc. : une conversation récente jamais lue l'est aussi)
    lectures = [];
    const n = await f.ctx.lireFilsNonLus(UID);
    dit(n === 1 && lectures.filter((x) => /conversations/.test(x)).length === 1 && lectures.some((x) => x === `api.vinted.fr/messaging/main/conversations/${U}`), 'L4. le fil NON LU est lu seul, par son uuid ; un fil déjà lu n’est pas demandé', { n, lectures });
    const r = f.lignes && f.lignes[`harvest_${UID}_conv_${N}`]; const c = r && r.payload && r.payload.conversation;
    dit(c && c.messages.length === 2 && String(c.transaction.item_id) === String(IT), 'L5. rangé en entier (question ET offre), l’annonce posée parce qu’elle est dans SON dressing', c && c.transaction);
    lectures = []; await f.ctx.lireFilsNonLus(UID);
    dit(!lectures.length, 'L6. rien de neuf : rien n’est redemandé', lectures);
    const plein = Array.from({ length: 60 }, () => Date.now() - 60000), neuf = async (cle) => { await f.ctx.chrome.storage.local.set({ vrmLectures: { [cle]: plein } }); await f.ctx.noterFilsBoite(UID, { conversations: [{ id: N, uuid: U, unread: true, updated_at: new Date(Date.now() + 5000).toISOString() }] }); await f.ctx.majFils(UID, (x) => { x[N].l = 0; }); lectures = []; return f.ctx.lireFilsNonLus(UID); };
    dit((await neuf(UID)) === 1, 'L7. quota de l’argent et des colis épuisé : les conversations se lisent quand même (leur quota à elles)');
    dit((await neuf('fil' + UID)) === 0 && !lectures.length, 'L8. LEUR quota épuisé : rien ne part', lectures);
  });
  console.log('\n── P. Le panneau ouvert suffit ; les anciens refus de la mauvaise adresse tombent une fois');
  await essaie('P', async () => {
    const UID = '515151', t = Date.now();
    const pose = (req, statut = 403) => ({ vrmPauseVinted: { jusqua: t + 36e5, niveau: 3, statut, depuis: t, quoi: 'api', req }, vrmPrudence: { [UID]: { depuis: t, jusqua: t + 864e5, statut, quoi: 'api' } } });
    const fond = (store) => faireFond({ src: path.join(EXT, 'background.js'), lignes: {}, connecte: UID, store, comptes: [{ vinted_user_id: UID, login: 'banc', domain: 'www.vinted.fr' }], onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], vinted: () => ({ status: 200, body: {} }) });
    const a = fond(pose({ m: 'GET', h: 'api', c: '/messaging/main/inbox' }));
    await a.ctx.oublierRefusAncienHote();
    dit(!(await a.ctx.pauseVinted()) && !(await a.ctx.prudenceDe(UID)), 'P1 pause et prudence nées de l’ancienne adresse : levées');
    await a.ctx.chrome.storage.local.set(pose({ m: 'GET', h: 'api', c: '/messaging/main/inbox' }));
    await a.ctx.oublierRefusAncienHote();
    dit(!!(await a.ctx.pauseVinted()) && !!(await a.ctx.prudenceDe(UID)), 'P2 UNE seule fois : un 403 d’après la 5.806 garde sa pause et sa prudence');
    for (const [nom, st] of [['un 429', pose({ m: 'GET', h: 'api', c: '/messaging/main/inbox' }, 429)], ['une autre requête', pose({ m: 'POST', h: 'www', c: '/api/v2/items/:n/delete' })]]) {
      const b = fond(st); await b.ctx.oublierRefusAncienHote();
      dit(!!(await b.ctx.pauseVinted()) && !!(await b.ctx.prudenceDe(UID)), `P3 ${nom} : pause et prudence gardées`);
    }
    const bg = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8'), bd = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
    dit(/msg\.action === 'panneauOuvert'\) \{\s*if \(sender && sender\.tab && plateformeDe\(sender\.tab\.url\) === 'vinted'\) visiteVinted\(\);/.test(bg) && /action: 'panneauOuvert'/.test(bd), 'P4 le panneau ouvert sur Vinted lance la visite (ses gardes), jamais sur un autre site');
  });
  console.log('\n── M. Répondre : la requête de la page, sans ouvrir la conversation');
  await essaie('M', async () => {
    const UID = '515151', U = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    const jouer = async ({ statut = 201, relu = true, connu = true } = {}) => {
      let parti = false; const req = [];
      const f = faireFond({ src: path.join(EXT, 'background.js'), lignes: {}, connecte: UID, store: connu ? { vrmFilsVinted: { [UID]: { 9001: { a: 1, u: U } } } } : {}, comptes: [{ vinted_user_id: UID, login: 'banc', domain: 'www.vinted.fr' }], onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }],
        vinted: (r) => { const o = { m: r.methode || r.method || 'GET', u: r.hote + r.chemin, c: r.corps || r.body }; req.push(o); if (/replies$/.test(r.chemin)) { parti = statut < 300; return { status: statut, body: { id: 'r1' } }; }
          return { status: 200, body: { id: U, core_id_deprecated: 9001, allow_reply: true, opposite_users: [], messages: parti && relu ? [{ id: 'r1', sender_id: UID, data: { id: 1, entity_type: 'message', entity: { user_id: Number(UID), body: 'Bonjour banc' } } }] : [] } }; } });
      f.ctx.wait = async () => {};
      f.ctx.lastCsrfByDomain && (f.ctx.lastCsrfByDomain['www.vinted.fr'] = 'jeton-banc-jeton-banc');
      vm.runInContext("lastCsrfByDomain['www.vinted.fr'] = 'jeton-banc-jeton-banc';", f.ctx);
      const acc = { vinted_user_id: UID, domain: 'www.vinted.fr', login: 'banc' };
      const u = await f.ctx.uuidDuFil(UID, 9001);
      const r = connu ? await f.ctx.interfaceVinted(acc, 'message', { conv: '9001', texte: 'Bonjour banc' }) : null;
      return { r, req, u, f };
    };
    const a = await jouer(), ec = a.req.filter((x) => x.m === 'POST');
    let corps = ec[0] && ec[0].c; try { if (typeof corps === 'string') corps = JSON.parse(corps); } catch (_) {}
    dit(ec.length === 1 && ec[0].u === `api.vinted.fr/messaging/main/conversations/${U}/replies` && corps && corps.content === 'Bonjour banc' && corps.is_personal_data_sharing_check_skipped === false && corps.photo_temp_uuids === null && Object.keys(corps).length === 3, 'M1 UNE écriture, l’adresse et le corps mesurés', a.req.map((x) => x.m + ' ' + x.u));
    dit(a.r && a.r.ok && a.r.vu === true && a.req[0].m === 'GET' && a.req[a.req.length - 1].m === 'GET', 'M2 la conversation lue avant, relue après : « vu » parce que NOTRE texte y est', a.r);
    const b = await jouer({ relu: false }); dit(b.r && b.r.ok && b.r.vu === false && b.req.filter((x) => x.m === 'POST').length === 1, 'M3 pas relu ⇒ « pas vu », jamais renvoyé', b.r);
    const c = await jouer({ statut: 403 }); dit(c.r && !c.r.ok && c.r.pause && !!(await c.f.ctx.pauseVinted()), 'M4 403 ⇒ pause posée, rien dit parti', c.r);
    const d = await jouer({ connu: false }); dit(d.u === '', 'M5 uuid pas su ⇒ jamais deviné (l’ancien chemin sert)');
  });
  console.log('\n── O. Accepter, refuser, contre-offre : les requêtes mesurées de sa page (26 déc., 18 h 15)');
  await essaie('O', async () => {
    const UID = '515151', U = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee', TX = '6001', OID = '7001';
    const jouer = async (geste, d, { statutOffre = 10, code = 200 } = {}) => {
      let fait = null; const req = [];
      const f = faireFond({ src: path.join(EXT, 'background.js'), lignes: {}, connecte: UID, store: { vrmFilsVinted: { [UID]: { 9001: { a: 1, u: U } } } }, comptes: [{ vinted_user_id: UID, login: 'banc', domain: 'www.vinted.fr' }], onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }],
        vinted: (r) => { const m = r.methode || r.method || 'GET'; req.push({ m, u: r.hote + r.chemin, c: r.corps == null ? null : r.corps }); if (m !== 'GET') { if (code < 300) fait = m; return { status: code, body: { code: 0 } }; }
          const off = { id: 'o1', data: { id: 1, entity_type: 'offer_request_message', entity: { user_id: 828282, offer_request_id: Number(OID), transaction_id: Number(TX), price: { amount: '40.0' }, status: fait === 'PUT' ? 20 : statutOffre, current: true } } };
          const mienne = { id: 'o2', data: { id: 2, entity_type: 'offer_message', entity: { user_id: Number(UID), transaction_id: Number(TX), price: { amount: '45.0' }, status: 10 } } };
          return { status: 200, body: { id: U, core_id_deprecated: 9001, allow_reply: true, opposite_users: [{ data: { id: '828282' } }], data: { transaction_id: TX, items: [] }, messages: fait === 'POST' ? [off, mienne] : [off] } }; } });
      f.ctx.wait = async () => {}; vm.runInContext("lastCsrfByDomain['www.vinted.fr'] = 'jeton-banc-jeton-banc'; ticketGardeValide = () => true;", f.ctx);
      const r = await f.ctx.interfaceVinted({ vinted_user_id: UID, domain: 'www.vinted.fr', login: 'banc' }, geste, Object.assign({ conv: '9001', tx: TX }, d));
      return { r, ec: req.filter((q) => q.m !== 'GET'), req, f };
    };
    const a = await jouer('repondreOffre', { oid: OID, accepter: true });
    dit(a.ec.length === 1 && a.ec[0].m === 'PUT' && a.ec[0].u === `www.vinted.fr/api/v2/transactions/${TX}/offer_requests/${OID}/accept` && !a.ec[0].c && a.r.ok && a.r.vu === true, 'O1 accepter : UN PUT sans corps, puis vu dans le fil', { ec: a.ec, r: a.r });
    const b = await jouer('repondreOffre', { oid: OID, accepter: false });
    dit(b.ec.length === 1 && b.ec[0].u.endsWith(`/offer_requests/${OID}/reject`) && b.r.ok && b.r.vu, 'O2 refuser : …/reject', b.ec);
    const c = await jouer('offre', { prix: 45, garde: {} }); let cc = c.ec[0] && c.ec[0].c; try { if (typeof cc === 'string') cc = JSON.parse(cc); } catch (_) {}
    dit(c.ec.length === 1 && c.ec[0].m === 'POST' && c.ec[0].u === `www.vinted.fr/api/v2/transactions/${TX}/offers` && cc && cc.offer && cc.offer.currency === 'EUR' && Number(cc.offer.price) === 45 && c.r.ok && c.r.vu === true, 'O3 contre-offre : POST …/offers {offer:{currency, price}}, NOTRE offre vue dans le fil', { ec: c.ec, r: c.r });
    const d = await jouer('repondreOffre', { oid: OID, accepter: true }, { statutOffre: 30 }); dit(!d.ec.length && d.r.rienParti && d.r.code === 'offre-plus', 'O4 offre déjà traitée : RIEN ne part', d.r);
    const e = await jouer('repondreOffre', { oid: '9999', accepter: true }); dit(!e.ec.length && e.r.rienParti, 'O5 une AUTRE offre que celle du fil : rien ne part', e.r);
    const g = await jouer('repondreOffre', { oid: OID, accepter: true }, { code: 403 }); dit(!g.r.ok && g.r.pause && !!(await g.f.ctx.pauseVinted()) && g.ec.length === 1, 'O6 403 ⇒ pause, jamais retenté', g.r);
    dit(!a.f.ctx.ecritureOffrePermise('PUT', `/api/v2/transactions/${TX}/offer_requests/1/accept`, { tx: TX, oid: OID }) && !a.f.ctx.ecritureOffrePermise('POST', '/api/v2/transactions/2/offers', { tx: TX }), 'O7 une autre offre ou une autre transaction : adresse refusée');
  });
  console.log(`\n${ko ? '❌' : '✅'} audit-hote-api-26dec : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
