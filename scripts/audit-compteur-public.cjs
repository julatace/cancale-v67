// ════════════════════════════════════════════════════════════════════════════
// AUDIT DU COMPTEUR PUBLIC (24 déc., prop. 94 — « lu au serveur, agrégé et anonyme, en cache ; s'il n'est pas sûr, rien »).
// La route EXÉCUTÉE (api/_lib/compteur-public.js) contre une fausse base qui sert la vraie forme (`select=owner`, Range) :
//   C1 comptes VRM DISTINCTS, propriétaire neutre écarté ; C2 arrondi VERS LE BAS à la dizaine ; C3 sous le seuil ⇒ null ;
//   C4 lecture ratée ⇒ null, et pas gardée en cache ; C5 la réponse ne porte qu'un nombre (aucun identifiant) ;
//   C6 une lecture par heure au plus (cache), Cache-Control public ; C7 GET seulement ; C8 la route est branchée dans
//   api/compte.js sans nouvelle fonction ; C9 la page lit `vendeurs` et ne montre rien sans nombre.
//   `--prouve` : chaque mutation doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const uuid = (i) => `${String(i).padStart(8, '0')}-0000-4000-8000-000000000000`;

function fausseBase(lignes, { panne = false } = {}) {
  const appels = [];
  const fetcher = async (url, opts) => {
    appels.push(url);
    if (panne) return { ok: false, status: 503, json: async () => null };
    if (!/\/rest\/v1\/vinted_accounts\?owner=not\.is\.null&select=owner&order=/.test(url)) return { ok: false, status: 400, json: async () => null };
    const [a, b] = String((opts && opts.headers && opts.headers.Range) || '0-999').split('-').map(Number);
    return { ok: true, status: 200, json: async () => lignes.slice(a, b + 1) };
  };
  return { fetcher, appels };
}

async function juger(chemin) {
  const M = await import(pathToFileURL(chemin).href + '?v=' + Math.random());
  const env = { SUPABASE_URL: 'https://base.test', SUPABASE_SERVICE_KEY: 'cle' };
  const rouges = [];
  const lignes = [];
  for (let i = 1; i <= 29; i++) { lignes.push({ owner: uuid(i) }); if (i % 3 === 0) lignes.push({ owner: uuid(i) }); }
  lignes.push({ owner: '00000000-0000-0000-0000-000000000000' }, { owner: '00000000-0000-0000-0000-000000000000' });
  M.viderMemoireCompteur();
  let b = fausseBase(lignes);
  let r = await M.compteurPublic({ env, fetcher: b.fetcher, maintenant: 1e12 });
  if (M.compterVendeurs(lignes) !== 29) rouges.push('C1 comptes distincts (neutre écarté) : ' + M.compterVendeurs(lignes));
  if (r.vendeurs !== 20) rouges.push('C2 29 vendeurs ⇒ « au moins 20 » (arrondi vers le bas) : ' + r.vendeurs);
  if (Object.keys(r).sort().join(',') !== 'ok,vendeurs' || /0000-4000/.test(JSON.stringify(r))) rouges.push('C5 la réponse ne porte qu’un nombre');
  await M.compteurPublic({ env, fetcher: b.fetcher, maintenant: 1e12 + 30 * 60 * 1000 });
  if (b.appels.length !== 1) rouges.push('C6 une lecture par heure au plus : ' + b.appels.length);
  M.viderMemoireCompteur();
  b = fausseBase(lignes.slice(0, 15));
  r = await M.compteurPublic({ env, fetcher: b.fetcher, maintenant: 2e12 });
  if (r.vendeurs !== null) rouges.push('C3 sous le seuil ⇒ rien : ' + r.vendeurs);
  M.viderMemoireCompteur();
  b = fausseBase(lignes, { panne: true });
  r = await M.compteurPublic({ env, fetcher: b.fetcher, maintenant: 3e12 });
  const b2 = fausseBase(lignes);
  const r2 = await M.compteurPublic({ env, fetcher: b2.fetcher, maintenant: 3e12 + 1000 });
  if (r.vendeurs !== null) rouges.push('C4 lecture ratée ⇒ rien : ' + r.vendeurs);
  if (r2.vendeurs !== 20) rouges.push('C4 une lecture ratée n’est pas gardée en cache');
  const res = { h: {}, code: 0, corps: null, setHeader(k, v) { this.h[k] = v; }, status(c) { this.code = c; return this; }, json(x) { this.corps = x; } };
  M.viderMemoireCompteur();
  await M.routeCompteurPublic({ method: 'GET' }, res, { env, fetcher: fausseBase(lignes).fetcher, maintenant: 4e12 });
  if (res.code !== 200 || !/public, s-maxage=3600/.test(res.h['Cache-Control'] || '')) rouges.push('C6 Cache-Control public 1 h');
  const res2 = { ...res, h: {}, code: 0, setHeader(k, v) { this.h[k] = v; }, status(c) { this.code = c; return this; }, json() {} };
  await M.routeCompteurPublic({ method: 'POST' }, res2, { env, fetcher: fausseBase(lignes).fetcher });
  if (res2.code !== 405) rouges.push('C7 GET seulement');
  return rouges;
}

(async () => {
  const src = path.join(R, 'api/_lib/compteur-public.js');
  const rouges = await juger(src);
  const compte = lire('api/compte.js');
  if (!/mode === 'compteur-public'\) return routeCompteurPublic\(req, res\)/.test(compte)) rouges.push('C8 la route n’est pas branchée dans api/compte.js');
  if (fs.readdirSync(path.join(R, 'api')).filter((f) => /\.js$/.test(f)).length > 12) rouges.push('C8 plus de 12 fonctions api/');
  const js = lire('public/vitrine/compteur.js');
  if (!/mode=compteur-public/.test(js) || !/Number\.isInteger\(j\.vendeurs\)/.test(js) || !/if \(n == null\) return;/.test(js)) rouges.push('C9 la page lit `vendeurs` et ne montre rien sans nombre');
  for (const x of rouges) console.log('✗ ' + x);
  console.log(rouges.length ? `audit-compteur-public : ${rouges.length} rouge(s)` : 'audit-compteur-public : vert');
  if (process.argv.includes('--prouve')) {
    const texte = fs.readFileSync(src, 'utf8');
    const mutations = [
      ['arrondi vers le haut', ['Math.floor(n / PAS_ARRONDI)', 'Math.ceil(n / PAS_ARRONDI)'], 'C2'],
      ['seuil retiré', ['n < SEUIL_VENDEURS', 'n < 0'], 'C3'],
      ['le neutre compté', ["&& o !== NEUTRE", ''], 'C1'],
      ['lecture ratée gardée en cache', ['if (lignes) memo =', 'memo ='], 'C4'],
      ['une liste d’identifiants rendue', ["const corps = { ok: true, vendeurs: nombrePublic(compterVendeurs(lignes)) };", "const corps = { ok: true, vendeurs: nombrePublic(compterVendeurs(lignes)), qui: lignes };"], 'C5'],
      ['sans cache', ['if (memo && maintenant - memo.at < CACHE_MS) return memo.corps;', ''], 'C6'],
    ];
    let ok = 0;
    for (const [nom, [a, b], code] of mutations) {
      const p = path.join(R, 'api/_lib/.compteur-mutation.js');
      fs.writeFileSync(p, texte.replace(a, b));
      let r = [];
      try { r = await juger(p); } catch (e) { r = [code + ' plantage']; }
      fs.unlinkSync(p);
      const vu = r.some((x) => x.startsWith(code));
      console.log(`${vu ? '✓' : '✗'} mutation « ${nom} » ${vu ? 'attrapée' : 'PAS attrapée'}`);
      if (vu) ok++;
    }
    console.log(`--prouve : ${ok}/${mutations.length}`);
    if (ok !== mutations.length) process.exit(1);
  }
  process.exit(rouges.length ? 1 : 0);
})();
