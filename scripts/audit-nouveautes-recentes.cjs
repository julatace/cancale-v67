#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
//  « QUOI DE NEUF » À L'OUVERTURE : LES SEULES NOUVEAUTÉS RÉCENTES (15 déc., revue-parfaite-a)
//
//  Mesuré (budget-vitesse, VITESSE_HONNETE=1) : CHAQUE écran téléchargeait src/nouveautes.js en entier (67 Ko compressés,
//  ~1 700 lignes) à l'ouverture, pour les îles « Nouveau » qui n'en montrent que les 7 derniers jours. Le build sert
//  désormais src/nouveautesRecentes.js fabriqué par src/nouveautesRecentesBuild.js (vite.config.js) ; la liste complète
//  ne part qu'avec Paramètres → Quoi de neuf. Ce contrôle EXÉCUTE la fabrication :
//    R1 pour chaque jour du build à +30 j, chaque langue, chaque profil : la carte et les îles calculées sur la liste
//       RÉCENTE sont exactement celles de la liste COMPLÈTE (aucune nouveauté perdue, aucune en trop) ;
//    R2 la liste récente est bien plus petite que la complète (sinon le découpage ne sert à rien) ;
//    R3 branchement : la coque charge src/nouveautesIles.js pour les îles et la carte, src/nouveautes.js seulement dans
//       Paramètres (QuoiDeNeufParametres) ; QuoiDeNeuf.jsx ne l'importe plus ; vite.config.js pose le greffon ;
//    R4 (si dist/ existe) le morceau des îles pèse moins de la moitié de la liste complète (compressés) et n'en porte pas les anciennes.
//  Mutation : RECENTES_JOURS ramené à 6 ⇒ R1 rouge (les nouveautés d'il y a 7 jours disparaissent des îles).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d ? ' — ' + d : '')); };
(async () => {
  const imp = (f) => import(pathToFileURL(path.join(R, f)).href);
  const N = await imp('src/nouveautes.js'), L = await imp('src/nouveautesLangues.js'), B = await imp('src/nouveautesRecentesBuild.js'), RG = await imp('src/nouveautesRegles.js');
  const jours = Number(process.env.MUTATION_JOURS) || B.RECENTES_JOURS;
  const dates = [...new Set(N.NOUVEAUTES.map((n) => n.date))].sort().slice(-12);
  let ecarts = [], tailles = [];
  for (const d of dates) {
    const build = Date.parse(d + 'T10:00:00Z');
    const r = B.nouveautesRecentes(N.NOUVEAUTES, L.TRADUCTIONS_NOUVEAUTES, build, jours);
    tailles.push(r.liste.length);
    for (let j = 0; j <= 30; j += 1) {
      const t = build + j * 864e5;
      for (const langue of ['fr', 'en', 'de']) for (const plateformes of [['vinted'], ['vinted', 'leboncoin', 'ebay', 'vestiaire'], null]) for (const mode of ['complet', 'simple']) {
        const ctx = { inscritLe: '2026-01-01T00:00:00Z', mode, plateformes, langue, vend: 'sneakers', categories: null, pro: true, proprietaire: true };
        // Deux états « vu » : rien de vu ; et tout vu SAUF les plus anciennes que la carte peut encore montrer (le bord des 7 jours,
        // sinon les 10 plus récentes cachent tout écart).
        const bord = new Date(t - 5 * 864e5).toISOString().slice(0, 10);
        for (const vues of [null, { vues: Object.fromEntries(N.NOUVEAUTES.filter((n) => n.date >= bord).map((n) => [n.id, '2026-01-01'])) }]) {
        const plein = RG.nouveautesCarte(N.nouveautesAVoir(ctx, vues), t).map((n) => n.id + ':' + n.titre).join('|');
        const recent = RG.nouveautesCarte(RG.nouveautesAVoir(ctx, vues, r.liste, r.traductions), t).map((n) => n.id + ':' + n.titre).join('|');
        if (plein !== recent && ecarts.length < 5) ecarts.push(`build ${d} +${j} j, ${langue}, ${mode}, ${plateformes ? plateformes.join('+') : 'pas su'}${vues ? ', récentes vues' : ''}`);
        }
      }
    }
  }
  dit(!ecarts.length, `R1 la carte et les îles sur la liste récente = sur la liste complète (${dates.length} builds × 31 jours × 36 profils et états « vu »)`, ecarts.join(' ; '));
  const auj = B.nouveautesRecentes(N.NOUVEAUTES, L.TRADUCTIONS_NOUVEAUTES, Date.now()).liste.length;
  dit(auj * 3 < N.NOUVEAUTES.length, `R2 la liste récente d'un build d'aujourd'hui < 1/3 de la complète (${auj} sur ${N.NOUVEAUTES.length})`);
  const src = B.recentesSource(N.NOUVEAUTES, L.TRADUCTIONS_NOUVEAUTES, Date.now());
  const m = await import('data:text/javascript,' + encodeURIComponent(src));
  dit(Array.isArray(m.NOUVEAUTES_RECENTES) && m.TRADUCTIONS_RECENTES && typeof m.TRADUCTIONS_RECENTES === 'object', 'R1 le module fabriqué se charge et porte la liste et les traductions');
  // (18 déc., train) Les traductions partent PAR LANGUE : le module fabriqué sait charger chaque langue, et les morceaux réunis
  // sont EXACTEMENT les traductions des nouveautés récentes (rien de perdu, rien en trop, aucune autre langue dans un morceau).
  {
    const rr = B.nouveautesRecentes(N.NOUVEAUTES, L.TRADUCTIONS_NOUVEAUTES, Date.now());
    const reunies = {};
    let melange = false;
    for (const l of B.LANGUES_RECENTES) {
      const ml = await import('data:text/javascript,' + encodeURIComponent(B.recentesLangueSource(N.NOUVEAUTES, L.TRADUCTIONS_NOUVEAUTES, Date.now(), l)));
      for (const [id, o] of Object.entries(ml.default)) { if (Object.keys(o).some((x) => x !== l)) melange = true; reunies[id] = { ...(reunies[id] || {}), ...o }; }
    }
    const tri = (o) => JSON.stringify(Object.keys(o).sort().map((id) => [id, Object.keys(o[id]).sort().map((l) => [l, o[id][l]])]));
    const attendu = Object.fromEntries(Object.entries(rr.traductions).map(([id, o]) => [id, Object.fromEntries(Object.entries(o).filter(([l]) => B.LANGUES_RECENTES.includes(l)))]).filter(([, o]) => Object.keys(o).length));
    dit(typeof m.chargerTraductionsRecentes === 'function' && /case 'en': return import\('virtual:vrm-nouveautes-recentes\/nouveautes-en'\)/.test(src) && !melange && tri(reunies) === tri(attendu),
      'R1 les traductions des îles : un morceau par langue, réunis = les traductions récentes exactement');
    const I = fs.readFileSync(path.join(R, 'src/nouveautesIles.js'), 'utf8').replace(/\/\/[^\n]*/g, '');
    dit(/languePrete\(ctx && ctx\.langue\) \? R\.nouveautesAVoir\(ctx, vuesBrut, NOUVEAUTES_RECENTES, TRAD\) : \[\]/.test(I), 'R1 une langue pas encore chargée ⇒ rien (jamais du français à sa place)');
  }
  const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
  const A = sansCom(fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8'));
  const imps = A.match(/import\(['"]\.\/nouveautes\.js['"]\)/g) || [];
  dit(/const chargerIles = \(\) => import\('\.\/nouveautesIles\.js'\)/.test(A) && imps.length === 1, 'R3 la coque charge les îles à part ; la liste complète par UN seul import');
  const hook = (/function useQuoiDeNeuf\(\) \{([\s\S]*?)\n\}/.exec(A) || [])[1] || '';
  const param = (/function QuoiDeNeufParametres\([^)]*\) \{([\s\S]*?)\n\}/.exec(A) || [])[1] || '';
  dit(/chargerIles\(\)/.test(hook) && !/chargerNouveautes\(\)/.test(hook) && /chargerNouveautes\(\)/.test(param), 'R3 useQuoiDeNeuf charge les îles ; seule QuoiDeNeufParametres charge la liste complète');
  const Q = sansCom(fs.readFileSync(path.join(R, 'src/QuoiDeNeuf.jsx'), 'utf8'));
  dit(!/from ['"]\.\/nouveautes\.js['"]/.test(Q), 'R3 QuoiDeNeuf.jsx n’importe plus la liste complète');
  const V = fs.readFileSync(path.join(R, 'vite.config.js'), 'utf8');
  dit(/plugins:\s*\[[^\]]*nouveautesRecentes\(\)/.test(V) && /recentesSource\(/.test(V), 'R3 vite.config.js pose le greffon vrm-nouveautes-recentes');
  const dist = path.join(R, 'dist', 'assets');
  if (fs.existsSync(dist)) {
    const iles = fs.readdirSync(dist).filter((f) => /^nouveautesIles-.*\.js$/.test(f));
    const gz = (f) => require('zlib').gzipSync(fs.readFileSync(path.join(dist, f)), { level: 9 }).length;
    const complets = fs.readdirSync(dist).filter((f) => /^nouveautes-[\w-]{8}\.js$/.test(f));
    const poids = iles.map(gz), poidsPlein = complets.map(gz);
    const plein = iles.some((f) => fs.readFileSync(path.join(dist, f), 'utf8').includes('chercher-photo'));
    dit(iles.length === 1 && complets.length === 1 && poids[0] * 2 < poidsPlein[0] && !plein, `R4 le morceau des îles : ${Math.round((poids[0] || 0) / 1024)} Ko compressés (liste complète : ${Math.round((poidsPlein[0] || 0) / 1024)} Ko), sans les anciennes`);
  } else console.log('ℹ️  dist/ absent : R4 pas jugé');
  console.log(ko ? `❌ audit-nouveautes-recentes : ${ko} rouge(s)` : `✅ audit-nouveautes-recentes : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
