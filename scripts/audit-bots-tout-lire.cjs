#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// audit-bots-tout-lire — TOUS LES BOTS, TOUS LES COMPTES, JUSQU'AU BOUT (23 déc., ext. 5.785 `botstout` `botsreperes`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « Kops, et le dernier, et Souk, tous les bots en fait. Il faudrait que VRM, l'extension, puisse
// reconnaître absolument tout, et après être capable intelligemment de scraper toutes les données… Et tous les comptes. »
// Puis : « tous les bots doivent être tracés et détectés ». Récit : docs/passation/2026-12-23-ext-bots.md
//
// Le VRAI background.js (scripts/_fond-vm.cjs), le VRAI tiers-forme.js (monde de la page) et le VRAI tiers-relais.js.
// ⚠️ Les réponses des bots sont INVENTÉES (dépôt public) : la forme de Kops suit celle MESURÉE dans sa ligne (18 et 21 déc. :
// `/api/buying/orders/scroll`, `has_more` + `next_cursor`, `accounts[]` avec `order_count`) ; celles de Souk sont
// SUPPOSÉES (aucune n'a jamais été vue) — elles éprouvent la RÈGLE, jamais ce qu'est le bot.
//   A  Kops : 70 pages (curseur) lues JUSQU'AU BOUT (le budget de 60 ne compte que les premières pages), 2 comptes jamais
//      mélangés, « Lecture : jusqu'à la dernière page » (complet = true), aucun compte « lu en partie »
//   B  Souk : la PAGE n° (`?page=1` + `meta.current_page/last_page`) suivie sous le paramètre que la page a écrit ; un compte
//      annonce 5 commandes, 2 lues ⇒ « compte lu en partie » (son nom, 2 sur 5) ; d'autres routes : le LIEN `links.next` suivi
//   C  forme changée : « il en reste » sans moyen sûr de demander la suite ⇒ PARTIELLE (`nom-inconnu`), jamais complète ;
//      prix en nombre sans devise ⇒ montré, pas posé ; prix absent ⇒ « prix pas lu », jamais 0
//   D  un refus (403) au milieu ⇒ tout s'arrête, la liste est PARTIELLE (`refus-403`)
//   E  le même achat dans deux bots (Kops puis Souk) ⇒ pas « nouveau » la 2e fois (« déjà lu dans un autre outil »), le
//      panneau le compte UNE fois ; côté app, `achatsDeLignesTiers` : un achat
//   F  un bot INCONNU repéré depuis vinted.fr (hôte de la page d'origine) : prévenu une fois au seuil, noté (domaines seuls,
//      aucun n° d'article), un moteur / réseau / bot déjà lu jamais repéré, un signe venu d'ailleurs que vinted refusé,
//      SA réponse « oui » rangée
//   L  la liste UNIQUE des bots (src/bots.js) = l'extension (TIERS_OUTILS, VIA_OUTIL, TIERS_NOMS, vrm-bilan.js, manifeste)
// `--mutations` : chaque garde réaffaiblie dans une copie ⇒ ROUGE.   `--src dossier` : un autre arbre (preuve sur main).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');

const OWNER = '0a1b2c3d-5555-4444-8555-966677778888';
const L = (c) => `harvest_${OWNER}_achats_tiers_${c}`;
const lire = (dir, f) => fs.readFileSync(path.join(dir, f), 'utf8');
const attendre = (ms = 5) => new Promise((r) => setTimeout(r, ms));
const eur = (a) => ({ amount: a, currency_code: 'EUR' });

// ── Les bots inventés ──────────────────────────────────────────────────────────────────────────────
// Kops : 70 pages d'une commande, comptes alternés (forme mesurée, valeurs inventées).
const KOPS_N = 70;
const kopsCmd = (i) => ({ transaction_id: 9600000000 + i, item_id: 8600000000 + i, title: 'Commande banc ' + i, price: eur('30.00'), total_paid: eur('32.50'), status: 'shipped', account_username: i % 2 ? 'kops_compte_b' : 'kops_compte_a' });
function kops(u) {
  if (!/\/api\/buying\/orders\/scroll/.test(u.pathname)) return null;
  const c = Number(u.searchParams.get('cursor') || '0');
  const fin = c + 1 >= KOPS_N;
  return { items: [kopsCmd(c)], has_more: !fin, next_cursor: fin ? null : String(c + 1), counts: { all: KOPS_N },
    accounts: [{ username: 'kops_compte_a', vinted_user_id: 61000001, order_count: 35 }, { username: 'kops_compte_b', vinted_user_id: 61000002, order_count: 35 }] };
}
// Souk (SUPPOSÉ) : page n° ; le compte B annonce 5 commandes, 2 seulement existent.
const soukCmd = (i, acc) => ({ transaction_id: 9700000000 + i, item_id: 8700000000 + i, title: 'Souk banc ' + i, price: eur('41.00'), status: 'Shipped', account: { username: acc } });
const SOUK = [soukCmd(1, 'souk_a'), soukCmd(2, 'souk_a'), soukCmd(3, 'souk_b'), soukCmd(4, 'souk_a'), soukCmd(5, 'souk_b'), soukCmd(6, 'souk_a')];
let SOUK_EN_PLUS = null;   // E : un achat déjà lu sur Kops
function souk(u) {
  if (/\/api\/accounts/.test(u.pathname)) return { accounts: [{ username: 'souk_a', vinted_user_id: 62000001, order_count: 4 }, { username: 'souk_b', vinted_user_id: 62000002, order_count: 5 }] };
  if (!/\/api\/transactions\/orders/.test(u.pathname)) return null;
  const p = Number(u.searchParams.get('page') || '1');
  const l = SOUK.slice((p - 1) * 2, p * 2);
  if (SOUK_EN_PLUS && p === 1) l.push(SOUK_EN_PLUS);
  return { orders: l, meta: { current_page: p, last_page: 3 } };
}
// (30 déc. : l'outil t2 retiré) D'autres routes SUPPOSÉES du même bot : lien `links.next` ; une 2e route sans moyen sûr de demander la suite ; une 3e refusée en route.
function autresRoutes(u) {
  if (/\/api\/commandes$/.test(u.pathname)) {
    const p = u.searchParams.get('apres') || '';
    if (!p) return { commandes: [{ transaction_id: 9800000001, item_id: 8800000001, prix: eur('20.00'), statut: 'livré', account_username: 'vt_compte' }], links: { next: 'https://souk.to/api/commandes?apres=zz1' } };
    if (p === 'zz1') return { commandes: [{ transaction_id: 9800000002, item_id: 8800000002, prix: eur('21.00'), statut: 'livré', account_username: 'vt_compte' }], links: { next: 'https://souk.to/api/commandes?apres=zz2' } };
    if (p === 'zz2') return { commandes: [{ transaction_id: 9800000003, item_id: 8800000003, prix: eur('22.00'), statut: 'livré', account_username: 'vt_compte' }], links: { next: null } };
  }
  if (/\/api\/achats\/list$/.test(u.pathname)) return { achats: [{ transaction_id: 9800000011, item_id: 8800000011, price: 45, statut: 'payé', account_username: 'vt_compte' }, { transaction_id: 9800000012, item_id: 8800000012, statut: 'payé', account_username: 'vt_compte' }], has_more: true, next_cursor: 'opaque-zz' };
  if (/\/api\/purchases\/list$/.test(u.pathname)) {
    const o = Number(u.searchParams.get('offset') || '0');
    if (o >= 4) return { refus: 403 };
    return { purchases: [{ transaction_id: 9800000021 + o, item_id: 8800000021 + o, price: eur('19.00'), account_username: 'vt_compte' }], offset: o, limit: 2, total: 6 };
  }
  return null;
}
const BOTS = { 'kops.gg': kops, 'souk.to': (u) => souk(u) || autresRoutes(u) };

function pageOutil(dir, hote, chemin) {
  const posts = [], ecoutes = [], envoisRelais = [];
  const repondre = (url) => {
    const u = new URL(url); const dom = u.hostname.split('.').slice(-2).join('.');
    const corps = (BOTS[dom] && BOTS[dom](u)) || {};
    if (corps.refus) return { ok: false, status: corps.refus, headers: { get: () => 'application/json' }, text: async () => '{}', clone() { return this; } };
    const texte = JSON.stringify(corps);
    const o = { ok: true, status: 200, headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? 'application/json' : null) }, text: async () => texte };
    o.clone = () => ({ ...o }); return o;
  };
  const vite = (f, ms) => setTimeout(f, ms >= 60000 ? 2147483647 : 0);
  const win = { location: new URL(`https://${hote}${chemin}`), fetch: async (u) => repondre(String(u)),
    postMessage: (d, origine) => { posts.push(JSON.parse(JSON.stringify(d))); for (const f of ecoutes) f({ source: win, data: d }); },
    addEventListener: (t, f) => { if (t === 'message') ecoutes.push(f); } };
  win.window = win; win.self = win;
  const ctx = vm.createContext(Object.assign(win, { URL, JSON, Object, Array, Set, Map, Math, Number, String, Promise, Date, RegExp, setTimeout: vite, clearTimeout, btoa, console: { log() {} } }));
  vm.runInContext(lire(dir, 'tiers-forme.js'), ctx, { filename: 'tiers-forme.js' });
  const iso = { window: win, chrome: { runtime: { id: 'x', lastError: null, sendMessage: (m, cb) => { envoisRelais.push(JSON.parse(JSON.stringify(m))); if (cb) cb({ ok: true }); } } }, JSON, Array, Number, String, Object, console: { log() {} } };
  vm.runInContext(lire(dir, 'tiers-relais.js'), vm.createContext(iso), { filename: 'tiers-relais.js' });
  const calme = async () => { let stable = 0, n = -1; for (let i = 0; i < 4000 && stable < 6; i++) { await attendre(2); const l = win.__vrmTiersLecture ? win.__vrmTiersLecture() : { file: 0 }; if (l.file === 0 && posts.length === n) stable++; else stable = 0; n = posts.length; } };
  return { win, posts, envoisRelais, calme };
}
async function fond(dir, extra = {}) {
  const store = { vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'r', user_id: OWNER, email: 'vrm@banc.invalid', expires_at: Date.now() + 864e5 }, vrmAppareilId: '0123456789abcdef', vrmTiersMode: 'ouverture' };
  const vrm = (e) => (e.mode !== 'permis' ? null : e.corps && e.corps.sorte === 'kops' ? { status: 200, body: { ok: true, plan: 'pro', quota: null } } : { status: 200, body: { ok: true, plan: 'pro', quota: null } });
  const F = faireFond({ src: path.join(dir, 'background.js'), permis: () => true, permisAccorde: () => true, store, vrm, notifications: true, onglets: [{ id: 51, url: 'https://kops.gg/purchases', status: 'complete' }], ...extra });
  const enr = [];
  F.ctx.chrome.tabs.query = async () => [];
  F.ctx.chrome.scripting.registerContentScripts = async (l) => { enr.length = 0; enr.push(...JSON.parse(JSON.stringify(l))); };
  F.ctx.chrome.scripting.getRegisteredContentScripts = async () => enr;
  F.ctx.chrome.scripting.unregisterContentScripts = async () => { enr.length = 0; };
  F.ctx.chrome.scripting.executeScript = async () => [];
  const bilans = [];
  const envoiAvant = F.ctx.chrome.tabs.sendMessage;
  F.ctx.chrome.tabs.sendMessage = (id, m, cb) => { if (m && m.action === 'bilan') bilans.push(JSON.parse(JSON.stringify(m.bilan))); return envoiAvant(id, m, cb); };
  const r = await F.envoyer({ from: 'vrm-tiers-page', action: 'activer' }, { id: 'x', url: 'chrome-extension://x/tiers.html', tab: { id: 3, url: 'chrome-extension://x/tiers.html' } });
  return Object.assign(F, { allume: !!(r && r.ok), bilans });
}
const sender = (url, id = 51) => ({ id: 'x', tab: { id, url }, frameId: 0, url });
async function lireBot(F, ext, hote, chemin, adresses) {
  const P = pageOutil(ext, hote, chemin);
  for (const a of adresses) await P.win.fetch(a);
  await P.calme();
  const rep = [];
  for (const m of P.envoisRelais) if (m.action === 'achats') rep.push(await F.envoyer(m, sender(`https://${hote}${chemin}`)));
  await attendre(20);
  return { P, rep };
}
const dernierBilan = (F, src) => [...F.bilans].reverse().find((b) => b.source === src) || null;
const val = (F, expr) => { try { return vm.runInContext(expr, F.ctx); } catch (_) { return null; } };

async function juger(ext, src) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  const imp = (f) => import(pathToFileURL(path.join(src, f)).href + '?v=' + Math.random());

  // ── A : Kops, 70 pages, deux comptes ─────────────────────────────────────────────────────────────
  const F = await fond(ext);
  ok(F.allume, 'A · la lecture des bots ne s’allume pas');
  const A = await lireBot(F, ext, 'kops.gg', '/purchases', ['https://api.kops.gg/api/buying/orders/scroll?limit=1']);
  const la = F.lignes[L('t3')] || {};
  const nA = Object.keys(la.achats || {}).length;
  ok(nA === KOPS_N, `A · Kops pas lu jusqu’au bout : ${nA}/${KOPS_N} achats (le budget de 60 ne doit compter que les premières pages)`);
  const lecA = A.P.win.__vrmTiersLecture();
  ok((lecA.listes || []).some((x) => x.etat === 'complete' && x.pages === KOPS_N), 'A · la liste n’est pas dite complète après la dernière page : ' + JSON.stringify(lecA.listes));
  const mel = Object.values(la.achats || {}).filter((r) => (Number(r.tx) % 2 ? 'kops_compte_b' : 'kops_compte_a') !== r.compte);
  ok(nA > 0 && mel.length === 0, 'A · deux comptes mélangés : ' + JSON.stringify(mel.slice(0, 2)));
  const bA = dernierBilan(F, 't3');
  ok(bA && bA.complet === true, 'A · « Ajouté à VRM » ne dit pas « jusqu’à la dernière page » : ' + JSON.stringify(bA && { complet: bA.complet, anomalies: bA.anomalies }));
  ok(bA && !(bA.anomalies || []).some((x) => x.code === 'compte-partiel' || x.code === 'lecture-partielle'), 'A · une anomalie de couverture sur une lecture complète : ' + JSON.stringify(bA && bA.anomalies));
  ok(F.j.vinted.length === 0, 'A · une requête partie vers Vinted');

  // ── B : Souk (page n°, puis lien) ───────────────────────────────────────────────────────
  const B = await lireBot(F, ext, 'souk.to', '/app/transactions', ['https://souk.to/api/accounts', 'https://souk.to/api/transactions/orders?page=1']);
  const ls = F.lignes[L('t4')] || {};
  ok(Object.keys(ls.achats || {}).length === 6, 'B · Souk : les 3 pages (page n°) pas toutes lues : ' + JSON.stringify(Object.keys(ls.achats || {})));
  const bB = dernierBilan(F, 't4');
  const cp = (bB && bB.comptesPartiels) || [];
  ok(cp.length === 1 && cp[0].nom === 'souk_b' && cp[0].lus === 2 && cp[0].attendus === 5, 'B · le compte lu en partie n’est pas dit (souk_b, 2 sur 5) : ' + JSON.stringify(cp));
  ok(bB && (bB.anomalies || []).some((x) => x.code === 'compte-partiel' && x.n === 1), 'B · pas d’anomalie « compte lu en partie » : ' + JSON.stringify(bB && bB.anomalies));
  ok(bB && bB.complet === true, 'B · la liste paginée par numéro n’est pas dite complète : ' + JSON.stringify(bB && bB.complet));
  const V = await lireBot(F, ext, 'souk.to', '/mes-commandes', ['https://souk.to/api/commandes']);
  const lv = F.lignes[L('t4')] || {};
  ok(['tx:9800000001', 'tx:9800000002', 'tx:9800000003'].every((k) => (lv.achats || {})[k]), 'B · le lien `links.next` pas suivi jusqu’au bout : ' + JSON.stringify(Object.keys(lv.achats || {})));
  ok((V.P.win.__vrmTiersLecture().listes || []).some((x) => x.etat === 'complete' && x.pages === 3), 'B · `next: null` ne dit pas « complète » : ' + JSON.stringify(V.P.win.__vrmTiersLecture().listes));

  // ── C : forme changée ───────────────────────────────────────────────────────────────────────────
  const C = await lireBot(F, ext, 'souk.to', '/mes-achats', ['https://souk.to/api/achats/list']);
  const lc = C.P.win.__vrmTiersLecture().listes || [];
  ok(lc.some((x) => x.etat === 'partielle' && x.raison === 'nom-inconnu') && !lc.some((x) => /achats/.test(x.chemin) && x.etat === 'complete'), 'C · « il en reste » sans moyen sûr ⇒ pas dite PARTIELLE (nom-inconnu) : ' + JSON.stringify(lc));
  const bC = dernierBilan(F, 't4');
  ok(bC && bC.complet === false && (bC.anomalies || []).some((x) => x.code === 'lecture-partielle'), 'C · « Ajouté à VRM » ne dit pas la lecture partielle : ' + JSON.stringify(bC && { complet: bC.complet, anomalies: bC.anomalies }));
  const a11 = (F.lignes[L('t4')].achats || {})['tx:9800000011'] || {}, a12 = (F.lignes[L('t4')].achats || {})['tx:9800000012'] || {};
  ok(a11.montantIncertain === true, 'C · un prix en nombre sans devise n’est pas marqué incertain (l’app le poserait) : ' + JSON.stringify(a11));
  ok(bC && (bC.anomalies || []).some((x) => x.code === 'prix-non-pose'), 'C · le prix incertain n’est pas dit « vu, pas posé » : ' + JSON.stringify(bC && bC.anomalies));
  ok(a12.tx && a12.prixC == null && a12.totalC == null && a12.prixC !== 0, 'C · un prix absent est devenu un nombre : ' + JSON.stringify(a12));
  ok(bC && (bC.anomalies || []).some((x) => x.code === 'prix-pas-lu' && x.n === 1), 'C · « prix pas lu » pas dit : ' + JSON.stringify(bC && bC.anomalies));

  // ── D : refus au milieu ─────────────────────────────────────────────────────────────────────────
  const D = await lireBot(F, ext, 'souk.to', '/achats', ['https://souk.to/api/purchases/list?offset=0&limit=2']);
  const ld = D.P.win.__vrmTiersLecture();
  ok(ld.arret === 'refus-403' && (ld.listes || []).some((x) => /purchases/.test(x.chemin) && x.etat === 'partielle' && x.raison === 'refus-403'), 'D · un refus 403 ne rend pas la liste PARTIELLE : ' + JSON.stringify(ld));
  ok(Object.keys((F.lignes[L('t4')] || {}).achats || {}).some((k) => k === 'tx:9800000021') && Object.keys((F.lignes[L('t4')] || {}).achats || {}).some((k) => k === 'tx:9800000023'), 'D · le décalage (offset) n’a pas été suivi avant le refus');

  // ── E : le même achat dans deux bots ──────────────────────────────────────────────────────────
  const avantRendu = await F.ctx.tiersCompteRendu();
  SOUK_EN_PLUS = soukCmd(0, 'souk_a'); SOUK_EN_PLUS.transaction_id = 9600000005; SOUK_EN_PLUS.item_id = 8600000005;   // = une commande Kops
  F.bilans.length = 0;
  await lireBot(F, ext, 'souk.to', '/app/transactions', ['https://souk.to/api/transactions/orders?page=1']);
  SOUK_EN_PLUS = null;
  const bEs = F.bilans.filter((b) => b.source === 't4');
  const nouvE = bEs.reduce((t, b) => t + ((b.nouveaux && b.nouveaux.achats) || 0), 0), dejaE = bEs.reduce((t, b) => t + (((b.anomalies || []).find((x) => x.code === 'deja-ailleurs') || {}).n || 0), 0);
  ok(bEs.length && nouvE === 0 && dejaE === 1, 'E · un achat déjà lu sur Kops compté « nouveau » sur Souk : ' + JSON.stringify(bEs.map((b) => ({ nouveaux: b.nouveaux, anomalies: b.anomalies }))));
  const apresRendu = await F.ctx.tiersCompteRendu();
  ok(apresRendu.achats === avantRendu.achats, `E · le panneau compte deux fois un achat lu dans deux bots : ${avantRendu.achats} ⇒ ${apresRendu.achats}`);
  const kc = await imp('kopsCapte.js');
  const unis = kc.achatsDeLignesTiers([{ id: L('t3'), ...F.lignes[L('t3')] }, { id: L('t4'), ...F.lignes[L('t4')] }]) || {};
  ok(Object.keys(unis).filter((k) => k === 'tx:9600000005').length === 1 && Object.keys(unis).length === KOPS_N + Object.keys((F.lignes[L('t4')] || {}).achats || {}).length - 1, 'E · côté app, l’achat présent dans deux bots n’est pas UN achat : ' + Object.keys(unis).length);

  // ── F : un bot inconnu repéré ─────────────────────────────────────────────────────────────────
  const G = await fond(ext);
  const depuisVinted = sender('https://www.vinted.fr/items/123', 77);
  const ref = (hote, sorte, item) => G.envoyer({ from: 'vrm-bots', action: 'referent', hote, sorte, item }, depuisVinted);
  const r1 = await ref('app.bot-inconnu.io', 'article', '8900000001');
  await ref('app.bot-inconnu.io', 'article', '8900000001');   // le MÊME article : ne compte qu'une fois
  const r2 = await ref('app.bot-inconnu.io', 'article', '8900000002');
  ok(r1 && r1.repere === false && r2 && r2.repere === false && !G.j.notifs.length, 'F · repéré avant le seuil (2 articles différents) : ' + JSON.stringify([r1, r2, G.j.notifs]));
  const r3 = await ref('app.bot-inconnu.io', 'article', '8900000003');
  await ref('app.bot-inconnu.io', 'transaction', '');
  await attendre(30);
  ok(r3 && r3.neuf === true, 'F · pas repéré au 3e article différent : ' + JSON.stringify(r3));
  ok(G.j.notifs.filter((n) => /bot-inconnu\.io/.test(n.titre)).length === 1, 'F · « Outil d’achat repéré » pas dit UNE fois : ' + JSON.stringify(G.j.notifs));
  const ligneR = G.lignes[`harvest_${OWNER}_bots_reperes`];
  ok(ligneR && ligneR.domaines && ligneR.domaines['app.bot-inconnu.io'] && ligneR.domaines['app.bot-inconnu.io'].vus >= 4, 'F · le domaine repéré n’est pas noté : ' + JSON.stringify(ligneR));
  ok(ligneR && !/89000000\d\d/.test(JSON.stringify(ligneR)) && !/vinted\.fr\/items/.test(JSON.stringify(ligneR)), 'F · un n° d’article ou une adresse sort dans la ligne : ' + JSON.stringify(ligneR));
  for (const h of ['www.google.com', 'l.instagram.com', 'kops.gg', 'api.souk.to', '192.168.1.10']) for (let i = 0; i < 4; i++) await ref(h, 'article', '89100000' + i + '1');
  await attendre(20);
  ok(G.j.notifs.length === 1, 'F · un moteur, un réseau, une adresse IP ou un bot déjà lu « repéré » : ' + JSON.stringify(G.j.notifs.map((n) => n.titre)));
  const ailleurs = await G.envoyer({ from: 'vrm-bots', action: 'referent', hote: 'autre-bot.example', sorte: 'transaction' }, sender('https://autre-bot.example/x', 78));
  ok(ailleurs && ailleurs.ok === false, 'F · un signe venu d’ailleurs que vinted accepté : ' + JSON.stringify(ailleurs));
  const rep = typeof G.ctx.botsRepondre === 'function' ? await G.ctx.botsRepondre('app.bot-inconnu.io', true) : null;
  ok(rep && rep.ok && G.lignes[`harvest_${OWNER}_bots_reperes`] && G.lignes[`harvest_${OWNER}_bots_reperes`].domaines['app.bot-inconnu.io'].reponse === 'oui', 'F · SA réponse « oui » pas rangée : ' + JSON.stringify(rep));

  // ── L : la liste unique ──────────────────────────────────────────────────────────────────────
  const bots = await imp('bots.js');
  const outils = val(F, 'TIERS_OUTILS.map((o) => ({ code: o.code, motifs: o.motifs }))') || [];
  const via = val(F, 'VIA_OUTIL') || {}, noms = val(F, 'TIERS_NOMS') || {}, doms = val(F, 'TIERS_NOMS_DOMAINES') || [];
  const codesApp = bots.BOTS.flatMap((b) => b.codes).sort(), codesExt = outils.map((o) => o.code).sort();
  ok(JSON.stringify(codesApp) === JSON.stringify(codesExt), 'L · codes de src/bots.js ≠ TIERS_OUTILS : ' + JSON.stringify([codesApp, codesExt]));
  for (const b of bots.BOTS) {
    for (const c of b.codes) ok(via[c] === b.id, `L · VIA_OUTIL.${c} ≠ ${b.id}`);
    ok(noms[b.id] === b.nom, `L · TIERS_NOMS.${b.id} ≠ ${b.nom}`);
    for (const d of b.domaines) {
      ok(outils.some((o) => b.codes.includes(o.code) && o.motifs.includes(`https://${d}/*`) && o.motifs.includes(`https://*.${d}/*`)), `L · ${d} absent des motifs de ${b.codes}`);
      ok(doms.includes(d), `L · ${d} absent de TIERS_NOMS_DOMAINES (un bot déjà lu serait « repéré »)`);
      const man = JSON.parse(lire(ext, 'manifest.json'));
      ok((man.optional_host_permissions || []).includes(`https://${d}/*`), `L · ${d} absent du manifeste`);
      ok(bots.botDeHote('api.' + d) === b && bots.botDeHote(d) === b, `L · botDeHote(${d}) faux`);
    }
  }
  ok(doms.length === bots.BOTS.flatMap((b) => b.domaines).length, 'L · TIERS_NOMS_DOMAINES porte un domaine hors de src/bots.js');
  const nb = lire(ext, 'vrm-bilan.js');
  for (const c of codesApp) ok(new RegExp(`\\b${c}: '`).test(nb.slice(nb.indexOf('const NOMS'), nb.indexOf('const NOMS') + 200)), `L · vrm-bilan.js ne nomme pas ${c}`);
  ok(bots.botDeHote('kops.gg.evil.com') === null && bots.botDeHote('notkops.gg') === null, 'L · botDeHote accepte un faux domaine');
  return ko;
}

const MUTATIONS = [
  ['le budget compte encore les pages suivantes', 'tiers-forme.js', 'if (!t.suite) { if (lecture.budget <= 0)', 'if (true) { if (lecture.budget <= 0)'],
  ['le lien `next` ignoré', 'tiers-forme.js', 'if (ip.lien) { try {', 'if (false) { try {'],
  ['la page n° ignorée', 'tiers-forme.js', "const nom = paramValant(u, ip.page, 'page');", "const nom = '';"],
  ['le décalage ignoré', 'tiers-forme.js', "const nom = paramValant(u, ip.offset, 'offset');", "const nom = '';"],
  ['une liste sans suite sûre dite complète', 'tiers-forme.js', "if (!adr) ch = finir(s, 'partielle', plusDit ? 'nom-inconnu' : 'pas-su');", "if (!adr) ch = finir(s, 'complete');"],
  ['un refus laisse la liste « complète »', 'tiers-forme.js', "if (s.etat === 'en-cours') finir(s, 'partielle', raison);", "if (s.etat === 'en-cours') finir(s, 'complete');"],
  ['le relais perd l’état des listes', 'tiers-relais.js', '(Array.isArray(d.listes) ? d.listes : [])', '([])'],
  ['un achat d’un autre bot compté nouveau', 'background.js', "if (v === 'nouveau' && trace.ailleurs && ", "if (v === 'nouveau' && false && "],
  ['le panneau compte deux fois', 'background.js', 'if (!ids.some((x) => vus.has(x))) achats++;', 'achats++;'],
  ['les comptes lus en partie tus', 'background.js', 'if (lus < c.nbCommandes) out.push', 'if (false) out.push'],
  ['la couverture jamais dite', 'background.js', "if (partielles.length) return { complet: false,", "if (false) return { complet: false,"],
  ['« prix pas lu » tu', 'background.js', "if (sansPrix) anomalies.push", 'if (false) anomalies.push'],
  ['le bilan perd « complet »', 'background.js', "n.complet = b.complet === true ? true : b.complet === false ? false : null;", 'n.complet = null;'],
  ['repérage : moteurs et bots connus repérés', 'background.js', 'if (!h || BOTS_PAS_UN_OUTIL.test(h) || botsConnu(h))', 'if (!h)'],
  ['repérage dès le 1er signe', 'background.js', 'const repere = score >= BOTS_SEUIL;', 'const repere = score >= 1;'],
  ['repérage : les n° d’article sortent', 'background.js', "reponse: x.reponse || av.reponse || null };", "reponse: x.reponse || av.reponse || null, items: x.items };"],
  ['repérage : signe accepté hors vinted', 'background.js', "if (!/(?:^|\\.)vinted\\.[a-z.]{2,6}$/.test(ici)) return { ok: false, code: 'hote' };", ''],
  ['src/bots.js sans Souk', 'src:bots.js', "  Object.freeze({ id: 'souk',", "  false && Object.freeze({ id: 'souk',"],
  ['vrm-bilan.js sans Souk', 'vrm-bilan.js', ", t4: 'Souk' }", ' }'],
];
function copierArbre(ext, src) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'botstout-'));
  const de = path.join(d, 'ext'), ds = path.join(d, 'src');
  fs.cpSync(ext, de, { recursive: true, filter: (f) => !/\.(?:zip|png|woff2)$/.test(f) && !/pdf-lib/.test(f) });
  fs.mkdirSync(ds);
  for (const f of ['bots.js', 'kopsCapte.js', 'importAchatsCsv.js', 'receptionEmail.js']) if (fs.existsSync(path.join(src, f))) fs.copyFileSync(path.join(src, f), path.join(ds, f));
  // les imports de kopsCapte.js et voisins : on recopie src/ et api/_lib/ en entier (petits), comme l'arbre réel
  fs.cpSync(src, ds, { recursive: true, filter: (f) => !/\.(?:png|jpe?g|webp|mp4|woff2?)$/.test(f) });
  fs.cpSync(path.join(path.dirname(src), 'api'), path.join(d, 'api'), { recursive: true });
  return { d, de, ds };
}
async function main() {
  const i = process.argv.indexOf('--src');
  const base = i > 0 ? path.resolve(process.argv[i + 1]) : RACINE;
  const ext = path.join(base, 'vinted-sync-extension'), src = path.join(base, 'src');
  if (process.argv.includes('--mutations')) {
    let rouges = 0;
    for (const [nom, fichier, avant, apres] of MUTATIONS) {
      const { d, de, ds } = copierArbre(ext, src);
      const cible = fichier.startsWith('src:') ? path.join(ds, fichier.slice(4)) : path.join(de, fichier);
      let s = fs.readFileSync(cible, 'utf8');
      if (!s.includes(avant)) { console.log(`  ? mutation « ${nom} » : ancre introuvable`); fs.rmSync(d, { recursive: true, force: true }); continue; }
      fs.writeFileSync(cible, s.replace(avant, apres));
      let ko;
      try { ko = await juger(de, ds); } catch (e) { ko = ['exception : ' + (e && e.message)]; }
      fs.rmSync(d, { recursive: true, force: true });
      if (ko.length) { rouges++; console.log(`  ✓ mutation « ${nom} » ⇒ rouge (${String(ko[0]).slice(0, 140)})`); }
      else console.log(`  ✗ mutation « ${nom} » reste VERTE`);
    }
    console.log(`${rouges === MUTATIONS.length ? '✓' : '✗'} ${rouges}/${MUTATIONS.length} mutations rouges`);
    process.exit(rouges === MUTATIONS.length ? 0 : 1);
  }
  let ko;
  try { ko = await juger(ext, src); } catch (e) { ko = ['exception : ' + (e && e.stack)]; }
  if (ko.length) { console.log('✗ audit-bots-tout-lire'); for (const k of ko) console.log('  · ' + k); process.exit(1); }
  console.log('✓ audit-bots-tout-lire : Kops 70 pages lues jusqu’au bout (curseur), Souk (page n°, lien, décalage) ; comptes jamais mélangés, compte lu en partie dit ; forme changée ou refus ⇒ PARTIELLE, jamais complète ; prix pas lu ⇒ —, jamais 0 ; un achat dans deux bots compté une fois ; bot inconnu repéré une fois, noté sans rien de personnel ; liste unique des bots = l’extension');
  process.exit(0);
}
main();
