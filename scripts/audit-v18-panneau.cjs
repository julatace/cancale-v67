#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT v18 « PANNEAU » (27 déc.) — la lenteur du panneau et de la page Vinted, et ce que le panneau dit, EXÉCUTÉS.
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
  window.chrome = { runtime: { id: 'x', lastError: null, getURL: (p) => 'about:blank#' + p, getManifest: () => ({ version: '9.9.9' }), onMessage: { addListener() {} }, sendMessage: (m, cb) => { window.__msgs.push(m); const r = REP(m); if (cb && !(r && r.__muet)) setTimeout(() => cb(r === undefined ? null : r && r.__v ? r.__v : r), (r && r.__delai) || 0); } },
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
// (28 déc., `panneaudemande`) Les fichiers du panneau ouvert (FICHIERS_PANNEAU, background.js) ne sont plus au manifeste : le fond les
//  injecte à la place du chargeur au premier besoin (banc scripts/bancs/panneau-a-la-demande.cjs). Ces sections jugent le panneau COMPLET,
//  celui que la page a une fois ses fichiers reçus (et celui d'Orion, qui les déclare) : la liste est remise à la place du chargeur.
const recuPanneau = (js, EXT) => { const m = /^const FICHIERS_PANNEAU = (\[[^\n]*?\]); *\/\/ <fichiers-panneau>/m.exec(fs.readFileSync(path.join(EXT, 'background.js'), 'utf8')); const i = js.indexOf('vrm-panneau-charge.js'); if (m && i >= 0) js.splice(i, 0, ...JSON.parse(m[1])); return js; };
const N = 200;
const GRILLE = `<div id="g">${Array.from({ length: N }, (_, i) => `<div class="cel" data-c="${10000 + i}"><div><a href="/items/${10000 + i}-x"><img width="40" height="90" alt=""></a></div><p><a href="/items/${10000 + i}-x">x</a></p></div>`).join('')}</div>`;

async function juger(nav, EXT, seules = null) {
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
    const man = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')); const js = man.content_scripts.find((c) => (c.js || []).includes('vrm-badge.js') && c.matches.some((m) => /vinted\.fr/.test(m))).js.filter((x) => !/taches|offre-site/.test(x)); recuPanneau(js, EXT);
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
    await att(500); const montre = await p.evaluate(() => { const h = document.getElementById('vrm-taches'); const b = h && h.getBoundingClientRect(), q = document.querySelector('body > button').getBoundingClientRect(); const r = { vu: !!h && h.style.display === 'block', touche: !!b && b.left < q.right && b.right > q.left && b.top < q.bottom && b.bottom > q.top }; window.__n.points = 0; return r; });
    dit(montre.vu && !montre.touche, 'F1 le bloc se pose à côté du bouton de Vinted, jamais dessus', montre); await att(900);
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
  if (veut('H')) {   // 0, 10, 11, 12, 13, 14, 24, 25, 9 · background.js : la vraie raison, le bon compte, la bonne langue
    const vm = require('vm'), ev = (f, x) => { try { return vm.runInContext(x, f.ctx); } catch (_) { return undefined; } };
    const src = path.join(EXT, 'background.js'), sender = (u) => ({ id: 'x', tab: { id: 7, url: u }, url: u }), H = 3600000;
    const tente = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom + ' — exception', String(e && e.message)); } };
    await tente('H1', async () => {
      const f = faireFond({ src, store: { vrmMoissons: { 111: [1, 2, 3, 4].map((k) => Date.now() - k * 600000) } } }); f.ctx.gardeRelectureDressing = async () => null; f.ctx.captureDomain = async () => {}; f.ctx.compteConnecte = async () => '111';
      const r = await f.ctx.relireVintedUn({ tout: true }, sender('https://www.vinted.fr/'));
      dit(r.code !== 'plafond-heure' && r.code !== 'frais', 'H1 au-delà de 4 lectures par heure : SON clic n’est plus refusé (v18-socle, « attention aux plafonds inutiles »)', r);
      dit(!JSON.stringify(f.store).includes('111:tout'), 'H1 … un essai raté ne ferme pas le bouton 3 min');
    });
    await tente('H2', async () => {
      const maj = async (dep) => { const f = faireFond({ src }); f.ctx.chrome.runtime.getManifest = () => ({ version: '5.817.0' }); const f0 = f.ctx.fetch; f.ctx.fetch = async (u, o) => { const rend = (b) => ({ ok: true, status: 200, json: async () => b }); u = String(u); if (/extension-version\.json/.test(u)) return rend({ version: '5.818.0' }); if (/quoi=pilotage/.test(u)) return rend({ charge: JSON.stringify({ format: 1, deploiement: dep }) }); if (/versions\/index/.test(u)) return rend({ versions: [{ version: '5.816.0' }, { version: '5.817.0' }] }); return f0(u, o); }; await f.ctx.versionServieConnue({ attendre: true }); return f.ctx.etatMiseAJour({ attendre: true }); };
      const a = await maj({ tous: '5.818.0', retour: '5.816.0' }), b = await maj({ tous: '5.818.0', retour: '5.817.0' }), c = await maj({ tous: '5.817.0' }), d = await maj({ tous: '5.818.0' });
      dit(a.nouvelle === true && a.servie === '5.816.0' && /versions\/VRM-extension-5\.816\.0\.zip$/.test(a.lien), 'H2 un retour demandé : la version d’avant et SON paquet', a); dit(b.nouvelle === false, 'H2 le retour installé : plus rien à proposer (aucune boucle)', b);
      dit(c.nouvelle === false, 'H2 une version pas encore proposée à tous n’est pas proposée'); dit(d.nouvelle === true && d.servie === '5.818.0' && /VRM-extension\.zip$/.test(d.lien), 'H2 proposée à tous : comme avant');
    });
    await tente('H3', async () => {
      const f = faireFond({ src, store: { vrm_repub_choix: { choix: 'brouillon' }, vrmReglagesExtMeta: { vrm_repub_choix: { at: Date.now(), h: 'x' } }, vrmReglagesExtProprio: 'owner-a' } });   // la session du banc : « owner-banc », un autre compte
      await f.ctx.synchroReglagesExt('test'); const l = f.lignes.vrm_reglages_ext; dit(!l && f.store.vrm_repub_choix === undefined, 'H3 un autre compte VRM : le « brouillon » du premier ne part pas chez le second', l);
      const g = faireFond({ src, store: { vrm_repub_choix: { choix: 'brouillon' }, vrmReglagesExtMeta: { vrm_repub_choix: { at: Date.now(), h: 'x' } }, vrmReglagesExtProprio: 'owner-banc' } }); await g.ctx.synchroReglagesExt('test'); dit(!!g.lignes.vrm_reglages_ext && !!g.store.vrm_repub_choix, 'H3 … le même compte : ses réglages sont bien rangés');
    });
    await tente('H4', async () => {
      const f = faireFond({ src }); const L = ev(f, 'LANGUE_DOMAINE') || (() => ''); dit(L('www.vinted.ie') === 'en' && L('www.vinted.pt') === 'en' && L('www.vinted.fr') === 'fr' && L('www.vinted.be') === 'fr' && L('') === 'fr' && L('www.vinted.at') === 'de', 'H4 un pays sans langue gérée : l’anglais, jamais du français');
      f.ctx.compteConnecte = async () => '111'; let ecrit = null; f.ctx.modifierLigneCas = async (id, fn) => { ecrit = fn({}); return true; };
      await f.ctx.reglagesFavorisCarte({ offre: null }, sender('https://www.vinted.it/')); dit(!!ecrit && !/\b(bonjour|merci|votre|vous)\b/i.test(ecrit.message + ' ' + (ecrit.variantes || []).join(' ')), 'H4 « Sans offre » sur vinted.it : aucun texte français rangé', ecrit && ecrit.message);
      const T = ev(f, 'texteAccepte'), A = ev(f, 'accepteMsgReglage'); dit(!!T && /Angebot/.test(T(A(null), 'www.vinted.de')) && T(A({ texte: 'Mon mot' }), 'www.vinted.de') === 'Mon mot' && /accepter votre offre/.test(T(A(null), 'www.vinted.fr')), 'H4 offre acceptée : le message par défaut dans la langue du site, SON texte intact');
      dit(/demain|(?:lun|mar|mer|jeu|ven|sam|dim)\./.test(f.ctx.phrasePrudence({ jusqua: Date.now() + 24 * H })), 'H5 une prudence de 24 h dit SON jour (« lun. 14:30 »), jamais une heure seule');
    });
    await tente('H6', async () => {
      const id = 'b'.repeat(32), fond = (relaie, revient) => { const f = faireFond({ src, store: { vrmCopiesVues: { [id]: { origine: 'boutique', version: '9.0.0', at: Date.now() - 5 * 60000 } } } }); f.ctx.chrome.runtime.id = 'c'.repeat(32); f.ctx.chrome.tabs.sendMessage = async () => { if (revient) f.store.vrmCopiesVues[id].at = Date.now(); return relaie ? { annonce: true } : null; }; return f; };
      dit((await fond(true, false).ctx.copieEnRetrait()) === null, 'H6 l’autre extension supprimée : celle qui reste travaille tout de suite'); dit(!!(await fond(true, true).ctx.copieEnRetrait()), 'H6 … toujours là : le retrait tient'); dit(!!(await fond(false, false).ctx.copieEnRetrait()), 'H6 … personne pour demander : pas su, le retrait tient');
    });
    await tente('H7', async () => {
      const f = faireFond({ src }); const inj = []; f.ctx.chrome.scripting.executeScript = async (x) => { inj.push(x.func && x.func.name); return [{}]; }; for (const g of f.j.surInstalle || []) { try { g({ reason: 'update' }); } catch (_) {} } await att(200); dit(inj.includes('afficherRappelVinted'), 'H7 après une mise à jour, l’onglet Vinted dit de recharger', inj);
    });
  }
  if (veut('I')) {   // 1, 3, 4, 15, 16, 19, 0 · ce que le panneau dit
    const man = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')); const js = man.content_scripts.find((c) => (c.js || []).includes('vrm-badge.js') && c.matches.some((m) => /vinted\.fr/.test(m))).js.filter((x) => !/taches|offre-site/.test(x)); recuPanneau(js, EXT);
    const rep = (m) => { const T0 = Date.now(), S = window.__cas || {}; if (m.from === 'vrm-badge' && (m.action === 'etat' || !m.action)) return { ok: true, plateforme: 'vinted', capte: true, version: '9.9.9', code: '9.9.9', vrm: { ok: true, connecte: true, email: 'banc@exemple.test', cloisonne: true }, offre: { etat: 'lu', plan: 'pro' }, site: { id: '111', nom: 'shop_banc', choix: S.choix === undefined ? 'oui' : S.choix, jetons: S.jetons, jauge: { h: 1, maxH: 50, j: 1, maxJ: 200, complet: true } }, flux: S.flux || { okAt: T0 }, liens: [] };
      if (m.action === 'carteListes') return { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_banc' }, annonces: { lu: T0 - 3e6, liste: [], toutes: [] }, ventes: { lu: T0 - 3e6, total: 0, liste: [] }, messages: { lu: T0 - 3e6, liste: [] }, offres: [], autres: null };
      if (m.action === 'relireVinted') return m.tout ? { ok: true, fait: false, code: 'plafond-heure', reprise: T0 + 1800000 } : { ok: true, fait: true, code: 'lu' };
      return null; };
    const cas = async (c, langue) => { const p = await nav.newPage({ viewport: { width: 1400, height: 900 }, locale: langue || 'fr-FR' }); await p.close(); const q = await ouvrir(nav, EXT, { url: 'https://www.vinted.fr/', html: 'x', scripts: [], rep }); await q.evaluate(([x, l]) => { window.__cas = x; if (l) window.chrome.i18n = { getUILanguage: () => l }; }, [c, langue]); for (const s of js) await q.addScriptTag({ content: fs.readFileSync(path.join(EXT, s), 'utf8') }); await att(1500); q.txt = (sel) => q.evaluate((k) => { const e = window.__racines['vrm-badge'].querySelector(k); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; }, sel); q.clic = (sel) => q.evaluate((k) => { const e = window.__racines['vrm-badge'].querySelector(k); if (e) e.click(); return !!e; }, sel); return q; };
    const T0 = Date.now(), ouvre = (q) => q.evaluate(() => { const h = document.getElementById('vrm-badge').getBoundingClientRect(); return [h.right - 20, h.bottom - 20]; }).then(([x, y]) => q.mouse.click(x, y)).then(() => att(900));
    let q = await cas({ jetons: null }, 'en'); const jt = (await q.txt('[data-jetons-question]')) || ''; dit(/Share your Vinted session/.test(jt) && /Allow/.test((await q.txt('[data-jetons="oui"]')) || ''), 'I1 la question des jetons, dans la langue du navigateur', jt); await q.close();
    q = await cas({ flux: { koAt: T0, koStatut: '403' } }); await ouvre(q); const b = (await q.txt('[data-etat-panneau="envoi"]')) || ''; dit(/abonnement/.test(b) && !/ne paie pas/.test(b), 'I2 envoi refusé : une consigne que chaque client peut suivre', b);
    dit(!!(await q.txt('[data-refus-offre]')) && !!(await q.txt('[data-refus-changer]')), 'I2 … avec ses deux gestes'); await q.close();
    q = await cas({}); await ouvre(q); await q.clic('[data-vx-maj]'); await att(700); const m = (await q.txt('[data-vx-maj]')) || ''; dit(/\d\d:\d\d/.test(m) && /Messages relus/.test(m), 'I3 « Mis à jour » au plafond : ce qui est lu, et l’heure de la suite', m);
    dit(!q.errs.length, 'I aucune erreur de page', q.errs); await q.close();
  }
  if (veut('J') || veut('L') || veut('M')) {   // 27 déc. (photo de Julien) : la base saturée ⇒ le panneau s'ouvre quand même, et le dit en 3 s
    const man = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8')); const js = man.content_scripts.find((c) => (c.js || []).includes('vrm-badge.js') && c.matches.some((m) => /vinted\.fr/.test(m))).js.filter((x) => !/taches|offre-site/.test(x)); recuPanneau(js, EXT);
    const rep = (m) => { const T0 = Date.now(), S = window.__cas || {}; const E = { ok: true, plateforme: 'vinted', capte: true, version: '9.9.9', code: '9.9.9', vrm: { ok: true, connecte: true, email: 'banc@exemple.test', cloisonne: true }, offre: { etat: 'lu', plan: 'pro' }, site: { id: '111', nom: 'shop_banc', choix: 'oui' }, flux: { okAt: T0 - 9e5 }, liens: [] };
      const L = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_banc' }, annonces: ((l) => ({ lu: T0 - 3e6, total: l.length, liste: l, toutes: l, nTous: l.length, statuts: { en_vente: l.length } }))(['Baskets blanches 42', 'Veste en jean M', 'Sac bandoulière', 'Pull en laine S', 'Robe noire 38'].map((titre, i) => ({ id: String(7000 + i), titre, prix: 20 + i * 9, num: String(12 + i), statut: 'en_vente', jours: 3 + i * 6, vues: 40 + i, favoris: i }))), ventes: { lu: T0 - 3e6, total: 4, liste: ['Bottines 39', 'Manteau gris', 'Jean brut 40', 'Écharpe'].map((titre, i) => ({ tx: String(900 + i), titre, prix: 25 + i * 11, date: T0 - i * 864e5, etat: i ? 'en_route' : 'a_expedier', vendue: true })) }, messages: { lu: T0 - 3e6, liste: ['marie_35', 'lea_b', 'tom_44'].map((qui, i) => ({ conv: String(5001 + i), qui, texte: 'Bonjour, toujours disponible ?', at: T0 - i * 36e5, nonlu: !i, photo: '' })) }, offres: [], autres: null };
      if (m.action === 'panneauGarde') return S.gardeSansCompte ? { ok: true, minimal: true, etat: Object.assign({}, E, { site: { id: null, nom: '' }, offre: { etat: 'pas-su', plan: null } }), etatAt: 0, listes: null, listesAt: 0 } : S.garde ? { ok: true, etat: E, etatAt: T0 - 6e4, listes: L, listesAt: T0 - 6e4 } : { ok: false };
      if (m.from === 'vrm-badge' && (m.action === 'etat' || !m.action) && S.deGarde) return { __v: Object.assign({}, E, { deGarde: true, gardeAt: S.gardeAt === 0 ? 0 : T0 - 5 * 60000 }) };   // le fond a répondu, au-delà de 8 s, avec la copie gardée
      if (m.from === 'vrm-badge' && (m.action === 'etat' || !m.action)) return S.muet ? { __muet: true } : { __delai: S.delai || 0, __v: Object.assign({}, E, S.sansOffre || S.vrmPasSu ? { offre: { etat: 'pas-su', plan: null }, vrm: null } : {}, { site: Object.assign({}, E.site, { nom: 'shop_frais' }) }) };
      if (m.action === 'carteListes') return S.muet || S.listesMuet ? { __muet: true } : { __delai: S.delai || 0, __v: Object.assign({}, L, { compte: { id: '111', nom: 'shop_frais' } }) };
      return S.muet ? { __muet: true } : null; };
    const lancer = async (cas) => { const q = await ouvrir(nav, EXT, { url: 'https://www.vinted.fr/inbox/1', html: 'x', scripts: [], rep }); await q.evaluate((c) => { window.__cas = c; }, cas); for (const s of js) await q.addScriptTag({ content: fs.readFileSync(path.join(EXT, s), 'utf8') }); await att(300);
      await q.evaluate(() => { const c = window.__racines['vrm-badge'].querySelector('.carte'), b = document.getElementById('vrm-badge'); let t0 = 0; window.addEventListener('pointerdown', () => { t0 = performance.now(); }, true); new MutationObserver(() => { if (t0 && !window.__ouvertMs && c.classList.contains('on') && c.hasAttribute('data-grand')) window.__ouvertMs = Math.max(1, performance.now() - t0); }).observe(c, { attributes: true }); });
      await q.evaluate(() => { const h = document.getElementById('vrm-badge').getBoundingClientRect(); return [h.right - 20, h.bottom - 20]; }).then(([x, y]) => q.mouse.click(x, y)); await att(500);
      q.lu = () => q.evaluate(() => { const c = window.__racines['vrm-badge'].querySelector('.carte'); return { ouvert: c.classList.contains('on'), menu: c.querySelectorAll('.side6 button, .side6 a').length, muet: !!c.querySelector('[data-panneau-muet]'), lentB: !!c.querySelector('[data-panneau-lent]'), reessayer: !!c.querySelector('[data-panneau-reessayer]'), texte: c.textContent.replace(/\s+/g, ' '), etats: window.__msgs.filter((m) => m.from === 'vrm-badge' && (m.action === 'etat' || !m.action)).length, grand: c.hasAttribute('data-grand'), ms: window.__ouvertMs }; }); q.t0 = Date.now(); return q; };
    // On ATTEND l'état voulu (bornes larges : la machine peut être chargée), jamais un délai fixe.
    const jusqua = async (q, ok, ms) => { const t = Date.now(); let a = await q.lu(); while (!ok(a) && Date.now() - t < ms) { await att(150); a = await q.lu(); } return a; };
    let q = null, a = null;
    if (veut('J')) {
    q = await lancer({ garde: true, muet: true }); a = await q.lu();
    dit(a.ouvert && a.menu >= 6 && /shop_banc/.test(a.texte) && !/Vérification…/.test(a.texte), 'J1 serveur muet : le panneau entier s’ouvre tout de suite, avec ce que l’appareil a gardé', { menu: a.menu, ouvert: a.ouvert });
    const photo = (n) => (process.env.SHOTS ? q.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }) : null); await photo('panneau-garde-des-le-clic');
    // 31 déc. De 3 s au VRAI délai (le fond répond toujours avant 8 s, par sa copie gardée) : « met du temps », jamais « ne répond pas ».
    a = await jusqua(q, (x) => x.lentB || x.muet, 7000); const tLent = Date.now() - q.t0;
    dit(a.lentB && !a.muet && !a.reessayer && !/ne répond pas/.test(a.texte) && /Mise à jour en cours/.test(a.texte), 'J2 … 3 s sans réponse : « Mise à jour en cours… », aucun « Relancer » — jamais « ne répond pas »', { t: tLent, texte: a.texte.slice(0, 200) });
    await photo('panneau-garde-apres-3-s');
    await att(Math.max(0, 7000 - (Date.now() - q.t0))); a = await q.lu();
    dit(a.lentB && !a.muet && !/ne répond pas/.test(a.texte), 'J2 … 7 s : toujours « met du temps » (le fond a jusqu’à 8 s)', { t: Date.now() - q.t0, muet: a.muet, lent: a.lentB });
    a = await jusqua(q, (x) => x.muet, 9000); const tMuet = Date.now() - q.t0;
    dit(a.muet && !a.lentB && a.reessayer && /ne répond pas/.test(a.texte) && /dernières données/i.test(a.texte) && tMuet >= 8500, 'J2 … le vrai délai passé sans AUCUNE réponse : « VRM ne répond pas », « Réessayer »', { t: tMuet, texte: a.texte.slice(0, 200) });
    dit(a.muet, 'J2 la phrase tient tant que rien ne répond'); const n0 = a.etats; await q.evaluate(() => { window.__cas.muet = false; window.__racines['vrm-badge'].querySelector('[data-panneau-reessayer]').click(); }); a = await jusqua(q, (x) => !x.muet && /shop_frais/.test(x.texte), 9000); dit(a.etats > n0 && !a.muet && /shop_frais/.test(a.texte), 'J3 « Réessayer » : la réponse arrive, la bande s’en va', { muet: a.muet }); await q.close();
    q = await lancer({ garde: true, delai: 20000 }); a = await jusqua(q, (x) => x.lentB || x.muet, 7000); dit(a.lentB && !a.muet && a.menu >= 6, 'J4 serveur à 20 s : le panneau est là, « met du temps » d’abord'); a = await jusqua(q, (x) => x.muet, 12000); dit(a.muet && a.menu >= 6 && Date.now() - q.t0 >= 8500, 'J4 … puis, le vrai délai passé, c’est dit'); a = await jusqua(q, (x) => !x.muet && /shop_frais/.test(x.texte), 45000); dit(!a.muet && /shop_frais/.test(a.texte), 'J4 … la réponse tardive remplace les données gardées', { muet: a.muet }); await q.close();
    q = await lancer({ garde: false, muet: true }); a = await q.lu(); const al = await q.evaluate(() => { const r = window.__racines['vrm-badge']; if (!r.querySelector('[data-vx-titre]') || !r.querySelector('[data-panneau-ouvre]')) return { dx: 999, air: 0 }; const x = (k) => { const n = r.querySelector(k), g = document.createRange(); g.selectNodeContents(n); return g.getBoundingClientRect(); }, t = x('[data-vx-titre]'), p = x('[data-panneau-ouvre]'), h = r.querySelector('.tete6').getBoundingClientRect(); return { dx: Math.abs(t.left - p.left), air: p.top - h.bottom }; }); dit(al.dx <= 1 && al.air >= 15, 'J5 la phrase du squelette est alignée sur le titre, avec 16 px d’air', al); dit(a.ouvert && a.grand && !/Vérification…/.test(a.texte) && /Ventes/.test(a.texte), 'J5 rien de gardé, fond muet : le GRAND panneau à places fixes, jamais « Vérification… »', a); a = await jusqua(q, (x) => x.lentB || x.muet, 7000); dit(a.lentB && !a.muet && !a.reessayer && !/ne répond pas/.test(a.texte), 'J5 … d’abord « Mise à jour en cours… »', a.texte); a = await jusqua(q, (x) => x.muet, 12000); dit(a.muet && a.reessayer && Date.now() - q.t0 >= 8500, 'J5 … puis, le vrai délai passé, « VRM ne répond pas » et « Réessayer »', a.texte); await q.close();
    for (const [nom, cas] of [['fond muet', { muet: true }], ['fond à 20 s', { delai: 20000 }], ['base en 504 (rien d’offre ni de listes)', { garde: true, sansOffre: true }]]) { let ms = Infinity; for (let k = 0; k < 3 && !(ms < 300); k++) { if (k) await q.close(); q = await lancer(cas); a = await q.lu(); ms = Math.min(ms, a.ms > 0 ? a.ms : Infinity); }   /* le meilleur de trois : une machine chargée n'est pas l'extension */ dit(a.grand && a.ouvert && ms < 300, `J8 ${nom} : le grand panneau est ouvert en moins de 300 ms`, { ms: a.ms, grand: a.grand }); if (process.env.SHOTS) await att(700); if (process.env.SHOTS) await q.screenshot({ path: path.join(process.env.SHOTS, 'panneau-' + nom.replace(/[^a-z0-9]+/gi, '-') + '.png') }); await q.close(); }
    for (const reseau of ['504', 'muet']) {   // le VRAI fond, sa vraie réponse « etat », la base en 504 puis sans réponse du tout
      const f = faireFond({ src: path.join(EXT, 'background.js') }), vrai = f.ctx.fetch; f.ctx.fetch = (u, o) => (/supabase|vrm\.center/.test(String(u)) ? (reseau === '504' ? Promise.resolve({ ok: false, status: 504, headers: { get: () => null }, json: async () => { throw new Error('504'); }, text: async () => 'gateway timeout' }) : new Promise(() => {})) : vrai(u, o));
      const s = { id: 'x', frameId: 0, tab: { id: 7, url: 'https://www.vinted.fr/inbox' }, url: 'https://www.vinted.fr/inbox' }, dans = (p) => Promise.race([p, att(8000).then(() => 'RIEN')]);
      const g = await dans(f.envoyer({ from: 'vrm-badge', action: 'panneauGarde' }, s)), e = await dans(f.envoyer({ from: 'vrm-badge', action: 'etat' }, s));
      dit(!!g && g.ok === true && g.etat.site.id === '111' && g.etat.vrm.connecte === true, `J9 base ${reseau} : le vrai fond rend le panneau depuis l’appareil`, g); dit(!!e && e !== 'RIEN' && e.ok === true && e.site && e.site.id === '111', `J9 base ${reseau} : la vraie réponse « etat » arrive quand même`, e === 'RIEN' ? e : e && { ok: e.ok, site: e.site });
    }
    { // (2 janv. 2027) UNE BASE QUI MET 0,4 s PAR RÉPONSE : les lectures partent ensemble (avant : l'une après l'autre, plusieurs secondes).
      const f = faireFond({ src: path.join(EXT, 'background.js') }), vrai = f.ctx.fetch; let nL = 0; f.ctx.fetch = (u, o) => (/supabase|vrm\.center/.test(String(u)) ? (nL++, att(400).then(() => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => [], text: async () => '[]' }))) : vrai(u, o));
      const s = { id: 'x', frameId: 0, tab: { id: 7, url: 'https://www.vinted.fr/inbox' }, url: 'https://www.vinted.fr/inbox' }, t0 = Date.now(), e = await Promise.race([f.envoyer({ from: 'vrm-badge', action: 'etat' }, s), att(9000)]), ms = Date.now() - t0;
      dit(!!e && e.ok === true && nL >= 6, `J15 base lente : ${nL} lectures parties ENSEMBLE, avant la première réponse (avant : 3, l’une après l’autre)`, { ms, nL, ok: e && e.ok }); }
    // 31 déc. Les listes ne répondent pas (l'état, si) : « met du temps » jusqu'à leur vrai délai (25 s), puis « ne répond pas ».
    q = await lancer({ garde: true, listesMuet: true }); a = await jusqua(q, (x) => x.lentB || x.muet, 9000); await att(Math.max(0, 15000 - (Date.now() - q.t0))); a = await q.lu();
    dit(!a.muet && !/ne répond pas/.test(a.texte) && a.menu >= 6, 'J12 listes sans réponse, 15 s : jamais « ne répond pas » avant leur vrai délai', { t: Date.now() - q.t0, muet: a.muet, lent: a.lentB, texte: a.texte.slice(0, 160) });
    a = await jusqua(q, (x) => x.muet, 16000); dit(a.muet && a.reessayer && Date.now() - q.t0 >= 24000, 'J12 … leur vrai délai passé : « VRM ne répond pas », « Réessayer »', { t: Date.now() - q.t0 }); await q.close();
    q = await lancer({ garde: true, sansOffre: true }); await att(600); a = await q.lu(); const plan = await q.evaluate(() => !!window.__racines['vrm-badge'].querySelector('[data-plan9="pro"]')); dit(plan && a.menu >= 6, 'J6 l’offre et le lien pas relus : la dernière réponse connue reste affichée', { plan, menu: a.menu }); dit(!q.errs.length, 'J aucune erreur de page', q.errs); await q.close();
    }
    if (veut('M')) {
    // 30 déc. Le fond RÉPOND, mais avec la copie gardée (`deGarde`, sa lecture a dépassé 8 s) : il est vivant ⇒ jamais « VRM ne répond pas » ; « met du temps », l'âge.
    for (const [nom, cas, age] of [['âge su', { garde: true, deGarde: true }, true], ['âge pas su', { garde: true, deGarde: true, gardeAt: 0 }, false]]) {
      q = await lancer(cas); a = await jusqua(q, (x) => x.etats >= 2, 9000); await att(3600); a = await q.lu(); const lent = await q.evaluate(() => { const b = window.__racines['vrm-badge'].querySelector('[data-panneau-lent]'); return b ? { t: b.textContent.replace(/\s+/g, ' '), at: b.getAttribute('data-garde-at'), re: !!b.querySelector('[data-panneau-reessayer]') } : null; });
      dit(!a.muet && !/ne répond pas/.test(a.texte), `J10 ${nom} : le fond a répondu avec la copie gardée ⇒ jamais « VRM ne répond pas »`, a.texte.slice(0, 200));
      dit(!!lent && /Mise à jour en cours/.test(lent.t) && !lent.re && (age ? /il y a 5 min/.test(lent.t) && Number(lent.at) > 0 : !lent.at), `J10 ${nom} : « Mise à jour en cours… »${age ? ', l’âge des données (il y a 5 min)' : ''}, aucun « Relancer »`, lent);
      await q.evaluate(() => { window.__cas.deGarde = false; }); a = await jusqua(q, (x) => !x.lentB && /shop_frais/.test(x.texte), 20000);   // (2 janv.) SANS toucher : il redemande seul
      const reste = await q.evaluate(() => !!window.__racines['vrm-badge'].querySelector('[data-panneau-lent]')); dit(!reste && !a.muet && /shop_frais/.test(a.texte), `J10 ${nom} : il redemande tout seul, la vraie réponse efface la ligne`, { reste, muet: a.muet }); await q.close();
    }
    { const AT = Date.now() - 4 * 60000, f = faireFond({ src: path.join(EXT, 'background.js'), store: { vrmPanneauGarde: { v: 1, owner: 'owner-banc', c: { 'vinted:111': { etat: { at: AT, v: { ok: true, plateforme: 'vinted', capte: true, vrm: { ok: true, connecte: true, email: 'banc@vrm.test', user_id: 'owner-banc' }, site: { id: '111', nom: 'shop_banc' }, offre: { etat: 'lu', plan: 'pro' } } } } } } } }), vrai = f.ctx.fetch; f.ctx.fetch = (u, o) => (/supabase|vrm\.center/.test(String(u)) ? new Promise(() => {}) : vrai(u, o));
      const s = { id: 'x', frameId: 0, tab: { id: 7, url: 'https://www.vinted.fr/inbox' }, url: 'https://www.vinted.fr/inbox' }; await f.envoyer({ from: 'vrm-badge', action: 'panneauGarde' }, s);
      const e = await Promise.race([f.envoyer({ from: 'vrm-badge', action: 'etat' }, s), att(15000).then(() => 'RIEN')]);
      dit(!!e && e.deGarde === true && Number(e.gardeAt) === AT, 'J11 le vrai fond, base muette : sa réponse gardée porte son âge (`gardeAt`)', e === 'RIEN' ? e : e && { deGarde: e.deGarde, gardeAt: e.gardeAt }); }
    }
    if (veut('L')) {
    // 28 déc. (Julien : « quand je clique sur VRM, le gros panneau s'ouvre pas ») LE CAS QUI RESTAIT : rien de gardé et la réponse dit « lien pas su »
    //   (`vrm: null` : jeton en renouvellement, base saturée), ou l'état minimal arrivé avant que le cookie du compte soit lu (`site.id` vide) ⇒
    //   la PETITE carte s'ouvrait (« pas su », « aucun compte Vinted »). Il faut le grand panneau, tout de suite, et la vraie raison dite.
    q = await lancer({ garde: false, vrmPasSu: true }); a = await jusqua(q, (x) => x.etats >= 1 && x.ouvert, 6000); await att(400); a = await q.lu();
    dit(a.ouvert && a.grand && /Ventes/.test(a.texte) && /Achats/.test(a.texte) && !/Vérification…|Détails/.test(a.texte), 'L1 rien de gardé, lien « pas su » : le GRAND panneau, jamais la petite carte', { grand: a.grand, menu: a.menu, texte: a.texte.slice(0, 160) });
    a = await jusqua(q, (x) => x.reessayer, 9000); dit(a.grand && a.reessayer, 'L1 … et « Réessayer » est là, la raison dite', a.texte.slice(0, 200));
    if (process.env.SHOTS) for (const w of [1512, 390]) { await q.setViewportSize({ width: w, height: w > 500 ? 900 : 844 }); await att(500); await q.screenshot({ path: path.join(process.env.SHOTS, 'panneau-lien-pas-su-' + w + '.png') }); }
    await q.close();
    q = await lancer({ gardeSansCompte: true, delai: 20000 }); await att(400); a = await q.lu();
    dit(a.ouvert && a.grand && /Ventes/.test(a.texte) && !/aucun compte Vinted/i.test(a.texte), 'L2 état minimal sans le compte encore lu : le GRAND panneau, jamais « aucun compte Vinted »', { grand: a.grand, texte: a.texte.slice(0, 160) }); await q.close();
    }
    if (veut('J')) {
    const src = path.join(EXT, 'background.js'), g = (uid, owner) => ({ v: 1, owner, c: { ['vinted:' + uid]: { etat: { at: Date.now(), v: { ok: true, gardee: true, site: { id: uid } } } } } }), S = { tab: { id: 7, url: 'https://www.vinted.fr/inbox' }, url: 'https://www.vinted.fr/inbox' };
    const garde = async (uid, owner) => { const f = faireFond({ src, store: { vrmPanneauGarde: g(uid, owner) }, connecte: '111' }); let n = 0; f.ctx.sbGet = async () => { n++; return null; }; f.ctx.fetch = async () => { n++; throw new Error('réseau'); }; const r = typeof f.ctx.panneauGarde === 'function' ? await f.ctx.panneauGarde(S) : {}; return { ok: r.ok, n, etat: r.etat }; };
    const b = await garde('111', 'owner-banc'); dit(b.ok === true && b.n === 0, 'J7 l’état gardé se rend sans aucune requête', b); const vu = (x) => (x.etat && x.etat.gardee) === true; dit(!vu(await garde('222', 'owner-banc')) && !vu(await garde('111', 'owner-autre')) && vu(await garde('111', 'owner-banc')), 'J7 … jamais celui d’un autre compte Vinted, ni d’un autre compte VRM');
    }
  }
  if (veut('K')) {   // 27 déc. (photos de Julien) : « À regarder » ne cache aucun bouton du site ; « pas parti · Réessayer · Ouvrir »
    const tache = { id: 'file:f1', type: 'message', ronds: ['echec'], src: 'file', fid: 'f1', site: 'vinted', conv: '5001', relance: true, statut: 'echec', titre: 'marie_35', raison: 'La page n’était pas la bonne', geste: '', at: 1, etape: { c: 'rien_parti' } };
    const rep = `(m) => { if (m.from !== 'vrm-taches') return null; const T = ${JSON.stringify(tache)}; const v = (l) => ({ v: 1, n: l.length, finies: l.length, echecs: l.length > 0, annulables: 0, gardees: 0, par: { cours: 0, attente: 0, echec: l.length, fait: 0, annule: 0 }, taches: l }); if (m.action === 'relancer') return { ok: true, taches: v([]) }; return { ok: true, taches: v([T]) }; }`;
    const PAGE = '<button id="offre" style="position:fixed;right:30px;bottom:240px;width:200px;height:48px">Faire une offre</button><div style="position:fixed;right:30px;bottom:30px;width:360px;height:60px"><input style="width:300px;height:44px"><button>→</button></div>';
    const p = await ouvrir(nav, EXT, { url: 'https://www.vinted.fr/inbox/5001', html: PAGE, scripts: ['vrm-ui.js', 'vrm-taches.js'], rep }); await att(700);
    const lu = () => p.evaluate(() => { const h = document.getElementById('vrm-taches'), r = window.__racines['vrm-taches'], b = r.querySelector('.bloc'); if (!b || h.style.display === 'none') return { la: false }; const q = b.getBoundingClientRect(); const sur = [...document.querySelectorAll('button, input')].filter((e) => { const x = e.getBoundingClientRect(); return x.left < q.right && x.right > q.left && x.top < q.bottom && x.bottom > q.top; }).map((e) => e.id || e.tagName); return { la: true, sur, w: Math.round(q.width), h: Math.round(q.height), x: Math.round(q.left), y: Math.round(q.top), plie: b.classList.contains('plie'), texte: b.textContent.replace(/\s+/g, ' ').trim(), boutons: [...b.querySelectorAll('.gestes .b')].map((e) => e.textContent) }; });
    let a = await lu(); dit(a.la && !a.sur.length, 'K1 le bloc ne couvre aucun bouton ni champ de Vinted', a);
    dit(/Message à marie_35 : pas parti/.test(a.texte) && a.boutons.join('|') === 'Réessayer|Ouvrir' && /Effacer/.test(a.texte) && !/terminée/.test(a.texte), 'K2 une phrase simple, « Réessayer » et « Ouvrir », « Effacer »', a);
    if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, 'a-regarder.png') });
    await p.waitForFunction(() => { const b = window.__racines['vrm-taches'].querySelector('.bloc'); return b && b.classList.contains('plie'); }, null, { timeout: 15000 }).catch(() => {}); a = await lu(); dit(a.plie && a.h <= 60 && !a.sur.length, 'K3 quelques secondes plus tard : une pastille, toujours à côté des boutons', a);
    await p.mouse.move(a.x + 30, a.y + a.h / 2); await p.mouse.down(); await p.mouse.move(500, 300, { steps: 6 }); await p.mouse.up(); await att(200); const b = await lu(), pos = await p.evaluate(() => window.__stock.vrmTachesPos); dit(Math.abs(b.x - 470) < 40 && !!pos && pos.x > 0.2, 'K4 déplacée à la main, sa place est retenue', { b, pos });
    await p.evaluate(() => window.__racines['vrm-taches'].querySelector('[data-plier]').click()); await att(300); await p.evaluate(() => { const x = window.__racines['vrm-taches'].querySelector('[data-relancer]'); x.click(); x.click(); }); await att(400);
    const n = await p.evaluate(() => window.__msgs.filter((m) => m.action === 'relancer').length); dit(n === 1, 'K5 deux touchers sur « Réessayer » : une seule relance', n); dit(!p.errs.length, 'K aucune erreur de page', p.errs); await p.close();
    // (2 janv., photos de Julien) la pastille à DROITE s'ouvre à DROITE, à la même hauteur — même quand les coins de droite sont pris, liens partout.
    { const LIENS = Array.from({ length: 24 }, (_, i) => `<a href="#" style="position:fixed;right:${20 + (i % 4) * 130}px;top:${150 + Math.floor(i / 4) * 120}px;width:110px;height:100px">x</a>`).join('') + Array.from({ length: 12 }, (_, i) => `<a href="#" style="position:fixed;left:${10 + (i % 3) * 130}px;top:${420 + Math.floor(i / 3) * 110}px;width:120px;height:100px">x</a>`).join('');
      const fav = { id: 'favoris:1:1', type: 'favori', ronds: ['echec'], src: 'favoris', site: 'vinted', itemId: '900001', statut: 'echec', titre: 'Article', compte: 'shop', rfav: 'code_inconnu_x', at: 1, etape: { c: 'refuse' } };
      const q = await ouvrir(nav, EXT, { url: 'https://www.vinted.fr/', html: LIENS, scripts: ['vrm-ui.js', 'vrm-taches.js'], rep: rep.replace(JSON.stringify(tache), JSON.stringify(fav)) }); await att(700);
      const ou = () => q.evaluate(() => { const b = window.__racines['vrm-taches'].querySelector('.bloc'); if (!b) return null; const r = b.getBoundingClientRect(); return { plie: b.classList.contains('plie'), droite: Math.round(innerWidth - r.right), gauche: Math.round(r.left), haut: Math.round(r.top), bas: Math.round(innerHeight - r.bottom), texte: b.innerText }; });
      const un = async () => { await q.evaluate(() => window.__racines['vrm-taches'].querySelector('[data-plier]').click()); await att(400); return ou(); };
      await q.waitForFunction(() => { const b = window.__racines['vrm-taches'].querySelector('.bloc'); return b && b.classList.contains('plie'); }, null, { timeout: 15000 }).catch(() => {});
      const p0 = await ou(), o1 = await un(), p1 = await un(), o2 = await un(), bord = (a, b) => (a.droite < a.gauche ? Math.abs(a.droite - b.droite) : Math.abs(a.gauche - b.gauche)) <= 2 && Math.min(Math.abs(a.haut - b.haut), Math.abs(a.bas - b.bas)) <= 2;
      dit(p0 && p0.plie && !o1.plie && bord(p0, o1) && p1.plie && bord(p0, p1) && bord(p0, o2), 'K10 ouvert, replié, rouvert : toujours au même coin que sa pastille', { p0, o1, p1, o2 });
      dit(/les suivants continuent/.test(o1.texte), 'K11 un favori refusé sans code connu dit ce qui se passe, jamais « Refusé » tout seul', o1.texte);
      if (process.env.SHOTS) await q.screenshot({ path: path.join(process.env.SHOTS, 'a-regarder-droite.png') }); await q.close(); }
    // Le fond : prouvé non parti ⇒ relançable UNE fois ; incertain ⇒ jamais ; un message parti entre-temps ⇒ rien.
    const src = path.join(EXT, 'background.js'), S = { tab: { id: 7, url: 'https://www.vinted.fr/inbox' }, url: 'https://www.vinted.fr/inbox' };
    const jouer = async (issue, plus) => { const f = faireFond({ src }); f.ctx.sbGet = async () => null; f.ctx.ongletCarte = () => ({ url: S.url }); if (typeof f.ctx.relancerMessage !== 'function') return { n: -1, relance: false }; let n = 0; f.ctx.repondreCarte = async () => { n++; await att(20); return { ok: true }; };
      await f.ctx.auPassageFile({ sorte: 'message', site: 'vinted', uid: '111', conv: '5001', rejeu: { uid: '111', conv: '5001', texte: 'Bonjour' } }, async () => issue); if (plus) await plus(f); const v = await f.ctx.vueTaches(), t = v.taches.find((x) => x.conv === '5001' && x.statut === 'echec') || {}; const m = { id: t.id, confirme: true }; await Promise.all([f.ctx.relancerMessage(m, S), f.ctx.relancerMessage(m, S)]); return { n, relance: t.relance === true, fuite: JSON.stringify(v).includes('Bonjour') }; };
    const x1 = await jouer({ ok: false, rienParti: true, raison: 'x' }); dit(x1.relance && x1.n === 1 && !x1.fuite, 'K6 prouvé non parti : relancé une fois, jamais deux', x1);
    const x2 = await jouer({ ok: false, incertain: true }); dit(!x2.relance && x2.n <= 0, 'K7 peut-être parti : jamais « Réessayer »', x2);
    const x3 = await jouer({ ok: false, rienParti: true }, async (f) => { await att(5); await f.ctx.auPassageFile({ sorte: 'message', site: 'vinted', uid: '111', conv: '5001' }, async () => ({ ok: true })); }); dit(x3.n <= 0, 'K8 un message est parti depuis dans cette conversation : rien ne repart', x3);
    const g = faireFond({ src }), m = require('vm').runInContext('GARDES_APP', g.ctx).rjMaintenant({ site: 'vinted', relie: true, ta: 0, sante: null, pause: null, file: { pause: '', cours: null, prochain: null, n: 0 } }, Date.now());
    dit(m.cle === 'm_rien', 'K9 le robot : « Rien en cours », jamais « pas su »', m);
  }
}

const MUTATIONS = {
  'bloc-sur-les-boutons': ['K', 'vrm-taches.js', "vus.add(k); n += /^(BUTTON|INPUT|TEXTAREA|SELECT)$/.test(k.tagName) ? 3 : 1;", "vus.add(k);"],
  'relance-en-double': ['K', 'background.js', 'delete m[fid]; return y; });', 'return y; });'],
  'incertain-relance': ['K', 'background.js', "if (rejeu && issueFile(r, err) === 'pas-partie')", 'if (rejeu)'],
  'jamais-dit': ['J', 'vrm-badge.js', 'reponduAt > 60000) { attente = false; muet = true; rendre(); }', 'reponduAt > 60000) { }'],
  'muet-a-3-s': ['J', 'vrm-badge.js', 'reponduAt > 60000) { attente = true; rendre(); }', 'reponduAt > 60000) { muet = true; rendre(); }'],
  'lent-jamais-dit': ['J', 'vrm-badge.js', 'reponduAt > 60000) { attente = true; rendre(); }', 'reponduAt > 60000) { }'],
  'muet-avant-8-s': ['J', 'vrm-badge.js', 'const MUET_FINAL_MS = 10000,', 'const MUET_FINAL_MS = 5000,'],
  'listes-muettes-a-4-s': ['J', 'vrm-badge.js', 'listesLentes = true; if (carte', 'listesMuettes = true; if (carte'],
  'listes-jamais-dites': ['J', 'vrm-badge.js', 'listesLentes = false; listesMuettes = true; if (carte', 'listesLentes = false; if (carte'],
  'garde-dit-muet': ['M', 'vrm-badge.js', 'if (r || tour === tourEtat) { muet = false; attente = false; sansReponse = 0; }', 'if ((r && !r.deGarde) || tour === tourEtat) { muet = false; attente = false; sansReponse = 0; } if (r && r.deGarde) muet = true;'],
  'garde-sans-bande': ['M', 'vrm-badge.js', 'if (lent || attente || listesLentes) return lentHtml();', 'if (attente || listesLentes) return lentHtml();'],
  'garde-sans-age': ['M', 'background.js', 'gardeAt: Number(g.etatAt) || 0, ', ''],
  'attend-le-serveur': ['J', 'vrm-badge.js', '\n  ouvrirGarde();\n  rafraichir();', '\n  rafraichir();'],
  'offre-perdue': ['J', 'vrm-badge.js', 'r.offre = a.offre;', 'void 0;'],
  'petite-carte': ['J', 'vrm-badge.js', 'if (!e && !lignePerime && grandVide())', 'if (false)'],
  'petite-carte-pas-su': ['L', 'vrm-badge.js', 'if (e && !e.vrm && !lignePerime && !formulaireDemande && grandVide())', 'if (false)'],
  'garde-sans-compte': ['L', 'vrm-badge.js', "if (g.etat.plateforme === 'vinted' && !(g.etat.site && g.etat.site.id)) return;", ''],
  'garde-autre-compte': ['J', 'background.js', "g.owner === String(s.user_id) ? g.c['vinted:' + uid] : null", 'true ? Object.values(g.c)[0] : null'],
  'raison-perdue': ['H', 'background.js', "runActive({ demandee: true })", "runActive()"],
  'pilotage-ignore': ['H', 'background.js', '    if (g && g.dep) {', '    if (false) {'],
  'reglages-melanges': ['H', 'background.js', 'if (pris && pris !== String(s.user_id))', 'if (false)'],
  'copie-fantome': ['H', 'background.js', '  if (!relais) return false;', '  return false;'],
  'copie-tuee-sans-savoir': ['H', 'background.js', '  if (!relais) return false;', ''],
  'francais-partout': ['H', 'background.js', "/^$|\\.(?:fr|be|lu)$/.test(d) ? 'fr' : 'en'; };", "'fr'; };"],
  'maj-muette': ['H', 'background.js', 'rappelerMiseAJourVinted();} });', '} });'],
  'relire-muet': ['I', 'vrm-badge.js', "c === 'plafond-heure' ? TU(", "c === 'plafond-heure' ? '' && TU("],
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
// Une zone = SON navigateur, et au plus 4 min : un onglet qui plante ne fige plus l'audit. Sans réponse ⇒ une seconde fois, puis rouge (« non conclu »).
const ZONES = 'ABCDEFGHIJKLM'.split('');
async function zone(z, EXT) {
  for (let essai = 0; essai < 2; essai++) {
    const o0 = ok, k0 = ko; const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] }); let m = null;
    const r = await Promise.race([juger(nav, EXT, [z]).then(() => 'fini', (e) => 'erreur ' + String((e && e.message) || e).split('\n')[0]), new Promise((f) => { m = setTimeout(() => f('muet'), 240000); })]); clearTimeout(m); await Promise.race([nav.close().catch(() => {}), att(5000)]);
    if (r === 'fini') return true; ok = o0; ko = k0; if (essai) { dit(false, `zone ${z} non conclue : ${r}`); return false; }
  }
}
(async () => {
  for (const z of ZONES) if (!process.env.SEULES || process.env.SEULES.split(',').includes(z)) await zone(z, EXT0);
  if (PROUVE && !ko) {
    const T = fs.mkdtempSync(path.join(os.tmpdir(), 'v18-panneau-')); fs.cpSync(EXT0, T, { recursive: true });
    for (const [nom, [z, f, ...subs]] of Object.entries(MUTATIONS)) {
      if (process.env.SEULES && !process.env.SEULES.split(',').includes(z)) continue;
      const av = fs.readFileSync(path.join(EXT0, f), 'utf8'); let s = av, pris = true; for (let i = 0; i < subs.length; i += 2) { if (!s.includes(subs[i])) pris = false; s = s.replace(subs[i], () => subs[i + 1]); }
      fs.writeFileSync(path.join(T, f), s); const o0 = ok, k0 = ko; muet = true; const conclu = pris ? await zone(z, T) : false; muet = false; const rouge = ko > k0; ok = o0; ko = k0; fs.writeFileSync(path.join(T, f), av);
      dit(pris && conclu && rouge, `mutation ${nom} : ${!pris ? 'texte introuvable' : !conclu ? 'non conclue' : rouge ? 'rouge' : 'VERTE'}`);
    }
    fs.rmSync(T, { recursive: true, force: true });
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-v18-panneau : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
