#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT v18 « PANNEAU » (27 déc.) — la lenteur du panneau et de la page Vinted, EXÉCUTÉE.
//  Les VRAIS scripts de page de l'extension tournent dans Chromium (une page vinted.fr inventée, `chrome` doublé), le vrai
//  background.js dans le vm commun. On COMPTE le travail (relectures de la page, panneaux recomposés, lectures de la base), jamais
//  une durée : une machine chargée ne change pas le verdict. Aucune donnée réelle.
//   --src <dossier de l'extension>  juge une autre copie (le code d'avant doit rougir) ;  --prouve : mutations.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./bancs/_garde-reseau.cjs');
const fs = require('fs'), path = require('path'), os = require('os');
const R = path.join(__dirname, '..');
const iS = process.argv.indexOf('--src');
const EXT0 = iS > 0 ? path.resolve(process.argv[iS + 1]) : path.join(R, 'vinted-sync-extension');
const PROUVE = process.argv.includes('--prouve');
const { faireFond } = require('./_fond-vm.cjs');
const { chromium } = require(require.resolve('playwright', { paths: [R] }));
let ok = 0, ko = 0, muet = false;
const dit = (b, q, d) => { if (b) ok++; else ko++; if (!muet) console.log(`${b ? '✅' : '❌'} ${q}${!b && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : ''}`); };
const att = (ms) => new Promise((r) => setTimeout(r, ms));

// La page : `chrome` doublé, les minuteries accélérées (60 s ⇒ 400 ms, 1,2 s et 2 s ⇒ 60 ms), les compteurs.
const PREPARER = (rep) => {
  window.__msgs = []; window.__ec = []; window.__stock = {}; window.__ecrits = []; window.__n = { items: 0, points: 0, parse: 0, verif: 0 }; window.__cache = false;
  Object.defineProperty(document, 'hidden', { get: () => window.__cache }); Object.defineProperty(document, 'visibilityState', { get: () => (window.__cache ? 'hidden' : 'visible') });
  const REP = new Function('return (' + rep + ')')();
  const dual = (v, cb) => { if (typeof cb === 'function') { setTimeout(() => cb(v), 0); return undefined; } return Promise.resolve(v); };
  const lire = (k) => { const o = {}; for (const c of (Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k || window.__stock))) if (window.__stock[c] !== undefined) o[c] = JSON.parse(JSON.stringify(window.__stock[c])); return o; };
  window.__changer = (o) => { const ch = {}; for (const k in o) { ch[k] = { oldValue: window.__stock[k], newValue: JSON.parse(JSON.stringify(o[k])) }; window.__stock[k] = o[k]; } window.__ec.forEach((f) => f(ch, 'local')); };
  window.chrome = { runtime: { id: 'x', lastError: null, getURL: (p) => 'about:blank#' + p, getManifest: () => ({ version: '9.9.9' }), onMessage: { addListener() {} }, sendMessage: (m, cb) => { window.__msgs.push(m); const r = REP(m); if (cb) setTimeout(() => cb(r === undefined ? null : r), 0); } },
    storage: { local: { get: (k, cb) => dual(lire(k), cb), set: (o, cb) => { window.__ecrits.push(Object.keys(o)[0]); window.__changer(o); return dual(undefined, cb); }, remove: (k, cb) => dual(undefined, cb) }, onChanged: { addListener: (f) => window.__ec.push(f), removeListener() {} } } };
  const si = window.setInterval; window.setInterval = (f, ms, ...a) => si(f, ms === 60000 ? 400 : ms >= 1000 && ms <= 2000 ? 60 : ms, ...a);
  for (const P of [Document.prototype, Element.prototype]) { const q = P.querySelectorAll; P.querySelectorAll = function (s) { const r = q.call(this, s); if (/\/items\//.test(s)) window.__n.items += r.length; if (/captcha-delivery/.test(s)) window.__n.verif++; return r; }; }
  const ep = Document.prototype.elementsFromPoint; Document.prototype.elementsFromPoint = function (...a) { window.__n.points++; return ep.apply(this, a); };
  window.__racines = {}; const as = Element.prototype.attachShadow; Element.prototype.attachShadow = function (o) { const r = as.call(this, o); if (this.id) window.__racines[this.id] = r; return r; };
  const dp = DOMParser.prototype.parseFromString; DOMParser.prototype.parseFromString = function (...a) { window.__n.parse++; return dp.apply(this, a); };
};
async function ouvrir(nav, EXT, { url, html, scripts, rep, stock = {} }) {
  const p = await nav.newPage({ viewport: { width: 1400, height: 900 } }); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message)));
  await p.route('**/*', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><body>${html}</body>` }));
  await p.goto(url); await p.evaluate(`(${PREPARER})(${JSON.stringify(String(rep))})`); await p.evaluate((s) => { Object.assign(window.__stock, s); }, stock);
  for (const s of scripts) await p.addScriptTag({ content: fs.readFileSync(path.join(EXT, s), 'utf8') });
  p.errs = errs; return p;
}
const N = 200;
const GRILLE = `<div id="g">${Array.from({ length: N }, (_, i) => `<div class="cel" data-c="${10000 + i}"><div><a href="/items/${10000 + i}-x"><img width="40" height="90" alt=""></a></div><p><a href="/items/${10000 + i}-x">x</a></p></div>`).join('')}</div>`;

async function juger(nav, EXT, seules = process.env.SEULES ? process.env.SEULES.split(',') : null) {
  const veut = (k) => !seules || seules.includes(k);
  if (veut('A')) {   // 5 · vinted-infos.js : la ligne sous SES annonces, en un passage
    const p = await ouvrir(nav, EXT, { url: 'https://www.vinted.fr/member/77-moi', html: GRILLE, scripts: ['vrm-ui.js', 'vrm-mots.js', 'vrm-regles-achat.js', 'vinted-infos.js'],
      rep: (m) => (m.action === 'infos' ? { ok: true, portee: 'compte', infos: Object.fromEntries((m.items || []).map((id) => [id, { numero: String(Number(id) - 9999) }])) } : null) });
    await p.waitForFunction((n) => document.querySelectorAll('[data-vrm-infos-pour]').length >= n, N, { timeout: 60000 }).catch(() => {});
    const place = await p.evaluate(() => [...document.querySelectorAll('.cel')].filter((c) => { const l = c.querySelectorAll('[data-vrm-infos-pour]'); return l.length === 1 && l[0].getAttribute('data-vrm-infos-pour') === c.dataset.c && l[0].parentElement === c; }).length);
    dit(place === N, `A1 chaque annonce a SA ligne, dans SA cellule (${place}/${N})`);
    const tour = async (cache) => { await p.evaluate((c) => { window.__cache = c; window.__n.items = 0; }, cache); await att(700); return p.evaluate(() => window.__n.items); };
    const v = await tour(false), tours = 700 / 60; dit(v <= N * 2 * 2 * (tours + 3), `A2 un tour relit les liens de la page un nombre FIXE de fois, jamais une fois par annonce (${Math.round(v / tours / (N * 2))} lecture(s) de la grille par tour)`, v);
    dit((await tour(true)) <= N * 4, 'A3 onglet masqué : la page n’est plus fouillée');
    await p.close();
  }
  if (veut('B')) {   // 5 · vrm-dressing.js, la même boucle
    const p = await ouvrir(nav, EXT, { url: 'https://www.vinted.fr/member/77-moi', html: GRILLE, scripts: ['vrm-ui.js', 'vrm-dressing.js'], rep: (m) => (m.action === 'dressingPlus' ? { ok: true, actif: true, nums: {}, stats: {}, tri: 'recentes' } : null) });
    await p.waitForFunction((n) => document.querySelectorAll('[data-vrm-dp]').length >= n, N, { timeout: 60000 }).catch(() => {});
    const r = await p.evaluate(() => ({ bons: [...document.querySelectorAll('.cel')].filter((c) => c.lastElementChild.getAttribute('data-vrm-dp') === c.dataset.c).length, items: window.__n.items }));
    dit(r.bons === N, `B1 le dressing amélioré : une case par annonce, dans sa cellule (${r.bons}/${N})`); dit(r.items <= N * 2 * 20, 'B2 … sans relire la grille pour chaque annonce', r.items);
    await p.close();
  }
  if (veut('C')) {   // 6 · vinted-capture.js : ne redemander que l'inconnu, onglet regardé
    const p = await ouvrir(nav, EXT, { url: 'https://www.vinted.fr/catalog', html: '<a href="/items/11111-a">a</a> <a href="/items/22222-b">b</a>', scripts: ['vrm-ui.js', 'vrm-mots.js', 'vinted-capture.js'], rep: (m) => (m.action === 'numeros' ? { ok: true, items: (m.items || []).includes('11111') ? { 11111: '7' } : {}, convs: {}, txs: {} } : { ok: false }) });
    await att(500); await p.evaluate(() => { window.__msgs = []; }); await att(1500);
    const l = await p.evaluate(() => window.__msgs.filter((m) => m.action === 'numeros').flatMap((m) => m.items));
    dit(l.includes('22222'), 'C1 un N° pas encore connu est bien redemandé'); dit(!l.includes('11111'), 'C2 un N° déjà affiché n’est pas redemandé chaque minute', l);
    await p.evaluate(() => { window.__cache = true; window.__msgs = []; }); await att(1200);
    dit((await p.evaluate(() => window.__msgs.filter((m) => m.action === 'numeros').length)) === 0, 'C3 onglet masqué : aucune demande');
    await p.close();
  }
  if (veut('D')) {   // 6 · background.js : une lecture partagée, gardée au réveil du fond
    const lignes = { main: { data: { vinted_annonce_numeros: { 50001: { numero: '12', accountId: '111' } }, vinted_sale_overrides: {} } }, 'harvest_111_txn_900': { data: { item_id: '50001' } }, harvest_111_orders_sold: { data: { payload: { my_orders: [{ transaction_id: 900, conversation_id: 800 }] } } } };
    const sess = {}; const session = { get: async (k) => (sess[k] === undefined ? {} : { [k]: sess[k] }), set: async (o) => { Object.assign(sess, JSON.parse(JSON.stringify(o))); }, remove: async (k) => { delete sess[k]; } };
    const compter = async (nb, prep) => { const f = faireFond({ src: path.join(EXT, 'background.js'), lignes: JSON.parse(JSON.stringify(lignes)) }); f.ctx.chrome.storage.session = session; let n = 0; const o = f.ctx.sbGetTout; f.ctx.sbGetTout = async (q, ...a) => { if (/orders_sold|_txn_/.test(q)) { n++; if (/_txn_/.test(q)) return [{ id: 'harvest_111_txn_900', item: '50001' }]; return [{ id: 'harvest_111_orders_sold', o: [{ transaction_id: 900, conversation_id: 800 }] }]; } return o(q, ...a); }; f.ctx.lireMain = async () => JSON.parse(JSON.stringify(lignes.main.data)); f.ctx.lireResa = async () => ({ items: {} }); if (prep) await prep(f); const r = await Promise.all(Array.from({ length: nb }, () => f.ctx.numerosPourAffichage())); return { n, r, f, lu: () => n }; };
    const a = await compter(4);
    dit(a.r.every((x) => x && x.parTx['900'] === '12' && x.parConv['800'] === '12' && x.cConv['800'] === '111'), 'D1 le N° de la vente et de sa conversation, par identité', a.r[0]);
    dit(a.n === 2, 'D2 quatre onglets rouverts ensemble : UNE lecture des ventes, pas quatre', a.n);
    const b = await compter(1); dit(b.n === 0 && b.r[0].parConv['800'] === '12', 'D3 le fond réveillé : l’index gardé, aucune relecture des ventes', b.n);
    const c = await compter(1, async (f) => { if (typeof f.ctx.oublierIndexVentes === 'function') f.ctx.oublierIndexVentes(); }); dit(c.n === 2, 'D4 une vente rangée ici ⇒ l’index est relu', c.n);
  }
  if (veut('E')) {   // 7, 20, 22 · vrm-badge.js
    const man = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')); const js = man.content_scripts.find((c) => (c.js || []).includes('vrm-badge.js') && c.matches.some((m) => /vinted\.fr/.test(m))).js.filter((x) => !/taches|offre-site/.test(x));
    const p = await ouvrir(nav, EXT, { url: 'https://www.vinted.fr/', html: '<div style="height:5000px">x</div>', scripts: js, rep: (m) => {
      const T0 = Date.now(); if (m.from === 'vrm-badge' && (m.action === 'etat' || !m.action)) return { ok: true, plateforme: 'vinted', capte: true, version: '9.9.9', code: '9.9.9', vrm: { ok: true, connecte: true, email: 'banc@exemple.test', cloisonne: true }, site: { id: '111', nom: 'shop_banc', choix: 'oui', jauge: { h: 1, maxH: 50, j: 1, maxJ: 200, complet: true } }, flux: { okAt: T0 }, liens: [] };
      if (m.action === 'carteListes') return { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_banc' }, annonces: null, ventes: { lu: 1000, total: 1, liste: [{ tx: '900', titre: 'Article banc', prix: 10, date: T0, etat: 'a_expedier', vendue: true }] }, messages: null, offres: [], autres: null };
      return null; } });
    await att(1500);
    const etat = () => p.evaluate(() => { const n = { ...window.__n, etats: window.__msgs.filter((m) => m.from === 'vrm-badge' && (m.action === 'etat' || !m.action)).length }; window.__n.parse = window.__n.points = 0; window.__msgs = []; return n; });
    const flux = async (n) => { for (let k = 0; k < n; k++) { await p.evaluate((x) => window.__changer({ vrmFlux: { vinted: { okAt: Date.now() + x } } }), k); await att(60); } await att(2200); };
    const ouvre = () => p.evaluate(() => { const h = document.getElementById('vrm-badge').getBoundingClientRect(); return [h.right - 20, h.bottom - 20]; }).then(([x, y]) => p.mouse.click(x, y));
    await etat(); await flux(12); const f = await etat();
    dit(f.parse === 0, 'E1 panneau FERMÉ : douze lots captés ⇒ le grand panneau n’est pas recomposé', f.parse); dit(f.etats >= 1 && f.etats <= 3, 'E2 … et l’état n’est demandé qu’une fois par vague', f.etats);
    await p.evaluate(() => { window.__cache = true; }); await flux(6); const h = await etat(); dit(h.etats === 0 && h.parse === 0, 'E3 onglet MASQUÉ : ni demande, ni dessin', h);
    await p.evaluate(() => { window.__cache = false; document.dispatchEvent(new Event('visibilitychange')); }); await att(500); dit((await etat()).etats === 1, 'E4 … le retour sur l’onglet relit tout de suite');
    await p.evaluate(() => { window.scrollTo(0, 0); }); await att(700); await etat();
    for (let k = 1; k <= 12; k++) { await p.evaluate((y) => window.scrollTo(0, y), k * 30); await att(25); } await att(500);
    const s = await etat(); dit(s.points > 0 && s.points <= 40, 'E5 au défilement : la page est mesurée UNE fois, à l’arrêt', s.points);
    await flux(1); await etat(); const g = await p.evaluate(async () => { const c = window.__racines['vrm-badge'].querySelector('.carte'); c.classList.add('on'); await new Promise((r) => setTimeout(r, 0)); const n = window.__n.parse; c.classList.remove('on'); return n; }); dit(g >= 1, 'E6 ouvert par n’importe quel chemin : recomposé AVANT d’être peint', g);
    await ouvre(); await att(1500); const o = await etat(); dit(o.parse >= 1, 'E6 ouvrir le panneau le recompose', o.parse);
    await flux(12); const v = await etat(); dit(v.parse >= 1 && v.parse <= 6, 'E7 panneau OUVERT : douze lots ⇒ quelques dessins, pas douze', v.parse);
    const q = await ouvrir(nav, EXT, { url: 'https://www.vinted.fr/', html: 'x', scripts: js, rep: (m) => (m.from === 'vrm-badge' && (m.action === 'etat' || !m.action) ? { ok: true, plateforme: 'vinted', capte: true, version: '9.9.9', code: '9.9.9', vrm: { ok: true, connecte: true, email: 'banc@exemple.test' }, site: { id: '111', nom: 'shop_banc', choix: 'oui' }, flux: {}, liens: [] } : null) });
    await att(1200); await q.evaluate(() => { const h = document.getElementById('vrm-badge').getBoundingClientRect(); return [h.right - 20, h.bottom - 20]; }).then(([x, y]) => q.mouse.click(x, y)); await att(2500);
    const b9 = await q.evaluate(() => window.__msgs.filter((m) => m.action === 'carteListes').length); dit(b9 >= 1 && b9 <= 3, 'E9 les listes ne répondent pas ⇒ une nouvelle demande dans 8 s, jamais en boucle', b9); await q.close();
    dit(!p.errs.length, 'E8 aucune erreur de page', p.errs); await p.close();
  }
  if (veut('F')) {   // 21 · vrm-taches.js
    const p = await ouvrir(nav, EXT, { url: 'https://www.vinted.fr/', html: '<button style="position:fixed;right:20px;bottom:20px;width:200px;height:50px">Vinted</button>', scripts: ['vrm-ui.js', 'vrm-taches.js'], rep: (m) => (m.from === 'vrm-taches' ? { ok: true, taches: { n: 1, finies: 1, echecs: 1, annulables: 0, par: { cours: 0, attente: 0, echec: 1, fait: 0, annule: 0 }, taches: [{ id: 'a', sorte: 'republier', geste: '', type: 'republier', ronds: ['echec'], src: 'file', statut: 'echec', titre: 'Article banc', raison: 'x', at: Date.now(), etape: { c: 'x' }, etapes: [] }] } } : null) });
    await att(500); const montre = await p.evaluate(() => { const h = document.getElementById('vrm-taches'); const r = { vu: !!h && h.style.display === 'block', bas: h && parseInt(h.style.bottom, 10) }; window.__n.points = 0; return r; });
    dit(montre.vu && montre.bas >= 70, 'F1 le bloc se pose au-dessus du bouton de Vinted', montre); await att(900);
    const n1 = await p.evaluate(() => window.__n.points); dit(n1 === 0, 'F2 rien ne bouge ⇒ rien n’est remesuré', n1);
    await p.setViewportSize({ width: 1300, height: 800 }); await att(300); dit((await p.evaluate(() => window.__n.points)) > 0, 'F3 la fenêtre change ⇒ la place est remesurée');
    await p.close();
  }
  if (veut('G')) {   // 23 · vrm-action.js
    const p = await ouvrir(nav, EXT, { url: 'https://www.vinted.fr/', html: '<div id="a">x</div>', scripts: ['vrm-ui.js', 'vrm-mots.js', 'vrm-action.js'], rep: (m) => (m.from === 'vrm-action' && m.action === 'etat' ? { ok: true, action: { v: 1, uid: '111', sorte: 'favoris', actif: true, enCours: true, maj: Date.now(), fait: 1, total: 5, debut: Date.now() } } : null) });
    await att(800); const g = await p.evaluate(async () => { window.__n.verif = 0; const a = document.getElementById('a'); for (let k = 0; k < 40; k++) { a.style.left = k + 'px'; await new Promise((r) => setTimeout(r, 10)); } await new Promise((r) => setTimeout(r, 300)); return window.__n.verif; });
    dit(g >= 1 && g <= 8, 'G1 pendant une série : la vérification est cherchée 5 fois par seconde au plus', g);
    const vu = await p.evaluate(async () => { const f = document.createElement('div'); f.id = 'datadome-captcha'; f.style.cssText = 'position:fixed;left:10px;top:10px;width:400px;height:300px'; document.body.append(f); window.__n.verif = 0; await new Promise((r) => setTimeout(r, 400)); return { o: document.documentElement.style.overflow }; });
    dit(vu.o !== 'hidden', 'G2 une vraie vérification rend toujours la page, en moins d’une demi-seconde', vu); await p.close();
  }
}

const MUTATIONS = {
  'infos-au-carre': ['A', 'vinted-infos.js', 'ancetres.get(p) === MELE) break;', "[...p.querySelectorAll('a[href*=\"/items/\"]')].some((x) => idDe(x) && idDe(x) !== idDe(a))) break;"],
  'infos-cellule-fausse': ['A', 'vinted-infos.js', 'v === undefined ? id : MELE', 'id'],
  'capture-tout-redemande': ['C', 'vinted-capture.js', 'if (tout || !connus[f][id]) demandes', 'demandes'],
  'fond-sans-partage': ['D', 'background.js', '  _numsEnVol = vol;', ''],
  'fond-index-jamais-oublie': ['D', 'background.js', 'function oublierIndexVentes() {', 'function oublierIndexVentes() { return;'],
  'badge-ferme-recompose': ['E', 'vrm-badge.js', 'if (carteFaite && signe === carteFaite && !carteVisible())', 'if (false)'],
  'badge-jamais-rouvert': ['E', 'vrm-badge.js', 'if (carteARefaire && carteVisible() && vivant())', 'if (false)'],
  'badge-masque': ['E', 'vrm-badge.js', '    if (document.hidden) return;\n    const a = Date.now() + ms;', '    const a = Date.now() + ms;', 'if (!document.hidden) rafraichir(); }, ms);', 'rafraichir(); }, ms);'],
  'badge-defilement': ['E', 'vrm-badge.js', 'clearTimeout(finDefile); finDefile = setTimeout(replacerLogo, 160);', 'replacerLogo();'],
  'badge-boucle': ['E', 'vrm-badge.js', 'if (!force && listesRateAt && Date.now() - listesRateAt < 8000) return;', ''],
  'taches-mesure-sans-fin': ['F', 'vrm-taches.js', 'if (change || s !== placeVue || Date.now() - placeAt > 20000)', 'if (true)'],
  'action-sans-pause': ['G', 'vrm-action.js', 'rendre(); } }, 200);', 'rendre(); } }, 0);'],
};
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  await juger(nav, EXT0);
  if (PROUVE && !ko) {
    const T = fs.mkdtempSync(path.join(os.tmpdir(), 'v18-panneau-')); fs.cpSync(EXT0, T, { recursive: true });
    for (const [nom, [zone, f, ...subs]] of Object.entries(MUTATIONS)) {
      const av = fs.readFileSync(path.join(EXT0, f), 'utf8'); let s = av, pris = true; for (let i = 0; i < subs.length; i += 2) { if (!s.includes(subs[i])) pris = false; s = s.replace(subs[i], () => subs[i + 1]); }
      fs.writeFileSync(path.join(T, f), s); const o0 = ok, k0 = ko; muet = true; try { await juger(nav, T, [zone]); } catch (_) { ko++; } muet = false; const rouge = ko > k0; ok = o0; ko = k0; fs.writeFileSync(path.join(T, f), av);
      dit(pris && rouge, `mutation ${nom} : ${pris ? (rouge ? 'rouge' : 'VERTE') : 'texte introuvable'}`);
    }
    fs.rmSync(T, { recursive: true, force: true });
  }
  await nav.close(); console.log(`\n${ko ? '❌' : '✅'} audit-v18-panneau : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
