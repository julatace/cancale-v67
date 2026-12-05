#!/usr/bin/env node
// Le trafic de l'accueil (5 déc. 2026, Administration lot 2) — ce qui sort du navigateur
// d'un visiteur, et RIEN d'autre. Exécute les vrais modules (src/visitesAccueil.js,
// src/accueil/visite.js) avec un faux navigateur ; données inventées.
//   V1 la provenance n'est jamais l'adresse : un nom d'une liste fermée, sinon « autre » ;
//      venu du site lui-même ⇒ rien à compter.
//   V2 une valeur hors liste (e-mail, identifiant, adresse) ⇒ refusée.
//   V3 la page envoie UNE vue au chargement, puis « essayer » / « connexion » au toucher —
//      un corps de trois clés aux valeurs des listes, sans cookie (credentials: omit).
//   V4 la page n'écrit rien dans le navigateur (ni localStorage, ni sessionStorage, ni cookie).
//   V6 un navigateur piloté par un robot (`navigator.webdriver`) ne compte rien.
//   V5 la route et l'Administration (node --test scripts/tests/admin-usage.test.mjs).
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const ok = [], ko = [];
const verif = (nom, c, d) => (c ? ok : ko).push(c ? nom : `${nom}  → ${d === undefined ? '' : JSON.stringify(d)}`);

(async () => {
  const R = await import(path.join(RACINE, 'src/visitesAccueil.js'));
  const cas = [
    ['', 'direct'], ['https://www.google.fr/search?q=vrm+a@exemple.test', 'google'], ['https://l.instagram.com/?u=x', 'instagram'],
    ['https://inconnu.exemple.test/chemin/secret?email=a@exemple.test', 'autre'], ['pas une adresse', 'autre'], ['https://vrm.center/tarifs', null],
  ];
  const lus = cas.map(([r]) => R.provenanceDe(r, 'vrm.center'));
  verif('V1 la provenance est un nom de liste fermée, jamais l’adresse', cas.every(([, att], i) => lus[i] === att) && lus.every((x) => x === null || R.PROVENANCES.includes(x)), lus);
  const refus = [{ e: 'vue', p: 'accueil', d: 'https://exemple.test' }, { e: 'vue', p: 'a@exemple.test', d: 'google' }, { e: '22222222-2222-4222-8222-222222222222', p: 'accueil', d: 'google' }, null, [], 'vue'];
  verif('V2 une valeur hors liste ⇒ refusée', refus.every((c) => R.normaliserVisite(c) === null) && JSON.stringify(R.normaliserVisite({ e: 'vue', p: 'accueil', d: 'google', uid: 'x', ip: '1' })) === '{"e":"vue","p":"accueil","d":"google"}');

  // Un faux navigateur : document.referrer, un écouteur de clic, fetch / sendBeacon observés, un stockage piégé.
  const envois = [], ecritures = [];
  const ecouteurs = [];
  const piege = { setItem: (k) => ecritures.push('storage:' + k), getItem: () => null, removeItem: () => {} };
  global.window = { location: { hostname: 'vrm.center' }, localStorage: piege, sessionStorage: piege };
  global.localStorage = piege; global.sessionStorage = piege;
  const doc = { referrer: 'https://www.google.com/search?q=revendre+a@exemple.test', addEventListener: (t, f) => ecouteurs.push(f), removeEventListener: () => {} };
  Object.defineProperty(doc, 'cookie', { get: () => '', set: (v) => ecritures.push('cookie:' + v) });
  global.document = doc;
  Object.defineProperty(global, 'navigator', { value: {}, configurable: true, writable: true });
  global.fetch = async (url, init) => { envois.push({ url, init }); return { ok: true }; };
  const V = await import(path.join(RACINE, 'src/accueil/visite.js'));
  const demonter = V.suivreVisites('accueil');
  const el = (attrs) => ({ closest: (sel) => (sel.split(',').some((s) => { const m = /\[([\w-]+)(\^?)="([^"]+)"\]/.exec(s.trim()); const v = attrs[m[1]]; return v != null && (m[2] ? v.startsWith(m[3]) : v === m[3]); }) ? {} : null) });
  for (const f of ecouteurs) { f({ target: el({ 'data-cta': 'inscription-milieu' }) }); f({ target: el({ 'data-cta-nav': 'connexion' }) }); f({ target: el({ 'data-cta': 'exemple' }) }); }
  demonter();
  const corps = envois.map((x) => JSON.parse(x.init.body));
  verif('V3 une vue, puis « essayer » et « connexion » au toucher (« exemple » ne compte pas)', JSON.stringify(corps) === JSON.stringify([{ e: 'vue', p: 'accueil', d: 'google' }, { e: 'essayer', p: 'accueil', d: 'google' }, { e: 'connexion', p: 'accueil', d: 'google' }]), corps);
  verif('V3 chaque envoi : la route, trois clés des listes, sans cookie', envois.every((x) => x.url === R.ROUTE_VISITE && x.init.credentials === 'omit' && R.normaliserVisite(JSON.parse(x.init.body)) && Object.keys(JSON.parse(x.init.body)).length === 3 && !/@|search|revendre/.test(x.init.body)), envois.map((x) => x.init.body));
  envois.length = 0; doc.referrer = 'https://vrm.center/tarifs';
  V.suivreVisites('accueil')();
  verif('V3 venu du site lui-même : la vue n’est pas recomptée', envois.length === 0, envois.length);
  verif('V4 rien d’écrit dans le navigateur', ecritures.length === 0, ecritures);
  envois.length = 0; doc.referrer = ''; global.navigator.webdriver = true;
  const avantN = ecouteurs.length;
  V.suivreVisites('accueil')();
  for (const f of ecouteurs.slice(avantN)) f({ target: el({ 'data-cta': 'inscription' }) });
  verif('V6 un navigateur piloté (contrôle de prod, robot) : rien n’est compté, aucun écouteur posé', envois.length === 0 && ecouteurs.length === avantN, envois.length);
  global.navigator.webdriver = false;

  const t = spawnSync(process.execPath, ['--test', path.join(RACINE, 'scripts/tests/admin-usage.test.mjs')], { encoding: 'utf8' });
  const m = /# pass (\d+)[\s\S]*# fail (\d+)/.exec(t.stdout || '');
  verif('V5 la route visite, les gestes et l’Administration (node --test)', t.status === 0 && m && Number(m[1]) >= 4 && m[2] === '0', (t.stdout || '').split('\n').filter((l) => /not ok|# (pass|fail)/.test(l)));

  for (const l of ok) console.log('✅ ' + l);
  for (const l of ko) console.log('❌ ' + l);
  console.log(`\n${ko.length ? '❌' : '✅'} audit-visites-accueil : ${ok.length} verts, ${ko.length} rouge(s)`);
  process.exit(ko.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
