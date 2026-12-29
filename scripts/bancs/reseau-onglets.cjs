// ════════════════════════════════════════════════════════════════════════════
//  BANC « RÉSEAU PAR ONGLET » (28 déc. 2026, lot vitesse-reseau)
//
//  Julien (28 déc.) : « l'app doit être beaucoup plus rapide, c'était beaucoup trop lent hier » ; la base est tombée le
//  27 déc., en partie à cause de nos propres lectures. Ce banc COMPTE, sur le VRAI build et la base inventée au volume réel
//  (`_base-volume`, forme PostgREST : projection `select=`, `meta->>`, `Range`), ce que l'app demande :
//    · à l'OUVERTURE (Aujourd'hui, jusqu'au calme) ;
//    · à CHAQUE onglet visité ensuite SANS recharger (`vrm:aller`, le geste de la barre d'onglets), puis au RETOUR sur un
//      onglet déjà vu (une 2ᵉ visite ne doit rien relire de ce qui vient d'être lu) ;
//    · au REPOS 60 s, onglet visible.
//  Pour chaque étape : requêtes à la base (`/rest/v1/`), octets rendus, requêtes aux fonctions (`/api/`), et les lectures
//  IDENTIQUES (même adresse, même `Range`) — dans l'étape et depuis l'ouverture.
//
//  Il EXIGE (sauf BANC_MESURE=1) :
//    R1 · aucune lecture `select=data` (ou `select=*`) d'une ligne lourde (`main`, `harvest_*_orders_*`, `email_bord_*`,
//         `harvest_*_label_*`, `vinted_item_details`) — CLAUDE.md §4.4 ;
//    R2 · à la 2ᵉ visite d'un onglet déjà vu, au plus PLAFOND_RETOUR lectures (rien de ce qui vient d'être lu n'est relu) ;
//    R3 · au repos 60 s, au plus PLAFOND_REPOS lectures ;
//    R4 · aucune erreur de page, aucun écran tombé.
//  `JSON=<fichier>` écrit le bilan (avant/après) ; `BANC_DIST=<dist>` sert un autre build ; `DETAIL=1` liste les adresses.
//    node scripts/bancs/reseau-onglets.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
if (process.env.BANC_DIST && !process.env.VITESSE_DIST) process.env.VITESSE_DIST = process.env.BANC_DIST;
if (!process.env.VITESSE_CPU) process.env.VITESSE_CPU = '1';
if (!process.env.VITESSE_RTT) process.env.VITESSE_RTT = '60';
if (!process.env.BANC_PORT) process.env.BANC_PORT = String(28000 + Math.floor(Math.random() * 3000));
const V = require('./vitesse.cjs');

const MESURE = process.env.BANC_MESURE === '1';
const DETAIL = !!process.env.DETAIL;
const PLAFOND_RETOUR = Number(process.env.PLAFOND_RETOUR || 3);
const PLAFOND_REPOS = Number(process.env.PLAFOND_REPOS || 6);
const REPOS_MS = Number(process.env.REPOS_MS || 60000);
const LARGEUR = Number(process.env.BANC_LARGEUR || 1512);
const ONGLETS = String(process.env.ONGLETS || 'cat_ventes,cat_annonces,cat_achats,cat_msg,garage,argent,cat_bord,settings,journee,cat_ventes,cat_annonces,cat_msg').split(',').filter(Boolean);
const LOURDE = /(?:^|[(,.=])(?:main|harvest_[^&,)]*_orders_[^&,)]*|email_bord_[^&,)]*|harvest_[^&,)]*_label_[^&,)]*|vinted_item_details)(?:[&,)]|$)/;

let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const court = (u) => decodeURIComponent(u.replace(/^https?:\/\/[^/]+/, '')).replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, '{uid}');

(async () => {
  // `BANC_SERVI=1` : l'app déjà servie sur BANC_PORT (`npx vite --port …`), quand la machine n'a pas la mémoire d'un build.
  const SERVI = !!process.env.BANC_SERVI;
  if (!SERVI) await V.demarrer();
  const b = await V.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--explicitly-allowed-ports=' + V.PORT, ...(process.env.BANC_LEGER ? ['--disable-gpu', '--disable-dev-shm-usage', '--renderer-process-limit=1'] : [])] });
  // `BANC_EMULER=1` (28 déc., quand la machine n'a pas la mémoire d'un build) : le build servi reçoit la règle de partage de CE dépôt
  // (src/lecturesPartagees.js, empaquetée par esbuild) posée AVANT l'app — son `installerLecturesPartagees` rend alors celle-ci — et le
  // changement d'écran pose `fondPendant(8000)` comme le fait App.jsx. Une ÉMULATION, dite comme telle dans le bilan.
  const EMULER = process.env.BANC_EMULER === '1';
  let initEmul = null;
  if (EMULER) {
    const esb = require(path.join(__dirname, '..', '..', 'node_modules', 'esbuild'));
    const out = esb.buildSync({ entryPoints: [path.join(__dirname, '..', '..', 'src', 'lecturesPartagees.js')], bundle: true, format: 'iife', globalName: '__vrmLP', write: false });
    initEmul = out.outputFiles[0].text + '\n;try{ __vrmLP.installerLecturesPartagees("https://lgonxzrzjcqthjtbdpzo.supabase.co"); }catch(e){}';
  }
  const etapes = [];
  const vus = [];
  let tApres = 0;
  // Un navigateur tué (mémoire de la machine) : ce qui a été compté jusque-là est rapporté, la coupure DITE (un banc ne meurt pas, il rapporte).
  let coupe = '';
  const r = await V.ouvrir(b, LARGEUR < 600 ? { width: LARGEUR, height: 844 } : { width: LARGEUR, height: 982 }, 'journee', V.ECRANS[0][1], null, {
    ...(initEmul ? { initScript: initEmul } : {}),
    // Le journal est posé AVANT le chargement : l'ouverture compte aussi ses `/api/`.
    avantGoto: async (pg) => {
      if (SERVI) await pg.route(/localhost:\d+\/api\/_lib\//, (q) => q.continue());   // servie par vite : des modules, pas des routes
      pg.on('requestfinished', async (rq) => {
        const u = rq.url(); if (!/\/rest\/v1\/|\/api\/(?!_lib\/)/.test(u)) return;
        const t = Date.now(), range = rq.headers().range || '';
        let action = ''; if (rq.method() !== 'GET' && /\/api\//.test(u)) { try { action = String((JSON.parse(rq.postData() || '{}') || {}).action || ''); } catch (_) {} }
        let n = 0; try { const rs = await rq.response(); n = rs ? (await rs.body()).length : 0; } catch (_) {}
        vus.push({ t, m: rq.method(), u: action ? u + (u.includes('?') ? '&' : '?') + '·action=' + action : u, range, n });
      });
    },
    apres: async (pg) => {
      const calme = async (auMoins) => { const t0 = Date.now(); let n = -1, st = 0; while (Date.now() - t0 < 25000) { await pg.waitForTimeout(500); if (process.env.BANC_MEMOIRE) { const mo = await pg.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1).catch(() => -2); console.log('    mémoire JS ' + mo + ' Mo · ' + vus.length + ' requêtes'); } if (vus.length === n) st++; else { st = 0; n = vus.length; } if (st >= 8 && Date.now() - t0 >= auMoins) break; } };
      await calme(4000);   // l'ouverture va jusqu'à SON calme (servie par vite, le premier chargement est lent)
      tApres = Date.now();
      const vu = new Set();
      for (const o of ONGLETS) {
        const i0 = vus.length, deja = vu.has(o);
        try {
          // Le geste réel : un toucher (pointerdown, ce que voit le partage des lectures) puis le changement d'écran de la barre.
          await pg.evaluate((t) => { try { document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); } catch (_) {} window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + t })); }, o);
          if (EMULER) await pg.evaluate(() => { try { window.__vrmLecturesPartagees.fondPendant(8000); } catch (_) {} });
          await calme(3000);
        } catch (e) { console.log('  ⚠️ ' + o + ' : ' + String(e && e.message || e).slice(0, 200)); }
        const tombe = await pg.evaluate(() => /pas pu s'afficher|Cannot access|is not defined/.test(document.body.innerText)).catch(() => true);
        etapes.push({ nom: (deja ? '↩ ' : '') + o, retour: deja, req: vus.slice(i0), tombe });
        vu.add(o);
      }
      const i0 = vus.length; await pg.waitForTimeout(REPOS_MS);
      etapes.push({ nom: `repos ${Math.round(REPOS_MS / 1000)} s`, repos: true, req: vus.slice(i0) });
      return true;
    },
  }).catch((e) => { coupe = String(e && e.message || e).split('\n')[0].slice(0, 120); return { errs: [], req: [] }; });
  if (coupe) { console.log('  ⚠️ navigateur coupé : ' + coupe); if (!tApres) tApres = Date.now() + 1; }
  // L'ouverture : tout ce qui est parti avant le premier onglet visité (jusqu'au calme de `ouvrir`).
  const ouverture = { nom: 'ouverture', req: vus.filter((x) => x.t < tApres) };
  const toutes = [ouverture, ...etapes];
  const cle = (x) => x.m + ' ' + court(x.u) + '|' + x.range;
  const dejaLu = new Map();
  const lignes = [];
  let tot = { base: 0, octets: 0, api: 0, ecrit: 0, doubles: 0 };
  for (const e of toutes) {
    const base = e.req.filter((x) => /\/rest\/v1\//.test(x.u));
    const gets = base.filter((x) => x.m === 'GET');
    const api = e.req.filter((x) => /\/api\/(?!_lib\/)/.test(x.u));
    const octets = gets.reduce((a, x) => a + (x.n || 0), 0);
    const dansEtape = new Map(); let doubles = 0, relus = 0;
    for (const x of gets) { const k = cle(x); dansEtape.set(k, (dansEtape.get(k) || 0) + 1); if (dansEtape.get(k) > 1) doubles++; else if (dejaLu.has(k)) relus++; }
    for (const x of gets) dejaLu.set(cle(x), (dejaLu.get(cle(x)) || 0) + 1);
    const lourdes = gets.filter((x) => { const s = /[?&]select=([^&]*)/.exec(x.u); const sel = s ? decodeURIComponent(s[1]) : '*'; return /(^|,)\s*(?:[^:,]+:)?(data|\*)\s*(,|$)/.test(sel) && LOURDE.test(decodeURIComponent(x.u)); });
    lignes.push({ etape: e.nom, base: gets.length, ecritures: base.length - gets.length, octets, api: api.length, doubles, relus, lourdes: lourdes.map((x) => court(x.u)), tombe: !!e.tombe, retour: !!e.retour, repos: !!e.repos, adresses: DETAIL ? [...base, ...api].sort((a, b) => a.t - b.t).map((x) => '+' + ((x.t - (e.req[0] || x).t) / 1000).toFixed(1) + 's ' + String(x.n).padStart(7) + ' o ' + (x.m === 'GET' ? '' : x.m + ' ') + court(x.u) + (x.range ? ' [' + x.range + ']' : '')) : undefined });
    tot.base += gets.length; tot.octets += octets; tot.api += api.length; tot.ecrit += base.length - gets.length; tot.doubles += doubles;
  }
  const ko2 = (n) => (n / 1024).toFixed(0) + ' Ko';
  console.log(`\nRÉSEAU PAR ONGLET — ${LARGEUR} px, base inventée (${V.base.rows.length} lignes)${EMULER ? ' — ÉMULATION : règle de partage de ce dépôt posée sur le build servi' : ''}`);
  console.log('étape'.padEnd(18) + 'lectures'.padStart(9) + 'octets'.padStart(10) + 'écrit.'.padStart(8) + '/api'.padStart(6) + 'doubles'.padStart(9) + 'relues'.padStart(8));
  for (const l of lignes) {
    console.log(l.etape.padEnd(18) + String(l.base).padStart(9) + ko2(l.octets).padStart(10) + String(l.ecritures).padStart(8) + String(l.api).padStart(6) + String(l.doubles).padStart(9) + String(l.relus).padStart(8));
    if (DETAIL) for (const a of l.adresses) console.log('      ' + a.slice(0, 220));
  }
  console.log('TOTAL'.padEnd(18) + String(tot.base).padStart(9) + ko2(tot.octets).padStart(10) + String(tot.ecrit).padStart(8) + String(tot.api).padStart(6) + String(tot.doubles).padStart(9));
  const plusRelues = [...dejaLu].filter(([, n]) => n > 2).sort((a, b) => b[1] - a[1]).slice(0, 15);
  if (plusRelues.length) { console.log('\nLes lectures faites plus de deux fois sur tout le parcours :'); for (const [k, n] of plusRelues) console.log(`  ×${n}  ${k.slice(0, 200)}`); }
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify({ largeur: LARGEUR, lignes, total: tot, plusRelues }, null, 1));
  console.log('');
  if (!MESURE) {
    const lourdes = lignes.flatMap((l) => l.lourdes.map((u) => l.etape + ' : ' + u));
    dit(!lourdes.length, 'R1 aucune ligne lourde lue entière (select=data)', lourdes.slice(0, 3).join(' · '));
    for (const l of lignes.filter((x) => x.retour)) dit(l.base <= PLAFOND_RETOUR, `R2 retour sur ${l.etape.replace('↩ ', '')} : ${l.base} lecture(s) (≤ ${PLAFOND_RETOUR})`);
    const rep = lignes.find((x) => x.repos); dit(rep && rep.base <= PLAFOND_REPOS, `R3 repos : ${rep ? rep.base : '?'} lecture(s) (≤ ${PLAFOND_REPOS})`);
    const tombes = lignes.filter((x) => x.tombe).map((x) => x.etape);
    dit(!coupe && !r.errs.length && !tombes.length, 'R4 aucune erreur de page, aucun écran tombé', [coupe, ...r.errs.slice(0, 2), ...tombes].filter(Boolean).join(' · '));
  }
  await b.close(); if (!SERVI) await V.fermer();
  process.exit(ko && !MESURE ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
