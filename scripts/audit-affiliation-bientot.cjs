#!/usr/bin/env node
// (26 déc., promesses n° 138 et 153) Virement du parrainage et candidature créateur PAS ENCORE OUVERTS : dit AVANT de remplir, jamais un
// refus sec après. La vraie route (api/_lib/affiliation-route.js) sur une base simulée, et la vraie page /createurs dans un faux DOM.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0; const dit = (c, t, d) => { c ? ok++ : ko++; console.log((c ? '✓ ' : '✗ ') + t + (c ? '' : '  ' + JSON.stringify(d).slice(0, 400))); };
process.env.SUPABASE_SERVICE_KEY = 'cle';
(async () => {
  let base = 'absente'; const J = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json' } });
  global.fetch = async () => (base === 'absente' ? J({ code: 'PGRST205', message: 'Could not find the table' }, 404) : base === 'muette' ? J({}, 500) : J([]));
  const R = await import('file://' + path.join(RACINE, 'api/_lib/affiliation-route.js'));
  const deps = { repondre: (res, c, o) => { res.c = c; res.o = o; }, utilisateurDe: async () => ({ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' }), lireCorpsJson: async () => null, proprio: async () => null };
  const get = async (quoi) => { const res = { setHeader() {} }; await R.routeAffiliation({ method: 'GET', query: { quoi } }, res, deps); return { c: res.c, ...res.o }; };
  delete process.env.AFFILIATION_IBAN_CLE;
  let a = await get('candidatures-ouvertes'), i = await get('mon-iban'); dit(a.c === 200 && a.ouvert === false && i.ouvert === false, 'B1 tables pas installées ⇒ « pas ouvert », dit par le serveur', { a, i });
  base = 'la'; a = await get('candidatures-ouvertes'); i = await get('mon-iban'); dit(a.ouvert === true && i.ouvert === false, 'B2 tables là, clé absente ⇒ candidatures ouvertes, virement encore fermé', { a, i });
  process.env.AFFILIATION_IBAN_CLE = Buffer.alloc(32, 7).toString('base64'); i = await get('mon-iban'); dit(i.ouvert === true, 'B3 clé posée ⇒ le virement s’ouvre seul, sans changer le code', i);
  base = 'muette'; a = await get('candidatures-ouvertes'); dit(a.c === 503, 'B4 base muette ⇒ pas su, jamais « fermé »', a);
  const ecran = fs.readFileSync(path.join(RACINE, 'src/affiliation/OutilsLien.jsx'), 'utf8');
  dit(ecran.indexOf("lu.ouvert !== true") > 0 && ecran.indexOf("lu.ouvert !== true") < ecran.indexOf('data-affl-iban-champ') && ['fr', 'en', 'es', 'it', 'de'].every((l) => /"affl\.iban\.bientot"/.test(fs.readFileSync(path.join(RACINE, `src/i18n/langues/${l}/affiliation.js`), 'utf8'))), 'B5 l’écran le dit AVANT le champ IBAN, en 5 langues');
  // La page /createurs
  const page = async (rep) => { const els = {}; const el = (id) => (els[id] = els[id] || { id, textContent: '', innerHTML: '', value: '1', elements: [{ disabled: false }, { disabled: false }], appendChild() {}, setAttribute() {} }); let pret = null;
    const doc = { title: '', documentElement: {}, getElementById: el, querySelectorAll: () => [], createElement: () => ({ setAttribute() {}, appendChild() {} }), addEventListener: (n, f) => { pret = f; } };
    vm.runInNewContext(fs.readFileSync(path.join(RACINE, 'public/createurs.js'), 'utf8'), { document: doc, navigator: { language: 'fr' }, location: { search: '' }, window: {}, Intl, Date, URLSearchParams, fetch: async () => rep, setTimeout });
    pret(); await new Promise((o) => setTimeout(o, 20)); return els; };
  let p = await page(J({ ok: true, ouvert: false })); dit(/bientôt/.test(p.etat.textContent) && p.form.elements.every((x) => x.disabled), 'B6 /createurs fermé ⇒ dit d’emblée, le formulaire est éteint', p.etat || null);
  p = await page(J({ ok: true, ouvert: true })); const q = await page(J({}, 503)); dit(!(p.etat || {}).textContent && !p.form.elements[0].disabled && !q.form.elements[0].disabled, 'B7 ouvert, ou pas su ⇒ le formulaire reste');
  console.log(`${ko ? '❌' : '✅'} audit-affiliation-bientot : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ le banc a cassé', e && e.stack); process.exit(1); });
