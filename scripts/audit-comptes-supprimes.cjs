#!/usr/bin/env node
// Un compte supprimé pour de bon (shop_cancale) n'apparaît plus nulle part
// (29 octobre, « retire tout de ce compte »). Exécute la VRAIE règle
// (src/comptesSupprimes.js) et vérifie que `lireTout` (App.jsx) la passe.
//   --prouve : réaffaiblit la règle (aucun filtre) ⇒ des contrôles rougissent.
require('./_source-app.cjs').brancher(); // (8 nov.) App.jsx découpé : sa lecture texte rend aussi src/ecrans/*.jsx
const fs = require('fs');
const path = require('path');
const RACINE = path.join(__dirname, '..');
const prouve = process.argv.includes('--prouve');
let ok = 0, ko = 0;
const verif = (c, m) => { if (c) { ok++; console.log('✅', m); } else { ko++; console.log('❌', m); } };

(async () => {
  let src = fs.readFileSync(path.join(RACINE, 'src', 'comptesSupprimes.js'), 'utf8');
  if (prouve) src = src.replace('return rows.filter(', 'return rows; rows.filter(');
  const tmp = path.join(require('os').tmpdir(), `vrm-supprimes-${process.pid}.mjs`);
  fs.writeFileSync(tmp, src);
  const M = await import('file://' + tmp);
  fs.unlinkSync(tmp);

  const BASE = 'https://x.supabase.co';
  const lignes = [
    { id: 'harvest_199082413_listings', data: 1 },
    { id: 'harvest_111_listings', data: 2 },
    { id: 'main', data: 3 },
  ];
  const sup = new Set(['199082413']);
  const vrai = (rows) => async () => new Response(JSON.stringify(rows), { status: 200, headers: { 'content-type': 'application/json' } });

  // 1. La règle pure.
  const f = M.sansComptesSupprimes(lignes, sup);
  verif(f.length === 2 && !f.some((r) => r.id.startsWith('harvest_199082413_')), 'les lignes du compte supprimé sortent, les autres restent');
  verif(M.sansComptesSupprimes(lignes, new Set()).length === 3, 'liste vide (pas su) ⇒ rien n\'est retiré');
  verif(M.sansComptesSupprimes(null, sup) === null, 'une réponse illisible passe telle quelle');
  verif(M.compteDeLigne('harvest_111_txn_42') === '111' && M.compteDeLigne('main') === '', 'compte d\'une ligne lu dans son identifiant');

  const app0 = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  // 2. Sur fetch.
  const fe = M.creerFiltreSupprimes(vrai(lignes), BASE, () => sup);
  const r1 = await (await fe(`${BASE}/rest/v1/app_data?id=like.harvest_*_listings&select=id,data`)).json();
  verif(r1.length === 2 && !r1.some((r) => r.id.includes('199082413')), 'une lecture de famille ne rend plus ses lignes');
  const r2 = await (await fe(`${BASE}/rest/v1/app_data?id=eq.harvest_199082413_orders_sold&select=data`)).json();
  verif(Array.isArray(r2) && !r2.some((r) => r.id.includes('199082413')), 'une lecture directe de ses ventes ne les rend pas');
  const r3 = await (await fe(`${BASE}/rest/v1/app_data?id=like.harvest_*`, { headers: { Range: '0-999' } })).json();
  verif(r3.length === 3, 'une lecture paginée n\'est pas raccourcie (lireTout filtre après)');
  // (5 déc.) `lireTout` met sa page dans l'ADRESSE (`limit=` / `offset=`, plus `Range`) : la même page, intacte. Raccourcie, elle
  // faisait croire à `lireTout` la liste finie (mesuré au banc ouverture.cjs 11 : des annonces numérotées à tort).
  const r3b = await (await fe(`${BASE}/rest/v1/app_data?id=like.harvest_*&order=id.asc&limit=1000&offset=0`)).json();
  verif(r3b.length === 3, 'une page par l\'adresse (offset) n\'est pas raccourcie non plus (lireTout filtre après)');
  const r3c = await (await fe(`${BASE}/rest/v1/app_data?id=like.harvest_*_listings&select=id,data&limit=40`)).json();
  verif(r3c.length === 2, 'une lecture bornée SANS page (limit seul) reste filtrée');
  let methodeVue = null;
  const fw = M.creerFiltreSupprimes(async (u, i) => { methodeVue = i && i.method; return new Response('[]'); }, BASE, () => sup);
  await fw(`${BASE}/rest/v1/app_data?id=like.harvest_199082413_*`, { method: 'DELETE' });
  verif(methodeVue === 'DELETE', 'une écriture (suppression) passe telle quelle');
  // La lecture de la purge doit voir ses lignes (sinon rien n'est vidé, 29 oct.).
  const rp = await (await fe(`${BASE}/rest/v1/app_data?or=(id.like.harvest_199082413_*)&select=id`, { vrmVoirSupprimes: true })).json();
  verif(rp.length === 3, 'la lecture marquée vrmVoirSupprimes (purge) voit les lignes du compte supprimé');
  const purge = app0.slice(app0.indexOf('const purgerComptesSupprimes'), app0.indexOf('const purgerComptesSupprimes') + 2500);
  // (1er nov.) La purge lit par `lireLignesDuCompte` (toutes les pages, préfixe
  // exact), qui demande `voirSupprimes` à `lireTout`, qui le passe à fetch.
  const lldc = app0.slice(app0.indexOf('async function lireLignesDuCompte('), app0.indexOf('async function lireLignesDuCompte(') + 1200);
  const lt0 = app0.slice(app0.indexOf('const lireTout = async'), app0.indexOf('\n};', app0.indexOf('const lireTout = async')));
  verif(/lireLignesDuCompte\(uid, 'id,sup:data->>supprime'\)/.test(purge) && /voirSupprimes: true/.test(lldc) && /opts\.voirSupprimes \? \{ vrmVoirSupprimes: true \}/.test(lt0), 'la purge passe vrmVoirSupprimes à sa lecture');
  const fv = M.creerFiltreSupprimes(vrai(lignes), BASE, () => new Set());
  verif((await (await fv(`${BASE}/rest/v1/app_data?id=like.harvest_*`)).json()).length === 3, 'aucun compte supprimé ⇒ réponse intacte');
  const ferr = M.creerFiltreSupprimes(async () => new Response('x', { status: 522 }), BASE, () => sup);
  verif((await ferr(`${BASE}/rest/v1/app_data?id=like.harvest_*`)).status === 522, 'un échec reste un échec');

  // 3. Branché dans l'app.
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  verif(/installerFiltreSupprimes\(SUPABASE_URL\)/.test(app), 'le filtre est posé sur fetch au démarrage');
  const lt = app.slice(app.indexOf('const lireTout = async'), app.indexOf('\n};', app.indexOf('const lireTout = async')));
  verif(/return sansComptesSupprimes\(out\)/.test(lt), 'lireTout retire les lignes après la pagination');
  verif(/localStorage\.setItem\(CLE_SUPPRIMES/.test(app), 'la liste est rangée sur une lecture réussie des comptes');

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
