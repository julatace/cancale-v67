#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LECTURES D'AVANCE » (19 déc., ventes-rapide) — src/lecturesAvance.js EXÉCUTÉ (pas lu) avec un faux réseau.
//  Ce qu'il tient : une lecture d'avance ne sert QUE la même demande (adresse, jeton, en-têtes), UNE fois ; un raté n'est
//  jamais rendu (l'app relance la sienne) ; une écriture, un signal, le délai la jettent ; rien ne part sans session valide,
//  sans double vérification passée ni ouverture déjà faite ; une adresse qui change n'est jamais apprise ; un autre vendeur
//  ne reçoit jamais la lecture d'un autre. `node scripts/audit-lectures-avance.cjs`
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { pathToFileURL } = require('url');
let ok = 0, ko = 0;
const dit = (c, m) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m); };
const BASE = 'https://exemple.supabase.co';
const U1 = BASE + '/rest/v1/vinted_accounts?select=id,login&owner=eq.u1';
const U2 = BASE + '/rest/v1/app_data?id=eq.main&select=data';
const UDATE = BASE + '/rest/v1/app_data?id=like.email_*&received_at=gt.%222026-12-19T06%3A00%3A00Z%22';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jeton = (aal) => b64({ alg: 'none' }) + '.' + b64({ sub: 'u1', ...(aal ? { aal } : {}) }) + '.x';
const memoire = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
const T0 = 1_000_000_000_000;

(async () => {
  global.atob = global.atob || ((s) => Buffer.from(s, 'base64').toString('binary'));
  const L = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'lecturesAvance.js')).href);
  const sess = (o = {}) => JSON.stringify({ access_token: o.tok || jeton(null), expires_at: o.exp != null ? o.exp : T0 + 3600e3, totp: o.totp !== undefined ? o.totp : [], user: { id: o.uid || 'u1' } });
  const traces = { vrm_porte_ok_u1: '1', vrm_abo_dernier_u1: '1' };
  const liste = (l, b = l) => ({ [L.cleListe('u1', 'ventes')]: JSON.stringify({ a: l, b }) });
  const H = { apikey: 'cle', range: '0-999' };
  const faux = (statut = 200) => { const appels = []; const f = (u, init) => { appels.push({ u, init }); if (statut === 'reseau') return Promise.reject(new TypeError('Failed to fetch')); return Promise.resolve({ ok: statut >= 200 && statut < 300, status: statut, n: appels.length, u }); }; f.appels = appels; return f; };
  const auth = 'Bearer ' + jeton(null);
  const creer = (stock, fetchOrig, t = { v: T0 }, plan = []) => L.creerLecturesAvance(fetchOrig, { base: BASE, stock, ecran: 'ventes', maintenant: () => t.v, planifier: (f, ms) => plan.push({ f, ms }) });

  // ── La session : rien sans elle, sans double vérification, sans ouverture faite, jeton qui expire.
  dit(L.sessionPourAvance(memoire({ ...traces, vrm_session: sess() }), T0) != null, 'S1 session valide, aucune double vérification : les lectures peuvent partir');
  dit(L.sessionPourAvance(memoire({ ...traces }), T0) == null, 'S2 sans session : rien');
  dit(L.sessionPourAvance(memoire({ ...traces, vrm_session: sess({ totp: [{ id: 'f' }] }) }), T0) == null, 'S3 double vérification à faire (aal1 + facteur) : rien');
  dit(L.sessionPourAvance(memoire({ ...traces, vrm_session: sess({ totp: null }) }), T0) == null, 'S4 double vérification « à vérifier » (facteurs pas connus) : rien');
  dit(L.sessionPourAvance(memoire({ ...traces, vrm_session: sess({ tok: jeton('aal2'), totp: [{ id: 'f' }] }) }), T0) != null, 'S5 jeton aal2 : les lectures peuvent partir');
  dit(L.sessionPourAvance(memoire({ ...traces, vrm_session: sess({ exp: T0 + 30000 }) }), T0) == null, 'S6 jeton qui expire dans la minute (l\u2019app le renouvellera) : rien');
  dit(L.sessionPourAvance(memoire({ vrm_session: sess() }), T0) == null, 'S7 l\u2019app jamais ouverte en entier ici (pas de traces) : rien');

  // ── Servir : la même demande, une fois.
  {
    const f = faux(200); const st = memoire({ ...traces, vrm_session: sess(), ...liste([{ u: U1, h: H }, { u: U2, h: { apikey: 'cle' } }]) });
    const la = creer(st, f);
    dit(f.appels.length === 2 && f.appels.every((a) => a.init.headers.Authorization === auth), 'A1 les deux lectures apprises partent tout de suite, avec le jeton de la session');
    const r = await la.fetch(U1, { headers: { apikey: 'cle', Authorization: auth, Range: '0-999' } });
    dit(f.appels.length === 2 && r && r.n === 1, 'A2 la même demande de l\u2019app reçoit la lecture d\u2019avance (aucune requête de plus)');
    const r2 = await la.fetch(U1, { headers: { apikey: 'cle', Authorization: auth, Range: '0-999' } });
    dit(f.appels.length === 3 && r2.n === 3, 'A3 une deuxième demande identique part sur le réseau (une lecture d\u2019avance ne sert qu\u2019une fois)');
    const r3 = await la.fetch(U2, { headers: { apikey: 'cle', Authorization: 'Bearer autre' } });
    dit(f.appels.length === 4 && r3.n === 4, 'A4 un autre jeton (renouvelé, autre vendeur) ne reçoit jamais la lecture d\u2019avance');
    const r4 = await la.fetch(U2, { headers: { apikey: 'cle', Authorization: auth, Range: '0-0' } });
    dit(f.appels.length === 5 && r4.n === 5, 'A5 une autre page (`Range`) n\u2019est pas la même demande');
  }
  {
    const f = faux(200); creer(memoire({ ...traces, vrm_session: sess(), ...liste([{ u: U1, h: H }, { u: U2, h: { apikey: 'cle' } }], [{ u: U2, h: { apikey: 'cle' } }]) }), f);
    dit(f.appels.length === 1 && f.appels[0].u === U2, 'A6 une lecture de la dernière ouverture seulement (pas de celle d\u2019avant) ne part pas d\u2019avance');
  }
  // ── Un raté n'est jamais rendu.
  for (const statut of [500, 401, 'reseau']) {
    let n = 0; const appels = [];
    const f = (u, init) => { appels.push(u); n++; if (n === 1) return statut === 'reseau' ? Promise.reject(new TypeError('x')) : Promise.resolve({ ok: false, status: statut, n }); return Promise.resolve({ ok: true, status: 200, n }); };
    const la = creer(memoire({ ...traces, vrm_session: sess(), ...liste([{ u: U1, h: H }]) }), f);
    const r = await la.fetch(U1, { headers: { apikey: 'cle', Authorization: auth, Range: '0-999' } });
    dit(appels.length === 2 && r.n === 2 && r.ok, `R1 lecture d\u2019avance ratée (${statut}) : l\u2019app relance la SIENNE, une fois, et c\u2019est elle qui répond`);
  }
  // ── Jetée : écriture, signal annulable, délai.
  {
    const f = faux(200); const la = creer(memoire({ ...traces, vrm_session: sess(), ...liste([{ u: U1, h: H }, { u: U2, h: { apikey: 'cle' } }]) }), f);
    await la.fetch(BASE + '/rest/v1/app_data?id=eq.x', { method: 'PATCH', headers: { Authorization: auth }, body: '{}' });
    const r = await la.fetch(U1, { headers: { apikey: 'cle', Authorization: auth, Range: '0-999' } });
    dit(r.n === 4 && la.enAvance() === 0, 'J1 une écriture vers la base jette les lectures d\u2019avance (la lecture suivante voit l\u2019écriture)');
  }
  {
    const f = faux(200); const la = creer(memoire({ ...traces, vrm_session: sess(), ...liste([{ u: U1, h: H }]) }), f);
    const r = await la.fetch(U1, { headers: { apikey: 'cle', Authorization: auth, Range: '0-999' }, signal: {} });
    dit(r.n === 2, 'J2 une lecture annulable (`signal`) passe telle quelle');
  }
  {
    const f = faux(200); const la = creer(memoire({ ...traces, vrm_session: sess(), ...liste([{ u: U1, h: H }]) }), f);
    const r = await la.fetch(U1, { headers: { apikey: 'cle', Authorization: auth, Range: '0-999' }, cache: 'no-store' });
    const r2 = await la.fetch(U1, { headers: { apikey: 'cle', Authorization: auth, Range: '0-999' } });
    dit(r.n === 2 && r2.n === 3, 'J2b une lecture `no-store` (la ligne fraîche avant une écriture) part sur le réseau et jette la lecture d\u2019avance : la suivante ne reçoit jamais plus ancien');
  }
  {
    const f = faux(200); const t = { v: T0 }; const la = creer(memoire({ ...traces, vrm_session: sess(), ...liste([{ u: U1, h: H }]) }), f, t);
    t.v += L.AVANCE_MAX_MS + 1;
    const r = await la.fetch(U1, { headers: { apikey: 'cle', Authorization: auth, Range: '0-999' } });
    dit(r.n === 2, 'J3 une lecture d\u2019avance de plus de ' + L.AVANCE_MAX_MS / 1000 + ' s n\u2019est jamais rendue');
  }
  {
    const f = faux(200); const la = creer(memoire({ ...traces, vrm_session: sess({ totp: [{ id: 'f' }] }), ...liste([{ u: U1, h: H }]) }), f);
    dit(f.appels.length === 0 && la.enAvance() === 0, 'J4 double vérification pas passée : AUCUNE lecture ne part');
  }
  {
    const f = faux(200); creer(memoire({ ...traces, vrm_session: sess(), ...liste([{ u: 'https://ailleurs.example/rest/v1/x', h: H }, { u: UDATE, h: H }]) }), f);
    dit(f.appels.length === 0, 'J5 une adresse hors de la base, ou qui porte une date, n\u2019est jamais relancée');
  }
  // ── Apprendre.
  {
    const f = faux(200); const plan = []; const st = memoire({ ...traces, vrm_session: sess() });
    const la = creer(st, f, { v: T0 }, plan);
    dit(f.appels.length === 0, 'L1 rien d\u2019appris : rien ne part');
    await la.fetch(U1, { headers: { apikey: 'cle', Authorization: auth, Range: '0-999' } });
    await la.fetch(UDATE, { headers: { apikey: 'cle', Authorization: auth } });
    await la.fetch(U2, { headers: { apikey: 'cle', Authorization: 'Bearer autre' } });
    la.ecranPret();
    await la.fetch(BASE + '/rest/v1/app_data?id=eq.apres', { headers: { apikey: 'cle', Authorization: auth } });
    for (const p of plan) p.f();
    const l = (JSON.parse(st.getItem(L.cleListe('u1', 'ventes')) || '{}').a) || [];
    dit(l.length === 1 && l[0].u === U1 && l[0].h.range === '0-999' && !('authorization' in l[0].h), 'L2 appris : la lecture de la session (avec sa page), jamais une date, un autre jeton, ni une lecture partie après l\u2019écran prêt ; le jeton n\u2019est jamais rangé');
    const f2 = faux(200); const plan2 = []; const la2 = creer(st, f2, { v: T0 }, plan2);
    dit(f2.appels.length === 0, 'L3 vue à UNE seule ouverture, une lecture ne part pas d\u2019avance (la première ouverture lit plus que les suivantes)');
    await la2.fetch(U1, { headers: { apikey: 'cle', Authorization: auth, Range: '0-999' } });
    la2.ecranPret(); for (const p of plan2) p.f();
    const f3 = faux(200); creer(st, f3);
    dit(f3.appels.length === 1 && f3.appels[0].u === U1, 'L3b vue aux DEUX dernières ouvertures, elle part tout de suite à la suivante');
    dit(L.listeApprise(st, 'u2', 'ventes', BASE).length === 0, 'L4 un autre vendeur sur cet appareil n\u2019a aucune lecture apprise');
  }
  {
    const f = (u) => Promise.resolve({ ok: false, status: 503 }); const plan = []; const st = memoire({ ...traces, vrm_session: sess() });
    const la = creer(st, f, { v: T0 }, plan);
    await la.fetch(U1, { headers: { apikey: 'cle', Authorization: auth } });
    la.ecranPret(); for (const p of plan) p.f();
    dit(!((JSON.parse(st.getItem(L.cleListe('u1', 'ventes')) || '{}').a || []).length), 'L5 une lecture ratée n\u2019est jamais apprise');
  }
  // ── Le branchement : l'entrée pose l'enveloppe, l'écran prêt ferme l'apprentissage.
  const fs = require('fs');
  const main = fs.readFileSync(path.join(__dirname, '..', 'src', 'main.jsx'), 'utf8');
  const ecr = fs.readFileSync(path.join(__dirname, '..', 'src', 'lecturesEcran.js'), 'utf8');
  dit(/installerLecturesAvance\(\{ base:/.test(main) && /exempleActif\(\)\)/.test(main.slice(main.indexOf('installerLecturesAvance({') - 400, main.indexOf('installerLecturesAvance({'))), 'B1 src/main.jsx pose les lectures d\u2019avance, hors film, comptable, partenaire, aidant, pages publiques et mode exemple');
  dit(/__vrmLecturesAvance\.ecranPret\(\)/.test(ecr.slice(ecr.indexOf('export function noterEcranPret'), ecr.indexOf('export function noterEcranPret') + 900)), 'B2 l\u2019écran prêt (noterEcranPret) ferme l\u2019apprentissage');
  console.log(`\n${ok} OK · ${ko} KO`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('KO  l\u2019audit a pu s\u2019exécuter — ' + (e && e.stack || e)); process.exit(1); });
