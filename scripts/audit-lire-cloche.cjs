#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « LIRE TOUS MES FAVORIS » PAR LA PAGE (1er déc., ext. 5.486.0 — `lirecloche`)
//  Un client à deux comptes : 5 notifications captées sur 1 475 sur l'un (la cloche n'en montre que 5), AUCUNE sur
//  l'autre. Depuis le 1er déc. (aucune requête directe à Vinted), plus rien ne lisait la suite de la liste. Correction :
//  sur SON toucher dans le panneau, la page complète des notifications est ouverte dans l'onglet de travail et chargée
//  jusqu'à sa dernière page ; la capture passive range chaque page reçue PAR LA PAGE.
//  Ce que l'audit exige :
//   F1  le fond : budget de lecture refusé ⇒ rien n'est ouvert ; compte de l'onglet changé ⇒ rien ; sinon UNE étape
//       `lireNotifs` par la page (`lirePageVinted`, file Vinted), page des notifications, rechargée ;
//   F2  aucune requête de VRM vers Vinted dans ce chemin (ni vintedGet, ni fetch, ni vintedSend) ;
//   F3  le geste est une LECTURE (ETAPES_LECTURE_FORM), sa route est la page des notifications, le panneau l'appelle
//       (`quoi === 'lireCloche'`), le bouton existe dans le panneau ;
//   P1  la VRAIE étape `lireNotifs` (vrm-formulaire.js, Chromium) charge la liste jusqu'à sa dernière page en faisant
//       défiler (la page de banc charge la page suivante quand on arrive en bas) ⇒ `fin: 'fin'`, toutes les pages ;
//   P2  une liste plus longue que le temps permis ⇒ `fin: 'temps'`, jamais « fin » ;
//   P3  ailleurs que sur la page des notifications ⇒ `identite`, rien lu.
//  `--racine <dossier>` : juge une autre copie (le code d'AVANT, §6.1). Aucune donnée réelle.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
const EXT = path.join(RACINE, 'vinted-sync-extension');
let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 300) : ''}`); };
const lire = (f) => { try { return fs.readFileSync(path.join(EXT, f), 'utf8'); } catch (_) { return ''; } };
const BG = lire('background.js'), FORM = lire('vrm-formulaire.js'), BADGE = lire('vrm-badge.js');
// Une fonction de haut niveau, par son texte (jusqu'à la ligne « } » qui la ferme).
const fonction = (src, nom) => { const i = src.indexOf(`async function ${nom}(`) >= 0 ? src.indexOf(`async function ${nom}(`) : src.indexOf(`function ${nom}(`); if (i < 0) return ''; const j = src.indexOf('\n}\n', i); return j < 0 ? '' : src.slice(i, j + 2); };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');

(async () => {
  // ── F1 · le fond, exécuté avec ses gardes ─────────────────────────────────
  const corps = fonction(BG, 'lireClocheParPage'), pns = fonction(BG, 'pageNotificationsSure');
  dit(!!corps, 'F0 le fond a une lecture de la liste des notifications par la page (`lireClocheParPage`)');
  const essai = async ({ budget = null, autre = false, cloche = null, page = { ok: true, fin: 'fin', lu: { pages: 3, plusHaute: 3, totalPages: 3 } } } = {}) => {
    const j = { lectures: [], diag: [], req: [] };
    const ctx = vm.createContext({
      getStoredAccounts: async () => [{ vinted_user_id: '900111', domain: 'www.vinted.fr' }],
      gardeLecture: async () => budget, gardeStricte: async () => autre,
      pageNotifsConnue: async () => '', noterDiag: (x) => j.diag.push(x), wait: async () => {},
      pauseLecture: () => 1, freinVinted: (x) => x === 403 || x === 429,
      vintedPage: async (acc, m, u) => { j.req.push(m + ' ' + u); return cloche ? cloche(Number(/page=(\d+)/.exec(u)[1])) : { ok: false, status: 0 }; },
      lirePageVinted: async (acc, geste, d) => { j.lectures.push({ geste, d }); return page; },
    });
    if (!corps) return { j, r: null };
    vm.runInContext(pns + '\n' + corps + '\nthis.f = lireClocheParPage;', ctx);
    const r = await ctx.f('900111');
    return { j, r };
  };
  { const { j, r } = await essai({ budget: { ok: false, error: 'Budget de lecture atteint.' } });
    dit(r && r.ok === false && r.code === 'budget' && j.lectures.length === 0, 'F1a budget de lecture refusé ⇒ rien n’est ouvert, la raison est dite', JSON.stringify({ r, n: j.lectures.length })); }
  { const { j, r } = await essai({ autre: true });
    dit(r && r.ok === false && r.code === 'compte' && j.lectures.length === 0, 'F1b compte de l’onglet changé ⇒ rien n’est lu', JSON.stringify({ r, n: j.lectures.length })); }
  { const { j, r } = await essai();
    const l = j.lectures[0] || {};
    dit(j.lectures.length === 1 && l.geste === 'lireNotifs' && l.d && l.d.page === '/member/notifications' && l.d.recharger === true, 'F1c sinon UNE étape `lireNotifs` par la page, sur la page des notifications, rechargée', JSON.stringify(j.lectures));
    dit(r && r.ok === true && r.fin === 'fin' && r.totalPages === 3, 'F1d le résultat dit jusqu’où la liste a été lue', JSON.stringify(r)); }
  // 5.806 (mesuré le 26 déc.) : la cloche par SA requête, depuis la page (`vintedPage`) ; l'ancienne lecture (la page ouverte) n'est plus que le repli.
  { const { j, r } = await essai({ cloche: (p) => ({ ok: true, status: 200, json: { notifications: [{ id: 'n' + p }], pagination: { total_pages: 3 } } }) });
    dit(r && r.ok && r.fin === 'fin' && r.pages === 3 && j.req.length === 3 && j.req.every((x) => /^GET https:\/\/api\.vinted\.fr\/inbox-notifications\/v1\/notifications\?page=\d+&per_page=20$/.test(x)) && !j.lectures.length, 'F1f la liste lue jusqu’à sa dernière page par la requête de la page, AUCUNE page ouverte', JSON.stringify({ r, j })); }
  { const { j, r } = await essai({ cloche: () => ({ ok: false, status: 403 }) });
    dit(r && !r.ok && r.code === 'pause' && j.req.length === 1 && !j.lectures.length, 'F1g un 403 arrête tout : ni page suivante, ni repli', JSON.stringify({ r, j })); }
  { const { r } = await essai({ page: { ok: false, rienParti: true, raison: 'La page n’est pas la bonne.' } });
    dit(r && r.ok === false && /page/.test(String(r.raison)), 'F1e une page pas lue ⇒ « pas lu », dit, jamais « fini »', JSON.stringify(r)); }

  // ── F2 · aucune requête de VRM ────────────────────────────────────────────
  const c = sansCommentaires(corps);
  dit(!!c && !/\b(?:vintedGet|vintedGetCookie|vintedSend|fetch|requeteVinted)\s*\(/.test(c) && !/vintedPage\(acc, '(?!GET')/.test(c), 'F2 aucune requête hors de la page, aucune écriture (vintedPage GET seulement)');

  // ── F3 · branchements ─────────────────────────────────────────────────────
  dit(/const ETAPES_LECTURE_FORM = new Set\(\[[^\]]*'lireNotifs'/.test(BG), 'F3a `lireNotifs` est une LECTURE (aucune file d’écriture, aucun geste appris)');
  dit(/lireNotifs:\s*\{\s*route:\s*\(d\)\s*=>\s*pageNotificationsSure\(d\.page\)/.test(BG), 'F3b sa route est la page des notifications (adresse revérifiée)');
  dit(/quoi === 'lireCloche'[\s\S]{0,300}lireClocheParPage\(o\.uid\)/.test(BG), 'F3c le panneau l’appelle pour le compte de SON onglet (`quoi: lireCloche`)');
  dit(/data-fav-lirecloche/.test(BADGE) && /demander\('lireCloche'/.test(BADGE), 'F3d le panneau des favoris porte le bouton « Lire tous mes favoris »');

  // ── P · la VRAIE étape, dans Chromium ─────────────────────────────────────
  let PW = null; try { PW = require(path.join(__dirname, '..', 'node_modules', 'playwright')); } catch (_) { PW = null; }
  if (!PW || !FORM) { dit(false, 'P0 Chromium et vrm-formulaire.js disponibles'); }
  else {
    const nav = await PW.chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
    // La page des notifications du banc : 10 lignes par page ; arrivée en bas ⇒ la page suivante (comme Vinted), avec
    // ce que la page « reçoit » rangé dans `__vrmLuPage` (le rôle d'inject.js).
    const html = (total) => `<!doctype html><meta charset="utf-8"><body style="margin:0"><main id="l"></main><script>
      const TOTAL=${total}; let page=0, charge=false;
      function suite(){ if(charge||page>=TOTAL) return; charge=true; setTimeout(()=>{ page++; const L=globalThis.__vrmLuPage=globalThis.__vrmLuPage||{notifs:{},refus:[]};
        const n=[]; for(let i=0;i<10;i++){ const id='n'+page+'_'+i; n.push({id,link:'/items/'+(1000+page*10+i)+'/want_it/new?offering_id='+(50+i)}); const a=document.createElement('a'); a.href=n[i].link; a.textContent='favori '+id; a.style.cssText='display:block;height:90px'; document.getElementById('l').appendChild(a); }
        L.notifs[page]={j:{notifications:n,pagination:{current_page:page,total_pages:TOTAL}},page}; charge=false; },150); }
      suite(); addEventListener('scroll',()=>{ if(innerHeight+scrollY>=document.documentElement.scrollHeight-300) suite(); });
    </script>`;
    const etape = async (chemin, total, d) => {
      const ctx = await nav.newContext({ viewport: { width: 800, height: 700 } });
      const pg = await ctx.newPage();
      await pg.route('https://www.vinted.fr/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: html(total) }));
      await pg.goto('https://www.vinted.fr' + chemin); await pg.waitForTimeout(400);
      await pg.addScriptTag({ content: FORM });
      const r = await pg.evaluate((d0) => globalThis.__vrmFormulaire ? globalThis.__vrmFormulaire('lireNotifs', d0) : { ok: false, code: 'script' }, d);
      await ctx.close(); return r;
    };
    const r1 = await etape('/member/notifications', 6, { maxMs: 60000 });
    dit(r1 && r1.ok === true && r1.fin === 'fin' && r1.lu && r1.lu.plusHaute === 6 && r1.lu.totalPages === 6, 'P1 la liste est chargée en défilant jusqu’à sa DERNIÈRE page (6 sur 6), « fin »', JSON.stringify(r1));
    const r2 = await etape('/member/notifications', 200, { maxMs: 5000 });
    dit(r2 && r2.ok === true && r2.fin === 'temps' && r2.lu && r2.lu.plusHaute < 200, 'P2 trop longue pour le temps permis ⇒ « temps » (la suite reste à lire), jamais « fin »', JSON.stringify(r2));
    const r3 = await etape('/inbox', 3, { maxMs: 5000 });
    dit(r3 && r3.ok === false && r3.code === 'identite', 'P3 ailleurs que sur la page des notifications ⇒ rien lu (`identite`)', JSON.stringify(r3));
    await nav.close();
  }
  console.log(ko ? `\n❌ lire la cloche : ${ko} défaut(s)` : '\n✅ lire la cloche : tout est vérifié');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
