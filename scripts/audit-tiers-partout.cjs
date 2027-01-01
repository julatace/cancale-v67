#!/usr/bin/env node
// audit-tiers-partout — Julien, 27 déc. au soir : « que la capture parte quelle que soit la page où je suis chez l'outil », Kops ET Souk.
// Souk (30 déc. : à la place de l'ancien 2e outil, retiré) : AUCUNE forme mesurée ⇒ VRM n'invente aucune adresse ; il redemande seulement celle que LA PAGE a déjà demandée et dont des achats SÛRS sont
// sortis. Le VRAI tiers-forme.js et le VRAI tiers-relais.js, le vrai `tiersAdressesApprises` du fond, deux pages inventées
// de l'outil et un stockage d'extension partagé.
//   A la page Achats : l'adresse est apprise (sans curseur, la sorte de session, JAMAIS un jeton) ; une liste de ventes, une page du milieu : non
//   B une autre page : redemandée une fois, GET, avec la session du navigateur ⇒ les achats arrivent ; la page l'a déjà lue ⇒ rien de plus
//   C une session portée par un en-tête : rien ne part sans une lecture de la page au même hôte ; elle est alors reprise telle quelle
//   D rien d'appris ⇒ RIEN n'est demandé ; une adresse d'un autre domaine, d'écriture ou avec un jeton ⇒ refusée ; un 404 se tait, un 403 arrête
//   E Kops (sa liste est mesurée) n'apprend rien ; `--mutations`
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const D = path.join(__dirname, '..', 'vinted-sync-extension'), S = { forme: fs.readFileSync(path.join(process.env.AUDIT_EXT || D, 'tiers-forme.js'), 'utf8'), relais: fs.readFileSync(path.join(process.env.AUDIT_EXT || D, 'tiers-relais.js'), 'utf8'), fond: fs.readFileSync(path.join(process.env.AUDIT_EXT || D, 'background.js'), 'utf8') };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const LISTE = 'https://api.souk.to/v1/purchases?account=7';
const cmd = (n) => ({ transaction_id: 9300000000 + n, title: 'Article ' + n, status: 'in_delivery', ordered_at: '2026-12-20T10:00:00Z', price: { amount: '12.00', currency_code: 'EUR' }, item_id: 8300000000 + n, role: 'buyer' });
function ouvrir(src, magasin, { hote = 'souk.to', chemin = '/home', statut = 200, xhr = false } = {}) {
  const demandes = [], envois = [], ecoutes = [];
  const rep = (a, init) => { const u = new URL(String(a && a.url ? a.url : a)); demandes.push({ u: u.href, m: (init && init.method) || 'GET', jeton: !!(init && init.headers && init.headers.Authorization), c: init && init.credentials });
    const st = /purchases|orders/.test(u.pathname) ? statut : 200, d = /purchases|orders/.test(u.pathname) ? { purchases: [cmd(1), cmd(2)], has_more: false } : { ok: true }, t = JSON.stringify(d), o = { ok: st === 200, status: st, headers: { get: () => 'application/json' }, text: async () => t }; o.clone = () => ({ ...o }); return o; };
  const win = { location: new URL('https://' + hote + chemin), fetch: async (a, i) => rep(a, i), postMessage: (d) => { const data = JSON.parse(JSON.stringify(d)); for (const [f, soi] of [...ecoutes]) f({ source: soi(), data }); }, addEventListener: (t, f) => { if (t === 'message') ecoutes.push([f, enPage ? () => soiPage : () => win]); } };
  let enPage = true, soiPage = null;   // `window` vu de chaque monde (dans la page, le contexte lui-même)
  win.window = win; win.self = win; const g = { URL, JSON, Object, Array, Set, Map, Math, Number, String, Promise, Date, RegExp, clearTimeout, btoa, console: { log() {} }, setTimeout: (f, ms) => setTimeout(f, ms >= 60000 ? 2147483647 : ms > 5000 ? 25 : 0) };
  if (xhr) { const X = function () { this.l = []; }; X.prototype = { open() {}, setRequestHeader() {}, addEventListener(t, f) { this.l.push(f); }, send() { const r = rep(this.__vrmTiers.url, { method: 'GET', credentials: 'xhr' }); this.status = 200; this.responseType = ''; this.responseText = ''; this.getResponseHeader = () => 'application/json'; r.text().then((t) => { this.responseText = t; for (const f of this.l) f(); }); } }; win.XMLHttpRequest = X; }
  const cx = vm.createContext(Object.assign(win, g)); soiPage = vm.runInContext('window', cx); vm.runInContext(src.forme, cx); enPage = false;
  // Le fond : sa section d'adresses, exécutée telle quelle.
  const d0 = src.fond.indexOf("const TIERS_ADRESSES = '"), F = vm.createContext({ ...g, noterDiag() {}, tiersEnService: async () => true, TIERS_OFFRE_20: ['t1', 't3', 't4'], tiersDansOffre: async () => ({ etat: 'oui' }), tiersOutilDe: (h) => (/(^|\.)(souk\.to|kops\.gg)$/.test(h) ? { code: 't4' } : null),
    chrome: { runtime: { id: 'x' }, storage: { local: { get: async (k) => ({ [k]: magasin[k] === undefined ? undefined : JSON.parse(JSON.stringify(magasin[k])) }), set: async (o) => { Object.assign(magasin, JSON.parse(JSON.stringify(o))); } } } } });
  if (d0 > 0) vm.runInContext(src.fond.slice(d0, src.fond.indexOf('const TIERS_MSGS =', d0)) + ';globalThis.TA = tiersAdressesApprises;', F);
  const SENDER = { id: 'x', tab: { id: 1, url: 'https://' + hote + chemin }, frameId: 0 };
  const chrome = { runtime: { id: 'x', lastError: null, sendMessage: (m, cb) => { const n = JSON.parse(JSON.stringify(m)); envois.push(n); if (/^adresses?$/.test(n.action)) { if (F.TA) F.TA(n, SENDER).then(cb, () => cb({ ok: false })); return; } if (cb) cb({ ok: true }); } } };
  vm.runInContext(src.relais, vm.createContext({ ...g, window: win, location: win.location, chrome }));
  const calme = async () => { for (let i = 0, n = -1, s = 0; i < 400 && s < 14; i++) { await attendre(5); if (demandes.length === n) s++; else { s = 0; n = demandes.length; } } };
  return { win, demandes, envois, calme, achats: () => new Set(envois.filter((m) => m.action === 'achats').flatMap((m) => m.achats.map((a) => a.tx))) };
}
const appris = (m, d = 'souk.to') => ((m.vrmTiersAdresses || {})[d] || []);
async function juger(src) {
  const ko = [], ok = (c, m) => { if (!c) ko.push(m); }; let m = {};
  { const P = ouvrir(src, m, { chemin: '/purchases' }); await P.win.fetch(LISTE + '&cursor=abc', { credentials: 'include' }); await P.calme();
    ok(P.achats().size === 2, 'A · la page Achats : ' + P.achats().size + ' achats sur 2'); ok(appris(m).length === 1 && appris(m)[0].u === LISTE && appris(m)[0].s === 'simple' && appris(m)[0].c === 'include', 'A · adresse apprise : ' + JSON.stringify(appris(m)));
    const n = P.demandes.length; await P.calme(); ok(P.demandes.length === n && n === 1, 'B · la page l’a lue : rien de plus à demander (' + n + ')'); }
  { const P = ouvrir(src, m); await P.calme(); ok(P.achats().size === 2, 'B · sur une autre page de Souk : ' + P.achats().size + ' achats lus sur 2');
    ok(P.demandes.length === 1 && P.demandes[0].u === LISTE && P.demandes[0].m === 'GET' && P.demandes[0].c === 'include', 'B · demandes : ' + JSON.stringify(P.demandes)); }
  { const P = ouvrir(src, m, { chemin: '/purchases' }); await P.win.fetch(LISTE, { credentials: 'include' }); await P.calme(); ok(P.demandes.length === 1, 'B · la page l’a lue elle-même et VRM l’a redemandée (' + P.demandes.length + ')'); }
  { const t = {}; const P = ouvrir(src, t, { chemin: '/purchases' }); await P.win.fetch(LISTE, { headers: { Authorization: 'Bearer secret-du-banc' } }); await P.calme();
    ok(appris(t).length === 1 && appris(t)[0].s === 'jeton' && !JSON.stringify(t).includes('secret-du-banc'), 'C · un jeton rangé, ou la sorte perdue : ' + JSON.stringify(t));
    const Q = ouvrir(src, t); await Q.calme(); ok(Q.demandes.length === 0, 'C · demandée sans la session de la page : ' + JSON.stringify(Q.demandes));
    await Q.win.fetch('https://api.souk.to/v1/me', { headers: { Authorization: 'Bearer secret-du-banc' } }); await Q.calme(); ok(Q.demandes.length === 2 && Q.demandes[1].u === LISTE && Q.demandes[1].jeton && Q.achats().size === 2, 'C · la façon de demander de la page n’est pas reprise : ' + JSON.stringify(Q.demandes)); }
  { const P = ouvrir(src, {}); await P.win.fetch('https://api.souk.to/v1/me', { credentials: 'include' }); await P.calme(); ok(P.demandes.length === 1, 'D · rien d’appris, et une adresse INVENTÉE est demandée : ' + JSON.stringify(P.demandes));
    const t = {}, Q = ouvrir(src, t, { chemin: '/purchases' }); await Q.win.fetch(LISTE + '&page=3', { credentials: 'include' }); await Q.win.fetch(LISTE + '&token=abcdef', { credentials: 'include' }); await Q.calme(); ok(!appris(t).length, 'A · une page du milieu ou une adresse à jeton est apprise : ' + JSON.stringify(appris(t)));
    const F = { vrmTiersAdresses: { 'souk.to': [{ u: 'https://api.autre-banc.net/v1/purchases', s: 'simple', c: 'include', at: Date.now() }, { u: 'https://api.souk.to/v1/purchases/buy', s: 'simple', c: 'include', at: Date.now() }, { u: LISTE, s: 'simple', c: 'include', at: Date.now() - 90 * 864e5 }] } }, Z = ouvrir(src, F); await Z.calme(); ok(!Z.demandes.length, 'D · autre domaine, achat, ou adresse trop vieille demandée : ' + JSON.stringify(Z.demandes)); }
  { const P = ouvrir(src, m, { statut: 404 }); await P.calme(); ok(P.demandes.length === 1 && !P.win.__vrmTiersLecture().arret, 'D · un 404 n’est pas muet : ' + P.win.__vrmTiersLecture().arret);
    const Q = ouvrir(src, m, { statut: 403 }); await Q.calme(); ok(Q.win.__vrmTiersLecture().arret === 'refus-403', 'D · un 403 n’arrête pas tout'); }
  { const t = {}, P = ouvrir(src, t, { chemin: '/purchases', xhr: true }), x = new P.win.XMLHttpRequest(); x.open('GET', LISTE); x.withCredentials = true; x.send(); await P.calme(); ok(appris(t).length === 1 && appris(t)[0].s === 'xhr' && appris(t)[0].c === 'include', 'A · une page qui demande par XMLHttpRequest : ' + JSON.stringify(appris(t))); 
    const Q = ouvrir(src, t); await Q.calme(); ok(Q.achats().size === 2 && Q.demandes.length === 1, 'B · apprise par XMLHttpRequest, pas redemandée : ' + JSON.stringify(Q.demandes));
    const R = ouvrir(src, t, { statut: 401 }); await R.calme(); ok(R.demandes.length === 1 && !R.win.__vrmTiersLecture().arret, 'C · un essai refusé (401) arrête la lecture de la page : ' + R.win.__vrmTiersLecture().arret);
    const T = ouvrir(src, t); await T.calme(); ok(!T.demandes.length, 'C · une adresse refusée est redemandée : ' + JSON.stringify(T.demandes)); }
  { const t = {}, P = ouvrir(src, t, { hote: 'kops.gg', chemin: '/purchases' }); await P.win.fetch('https://api.kops.gg/api/buying/orders/scroll?limit=50', { credentials: 'include' }); await P.calme(); ok(!appris(t, 'kops.gg').length, 'E · Kops a appris une adresse : ' + JSON.stringify(t)); }
  return ko;
}
const MUT = [['forme', 'jamais apprise', 'apprendreAdresse(url);   //', ';   //'], ['forme', 'redemandée même si la page l’a lue', 'if (routes.has(cle)) return;   // la page', '// la page'], ['forme', 'sans la session de la page', "a.s !== 'jeton' ? (adr)", 'true ? (adr)'], ['forme', 'la page du milieu apprise', 'if (Number(u.searchParams.get(k)) > 1) return;', ''],
  ['forme', 'le curseur gardé', 'u.searchParams.delete(k);\n      for', ';\n      for'], ['forme', 'le jeton dit simple', ": 'jeton', c: ['include'", ": 'simple', c: ['include'"], ['forme', 'un 404 arrête', 'enfiler(cle, u.href, false, true);', 'enfiler(cle, u.href, false, false);'], ['forme', 'XHR ignoré', "=== 'GET') noterDemande(new URL(String(i.url)", "=== 'JAMAIS') noterDemande(new URL(String(i.url)"],
  ['fond', 'un jeton dans l’adresse gardé', '/@|token|secret|password|apikey|api_key|signature/i.test(u.href)', 'false'], ['fond', 'trop vieille', 't - Number(x.at) < TIERS_ADRESSES_MS', 'true'], ['fond', 'un essai refusé redemandé', '!x.refus && ', ''], ['forme', 'un essai refusé arrête la page', 'if (r.essai && rep', 'if (false && rep'], ['forme', 'Kops apprend', 'if (LM || !v || !routeLisible(u)) return;', 'if (!v || !routeLisible(u)) return;']];
(async () => {
  const ko = await juger(S); for (const m of ko) console.log('✗ ' + m); let f = 0;
  if (process.argv.includes('--mutations')) for (const [k, nom, a, b] of MUT) { if (!S[k].includes(a)) { console.log('✗ mutation introuvable : ' + nom); f++; continue; } const r = await juger({ ...S, [k]: S[k].replace(a, b) }).catch(() => ['a levé']); console.log((r.length && r[0] !== 'a levé' ? '✓ rouge : ' : '✗ reste vert : ') + nom); if (!r.length || r[0] === 'a levé') f++; }
  if (ko.length || f) process.exit(1);
  console.log('✓ audit-tiers-partout : les achats de l’outil lus depuis n’importe quelle page, aucune adresse inventée, aucun jeton gardé'); process.exit(0);
})();
