// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE CHARGEMENT NE BOUGE PAS » (10 déc., chargement-stable)
//
//  Julien (10 déc., iPhone, après la suite design v4) : « Ça prend du temps au chargement et ça bouge encore ».
//  Mesuré : la somme des `layout-shift` valait 0 sur chaque onglet et onglets-v3 V1 était vert — ce qui bougeait, ce sont des
//  REMPLACEMENTS que layout-shift ne compte pas (un bloc retiré, un autre posé) : une case choisie d'office qui change quand une
//  lecture arrive (Achats : « En route » puis « À retirer », la liste entière remplacée), le voile de lancement opaque posé sur un
//  écran déjà peint, un écran qui redevient vide entre son attente et son contenu.
//
//  Comme Julien le voit : appareil « iPhone 13 » (390 × 844, tactile, zone du haut 47/34), SOMBRE (le défaut), processeur ×4
//  (CDP), chaque réponse de la base retenue BANC_LENT ms (150 par défaut). Deux profils : « neuf » (rien sur l'appareil) et
//  « retour » (l'app a déjà tourné : Ventes puis cet onglet, puis on la rouvre). Base de démonstration INVENTÉE
//  (`_base-demo-v4.cjs`), garde réseau : rien ne sort. Onglets : Aujourd'hui, Annonces, Ventes, Achats, Argent, eBay.
//  Dans la page, à CHAQUE image, de la première à BANC_DUREE (14 s) :
//    S1 · aucun `layout-shift` (somme 0, hors geste) ;
//    S2 · la case ou la pilule PLEINE d'un écran ne change pas seule : une fois une case pleine montrée, elle ne cède sa place à
//         aucune autre sans un geste (jugé par les attributs data-* de la case, jamais son libellé ; une rangée qui ARRIVE dans sa
//         place réservée n'est pas un changement, S1 juge sa place) ;
//    S3 · aucun voile de lancement (`[data-vrm-revele]`) au-dessus de 0,5 d'opacité : l'écran dessous est lisible dès la 1re image ;
//    S4 · une fois quelque chose montré sous le titre (attente, copie ou contenu), l'écran ne redevient jamais vide plus de 100 ms.
//    S5 · (10 déc.) la ligne d'état ne naît pas dans le flux au-dessus d'un écran déjà montré (plus de 100 ms après) : arrivée
//         tard, elle flotte au-dessus de la barre d'onglets (`data-etat-lecture-flottante`).
//  Et les temps (rapportés, pas jugés) : fin de l'écran de démarrage, premier contenu, écran prêt, premier écran sans brique d'attente.
//
//    node scripts/bancs/chargement-stable.cjs   (BANC_DIST=<dist> · ONGLETS=journee,… · PROFILS=neuf,retour · CPU=4 · BANC_LENT=150)
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
if (!process.env.BANC_LENT) process.env.BANC_LENT = '150';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
// `compta:sansargent` : Argent sur la même base SANS la lecture du porte-monnaie (`harvest_*_billing`) ⇒ la ligne
// « Porte-monnaie en cours de lecture » naît pendant le chargement (10 déc. : elle poussait l'écran de ~70 px).
const ONGLETS = String(process.env.ONGLETS || 'journee,annonces,ventes,achats,compta,compta:sansargent,plat_ebay').split(',').filter(Boolean);
const PROFILS = String(process.env.PROFILS || 'neuf,retour').split(',').filter(Boolean);
const CPU = Number(process.env.CPU || 4);
const DUREE = Number(process.env.BANC_DUREE || 14000);
const IPHONE = (pw.devices && pw.devices['iPhone 13']) || {};

function sonde() {
  const t0 = performance.now();
  const S = window.__cs = { cls: 0, shifts: [], actif: null, changes: [], voileMax: 0, vide: [], videDebut: null, montre: null, demarrage: null, pret: null, utile: null, geste: false };
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, () => { S.geste = true; }, true);
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (e.hadRecentInput) continue; S.cls += e.value;
    if (S.shifts.length < 6) S.shifts.push(Math.round(e.startTime) + 'ms ' + (e.sources || []).slice(0, 2).map((s) => { const n = s.node; return (n && n.nodeType === 1 ? n.tagName.toLowerCase() + '.' + String(n.className || '').split(' ')[0] : '#texte') + ` y${Math.round(s.previousRect.y)}→${Math.round(s.currentRect.y)}`; }).join(' ; ')); } }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
  const CASES = '.n-v3-pilule, .n-v3-capsule-choix, .n-v3-tuile, [data-av3-tuile], [data-n-pilule], .n-segmente-choix, [data-n-puce]';
  // (une COPIE d'écran est inerte mais MONTRÉE : elle compte pour S4 ; S2 ne juge que l'écran vrai)
  const vu = (e, copieAussi = false) => { if (!e.getClientRects().length || e.closest(copieAussi ? '[hidden],.vrm-attente-cache,.n-feuille,[role="dialog"]' : '[hidden],[inert],.vrm-attente-cache,.n-feuille,[role="dialog"]')) return false; let op = 1; for (let q = e; q && q !== document.documentElement; q = q.parentElement) { op *= parseFloat(getComputedStyle(q).opacity); if (op < 0.05) return false; } const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  const cleCase = (e) => [...e.attributes].filter((a) => a.name.startsWith('data-') && !/-n$|valeur|compte|vu|entree/.test(a.name)).map((a) => a.name + '=' + a.value).sort().join(' ') || (e.className && String(e.className).split(' ')[0]);
  const tour = () => {
    const t = Math.round(performance.now() - t0);
    try {
      const dem = document.getElementById('vrm-demarrage');
      const demVu = dem && dem.isConnected && getComputedStyle(dem).display !== 'none' && parseFloat(getComputedStyle(dem).opacity) > 0.05;
      if (!demVu && S.demarrage == null) S.demarrage = t;
      // S3 · le voile
      const v = document.querySelector('[data-vrm-revele]');
      if (v) S.voileMax = Math.max(S.voileMax, parseFloat(getComputedStyle(v).opacity) || 0);
      const main = document.querySelector('.vrm-main');
      const barre = [...document.querySelectorAll('.n-barre-titre')].find((e) => e.getClientRects().length);
      if (!demVu && main && barre) {
        const bas = barre.getBoundingClientRect().bottom;
        // S4 · quelque chose de visible sous le titre (un bloc d'au moins 2 000 px², hors barres)
        let quelque = false;
        for (const e of main.querySelectorAll('section, article, ul, li, img, h2, h3, p, .n-os, .vrm-sq-barre, [class*="n-v3-"], [class*="n-v4-"], [class*="av3"], [data-squelette] *')) {
          if (e.closest('.n-barre-titre, .n-onglets')) continue;
          const r = e.getBoundingClientRect(); if (r.width * r.height < 2000 || r.top < bas - 1 || r.top > innerHeight) continue;
          if (!vu(e, true)) continue;
          const cs = getComputedStyle(e);
          const peint = (cs.backgroundColor && !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor)) || e.tagName === 'IMG' || (e.textContent || '').trim();
          if (peint) { quelque = true; break; }
        }
        if (quelque) { if (S.montre == null) S.montre = t; if (S.videDebut != null) { if (t - S.videDebut > 100) S.vide.push(`${S.videDebut}→${t} ms`); S.videDebut = null; } }
        else if (S.montre != null && S.videDebut == null) S.videDebut = t;
        // S2 · la case pleine
        const actives = [...main.querySelectorAll(CASES)].filter((e) => (e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-checked') === 'true' || e.getAttribute('aria-selected') === 'true' || e.classList.contains('is-actif')) && vu(e)).map(cleCase).sort().join(' | ');
        if (actives) { const avant = S.actif ? S.actif.split(' | ') : [], maint = actives.split(' | '); if (S.actif && avant.some((k) => !maint.includes(k)) && !S.geste && S.changes.length < 5) S.changes.push(`${t} ms : « ${S.actif} » → « ${actives} »`); S.actif = actives; }
        if (S.pret == null && document.querySelector('.vrm-attente[data-attente="pret"], .vrm-attente[data-attente="plafond"]')) S.pret = t;
        // S5 · la ligne d'état (« … en cours de lecture ») ne naît jamais DANS le flux au-dessus d'un écran déjà montré : elle
        // le pousserait d'un bloc (Argent : ~70 px), sans layout-shift quand l'écran se remplace au même moment.
        if (S.ligne == null) { const l = document.querySelector('[data-etat-lecture]'); if (l && l.getClientRects().length) { const fl = l.hasAttribute('data-etat-lecture-flottante');
          S.ligne = t + (fl ? ' (flottante)' : ''); if (!fl && S.montre != null && t - S.montre > 100) S.lignePousse = `née à ${t} ms dans le flux, l'écran montré depuis ${S.montre} ms`; } }
        if (S.utile == null && S.pret != null) {
          const os = [...main.querySelectorAll('.n-os, .vrm-sq-barre, [data-squelette]')].some((b) => { const r = b.getBoundingClientRect(); return r.height > 0 && r.top < innerHeight && r.bottom > bas && !b.closest('[hidden],.vrm-attente-cache'); });
          if (!os) S.utile = t;
        }
      }
    } catch (_) {}
    if (t < 20000) requestAnimationFrame(tour);
  };
  requestAnimationFrame(tour);
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  const URL = (t) => `${process.env.BANC_URL || `http://localhost:${P.PORT}`}/?tab=${t}`;
  let defauts = 0, juges = 0;
  const dire = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) defauts++; };
  try {
    for (const profil of PROFILS) for (const cas of ONGLETS) {
      const [onglet, variante] = cas.split(':');
      const base = fabriquerDemo();
      if (variante === 'sansargent') base.rows = base.rows.filter((r) => !/_billing$/.test(String(r.id)));
      const o = await P.ouvrir(nav, { W: 390, sombre: true, b: base, url: '/manifest.webmanifest', api: B.apiVolume, dsf: 2, contexte: { userAgent: IPHONE.userAgent },
        ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
      try {
        const s = await o.ctx.newCDPSession(o.pg);
        await s.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34, left: 0, right: 0 } }).catch(() => {});
        if (profil === 'retour') {   // l'app a déjà tourné sur cet appareil (Ventes publie ce que les autres écrans lisent), puis CET onglet
          await o.pg.goto(URL('ventes'), { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(6000);
          if (onglet !== 'ventes') { await o.pg.goto(URL(onglet), { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(6000); }
        }
        await o.pg.addInitScript(sonde);
        await s.send('Emulation.setCPUThrottlingRate', { rate: CPU });
        await o.pg.goto(URL(onglet), { waitUntil: 'domcontentloaded' });
        await o.pg.waitForTimeout(DUREE);
        await s.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        const m = await o.pg.evaluate(() => { const S = window.__cs; if (S.videDebut != null) S.vide.push(`${S.videDebut}→… ms`); return S; });
        juges++;
        const T = `${cas} · ${profil}`;
        console.log(`   ⏱  ${T} : démarrage ${m.demarrage ?? '—'} ms · premier contenu dans l'app ${m.montre ?? '—'} ms · prêt ${m.pret ?? '—'} ms · sans attente ${m.utile ?? '—'} ms${m.ligne != null ? ` · ligne d'état ${m.ligne}` : ''}`);
        dire(m.cls === 0, `${T} · S1 aucun layout-shift${m.cls ? ` — ${m.cls.toFixed(4)} (${m.shifts.join(' | ')})` : ''}`);
        dire(!m.changes.length, `${T} · S2 la case pleine ne change pas seule${m.changes.length ? ' — ' + m.changes.join(' ; ') : ''}`);
        dire(m.voileMax <= 0.5, `${T} · S3 aucun voile opaque sur l'écran peint${m.voileMax > 0.5 ? ` — voile à ${m.voileMax.toFixed(2)}` : ''}`);
        dire(!m.lignePousse, `${T} · S5 la ligne d'état ne pousse pas un écran déjà montré${m.lignePousse ? ' — ' + m.lignePousse : ''}`);
        dire(!m.vide.length, `${T} · S4 jamais vide après avoir montré quelque chose${m.vide.length ? ' — vide ' + m.vide.join(', ') : ''}`);
        if (m.montre == null) dire(false, `${T} · rien montré sous le titre en ${DUREE} ms (écran pas chargé ?)`);
        if (o.erreurs.length) dire(false, `${T} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
      } catch (e) { dire(false, `${cas} · ${profil} · le banc a échoué : ${String(e && e.message || e).slice(0, 160)}`); }
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${defauts ? '❌' : '✅'} chargement-stable : ${juges} chargements jugés, ${defauts} défaut(s) (iPhone 13 émulé, sombre, CPU ×${CPU}, base +${process.env.BANC_LENT} ms)`);
  process.exit(defauts ? 1 : 0);
})();
