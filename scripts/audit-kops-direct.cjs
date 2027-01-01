#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// audit-kops-direct — KOPS EN DIRECT (1er janv. 2027, ext. `kopsdirect`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « sur Kops, on n'a pas besoin d'aller sur les onglets et ça capte tout. On a quand même les animations pour montrer ce qui
// est arrivé. Après ça doit bien être intégré dans les achats à relier. »
// Le VRAI background.js, le VRAI tiers-forme.js et le VRAI tiers-relais.js, sur un faux Kops en mémoire (valeurs INVENTÉES, champs
// mesurés — audit-kops-tout-ouvrir.cjs). La page est refermée au milieu, rouverte, déconnectée, laissée ouverte des jours.
//   A  la page se ferme au milieu : ce qui est lu est rangé, rien n'est dit « arrivé » ; rouverte le LENDEMAIN, la lecture va
//      jusqu'au bout sans doublon ; UN total, une fois ; aucun achat d'avant n'est annoncé comme nouveau (ni sonné)
//   B  ensuite un achat nouveau et un colis qui arrive au point sont annoncés UNE fois, par identité, avec titre et photo ; montrés ⇒
//      plus jamais (autre onglet, autre ouverture) ; pas montrés ⇒ rendus à la page suivante
//   C  « en livraison vers le point relais », « livrée », « retirée », « annulée » ne sont pas une arrivée
//   D  session expirée (401 à la lecture de ses listes) : dite une fois, rien d'effacé ; une route
//      annexe qui refuse pendant que les listes répondent ne dit rien ; reconnecté ⇒ levée, et la lecture REPREND (le tour est rendu)
//   E  un onglet laissé ouvert continue de transmettre après 2000 messages (le plafond est par heure)
//   F  une écriture ratée ⇒ rien n'est annoncé ; réussie ensuite ⇒ annoncé alors
//   G  la veille de l'app reconnaît les lignes de Kops (achats, liens, conversations, retours) ; aucune autre ligne privée
//   I  un AUTRE compte Kops : rien d'effacé, son passé rangé sous son nom sans être annoncé, son achat du jour annoncé
//   H  « au point » : l'extension (la carte) et l'app (« À retirer », son lieu) lisent la MÊME phrase de la même façon
// `--mutations` : chaque règle réaffaiblie ⇒ ROUGE.   `--src dossier` : un autre arbre (preuve sur le code d'avant).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');
const OWNER = '0a1b2c3d-6666-4444-8666-977788889999', AUTRE = '0a1b2c3d-7777-4444-8666-977788889999';
const L = `harvest_${OWNER}_achats_tiers_t3`;
const J = 86400000;
const attendre = (ms = 5) => new Promise((r) => setTimeout(r, ms));
const cmd = (i, o = {}) => ({ id: `${String(i).padStart(8, '0')}-aaaa-4bbb-8ccc-${String(i).padStart(12, '0')}`, transaction_id: 9720000000 + i, item_id: 8720000000 + i, title: o.titre || 'Banc article ' + i, price_amount: '30.00', price_currency: 'EUR',
  photo_url: `https://images1.vinted.net/t/banc${i}/f800/photo.jpeg`, account_name: 'kops_a', account_vinted_user_id: '71000001', status_title: o.etat || 'Commande livrée', ...(o.etat ? {} : { delivered_at: '2026-12-20T10:00:00Z' }), shipping: { carrier_code: 'mondial_relay', tracking_code: '9800000' + i, point_name: 'RELAIS BANC' } });
const K = (i) => 'tx:' + (9720000000 + i);

function page(dir, F, K0, { chemin = '/home', tab = 51 } = {}) {
  const posts = [], ecoutes = []; let ferme = false;
  const repondre = (url) => {
    const u = new URL(url); K0.demandes.push(u.pathname + u.search);
    const refus = (s) => ({ ok: false, status: s, url, headers: { get: () => 'application/json' }, text: async () => '{}', clone() { return this; } });
    const rendre = (c) => { const t = JSON.stringify(c); const o = { ok: true, status: 200, url, headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? 'application/json' : null) }, text: async () => t }; o.clone = () => ({ ...o }); return o; };
    if (u.pathname === '/api/annexe') return refus(401);
    if (K0.deconnecte) return refus(401);
    if (u.pathname === '/api/buying/accounts') return rendre([{ id: 'x', vinted_user_id: '71000001', username: 'kops_a' }]);
    if (u.pathname === '/api/buying/inbox/scroll') return rendre({ items: [], has_more: false, next_cursor: null });
    if (u.pathname === '/api/buying/orders/scroll') { const c = Number(u.searchParams.get('cursor') || 0); const fin = (c + 1) * 2 >= K0.cmds.length; if (K0.fermerA === c) { ferme = true; } return rendre({ items: K0.cmds.slice(c * 2, c * 2 + 2), has_more: !fin, next_cursor: fin ? null : String(c + 1) }); }
    return rendre({ id: 'moi' });
  };
  const H = F.ctx.Date;   // l'horloge du fond : la même pour la page
  const loc = new URL('https://kops.gg' + chemin);
  const win = { location: loc, fetch: async (u) => { if (ferme) return new Promise(() => {}); return repondre(String(u)); },
    postMessage: (d) => { posts.push(JSON.parse(JSON.stringify(d))); for (const e of ecoutes) e.f({ source: e.monde === 'page' ? interne : win, data: d }); }, addEventListener: (t, f) => { if (t === 'message') ecoutes.push({ f, monde }); } };
  let monde = 'page', interne = null; win.window = win; win.self = win;
  const vite = (f, ms) => { return setTimeout(() => { if (!ferme) f(); }, ms >= 60000 ? 2147483647 : 0); };
  const ctx = vm.createContext(Object.assign(win, { URL, JSON, Object, Array, Set, Map, Math, Number, String, Promise, Date: H, RegExp, setTimeout: vite, clearTimeout, btoa, encodeURIComponent, decodeURIComponent, console: { log() {} } }));
  vm.runInContext(fs.readFileSync(path.join(dir, 'tiers-forme.js'), 'utf8'), ctx); interne = vm.runInContext('window', ctx); monde = 'relais';
  const enVol = []; let recus = 0;
  const sender = { id: 'x', tab: { id: tab, url: loc.href }, frameId: 0, url: loc.href };
  const envoyer = (m, cb) => { recus++; const p = F.envoyer(JSON.parse(JSON.stringify(m)), sender).then((r) => { if (cb) cb(r); return r; }, () => { if (cb) cb(null); }); enVol.push(p); return p; };
  vm.runInContext(fs.readFileSync(path.join(dir, 'tiers-relais.js'), 'utf8'), vm.createContext({ window: win, chrome: { runtime: { id: 'x', lastError: null, sendMessage: envoyer } }, location: loc, JSON, Array, Number, String, Object, Date: H, console: { log() {} } }));
  const calme = async () => { let stable = 0, n = -1; for (let i = 0; i < 4000 && stable < 8; i++) { await attendre(2); await Promise.all(enVol.splice(0)); const l = win.__vrmTiersLecture(); if ((ferme || l.file === 0) && posts.length === n) stable++; else stable = 0; n = posts.length; } await Promise.all(enVol.splice(0)); await attendre(15); };
  return { win, calme, envoyer, posts, recus: () => recus };
}
async function fond(dir) {
  let decal = 0;
  const store = { vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'r', user_id: OWNER, email: 'vrm@banc.invalid', expires_at: Date.now() + 90 * J }, vrmAppareilId: '0123456789abcdef', vrmTiersMode: 'ouverture' };
  const F = faireFond({ src: path.join(dir, 'background.js'), permis: () => true, permisAccorde: () => true, store, vrm: (e) => (e.mode !== 'permis' ? null : { status: 200, body: { ok: true, plan: 'pro', quota: null } }), notifications: true, onglets: [{ id: 51, url: 'https://kops.gg/home', status: 'complete' }] });
  // Une horloge qui avance (le fond et la page partagent la même).
  const D0 = vm.runInContext("Date", F.ctx); const D = new Proxy(D0, { construct: (T, a) => (a.length ? new T(...a) : new T(T.now() + decal)), get: (T, k) => (k === 'now' ? () => T.now() + decal : T[k]) });
  F.ctx.Date = D;
  F.avancer = (ms) => { decal += ms; };
  F.ctx.chrome.tabs.query = async () => []; const enr = [];
  F.ctx.chrome.scripting.registerContentScripts = async (l) => { enr.length = 0; enr.push(...JSON.parse(JSON.stringify(l))); };
  F.ctx.chrome.scripting.getRegisteredContentScripts = async () => enr; F.ctx.chrome.scripting.unregisterContentScripts = async () => { enr.length = 0; }; F.ctx.chrome.scripting.executeScript = async () => [];
  F.arrivees = []; F.ctx.chrome.tabs.sendMessage = (id, m, cb) => { if (m && m.action === 'arrivees') F.arrivees.push({ tab: id, l: JSON.parse(JSON.stringify(m.liste)) }); if (cb) cb(); };
  const r = await F.envoyer({ from: 'vrm-tiers-page', action: 'activer' }, { id: 'x', url: 'chrome-extension://x/tiers.html', tab: { id: 3, url: 'chrome-extension://x/tiers.html' } });
  F.allume = !!(r && r.ok); return F;
}
const annonces = (F) => [...new Map(F.arrivees.flatMap((x) => x.l).map((x) => [x.k, x])).values()];
const nAchats = (F) => Object.keys(((F.lignes[L] || {}).achats) || {}).length;
const local = async (F, k) => (await F.ctx.chrome.storage.local.get(k))[k];

async function juger(ext, src) {
  const ko = []; const ok = (c, m, d) => { if (!c) ko.push(m + (d === undefined ? '' : ' : ' + JSON.stringify(d).slice(0, 300))); };
  const F = await fond(ext); ok(F.allume, 'Kops ne s’allume pas');
  const lireMoi = (pg) => pg.win.fetch('https://api.kops.gg/api/moi');
  // ── A ──
  const KA = { demandes: [], cmds: [1, 2, 3, 4, 5, 6].map((i) => cmd(i)).concat([cmd(7, { etat: 'Colis en route' }), cmd(8, { etat: 'Colis en route' })]), fermerA: 1 };
  let P = page(ext, F, KA); await lireMoi(P); await P.calme();
  const n1 = nAchats(F); ok(n1 > 0 && n1 < 8, 'A · fermée au milieu : ce qui était lu n’est pas rangé, ou tout l’est', n1);
  ok(!annonces(F).length, 'A · une première lecture coupée annonce déjà des « arrivées »', annonces(F));
  F.avancer(20 * 3600000); delete KA.fermerA;
  P = page(ext, F, KA); await lireMoi(P); await P.calme();
  ok(nAchats(F) === 8, 'A · rouverte, la lecture ne va pas jusqu’au bout ou double', nAchats(F));
  const a1 = annonces(F); ok(a1.length === 1 && a1[0].sorte === 'premier' && a1[0].n === 8, 'A · pas UN total (8 achats) à la fin de la première lecture, ou des achats d’avant annoncés nouveaux', a1);
  const notif = (await local(F, 'vrmTiersNotif')) || {}; ok(!Object.values(notif).some((x) => x && x.ids && x.ids.length), 'A · les achats d’avant sonnent au téléphone le lendemain', notif);
  await P.envoyer({ from: 'vrm-tiers', action: 'arrivees-vues', cles: a1.map((x) => x.k) });
  // ── B ──
  F.arrivees.length = 0; F.avancer(2 * 3600000);
  KA.cmds = [cmd(9, { etat: 'Colis en route', titre: 'Banc achat neuf' }), ...KA.cmds.map((c) => (c.transaction_id === 9720000007 ? cmd(7, { etat: 'Le colis est disponible au point relais' }) : c.transaction_id === 9720000008 ? cmd(8, { etat: 'Arrivé à l’agence, en livraison vers le point relais' }) : c))];
  P = page(ext, F, KA, { tab: 52 }); await lireMoi(P); await P.calme();
  let b = annonces(F);
  const na = b.find((x) => x.sorte === 'achat'), co = b.find((x) => x.sorte === 'colis');
  ok(b.length === 2 && na && na.k === 'achat:' + K(9) && na.titre === 'Banc achat neuf' && co && co.k === 'colis:' + K(7), 'B · pas exactement 1 achat nouveau et 1 colis arrivé, par identité', b);
  ok(na && /banc9/.test(na.photo) && co && /banc7/.test(co.photo), 'B · sans la photo de l’article', b);
  ok(F.arrivees.every((x) => x.tab === 52), 'B · dit ailleurs que sur la page qui l’a lu', F.arrivees);
  // pas montré ⇒ rendu à la page suivante ; montré ⇒ plus jamais
  let r = await P.envoyer({ from: 'vrm-tiers', action: 'arrivees' }); ok(r && r.ok && r.liste.length === 2, 'B · pas encore montrées, elles ne sont pas rendues à la page suivante', r);
  await P.envoyer({ from: 'vrm-tiers', action: 'arrivees-vues', cles: [co && co.k, na && na.k] });
  r = await P.envoyer({ from: 'vrm-tiers', action: 'arrivees' }); ok(r && r.ok && r.liste.length === 0, 'B · déjà montrées, elles reviennent', r);
  F.arrivees.length = 0; P = page(ext, F, KA, { tab: 53 }); await lireMoi(P); await P.calme(); ok(!annonces(F).length, 'B · une relecture identique réannonce', annonces(F));
  // ── C ──
  F.arrivees.length = 0;
  KA.cmds = KA.cmds.map((c) => (c.transaction_id === 9720000008 ? cmd(8, { etat: 'Commande annulée' }) : c.transaction_id === 9720000009 ? cmd(9, { etat: 'Commande livrée au point relais' }) : c));
  P = page(ext, F, KA); await lireMoi(P); await P.calme(); ok(!annonces(F).length, 'C · annulée ou livrée annoncée « arrivée »', annonces(F));
  const ach = F.lignes[L].achats; ok(/annul/i.test(JSON.stringify(ach[K(8)])) && /livr/i.test(JSON.stringify(ach[K(9)])), 'C · l’état annulé ou livré pas rangé', [ach[K(8)], ach[K(9)]]);
  // ── D ──
  const avantD = JSON.stringify(F.lignes[L].achats); F.arrivees.length = 0;
  P = page(ext, F, KA); await lireMoi(P); await P.win.fetch('https://api.kops.gg/api/annexe'); await P.calme();
  ok(!(await local(F, 'vrmTiersDeco')) && !annonces(F).length, 'D · une route annexe refuse, les listes répondent : « session expirée » dit à tort', annonces(F));
  KA.deconnecte = true; P = page(ext, F, KA); await P.win.fetch('https://api.kops.gg/api/moi'); await P.calme();
  ok(!!(await local(F, 'vrmTiersDeco')), 'D · tout répond 401 : la session expirée n’est pas notée'); ok(annonces(F).filter((x) => x.sorte === 'deco').length === 1, 'D · la session expirée n’est pas dite (une fois)', annonces(F));
  await P.envoyer({ from: 'vrm-tiers', action: 'arrivees-vues', cles: annonces(F).map((x) => x.k) }); F.arrivees.length = 0;
  P = page(ext, F, KA); await P.win.fetch('https://api.kops.gg/api/buying/orders/scroll?limit=50'); await P.calme(); ok(!annonces(F).length, 'D · redite à chaque page', annonces(F));
  ok(JSON.stringify(F.lignes[L].achats) === avantD, 'D · la session expirée a changé les achats rangés');
  F.avancer(3600000); delete KA.deconnecte; KA.cmds = [cmd(10, { etat: 'Colis en route' }), ...KA.cmds];
  P = page(ext, F, KA); await lireMoi(P); await P.calme();
  ok(!(await local(F, 'vrmTiersDeco')) && !!F.lignes[L].achats[K(10)], 'D · reconnecté : la lecture ne reprend pas', { deco: await local(F, 'vrmTiersDeco'), n: nAchats(F) });
  // ── F ── (avant E : E use la page)
  F.arrivees.length = 0; KA.cmds = [cmd(11, { etat: 'Colis en route' }), ...KA.cmds];
  const pause = F.ctx.Date.now() + 60000; await F.ctx.chrome.storage.local.set({ vrmTiersLignesPause: { jusqua: pause } });
  P = page(ext, F, KA); await lireMoi(P); await P.calme(); ok(!annonces(F).length && !F.lignes[L].achats[K(11)], 'F · annoncé alors que rien n’est écrit', annonces(F));
  F.avancer(120000); P = page(ext, F, KA); await lireMoi(P); await P.calme();
  ok(!!F.lignes[L].achats[K(11)] && annonces(F).some((x) => x.k === 'achat:' + K(11)), 'F · l’écriture réussie ensuite n’annonce pas l’achat', annonces(F));
  // ── E ──
  const E0 = P.recus(); for (let i = 0; i < 2100; i++) P.win.postMessage({ __vrmTiersAchats1: 1, ailleurs: 'banc.invalid', ...Object.fromEntries([[etiquette(ext), 1]]) });
  await P.calme(); const E1 = P.recus(); ok(E1 - E0 <= 2000, 'E · le plafond par heure n’existe plus', E1 - E0);
  F.avancer(3700000); KA.cmds = [cmd(12, { etat: 'Colis en route' }), ...KA.cmds]; await P.win.fetch('https://api.kops.gg/api/buying/orders/scroll?limit=50'); await P.calme();
  ok(!!F.lignes[L].achats[K(12)], 'E · un onglet laissé ouvert ne transmet plus rien après 2000 messages');
  // ── G ──
  const tr = await import(pathToFileURL(path.join(src, 'tempsReel.js')).href + '?v=' + Math.random());
  const q = (id) => (tr.quoiDe(id) || {}).quoi || null;
  ok(q(L) === 'achatstiers' && q(`harvest_${OWNER}_achats_liens`) === 'achatstiers' && q(`harvest_${OWNER}_messages_tiers_t3`) === 'messagestiers' && q(`harvest_${OWNER}_retours_tiers_t3`) === 'retours' && q(`harvest_${OWNER}_bordretour_tiers_12345678`) === 'retours', 'G · la veille de l’app ne connaît pas une ligne de Kops', [q(L), q(`harvest_${OWNER}_achats_liens`), q(`harvest_${OWNER}_messages_tiers_t3`), q(`harvest_${OWNER}_retours_tiers_t3`)]);
  ok(q(`harvest_${AUTRE}_forme_tiers_t3`) === null, 'G · la ligne de forme signalée pour rien');
  // ── I ── un AUTRE compte Kops sur le même navigateur : rien de perdu, son passé rangé sans être annoncé, son achat du jour annoncé
  { F.arrivees.length = 0; const avI = Object.keys(F.lignes[L].achats); const vieux = new F.ctx.Date(F.ctx.Date.now() - 40 * J).toISOString(), frais = new F.ctx.Date(F.ctx.Date.now() - 3600000).toISOString();
    const de = (i, quand, etat) => Object.assign(cmd(i, { etat, titre: 'Banc autre ' + i }), { account_name: 'kops_z', account_vinted_user_id: '71000009', created_at: quand });
    const KB = { demandes: [], cmds: [de(61, frais, 'Colis en route'), de(62, vieux, 'Commande livrée'), de(63, vieux, 'Commande livrée'), de(64, vieux, 'Commande livrée')] };
    P = page(ext, F, KB, { tab: 77 }); await lireMoi(P); await P.calme();
    const ap = F.lignes[L].achats; ok(avI.every((k) => ap[k]), 'I · un autre compte Kops a effacé des achats rangés', avI.filter((k) => !ap[k]));
    ok([61, 62, 63, 64].every((i) => ap[K(i)] && ap[K(i)].compte === 'kops_z'), 'I · ses achats pas rangés sous SON compte', [61, 62].map((i) => ap[K(i)]));
    const an = annonces(F).filter((x) => /972000006/.test(x.k)); ok(an.length === 1 && an[0].k === 'achat:' + K(61), 'I · son passé annoncé « nouvel achat », ou son achat du jour tu', [ap[K(62)], an]); }
  // ── H ──
  const ia = await import(pathToFileURL(path.join(src, 'importAchatsCsv.js')).href + '?v=' + Math.random());
  for (const [f, veut] of [['Le colis est disponible au point relais', 1], ["La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais", 1], ['Prêt à être retiré', 1], ['Colis en livraison vers le point relais', 0], ['Colis déposé au point relais par le vendeur', 0], ['Commande livrée au point relais', 0], ['Commande annulée', 0], ['Colis en route', 0], ['Zorglub neuf', 0]]) {
    const r = { cle: 'tx:1', tx: '1', via: 'kops', formulation: f, point: 'RELAIS BANC', suivi: '98', items: [] };
    const app = (ia.suiviDeRec(r) || {}).status === 'available', ex = typeof F.ctx.tiersAuRelais === 'function' ? F.ctx.tiersAuRelais(r) : null;
    ok(app === !!veut && ex === !!veut, `H · « ${f} » : app ${app}, extension ${ex}`);
    const o = ia.commandeDeRec(r); ok(f === 'Zorglub neuf' || o._etatKops !== 'inconnu', `H · « ${f} » affiché « État inconnu »`);
  }
  return ko;
}
function etiquette(ext) { const m = /const ETIQ_A = '([^']+)'/.exec(fs.readFileSync(path.join(ext, 'tiers-relais.js'), 'utf8')); return m ? m[1] : '__vrmTiersAchats1'; }
const MUTATIONS = [
  ['la première lecture annoncée', 'background.js', 'const tiersPremiere = (o) => !!(o.debut', 'const tiersPremiere = (o) => !!(0 && o.debut'],
  ['la première lecture bornée à 45 min', 'background.js', 'const TIERS_PREMIERE_MAX_MS = 24 * 3600000;', 'const TIERS_PREMIERE_MAX_MS = 45 * 60000;'],
  ['montrées, elles reviennent', 'background.js', 'for (const k of ks) v.vus[k] = t;', ''],
  ['« vers le point relais » = arrivé', 'background.js', '|en route|en livraison|vers le|achemin|transit|', '|en route|'],
  ['une arrivée jamais vue', 'background.js', "if (avant && tiersAuRelais(neuf) && !tiersAuRelais(avant)) montre('colis');", ''],
  ['annoncé sans écriture', 'background.js', 'if (r && r.ok && r.arrivees && r.arrivees.length) return', 'if (r && r.ok) return tiersArriveesPoser(OWNERX, outil.code, [], 1); if (0) return'],
  ['le 401 tu', 'tiers-forme.js', 'if (rep && rep.status === 401) direSession();', ''],
  ['n’importe quel 401 de la page suffit', 'tiers-forme.js', '              if (!r || !r.ok) return;\n', '              if (r && r.status === 401) direSession();\n              if (!r || !r.ok) return;\n'],
  ['la levée après le tour', 'background.js', "if (d && (d.code || 't3') === outil.code) { await chrome.storage.local.remove(TIERS_DECO);", "if (0) { await chrome.storage.local.remove(TIERS_DECO);"],
  ['le plafond à vie', 'tiers-relais.js', 'if (Date.now() - naDepuis >= 3600000) { na = 0; naDepuis = Date.now(); }', ''],
  ['au point, jamais un lieu', 'importAchatsCsv.js', "|| phraseAuPoint(phraseVintedDe(rec, ek)) ", ''],
  ['phrase de Vinted « inconnue »', 'kopsEtats.js', " && !(e && e.etat === 'inconnu')", ''],
  ['le passé d’un autre compte annoncé', 'background.js', 'return lu > 0 && Number.isFinite(t) && t < lu - TIERS_PASSE_MS;', 'return false;'],
  ['la veille aveugle', 'tempsReel.js', "  [/^harvest_[0-9a-f-]{36}_(?:achats_tiers_t[134]|achats_liens)$/, 'achatstiers'],", ''],
];
async function main() {
  const i = process.argv.indexOf('--src'); const base = i > 0 ? path.resolve(process.argv[i + 1]) : RACINE;
  const ext = path.join(base, 'vinted-sync-extension'), src = path.join(base, 'src');
  const lancer = async (e, s) => { try { return await juger(e, s); } catch (x) { return ['exception : ' + (x && x.stack)]; } };
  if (process.argv.includes('--mutations')) {
    let rouges = 0;
    for (const [nom, f, a, b] of MUTATIONS) {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kopsdirect-')); const de = path.join(d, 'vinted-sync-extension'), ds = path.join(d, 'src');
      fs.cpSync(ext, de, { recursive: true, filter: (x) => !/\.(?:zip|png|woff2)$/.test(x) }); fs.cpSync(src, ds, { recursive: true, filter: (x) => !/\.(?:png|jpe?g|webp|mp4|woff2?)$/.test(x) });
      const c = path.join(fs.existsSync(path.join(ds, f)) ? ds : de, f), t = fs.readFileSync(c, 'utf8');
      if (!t.includes(a)) { console.log(`  ✗ mutation « ${nom} » : ancre introuvable`); fs.rmSync(d, { recursive: true, force: true }); continue; }
      fs.writeFileSync(c, t.replace(a, b)); const ko = await lancer(de, ds); fs.rmSync(d, { recursive: true, force: true });
      if (ko.length) { rouges++; console.log(`  ✓ mutation « ${nom} » ⇒ rouge (${ko[0].slice(0, 130)})`); } else console.log(`  ✗ mutation « ${nom} » reste VERTE`);
    }
    console.log(`${rouges === MUTATIONS.length ? '✓' : '✗'} ${rouges}/${MUTATIONS.length} mutations rouges`); process.exit(rouges === MUTATIONS.length ? 0 : 1);
  }
  const ko = await lancer(ext, src);
  if (ko.length) { console.log('✗ audit-kops-direct'); for (const k of ko) console.log('  · ' + k); process.exit(1); }
  console.log('✓ audit-kops-direct : page fermée au milieu reprise sans doublon, session expirée dite puis levée, arrivées annoncées une fois par identité après l’écriture, onglet jamais muet, veille de l’app au courant');
  process.exit(0);
}
main();
