// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LES REPÈRES NE BOUGENT PAS » (10 déc. 2026, lot chargement-rapide)
//
//  Julien (10 déc., vidéo iPhone de la production, 15:28) : « quand j'ouvre l'application, que je navigue entre les onglets,
//  toutes les cases bougent jusqu'à se former […] Je veux que peu importe ce qu'il y a dans les cases, ça ne bouge pas, que
//  les données soient remplies ou pas. Ça doit être comme une application luxueuse. »
//  Vu image par image dans sa vidéo : Aujourd'hui (deux cartes « Retirée partout » insérées EN TÊTE : tout descend de
//  ~147 px), Argent (la ligne « Vu à 13:22 » retirée : tout remonte de ~10 px), Achats (copie → écran vrai : le titre remonte),
//  Ventes (copie périmée remplacée d'un bloc).
//
//  Le layout-shift de Chrome ne voit pas ces remplacements. Ce banc relève, À CHAQUE IMAGE (requestAnimationFrame), de la
//  première image peinte jusqu'à BANC_DUREE (10 s), la position et la taille de chaque REPÈRE visible dans le premier écran
//  de `.vrm-main` (la copie d'écran comprise : elle est montrée) :
//    titre (h1), pastilles et segments (cases), tuiles, bouton plein, en-têtes de groupe, les 6 premières rangées.
//  Un repère est reconnu par son rôle et son rang dans ce rôle (le 1er titre, la 2e pastille, la 3e rangée…).
//    R1 · un repère déjà peint ne change ni de place ni de taille (> 1 px) sans geste — un bloc inséré AU-DESSUS fait bouger
//         ceux d'en dessous, il est donc pris ;
//    R2 · la case pleine (pastille / segment choisi) ne change pas sans geste.
//  Profils : `neuf` (appareil vide) et `retour` (l'app a déjà tourné : Ventes puis cet onglet, puis on la rouvre : la COPIE
//  d'écran est montrée d'abord) ; `retour-lent` (1er janv. 2027, Achats seul) : la même réouverture, les feuilles de style de l'écran mettent 2,2 s à
//  arriver — la copie ne se peint jamais sans sa mise en page (WebKit en CI : « Saint Malo · Casier Gare » et « Trajet » recomposés). Base de démonstration INVENTÉE (`_base-demo-v4`), réponses retenues BANC_LENT ms (150 ;
//  600 pour « données tardives »). Garde réseau : rien ne sort.
//
//    node scripts/bancs/reperes-fixes.cjs   (BANC_DIST=<dist> · ONGLETS=journee,… · PROFILS=neuf,retour · CPU=4 ·
//      BANC_LENT=150 · BANC_DUREE=10000 · NAVIGATEUR=chromium|webkit · CAPTURES=<dossier> : bandes 0,1/0,3/0,6/1/2/4 s)
//  Sous WebKit (CI, « Bancs sous WebKit ») : `NAVIGATEUR=webkit` — sans CDP, le processeur n'est pas ralenti.
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
// (1er janv.) Joué à 14 h 30 à Paris : la base inventée date ses ventes par rapport à MAINTENANT ; vers minuit, un groupe « demain » de plus
// s'intercale dans Ventes (35 px d'en-tête) et la 5ᵉ rangée du squelette n'est plus en face — le jeu changeait, pas l'écran.
require('./_deux-horloges.cjs')(__filename, {}, ['jour ordinaire']);
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
if (!process.env.BANC_LENT) process.env.BANC_LENT = '150';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const ONGLETS = String(process.env.ONGLETS || 'journee,journee:retraits,annonces,ventes,achats,compta,messages,garage,plat_ebay').split(',').filter(Boolean);
const PROFILS = String(process.env.PROFILS || 'neuf,retour,retour-lent,neuf-lent').split(',').filter(Boolean);
const CPU = Number(process.env.CPU || 4);
const DUREE = Number(process.env.BANC_DUREE || 12000);
const NAV = process.env.NAVIGATEUR === 'webkit' ? 'webkit' : 'chromium';
const CAPTURES = process.env.CAPTURES || '';
const INSTANTS = process.env.INSTANTS ? process.env.INSTANTS.split(',').map(Number) : [100, 300, 600, 1000, 2000, 4000];
const IPHONE = (pw.devices && pw.devices['iPhone 13']) || {};

function sonde(duree) {
  const t0 = performance.now();
  const S = window.__rf = { os: {}, vus: {}, bouges: [], actif: null, changes: [], geste: false, premier: null, images: 0 };
  for (const ev of ['pointerdown', 'keydown', 'touchstart', 'wheel']) addEventListener(ev, () => { S.geste = true; }, true);
  // Un REPÈRE : un élément du premier écran qui porte SON propre texte (un titre, un libellé, une pastille, un en-tête, le nom
  // d'une rangée), reconnu par ce texte sans ses chiffres (« À envoyer 5 » et « À envoyer 2 » sont le même repère) et son rang
  // parmi les textes identiques. La copie d'écran et l'écran vrai portent les mêmes textes : passer de l'une à l'autre en
  // déplaçant un libellé est pris. Les chiffres seuls (« 13 », « 102 € ») ne sont pas des repères : leur libellé l'est.
  // (12 déc., iphone) + l'île du haut (`.n-ile-zone`, src/natif/Ile.jsx) : une bulle FLOTTANTE (« Mis à jour à hh:mm »…) qui se
  // déploie et se replie exprès, posée au-dessus de l'écran — elle ne pousse rien ; ce n'est pas un repère de l'écran.
  // (1er janv.) + la rangée où un bordereau ARRIVE (src/colis/ArriveeBordereau.jsx, « moment 8 » choisi par Julien) : elle se pose exprès.
  const cache = (e) => !!e.closest('[hidden],.vrm-attente-cache,.n-feuille,[role="dialog"],[aria-hidden="true"],.n-onglets,[data-etat-lecture-flottante],.n-ile-zone,[data-ab-attend],[data-ab-pose]');
  const visible = (e) => { if (!e.getClientRects().length || cache(e)) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= innerHeight - 90) return false; let op = 1; for (let q = e; q && q !== document.documentElement; q = q.parentElement) { op *= parseFloat(getComputedStyle(q).opacity); if (op < 0.05) return false; } return true; };
  const propre = (e) => { let t = ''; for (const n of e.childNodes) if (n.nodeType === 3) t += n.nodeValue; return t.replace(/[\d\s.,:€%–—+−-]+/g, ' ').trim().slice(0, 30); };
  const nom = (e) => (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24);
  const tour = () => {
    const t = Math.round(performance.now() - t0);
    S.images++;
    try {
      const dem = document.getElementById('vrm-demarrage');
      const demVu = dem && dem.isConnected && getComputedStyle(dem).display !== 'none' && parseFloat(getComputedStyle(dem).opacity) > 0.05;
      // Tout le document (la copie peinte avant l'app, `#vrm-apercu`, est hors de `.vrm-main`), sauf la barre d'onglets du bas
      // (coupée par `visible` : les 90 px du bas) et ce qui est caché.
      const main = document.body;
      if (!demVu && !S.geste && main) {
        const rang = {};
        let n = 0;
        // Un texte dont le NOMBRE d'éléments change d'une image à l'autre (un « Voir » qui part) : ses rangs se décalent, ce n'est pas
        // un déplacement — ces repères sont recalés sans être jugés (un élément qui reste et bouge est jugé par son propre texte).
        const compte = {};
        for (const e of main.querySelectorAll('*')) { const txt = propre(e); if (/[A-Za-zÀ-ÿ]{2}/.test(txt) && visible(e)) compte[txt] = (compte[txt] || 0) + 1; }
        const recaler = new Set(Object.keys(compte).filter((k) => S.comptes && S.comptes[k] !== undefined && S.comptes[k] !== compte[k]));
        for (const k of Object.keys(S.comptes || {})) if (!(k in compte)) recaler.add(k);
        S.comptes = compte;
        for (const e of main.querySelectorAll('*')) {
          if (n > 120) break;
          const txt = propre(e); if (!/[A-Za-zÀ-ÿ]{2}/.test(txt)) continue;
          if (!visible(e)) continue;
          const k = txt + '#' + (rang[txt] = (rang[txt] || 0) + 1); n++;
          const r = e.getBoundingClientRect();
          const p = { x: Math.round(r.left), y: Math.round(r.top), h: Math.round(r.height) };
          const avant = S.vus[k];
          if (!avant || recaler.has(txt)) { S.vus[k] = { ...p, t }; if (S.premier == null) S.premier = t; continue; }
          const d = Math.max(Math.abs(p.x - avant.x), Math.abs(p.y - avant.y), Math.abs(p.h - avant.h));
          if (d > 1) { if (S.bouges.length < 14) S.bouges.push(`${t} ms « ${k} » ${avant.x},${avant.y} → ${p.x},${p.y}${p.h !== avant.h ? ` (h ${avant.h}→${p.h})` : ''}`); S.vus[k] = { ...p, t }; }
        }
        const actives = [...document.querySelectorAll('.vrm-main [aria-pressed="true"], .vrm-main [aria-selected="true"], .vrm-main [aria-checked="true"], .vrm-main .is-actif, .vrm-main .n-v3-pilule, .vrm-main .n-v3-capsule-choix, .vrm-main .n-v3-tuile, .vrm-main [data-av3-tuile], .vrm-main [data-n-pilule], .vrm-main .n-segmente-choix, .vrm-main [data-n-puce], .vrm-main [role="tab"]')]
          .filter((e) => (e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-checked') === 'true' || e.getAttribute('aria-selected') === 'true' || e.classList.contains('is-actif')) && visible(e))
          .map((e) => nom(e).replace(/[\d\s.,–—-]+/g, ' ').trim()).sort().join(' | ');
        if (actives) { if (S.actif && S.actif !== actives && S.changes.length < 5) S.changes.push(`${t} ms : « ${S.actif} » → « ${actives} »`); S.actif = actives; }
      }
    } catch (_) {}
    // R3 · les os du squelette (`data-sq-repere`, src/Squelette.jsx) : leur dernière place vue, pour la comparer à l'écran vrai.
    try { const rg = {}; for (const e of document.querySelectorAll('[data-sq-repere]')) { const rr = e.getBoundingClientRect(); if (!e.getClientRects().length || rr.width < 2 || e.closest('[hidden],.vrm-attente-cache') || getComputedStyle(e).visibility === 'hidden') continue; { let op = 1; for (let q = e; q && q !== document.documentElement; q = q.parentElement) op *= parseFloat(getComputedStyle(q).opacity); if (op < 0.05) continue; } const k = e.getAttribute('data-sq-repere'); const i = (rg[k] = (rg[k] || 0) + 1); const r = e.getBoundingClientRect(); const sqE = e.closest('[data-squelette]'); const de = document.documentElement; S.os[k + '#' + i] = { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), t, ecran: sqE ? sqE.getAttribute('data-squelette') : (de.getAttribute('data-vrm-boot-tab') || de.getAttribute('data-vrm-boot-forme') || '') }; } } catch (_) {}
    // Un squelette montré (celui de l'app, `[data-squelette]`, ou celui peint avant l'app) : noté, pour R3.
    try { if (!S.sqVu) { const q = [...document.querySelectorAll('[data-squelette], html[data-vrm-boot-forme] #vrm-demarrage .vrm-boot-sq')].find((e) => e.getClientRects().length && !e.closest('.vrm-attente-cache,[hidden]') && getComputedStyle(e).display !== 'none'); if (q) S.sqVu = t; } } catch (_) {}
    if (t < duree) requestAnimationFrame(tour);
  };
  requestAnimationFrame(tour);
}

(async () => {
  // Les feuilles retenues (`retour-lent`) : au serveur du banc, pour que le service worker n'y échappe pas.
  const serveurs = P.srv.listeners('request'); let retenir = 0, retenues = 0;
  P.srv.removeAllListeners('request');
  P.srv.on('request', (q, r) => { const aller = () => serveurs.forEach((f) => f.call(P.srv, q, r)); if (retenir && /\/assets\/Achats[^?]*\.css/.test(q.url)) { retenues++; setTimeout(aller, retenir); } else aller(); });
  await new Promise((r) => P.srv.listen(P.PORT, r));
  // `BANC_POLICE="DejaVu Sans"` : un système SANS SF ni Inter (le serveur de la CI WebKit), où la police de secours est plus large.
  const env = { ...process.env };
  if (process.env.BANC_POLICE) { const d = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vrm-police-')), f = path.join(d, 'fonts.conf');
    fs.writeFileSync(f, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>/usr/share/fonts</dir><dir>/usr/local/share/fonts</dir><cachedir>${d}</cachedir><selectfont><rejectfont><pattern><patelt name="family"><string>Inter</string></patelt></pattern></rejectfont></selectfont><match target="pattern"><edit name="family" mode="assign" binding="same"><string>${process.env.BANC_POLICE}</string></edit></match></fontconfig>`);
    env.FONTCONFIG_FILE = f; }
  const nav = NAV === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch({ env, executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  const URL = (t) => `${process.env.BANC_URL || `http://localhost:${P.PORT}`}/?tab=${t}`;
  let defauts = 0, juges = 0;
  const dire = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) defauts++; };
  if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
  try {
    for (const profil of PROFILS) for (const cas of ONGLETS) {
      const [onglet, variante] = cas.split(':'); const lent = /-lent$/.test(profil); if (lent && onglet !== 'achats') continue;
      const base = fabriquerDemo();
      // (1er janv.) La base GARDE ce que l’app y écrit, comme la vraie : sinon les numéros donnés ici se relisaient absents, et le bloc
      // « Recharge pour revoir les bons numéros » couvrait l’écran au bout de 5 s — une panne fabriquée par le jeu.
      base.garderEcritures = true;
      // `journee:retraits` : deux ventes « Retirée partout » publiées par une ouverture d'avant (la vidéo de Julien, 10 déc.) — la
      // liste rangée sur l'appareil (`vrm_retirer_partout`), inventée.
      const lsCas = variante === 'retraits' ? { vrm_retirer_partout: JSON.stringify({ v: 1, at: Date.now() - 3600e3, complet: true, ambigus: 0, pasSurs: [], items: [
        { site: 'leboncoin', id: '9900001', compte: 'lbc-banc', num: '41', venduSur: 'Vinted', enLigne: true, titre: 'Nike shox TL noir et bleu marine' },
        { site: 'ebay', id: '9900002', compte: 'ebay-banc', num: '42', venduSur: 'Vinted', enLigne: true, titre: 'Nike air max 1 SH Treeline skunk' }] }) } : {};
      const o = await P.ouvrir(nav, { W: 390, sombre: true, b: base, url: '/manifest.webmanifest', api: B.apiVolume, dsf: 2, contexte: NAV === 'webkit' ? {} : { userAgent: IPHONE.userAgent },
        ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }), ...lsCas } });
      try {
        const s = NAV === 'chromium' ? await o.ctx.newCDPSession(o.pg) : null;
        if (s) await s.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34, left: 0, right: 0 } }).catch(() => {});
        if (!/^neuf/.test(profil)) {
          await o.pg.goto(URL('ventes'), { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(6000);
          if (onglet !== 'ventes') { await o.pg.goto(URL(onglet), { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(6000); }
        }
        await o.pg.addInitScript(sonde, DUREE);
        if (process.env.RETENUE_WEBKIT) await o.pg.addInitScript(require('./_feuilles-webkit.cjs'));   // la règle de Safari pour deux feuilles en route, jouée dans Chromium
        if (s) await s.send('Emulation.setCPUThrottlingRate', { rate: CPU });
        retenir = lent ? +(process.env.BANC_RETENUE || (profil === 'neuf-lent' ? 3000 : 2200)) : 0;   // `neuf-lent` : aucune copie, le chargeur de Vite décide seul (deux morceaux, une même feuille)
        retenues = 0;
        if (retenir) { await o.pg.evaluate(async () => { for (const c of await caches.keys()) await caches.delete(c); for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); }).catch(() => {}); if (s) await s.send('Network.clearBrowserCache').catch(() => {}); }
        const tNav = Date.now();
        await o.pg.goto(URL(onglet), { waitUntil: 'commit' });
        if (CAPTURES) for (const ms of INSTANTS) { const reste = ms - (Date.now() - tNav); if (reste > 0) await o.pg.waitForTimeout(reste); await o.pg.screenshot({ path: path.join(CAPTURES, `${cas.replace(':', '-')}-${profil}-${String(ms).padStart(4, '0')}.png`) }).catch(() => {}); }
        const reste = DUREE + 300 - (Date.now() - tNav); if (reste > 0) await o.pg.waitForTimeout(reste);
        if (s) await s.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        // R3 : chaque os du squelette vu doit avoir, dans l'écran vrai, le bloc du même nom au même rang, et tenir DEDANS.
        const VRAI = { pilule: '.vrm-main .n-v3-pilules .n-segmente-choix', lab: '.vrm-main .n-v4-lab', gros: '.vrm-main .n-v4-gros', sous: '.vrm-main .n-v4-heros .n-v4-sous',
          barre: '.vrm-main .n-v4-barres > div', repartition: '.vrm-main .n-v4-rep', repli: '.vrm-main .vrm-compta-replis > .vrm-compta-repli', graphe: '.vrm-main .n-v4-graphe', plein: '.vrm-main .n-v4-plein',
          case: '.vrm-main .n-v4-duo > *', photo: '.vrm-main .n-v4-photos > *',
          tuile: '.vrm-main .n-v3-tuiles > .n-v3-tuile', segment: '.vrm-main .n-v3-pilules .n-segmente', puces: '.vrm-main .n-fsc .n-fsc-defile', rangee: '.vrm-main .n-v3-liste[data-vn-liste] > .n-v3-ligne', puce: '.vrm-main .n-fsc .n-ad-puce' };
        const r3 = await o.pg.evaluate(([VRAI, ONGLET]) => { const S = window.__rf; const out = []; let n = 0; for (const [k, p] of Object.entries(S.os || {})) { const [nom, i] = k.split('#'); const sel = VRAI[nom]; if (!sel || p.ecran !== ONGLET) continue; n++;
          const l = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length && !e.closest('.vrm-attente-cache,[hidden]')); const e = l[Number(i) - 1]; if (!e) continue;
          // L'os est DANS le bloc vrai (à 2 px près) et part du même bord gauche : le texte, la barre, la carte prennent sa place.
          const r = e.getBoundingClientRect(); const dedans = p.y >= r.top - 2 && p.y + p.h <= r.bottom + 2 && p.x >= r.left - 2 && Math.abs(p.x - r.left) <= 2 && p.x + p.w <= r.right + 2;
          if (!dedans) out.push(`${k} os ${p.x},${p.y} ${p.w}×${p.h} ∉ vrai ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}`); } return { n, ecarts: out }; }, [VRAI, onglet]).catch(() => ({ n: 0, ecarts: [] }));
        const m = await o.pg.evaluate(() => window.__rf);
        juges++; if (retenir) dire(retenues > 0, `${cas} · ${profil} · les feuilles de l'écran ont bien été retenues (${retenues})`); retenir = 0;
        const T = `${cas} · ${profil} · ${NAV}`;
        console.log(`   ⏱  ${T} : premier repère ${m.premier ?? '—'} ms · ${Object.keys(m.vus).length} repères · ${m.images} images`);
        if (m.premier == null) { dire(false, `${T} · aucun repère peint en ${DUREE} ms (écran pas chargé ?)`); continue; }
        dire(!m.bouges.length, `${T} · R1 aucun repère ne bouge${m.bouges.length ? ' — ' + m.bouges.join(' | ') : ''}`);
        dire(!m.changes.length, `${T} · R2 la case pleine ne change pas seule${m.changes.length ? ' — ' + m.changes.join(' ; ') : ''}`);
        // Aujourd'hui et Argent (téléphone) ont une forme v4 au pixel (src/Squelette.jsx `V4`, index.html `.bs-v4`) : un squelette
        // montré SANS ses os est l'ancienne forme générique, remplacée d'un bloc par l'écran (rouge sur le code d'avant).
        if (!r3.n && m.sqVu != null && ['journee', 'compta', 'ventes', 'achats', 'annonces'].includes(onglet)) dire(false, `${T} · R3 le squelette montré à ${m.sqVu} ms n'a pas la forme v4 de l'écran (aucun os à sa place)`);
        if (r3.n) dire(!r3.ecarts.length, `${T} · R3 le squelette a la forme de l'écran (${r3.n} os)${r3.ecarts.length ? ' — ' + r3.ecarts.slice(0, 8).join(' | ') : ''}`);
        const erreurs = o.erreurs.filter((x) => !/access control checks|net::ERR_|Failed to fetch|Load failed/.test(String(x)));
        if (erreurs.length) dire(false, `${T} · erreurs de page : ${erreurs.slice(0, 2).join(' | ')}`);
      } catch (e) { dire(false, `${onglet} · ${profil} · le banc a échoué : ${String(e && e.message || e).slice(0, 160)}`); }
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${defauts ? '❌' : '✅'} reperes-fixes : ${juges} chargements jugés, ${defauts} défaut(s) (390, sombre, ${NAV}, CPU ×${CPU}, base +${process.env.BANC_LENT} ms)`);
  process.exit(defauts ? 1 : 0);
})();
