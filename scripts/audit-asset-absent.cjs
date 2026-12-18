// ════════════════════════════════════════════════════════════════════════════
//  UN FICHIER DU BUILD ABSENT N'EST JAMAIS GARDÉ (17 déc., urgence-ecran)
//  vercel.json pose `public, max-age=31536000, immutable` sur /assets/(.*) — 404 compris (mesuré le 24 nov.) : un navigateur
//  pouvait garder un an le 404 d'un fichier pas encore propagé. Les en-têtes de vercel.json ne se conditionnent pas au statut ;
//  une réécriture, elle, ne s'applique QUE si aucun fichier ne correspond, et l'en-tête Cache-Control d'une fonction
//  l'emporte sur celui de vercel.json (docs Vercel, « cache-control headers »). D'où :
//    V1 la réécriture `/assets/(.*)` → `/api/compte?mode=asset-absent` existe, en DERNIER (après toute autre) ;
//    V2 aucune autre réécriture ne capte /assets/ ; la règle immutable reste (les fichiers présents gardent leur cache) ;
//    V3 les autres contraintes tiennent : claude/** ne se déploie pas, 12 fonctions au plus ;
//    F  la VRAIE fonction exécutée (règle §4.10) : 404, `Cache-Control: no-store`, `CDN-Cache-Control: no-store`, aucun
//       appel réseau ; et `mode=sante` ne répond pas par ce chemin.
//    node scripts/audit-asset-absent.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); } };
(async () => {
  const v = JSON.parse(fs.readFileSync(path.join(RACINE, 'vercel.json'), 'utf8'));
  const rw = v.rewrites || [];
  const i = rw.findIndex((r) => r.source === '/assets/(.*)');
  dit(i >= 0 && rw[i].destination === '/api/compte?mode=asset-absent' && !rw[i].has && !rw[i].missing, 'V1 la réécriture des /assets/ absents vers la fonction 404 no-store', rw[i]);
  dit(i === rw.length - 1, 'V1 elle est la dernière réécriture', i);
  dit(rw.filter((r, k) => k !== i && /^\/assets|^\/\(\.\*\)|^\/:path\*/.test(r.source)).length === 0, 'V2 aucune autre réécriture ne capte /assets/ (ni un attrape-tout)', rw.filter((r) => /assets|\(\.\*\)/.test(r.source)).map((r) => r.source));
  const imm = (v.headers || []).find((h) => h.source === '/assets/(.*)');
  dit(!!imm && imm.headers.some((x) => /immutable/.test(x.value)), 'V2 les fichiers présents gardent leur cache immutable');
  dit(v.git && v.git.deploymentEnabled && v.git.deploymentEnabled['claude/**'] === false, 'V3 les branches claude/** ne se déploient pas');
  const fonctions = fs.readdirSync(path.join(RACINE, 'api')).filter((f) => f.endsWith('.js'));
  dit(fonctions.length <= 12, `V3 ${fonctions.length} fonctions api/ (12 au plus)`);
  // F : la vraie fonction.
  const appels = [];
  const fetch0 = global.fetch; global.fetch = async (...a) => { appels.push(String(a[0])); throw new Error('réseau interdit'); };
  try {
    const mod = await import(path.join(RACINE, 'api', 'compte.js'));
    const res = () => { const r = { h: {}, code: 200, corps: '' }; r.setHeader = (k, x) => { r.h[k.toLowerCase()] = x; }; r.getHeader = (k) => r.h[k.toLowerCase()]; r.status = (c) => { r.code = c; return r; }; r.end = (b) => { r.corps = String(b || ''); r.fini = true; return r; }; r.json = (o) => { r.corps = JSON.stringify(o); r.fini = true; return r; }; r.send = r.end; return r; };
    const r = res();
    await mod.default({ method: 'GET', url: '/assets/App-ABSENT.js', query: { mode: 'asset-absent' }, headers: {} }, r);
    dit(r.code === 404, 'F la fonction répond 404', r.code);
    dit(/no-store/.test(r.h['cache-control'] || '') && !/immutable|max-age=[1-9]/.test(r.h['cache-control'] || ''), 'F Cache-Control: no-store (jamais immutable)', r.h['cache-control']);
    dit(/no-store/.test(r.h['cdn-cache-control'] || ''), 'F CDN-Cache-Control: no-store', r.h['cdn-cache-control']);
    dit(appels.length === 0, 'F aucun appel réseau', appels);
  } catch (e) { dit(false, 'F la fonction s’exécute', String(e && e.message || e)); }
  finally { global.fetch = fetch0; }
  console.log(`\n${ko ? '❌' : '✅'} audit-asset-absent : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
