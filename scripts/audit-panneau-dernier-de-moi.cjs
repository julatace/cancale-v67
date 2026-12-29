#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE PANNEAU NE SURLIGNE PAS NOS PROPRES MESSAGES (28 déc., ext. 5.818) — <dernier-de-moi-regle>
//  Julien : « pour tous les messages qu'on envoie en favori, ne mets pas de surbrillance… sur des messages que c'est nous qui avons envoyés ».
//  L'app suit `conversationALire` / `dernierDeMoiProuve` (src/messagesNonLus.js) ; le panneau n'avait que le drapeau `unread` de Vinted.
//   D1 le VRAI background.js (scripts/_fond-vm.cjs), `carteListes` : chaque conversation porte `dernierDeMoi` lu dans SON fil RANGÉ
//      (true = notre message / notre offre ; false = l'acheteur, l'équipe Vinted ; pas su = absent) ; nos derniers messages hors du compte des non lues.
//   D2 la même règle que l'app : `dernierDeMoiFil` (fond) et `dernierDeMoiProuve(extraitConversation(...))` (app), sur les mêmes cas + 3 000 tirés.
//   D3 le VRAI panneau (vrm-badge.js et ses fichiers, Chromium) nourri par la réponse du vrai fond : notre dernier message ni surligné ni compté,
//      celui de l'acheteur surligné, le « pas su » inchangé (drapeau de Vinted).
//  Données INVENTÉES. §6.1 : `--ext <dossier>` = l'extension d'avant ⇒ rouge ; `--mutation` : chaque règle réaffaiblie ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./bancs/_garde-reseau.cjs');
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const args = process.argv.slice(2), iE = args.indexOf('--ext');
const EXT = iE >= 0 ? path.resolve(args[iE + 1]) : path.join(R, 'vinted-sync-extension');
const M = {
  compte: ['background.js', 'messages.liste.filter((x) => x.nonlu && x.dernierDeMoi !== true).length', 'messages.liste.filter((x) => x.nonlu).length'],
  champ: ['background.js', 'if (dm !== undefined) x.dernierDeMoi = dm;', 'void dm;'],
  fraicheur: ['background.js', 'Math.floor(a / 1000) < Math.floor(b / 1000)) return undefined;', 'false) return undefined;'],
  auteur: ['background.js', "der === String(uid) ? true : undefined;", 'true;'],
  offre: ['background.js', 'return der == null || opp == null ? undefined : der !== opp;', 'return undefined;'],
  panneau: ['vrm-badge.js', '!!x.nonlu && x.dernierDeMoi !== true; }', '!!x.nonlu; }'],
};
if (args.includes('--mutation')) {
  let rates = 0;
  for (const [k, [f, a, b]] of Object.entries(M)) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'dernier-de-moi-'));
    try {
      fs.cpSync(EXT, d, { recursive: true });
      const s = fs.readFileSync(path.join(EXT, f), 'utf8'); if (s.split(a).length !== 2) { console.log(`❌ ${k} : règle introuvable`); rates++; continue; }
      fs.writeFileSync(path.join(d, f), s.replace(a, () => b));
      let rouge = false; try { execFileSync(process.execPath, [__filename, '--ext', d], { stdio: 'pipe', timeout: 240000 }); } catch (e) { rouge = e.status === 1; }
      console.log(`${rouge ? '✅' : '❌'} mutation ${k} ${rouge ? '⇒ rouge' : 'passe ENCORE'}`); if (!rouge) rates++;
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
  process.exit(rates ? 1 : 0);
}
const { faireFond } = require('./_fond-vm.cjs');
let ok = 0, ko = 0; const dit = (b, q, d) => { b ? ok++ : ko++; console.log(`  ${b ? '✅' : '❌'} ${q}${b || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400)}`); };
const att = (ms) => new Promise((r) => setTimeout(r, ms));
const T = Date.now(), iso = (t) => new Date(t).toISOString(), sec = (t) => Math.floor(t / 1000);
const MOI = '111';
// Les conversations : toutes NON LUES pour Vinted, récentes. `fil` : le dernier message du fil rangé (absent ⇒ pas rangé).
const CAS = [
  { id: 5001, qui: 'acheteuse_a', maj: T - 6e5, fil: { entity_type: 'message', entity: { user_id: 111, body: 'Bonjour, il est toujours dispo ?' }, created_at_ts: sec(T - 6e5) }, attendu: true, nom: 'notre message (favori)' },
  { id: 5002, qui: 'acheteur_b', maj: T - 7e5, fil: { entity_type: 'message', entity: { user_id: 2002, body: 'Oui je prends' }, created_at_ts: iso(T - 7e5) }, attendu: false, nom: 'message de l’acheteur' },
  { id: 5003, qui: 'acheteur_c', maj: T - 8e5, fil: null, attendu: undefined, nom: 'fil pas rangé' },
  { id: 5004, qui: 'acheteur_d', maj: T - 9e5, fil: { entity_type: 'offer_message', entity: { user_id: 111, price: { amount: '35.0', currency_code: 'EUR' } }, created_at_ts: sec(T - 9e5) }, attendu: true, nom: 'notre offre' },
  { id: 5005, qui: 'acheteur_e', maj: T - 2e5, fil: { entity_type: 'message', entity: { user_id: 111, body: 'Je vous fais un prix' }, created_at_ts: sec(T - 3e6) }, attendu: undefined, nom: 'notre message, mais la boîte a bougé depuis' },
  { id: 5006, qui: 'vinted', maj: T - 1e6, fil: { entity_type: 'portal_message', entity: { body: '<p>Équipe Vinted</p>' }, created_at_ts: sec(T - 1e6) }, attendu: false, nom: 'message de l’équipe Vinted' },
  { id: 5007, qui: 'acheteur_g', maj: T - 11e5, fil: { entity_type: 'message', entity: { user_id: 9999, body: 'auteur inconnu' }, created_at_ts: sec(T - 11e5) }, attendu: undefined, nom: 'auteur ni nous ni l’acheteur' },
  { id: 5008, qui: 'acheteur_h', maj: T - 12e5, fil: { entity_type: 'offer_request_message', entity: { user_id: 2008, price: { amount: '30' } }, created_at_ts: sec(T - 12e5) }, attendu: false, nom: 'offre de l’acheteur' },
];
const opp = (c) => (c.qui === 'vinted' ? 3006 : Number('2' + String(c.id).slice(1)));
const lignes = () => {
  const L = { main: { vinted_annonce_numeros: {} }, vinted_listing_dates: {},
    harvest_111_listings: { type: 'listings', capturedAt: iso(T - 6e5), nItems: 0, payload: { items: [] } },
    harvest_111_orders_sold: { type: 'orders_sold', capturedAt: iso(T - 6e4), nItems: 0, payload: { my_orders: [] } },
    harvest_111_inbox: { type: 'inbox', capturedAt: iso(T - 6e4), payload: { conversations: CAS.map((c) => ({ id: c.id, description: 'Dernier : ' + c.nom, unread: true, updated_at: iso(c.maj), opposite_user: { id: opp(c), login: c.qui } })) } } };
  for (const c of CAS) if (c.fil) L[`harvest_111_conv_${c.id}`] = { type: 'conversation', capturedAt: iso(T - 6e4), payload: { conversation: { id: c.id, opposite_user: { id: opp(c), login: c.qui }, transaction: { item_title: 'Article ' + c.id, current_user_side: 'seller' }, messages: [{ entity_type: 'message', entity: { user_id: opp(c), body: 'plus ancien' }, created_at_ts: sec(T - 9e6) }, c.fil] } } };
  return L;
};
const ON = { tab: { id: 7, url: 'https://www.vinted.fr/inbox' } };
const monde = () => { const f = faireFond({ src: path.join(EXT, 'background.js'), connecte: MOI, lignes: lignes(), comptes: [{ vinted_user_id: MOI, login: 'shop', domain: 'www.vinted.fr' }] }); f.ctx.compteConnecte = async () => MOI; f.ctx.retourSurVinted = async () => ({ ok: true }); return f; };

(async () => {
  // ── D1 · le vrai fond
  const f = monde(), L = await f.envoyer({ from: 'vrm-badge', action: 'carteListes' }, ON);
  const lst = (L && L.messages && L.messages.liste) || [], par = new Map(lst.map((x) => [x.conv, x]));
  console.log('D1 · le vrai fond (carteListes)');
  for (const c of CAS) { const x = par.get(String(c.id)); dit(!!x && x.nonlu === true && x.dernierDeMoi === c.attendu && (c.attendu !== undefined || !('dernierDeMoi' in x)), `D1 ${c.nom} : dernierDeMoi = ${c.attendu}`, x && { nonlu: x.nonlu, dernierDeMoi: x.dernierDeMoi }); }
  const aLire = CAS.filter((c) => c.attendu !== true).length;
  dit(L && L.messages && L.messages.nonlus === aLire, `D1 non lues : ${aLire} (nos ${CAS.length - aLire} derniers messages hors du compte)`, L && L.messages && L.messages.nonlus);

  // ── D2 · la même règle que l'app
  console.log('D2 · la règle de l’app');
  const { dernierDeMoiProuve } = await import(path.join(R, 'src', 'messagesNonLus.js'));
  const { extraitConversation } = await import(path.join(R, 'src', 'messagesLisibles.js'));
  const fn = f.ctx.dernierDeMoiFil;
  dit(typeof fn === 'function', 'D2 le fond porte `dernierDeMoiFil`');
  if (typeof fn === 'function') {
    const app = (c, r) => dernierDeMoiProuve(extraitConversation({ updated_at: c.maj, description: 'x', _acc: { vinted_user_id: MOI } }, r, null, null));
    const scal = (c) => (c.fil ? { dt: c.fil.entity_type, der: c.fil.entity.user_id == null ? null : String(c.fil.entity.user_id), derTs: typeof c.fil.created_at_ts === 'number' ? String(c.fil.created_at_ts) : c.fil.created_at_ts, db: c.fil.entity.body == null ? null : c.fil.entity.body, dp: c.fil.entity.price ? String(c.fil.entity.price.amount) : null, dti: null, opp: String(opp(c)) } : null);
    const ecarts = CAS.filter((c) => (fn(scal(c), iso(c.maj), MOI) === true) !== app({ maj: iso(c.maj) }, scal(c)));
    dit(!ecarts.length, 'D2 les cas du banc : le fond et l’app disent la même chose', ecarts.map((c) => c.nom));
    let graine = 7; const h = (n) => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine % n; };
    const TYPES = ['message', 'portal_message', 'offer_message', 'offer_request_message', 'status_message', 'action_message', '', null];
    const IDS = ['111', '2002', '9999', null], CORPS = ['Bonjour', '', '<br>', '&nbsp;', '<p>ok</p>', '&#32;', null, '  ', 'Re &amp; re'], PRIX = ['35', '35.0', '0', 'abc', '12,5', null, '-4'];
    let diff = 0, vrais = 0, ex = null;
    for (let i = 0; i < 3000; i++) {
      const maj = T - h(5) * 1000 - h(2) * 400, ts = maj + (h(3) - 1) * 1500, forme = h(3);
      const r = { dt: TYPES[h(TYPES.length)], der: IDS[h(IDS.length)], derTs: forme === 0 ? String(sec(ts)) : forme === 1 ? iso(ts) : String(ts), db: CORPS[h(CORPS.length)], dp: PRIX[h(PRIX.length)], dti: null, opp: h(5) ? '2002' : null };
      const b = fn(r, iso(maj), MOI) === true, a = app({ maj: iso(maj) }, r); if (a) vrais++; if (a !== b) { diff++; ex = ex || { r, maj: iso(maj), app: a, fond: b }; }
    }
    dit(diff === 0 && vrais > 100, `D2 3 000 cas tirés : aucun écart (${vrais} « le nôtre »)`, ex);
  }

  // ── D3 · le vrai panneau, nourri par la réponse du vrai fond
  console.log('D3 · le vrai panneau (Chromium)');
  const { chromium } = require(require.resolve('playwright', { paths: [R] }));
  const man = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8'));
  const js = man.content_scripts.find((c) => (c.js || []).includes('vrm-badge.js') && c.matches.some((m) => /vinted\.fr/.test(m))).js.filter((x) => !/taches|offre-site/.test(x));
  { const m = /^const FICHIERS_PANNEAU = (\[[^\n]*?\]); *\/\/ <fichiers-panneau>/m.exec(fs.readFileSync(path.join(EXT, 'background.js'), 'utf8')); const i = js.indexOf('vrm-panneau-charge.js'); if (m && i >= 0) js.splice(i, 0, ...JSON.parse(m[1])); }
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    const p = await nav.newPage({ viewport: { width: 1512, height: 900 }, colorScheme: process.env.SOMBRE ? 'dark' : 'light' }); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message)));
    await p.route('**/*', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body>x</body>' }));
    await p.goto('https://www.vinted.fr/inbox');
    await p.evaluate(([LISTES, CLAIR]) => {
      window.__stock = { vrmApparence: CLAIR ? 'clair' : 'sombre' }; window.__ec = []; window.__racines = {};
      const dual = (v, cb) => { if (typeof cb === 'function') { setTimeout(() => cb(v), 0); return undefined; } return Promise.resolve(v); };
      const lire = (k) => { const o = {}; for (const c of (Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k || window.__stock))) if (window.__stock[c] !== undefined) o[c] = JSON.parse(JSON.stringify(window.__stock[c])); return o; };
      const E = { ok: true, plateforme: 'vinted', capte: true, version: '9.9.9', code: '9.9.9', vrm: { ok: true, connecte: true, email: 'banc@exemple.test', cloisonne: true }, offre: { etat: 'lu', plan: 'pro' }, site: { id: '111', nom: 'shop_banc', choix: 'oui' }, flux: { okAt: Date.now() - 6e4 }, liens: [] };
      const REP = (m) => (m.action === 'panneauGarde' ? { ok: false } : m.from === 'vrm-badge' && (m.action === 'etat' || !m.action) ? E : m.action === 'carteListes' ? LISTES : null);
      window.chrome = { runtime: { id: 'x', lastError: null, getURL: (q) => 'about:blank#' + q, getManifest: () => ({ version: '9.9.9' }), onMessage: { addListener() {} }, sendMessage: (m, cb) => { const r = REP(m); if (cb) setTimeout(() => cb(r === undefined ? null : JSON.parse(JSON.stringify(r))), 5); return undefined; } },
        storage: { local: { get: (k, cb) => dual(lire(k), cb), set: (o, cb) => { for (const k in o) window.__stock[k] = o[k]; return dual(undefined, cb); }, remove: (k, cb) => dual(undefined, cb) }, onChanged: { addListener: (fn) => window.__ec.push(fn), removeListener() {} } } };
      const as = Element.prototype.attachShadow; Element.prototype.attachShadow = function (o) { const r = as.call(this, o); if (this.id) window.__racines[this.id] = r; return r; };
    }, [L, !process.env.SOMBRE]);
    for (const s of js) await p.addScriptTag({ content: fs.readFileSync(path.join(EXT, s), 'utf8') });
    await att(400);
    await p.evaluate(() => { const h = document.getElementById('vrm-badge').getBoundingClientRect(); return [h.right - 20, h.bottom - 20]; }).then(([x, y]) => p.mouse.click(x, y));
    const racine = () => p.evaluate(() => !!(window.__racines['vrm-badge'] && window.__racines['vrm-badge'].querySelector('[data-onglet-b="messages"]')));
    for (let i = 0; i < 40 && !(await racine()); i++) await att(150);
    await p.evaluate(() => window.__racines['vrm-badge'].querySelector('[data-onglet-b="messages"]').click());
    const lu = () => p.evaluate(() => { const r = window.__racines['vrm-badge']; return { rangs: [...r.querySelectorAll('[data-conv-b]')].map((b) => ({ conv: b.getAttribute('data-conv-b'), surligne: b.classList.contains('nonlu'), point: !!b.querySelector('.pt5') })), nl: (r.querySelector('[data-messages-nonlus]') || { getAttribute: () => null }).getAttribute('data-messages-nonlus') }; });
    let v = await lu(); for (let i = 0; i < 40 && v.rangs.length < CAS.length; i++) { await att(150); v = await lu(); }
    const rg = new Map(v.rangs.map((x) => [x.conv, x]));
    for (const c of CAS) { const x = rg.get(String(c.id)), veut = c.attendu !== true; dit(!!x && x.surligne === veut && x.point === veut, `D3 ${c.nom} : ${veut ? 'surlignée, point des non lus' : 'ni surlignée ni pointée'}`, x); }
    dit(v.nl === String(aLire), `D3 « ${aLire} non lues » dans le panneau`, v.nl);
    if (process.env.SHOTS) { await att(400); await p.screenshot({ path: path.join(process.env.SHOTS, `panneau-messages-dernier-de-moi-1512${process.env.SOMBRE ? '-sombre' : ''}.png`) }); await p.setViewportSize({ width: 390, height: 844 }); await att(600); await p.screenshot({ path: path.join(process.env.SHOTS, `panneau-messages-dernier-de-moi-390${process.env.SOMBRE ? '-sombre' : ''}.png`) }); }
    dit(!errs.length, 'D3 aucune erreur de page', errs);
    await p.close();
  } finally { await nav.close().catch(() => {}); }
  console.log(ko ? `\n❌ panneau dernier de moi : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ panneau dernier de moi : ${ok} vert(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
