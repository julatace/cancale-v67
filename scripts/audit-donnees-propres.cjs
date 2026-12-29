// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « DONNÉES PROPRES » (12 déc.) — docs/passation/2026-12-12-donnees-propres.md
//
//  Mesuré sur la base (lecture seule, COMPTES seulement) :
//   C. le journal des écritures grossit de ~19 600 lignes par jour ; les trois chemins
//      de l'extension en tête réécrivaient une ligne INCHANGÉE (ou dont seuls des
//      compteurs et des heures changeaient) : `…_wreq_*` (la même requête de jeton
//      toutes les ~35 s), `…_seen_urls` (toutes les ~20 s de visite), `panel_diag_capture`
//      (sa minuterie vivait en variable de module : remise à 0 à chaque réveil du worker).
//   B. des e-mails « à vérifier » d'une famille connue (e-mails de VRM, baisse de prix
//      d'un favori, publicité eBay…) et des « Commande mise à jour » rangées avant la règle
//      de la conversation ; un reclassement SERVEUR qui ne change que l'état (jamais le
//      propriétaire), sur SON geste.
//  Tout est EXÉCUTÉ : le vrai `background.js` dans un `vm` (scripts/_fond-vm.cjs), la vraie
//  route des e-mails et la vraie route `email-rattacher` sur une fausse base
//  (scripts/_faux-inbound.cjs). Aucune donnée réelle (le dépôt est public).
//  `AUDIT_RACINE=<arbre>` : la preuve sur le code d'AVANT (§6.1).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
let ko = 0, okN = 0;
const dit = (bon, quoi, det) => { if (bon) { okN++; console.log(`✅ ${quoi}`); } else { ko++; console.log(`❌ ${quoi}${det ? ' — ' + String(det).slice(0, 300) : ''}`); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { ko++; console.log(`❌ ${nom} a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } };
const BG = path.join(R, 'vinted-sync-extension', 'background.js');

(async () => {
  const { faireFond } = require('./_fond-vm.cjs');
  const posts = (f, re) => f.j.posts.flat().concat(f.j.patchs || []).filter((id) => re.test(String(id))).length;

  // ── C1. la même requête d'écriture n'est pas réécrite ─────────────────────────
  await essaie('C1', async () => {
    const lignes = {}, store = {};
    const f = faireFond({ src: BG, lignes, store });
    const ecrire = (url, body = '') => f.ctx.storeWriteReq('www.vinted.fr', 'POST', url, body);
    const RE = /_wreq_web_api_auth_refresh$/;
    await ecrire('https://www.vinted.fr/web/api/auth/refresh');
    dit(posts(f, RE) === 1, 'C1 la première requête est rangée', JSON.stringify(f.j.posts));
    for (let i = 0; i < 5; i++) await ecrire('https://www.vinted.fr/web/api/auth/refresh');
    dit(posts(f, RE) === 1, 'C1 la MÊME requête (méthode, adresse, corps) répétée 5 fois : aucune réécriture', String(posts(f, RE)));
    // même requête, un autre « navigateur » qui partage la mémoire (réveil du worker) : toujours rien
    const f2 = faireFond({ src: BG, lignes, store });
    await f2.ctx.storeWriteReq('www.vinted.fr', 'POST', 'https://www.vinted.fr/web/api/auth/refresh', '');
    dit(posts(f2, RE) === 0, 'C1 la mémoire survit au réveil du service worker (chrome.storage.local, §4.9)', String(posts(f2, RE)));
    // un corps différent ⇒ rangée tout de suite
    await ecrire('https://www.vinted.fr/web/api/auth/refresh', '{"x":1}');
    dit(posts(f, RE) === 2, 'C1 un corps DIFFÉRENT est rangé tout de suite', String(posts(f, RE)));
    // la fenêtre passée ⇒ rangée de nouveau (la ligne reste fraîche)
    for (const k of Object.keys(store.vrmWreqVues || {})) store.vrmWreqVues[k].at -= 31 * 60000;
    await ecrire('https://www.vinted.fr/web/api/auth/refresh', '{"x":1}');
    dit(posts(f, RE) === 3, 'C1 après 30 min, la même requête est rangée de nouveau', String(posts(f, RE)));
    // une conversation (favoris) : chaque ouverture compte, jamais sautée
    const RC = /_wreq_api_v2_conversations$/;
    for (let i = 0; i < 3; i++) await f.ctx.storeWriteReq('www.vinted.fr', 'POST', 'https://www.vinted.fr/api/v2/conversations', '{"item_id":1}');
    dit(posts(f, RC) === 3, 'C1 une conversation n’est jamais sautée (3 sur 3)', String(posts(f, RC)));
    // une écriture ratée n'est pas mémorisée ⇒ la suivante repart
    const l3 = {}, s3 = {};
    const f3 = faireFond({ src: BG, lignes: l3, store: s3, ecritureKO: (id) => RE.test(id) });
    await f3.ctx.storeWriteReq('www.vinted.fr', 'POST', 'https://www.vinted.fr/web/api/auth/refresh', '');
    dit(!Object.keys(s3.vrmWreqVues || {}).length, 'C1 une écriture RATÉE n’est pas mémorisée (la suivante repart)', JSON.stringify(s3.vrmWreqVues || {}));
  });

  // ── C2. le relevé des chemins : compteurs et heures seuls ⇒ pas de réécriture ──
  await essaie('C2', async () => {
    const lignes = {}, store = {};
    const f = faireFond({ src: BG, lignes, store });
    const RS = /_seen_urls$/;
    const rep = (n, st = 200) => ({ 'GET /api/v2/items/{id}': { st, n, at: new Date(Date.now() + n).toISOString() } });
    await f.ctx.storeSeenUrls('www.vinted.fr', ['/api/v2/items/{id}'], rep(1), null);
    dit(posts(f, RS) === 1, 'C2 le premier relevé est rangé', JSON.stringify(f.j.posts));
    for (let n = 2; n < 7; n++) await f.ctx.storeSeenUrls('www.vinted.fr', ['/api/v2/items/{id}'], rep(n), null);
    dit(posts(f, RS) === 1, 'C2 5 passages où seuls le compteur et l’heure changent : aucune réécriture', String(posts(f, RS)));
    await f.ctx.storeSeenUrls('www.vinted.fr', ['/api/v2/items/{id}'], rep(8, 404), null);
    dit(posts(f, RS) === 2, 'C2 un STATUT qui change part tout de suite', String(posts(f, RS)));
    await f.ctx.storeSeenUrls('www.vinted.fr', ['/api/v2/neuf'], { 'GET /api/v2/neuf': { st: 200, n: 1, at: new Date(Date.now() + 9).toISOString() } }, null);
    dit(posts(f, RS) === 3, 'C2 un chemin NEUF part tout de suite', String(posts(f, RS)));
    const id = Object.keys(lignes).find((k) => RS.test(k));
    lignes[id].capturedAt = new Date(Date.now() - 31 * 60000).toISOString();
    // (29 déc.) Le fond garde aussi la signature du dernier lot sur l'appareil (`vrmSeenSig`, ni lecture ni écriture sous
    // 30 min) : les 31 minutes passent pour les DEUX horloges, la règle jugée reste « après 30 min, ça repart ».
    for (const k of Object.keys(store.vrmSeenSig || {})) store.vrmSeenSig[k].at -= 31 * 60000;
    await f.ctx.storeSeenUrls('www.vinted.fr', ['/api/v2/neuf'], { 'GET /api/v2/neuf': { st: 200, n: 2, at: new Date(Date.now() + 10).toISOString() } }, null);
    dit(posts(f, RS) === 4 && (lignes[id].reponses['GET /api/v2/neuf'] || {}).n === 2, 'C2 après 30 min, les compteurs à jour repartent', String(posts(f, RS)));
    // le relevé d'une CONVERSATION reste strict : un passage qui n'en change que le compteur est rangé tout de suite
    const conv = (n) => ({ req: { 'GET /inbox-messaging/v1/threads/{id}/items': { st: 200, n, at: new Date(Date.now() + n).toISOString() } }, canaux: {}, pages: {}, next: null });
    await f.ctx.storeSeenUrls('www.vinted.fr', [], {}, conv(1));
    const avantConv = posts(f, RS);
    await f.ctx.storeSeenUrls('www.vinted.fr', [], {}, conv(2));
    dit(posts(f, RS) === avantConv + 1 && ((lignes[id].conversation || {}).req || {})['GET /inbox-messaging/v1/threads/{id}/items'].n === 2, 'C2 le relevé d’une conversation part tout de suite, compteur compris', String(posts(f, RS) - avantConv));
  });

  // ── C3. le diagnostic : au plus un envoi par fenêtre, même après un réveil du worker ──
  // (`_fond-vm` remplace `majTampon` pour compter : ici le VRAI, dans un `vm` à mémoire locale partagée.)
  await essaie('C3', async () => {
    const fs = require('fs'), vm = require('vm');
    const SRC = fs.readFileSync(BG, 'utf8');
    const dual = (v) => function (...a) { const cb = a[a.length - 1]; if (typeof cb === 'function') { cb(v); return; } return Promise.resolve(v); };
    const copie = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
    const store = { vrmSession: { access_token: 'jeton.banc', refresh_token: 'r', user_id: 'owner-banc', email: 'banc@vrm.test', expires_at: Date.now() + 365 * 864e5 } }, base = {};
    let envois = 0;
    const reveil = () => {
      const ctx = {
        console: { log() {}, warn() {}, error() {} },
        setTimeout: (fn) => setTimeout(fn, 1), clearTimeout, setInterval: () => 0, clearInterval, URL, TextDecoder, TextEncoder,
        btoa: (x) => Buffer.from(x, 'binary').toString('base64'), atob: (x) => Buffer.from(x, 'base64').toString('binary'),
        chrome: {
          runtime: { onInstalled: { addListener() {} }, onStartup: { addListener() {} }, onMessage: { addListener() {} }, getManifest: () => ({ version: '0' }), lastError: null, id: 'x' },
          alarms: { create() {}, onAlarm: { addListener() {} } },
          cookies: { get: dual(null), getAll: dual([]), onChanged: { addListener() {} } },
          downloads: { onCreated: { addListener() {} } },
          action: { setBadgeText() {}, setBadgeBackgroundColor() {}, setTitle() {} },
          tabs: { onUpdated: { addListener() {} }, query: dual([]), sendMessage: dual(undefined) },
          storage: { local: {
            get(k) { const out = {}; for (const c of [].concat(k)) if (store[c] !== undefined) out[c] = copie(store[c]); return Promise.resolve(out); },
            set(o) { Object.assign(store, copie(o)); return Promise.resolve(); },
            remove(k) { for (const c of [].concat(k)) delete store[c]; return Promise.resolve(); } }, onChanged: { addListener() {} } },
        },
        fetch: async (url, opts = {}) => {
          const u = decodeURIComponent(String(url));
          if ((opts.method || 'GET') === 'POST' && /panel_diag_capture/.test(opts.body || '')) { envois++; for (const r of JSON.parse(opts.body)) base[r.id] = r.data; }
          const rows = /id=eq\.panel_diag_capture/.test(u) && base.panel_diag_capture ? [{ data: base.panel_diag_capture }] : [];
          return { ok: true, status: 200, json: async () => rows, text: async () => JSON.stringify(rows), headers: { get: () => 'application/json' } };
        },
      };
      ctx.self = ctx; ctx.globalThis = ctx; ctx.window = undefined;
      vm.createContext(ctx);
      vm.runInContext(SRC, ctx, { filename: 'background.js' });
      ctx.authToken = async () => ({ user_id: 'owner-banc', access_token: 'jeton_banc', expires_at: Date.now() + 3600e3 });
      return ctx;
    };
    for (let i = 0; i < 4; i++) { const ctx = reveil(); await ctx.majTampon((buf) => { buf.n.banc = (buf.n.banc || 0) + 1; }); }
    dit(envois === 1, 'C3 quatre réveils du service worker en quelques secondes : UN envoi du diagnostic (avant : un par réveil)', String(envois));
    dit(((store.vrmDiagBuf || {}).n || {}).banc === 3 && ((base.panel_diag_capture || {}).n || {}).banc === 1, 'C3 les compteurs non envoyés restent dans le tampon local (rien n’est perdu)', JSON.stringify({ tampon: (store.vrmDiagBuf || {}).n, base: (base.panel_diag_capture || {}).n }));
    if (store.vrmDiagBuf) store.vrmDiagBuf.envoyeLe = Date.now() - 6 * 60000;
    const ctx = reveil(); await ctx.majTampon((buf) => { buf.n.banc = (buf.n.banc || 0) + 1; });
    dit(envois === 2 && ((base.panel_diag_capture || {}).n || {}).banc === 5, 'C3 la fenêtre passée, tout le cumul part d’un coup', JSON.stringify((base.panel_diag_capture || {}).n));
  });

  // ── B1. les familles connues, par la VRAIE route ────────────────────────────
  const { fauxInbound, A } = require('./_faux-inbound.cjs');
  const F = fauxInbound(R);
  await essaie('B1', async () => {
    const cas = [
      ['VRM : Lectures de Vinted en panne', 'VRM <alertes@vrm.center>'],
      ["L'article Baskets banc a été soldé à 20,00 €. Ne passe pas à côté", "L'équipe Vinted <no-reply@vinted.fr>"],
      ['💸 20% de réduction pour préparer Noël !', 'eBay <ebay@reply.ebay.fr>'],
    ];
    for (const [subject, from] of cas) {
      F.vider();
      const res = await F.recoit({ from, subject, text: 'Texte banc sans rien à faire.' });
      const rec = F.ids(/^email_reception_/).map((x) => x.data)[0] || {};
      dit(res.code === 200 && res.corps && res.corps.type === 'connu-sans-action' && rec.etat === 'integre', `B1 « ${subject.slice(0, 40)} » ⇒ famille connue, rangé (plus « à vérifier »)`, JSON.stringify({ code: res.code, type: res.corps && res.corps.type, etat: rec.etat }));
      dit(F.ids(/^email_inconnu_/).length === 1, 'B1 et toujours gardé (rien n’est jeté)');
    }
    F.vider();
    const res = await F.recoit({ from: 'eBay <ebay@reply.ebay.fr>', subject: 'Ta commande a été expédiée', text: 'Texte banc.' });
    dit(res.corps && res.corps.type !== 'connu-sans-action', 'B1 une COMMANDE eBay n’est jamais rangée « publicité »', JSON.stringify(res.corps && res.corps.type));
  });

  // ── B2. le reclassement du journal (geste décidé) ───────────────────────────
  await essaie('B2', async () => {
    F.vider(); F.filtresMeta(true);
    await F.charger();
    const f0 = global.fetch;
    global.fetch = async (url, o) => (/\/auth\/v1\/user/.test(String(url)) ? new Response(JSON.stringify({ id: A, email: 'banc@banc.test' }), { status: 200, headers: { 'content-type': 'application/json' } }) : f0(url, o));
    let route;
    try { route = (await import('file://' + path.join(R, 'api', 'email-rattacher.js'))).default; } catch (e) { route = null; }
    const appeler = async () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {};
      await route({ method: 'POST', query: { mode: 'reclasser-journal' }, headers: { authorization: 'Bearer jeton-banc' }, body: '{}' }, r); return r; };
    const AUTRE = '99999999-8888-7777-6666-555555555555';
    const K = (i) => String(i).repeat(32).slice(0, 32);
    const base = { at: '2026-11-10T10:00:00.000Z', receivedAt: '2026-11-10T10:00:00.000Z', messageId: '<m@banc.test>', adresses: ['boite@banc.test'], documentsVerifies: false, suppressionAutorisee: false, raison: 'Le contenu est conservé pour vérification.' };
    const conv = 'abcdef12-3456-4789-8abc-def012345678';
    const lien = Buffer.from(`https://www.vinted.fr/inbox/${conv}?banc=1`).toString('base64');
    F.base.set(`${A}|email_reception_${K(1)}`, { ...base, etat: 'a-verifier', type: 'ignoré', subject: 'VRM : Une adresse de Vinted a changé', from: 'VRM <alertes@vrm.center>', resume: { v: 1, t: 'incompris', av: 'incompris' } });
    F.base.set(`${A}|email_reception_${K(2)}`, { ...base, etat: 'a-verifier', type: 'suivi', subject: 'Commande mise à jour pour Baskets banc', from: "L'équipe Vinted <no-reply@vinted.fr>", resume: { v: 1, t: 'suivi', st: 'available', av: 'sans-suivi', tr: 'autre' } });
    F.base.set(`${A}|email_html_${K(2)}`, { v: 1, at: base.at, html: `<a href="https://links.vinted.com/t/${lien}">Aller sur la conversation</a>` });
    F.base.set(`${A}|email_reception_${K(3)}`, { ...base, etat: 'a-verifier', type: 'suivi', subject: 'Commande mise à jour pour Baskets banc', from: "L'équipe Vinted <no-reply@vinted.fr>", resume: { v: 1, t: 'suivi', st: 'available', av: 'sans-suivi' } });
    F.base.set(`${A}|email_reception_${K(4)}`, { ...base, etat: 'a-verifier', type: 'bordereau', subject: "Bordereau d'envoi banc", from: "L'équipe Vinted <no-reply@vinted.fr>", resume: { v: 1, t: 'bordereau', tx: '99000011122', n: '12', nt: 1, pdf: 1, av: 'num-titre' } });
    F.base.set(`${A}|email_reception_${K(5)}`, { ...base, etat: 'a-verifier', type: 'ignoré', subject: 'Un sujet banc inconnu', from: 'Banc <x@banc.test>', resume: { v: 1, t: 'incompris', av: 'incompris' } });
    F.base.set(`${AUTRE}|email_reception_${K(6)}`, { ...base, etat: 'a-verifier', type: 'ignoré', subject: 'VRM : Lectures de Vinted en panne', from: 'VRM <alertes@vrm.center>', resume: { v: 1, t: 'incompris', av: 'incompris' } });
    const avant4 = JSON.stringify(F.base.get(`${A}|email_reception_${K(4)}`));
    dit(typeof route === 'function', 'B2 la route existe');
    if (typeof route !== 'function') return;
    // lecture ratée ⇒ 503, rien d'écrit
    F.panne((id) => /^email_reception_/.test(id));
    const avantPanne = F.ecritures.length;
    // `panne` ne vise que les écritures : une lecture ratée se sert en coupant la projection du journal
    const fP = global.fetch;
    global.fetch = async (url, o) => (/email_reception_\*/.test(decodeURIComponent(String(url))) && (!o || !o.method || o.method === 'GET') ? new Response('{}', { status: 522 }) : fP(url, o));
    let r = await appeler();
    global.fetch = fP; F.panne(null);
    dit(r.code === 503 && F.ecritures.length === avantPanne, 'B2 lecture du journal ratée ⇒ 503, rien n’est écrit', JSON.stringify({ code: r.code }));
    r = await appeler();
    const l1 = F.base.get(`${A}|email_reception_${K(1)}`), l2 = F.base.get(`${A}|email_reception_${K(2)}`), l3 = F.base.get(`${A}|email_reception_${K(3)}`);
    dit(r.code === 200 && l1.etat === 'integre' && l1.type === 'connu-sans-action' && l1.resume.f === 'e-mail envoyé par VRM' && l1.etatAvant === 'a-verifier' && l1.typeAvant === 'ignoré', 'B2 un e-mail de VRM « pas reconnu » ⇒ rangé dans sa famille, l’état d’avant gardé', JSON.stringify(l1));
    dit(l2.etat === 'integre' && l2.resume.cv === conv && !l2.resume.av && l2.resume.st === 'available' && l2.subject === 'Commande mise à jour pour Baskets banc' && l2.messageId === base.messageId, 'B2 « Commande mise à jour » : la conversation relue dans le HTML gardé de CET e-mail ⇒ reliée, le reste de la ligne intact', JSON.stringify(l2));
    dit(l3.etat === 'a-verifier' && l3.resume.av === 'sans-suivi', 'B2 sans HTML gardé (aucune identité) ⇒ reste « à vérifier » (rien par le titre)', JSON.stringify(l3.resume));
    dit(JSON.stringify(F.base.get(`${A}|email_reception_${K(4)}`)) === avant4, 'B2 un N° retrouvé par le TITRE (bordereau) reste « à vérifier » (§5), intact');
    dit(F.base.get(`${A}|email_reception_${K(5)}`).etat === 'a-verifier', 'B2 un e-mail vraiment inconnu reste « à vérifier »');
    dit(r.corps.lues === 5 && F.base.get(`${AUTRE}|email_reception_${K(6)}`).etat === 'a-verifier' && !F.base.has(`${A}|email_reception_${K(6)}`), 'B2 la ligne d’un AUTRE vendeur n’est ni lue ni touchée ; aucun propriétaire ne change', JSON.stringify({ lues: r.corps.lues }));
    const n = F.base.size, e = F.ecritures.length;
    r = await appeler();
    dit(r.code === 200 && (r.corps.faits || []).length === 0 && F.base.size === n && F.ecritures.length === e, 'B2 un 2e passage ne fait RIEN (idempotent)', JSON.stringify(r.corps));
    global.fetch = f0; F.filtresMeta(false);
  });

  console.log(`\n${ko ? '❌' : '✅'} ${okN} contrôle(s) au vert, ${ko} au rouge.`);
  process.exit(ko ? 1 : 0);
})();
