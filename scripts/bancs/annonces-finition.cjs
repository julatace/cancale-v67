// ════════════════════════════════════════════════════════════════════════════
//  BANC « ANNONCES — FINITION ET BARRE DU BAS » (14 déc.)
//
//  Julien (capture iPhone, Annonces, sombre) : « Ici ça peut être amélioré le design et pareil pas de barre en bas pour les
//  onglets ». Sur sa capture : le champ de recherche a le focus SANS clavier, et la barre d'onglets n'est pas là ; « Brouillons »
//  est démesuré et sans nombre, « Toutes » sans nombre ; les titres sont coupés (« Adidas Handball Spezi… »).
//
//    node scripts/bancs/annonces-finition.cjs     (BANC_DIST=<dist> · SHOTS=<dossier> · ECRANS=annonces,ventes,… · THEMES=sombre)
//
//  Vrai `dist/`, base INVENTÉE (`design-passe` / `_base-volume`, rien de réel), 390 × 844 tactile (iPhone 13 émulé), sombre et clair.
//  Jugé par la géométrie et des attributs, jamais par un libellé :
//    B1 · chaque écran principal (Aujourd'hui, Annonces, Ventes, Achats, Argent, Messages, Stock) : la barre d'onglets est rendue,
//         visible, collée au bas de l'écran ;
//    B2 · un champ de l'écran (le premier champ à clavier) reçoit le focus SANS clavier (ce que fait une page poussée qui se ferme,
//         ou l'app revenue du fond) : la barre RESTE ;
//    B3 · le clavier est vraiment là (la zone visible `visualViewport` perd 320 px) et le champ a le focus : la barre se cache
//         (sinon iOS la pose au milieu de l'écran) ; le clavier baissé, le focus gardé : elle REVIENT ;
//    P1 · Annonces : « En ligne », « Brouillons », « Toutes » portent chacune LEUR nombre (`data-eg-segment-n` = le nombre peint) ;
//    P2 · une pilule lue n'a pas de case vide : la boîte du nombre dépasse son texte d'un chiffre au plus (« 0 » dans une case de 2) ;
//    L1 · un titre long se lit sur DEUX lignes (pas une ligne coupée) et les rangées gardent toutes la même hauteur ;
//    L2 · prix et cœur au même bord droit sur toutes les rangées ; le prix sur la ligne du titre, le cœur au milieu de la ligne
//         N° · site · âge.
//    O1 · (ordinateur) la plaque N° du tableau sans trait d'encre à gauche ; O2 · le dossier « En attente » vide à sa hauteur.
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const IPHONE = (pw.devices && pw.devices['iPhone 13']) || {};
const SHOTS = process.env.SHOTS || '';
const ECRANS = String(process.env.ECRANS || 'journee,annonces,ventes,achats,compta,messages,garage').split(',').filter(Boolean);
const THEMES = String(process.env.THEMES || 'sombre,clair').split(',').filter(Boolean);
const LONG = 'Adidas Handball Spezial vert gomme édition 2024';

// La zone visible réduite à volonté (le clavier de l'iPhone) : `window.__clavier` px retirés de `visualViewport.height`.
function clavierFactice() {
  try {
    const d = Object.getOwnPropertyDescriptor(VisualViewport.prototype, 'height');
    Object.defineProperty(VisualViewport.prototype, 'height', { configurable: true, get() { return d.get.call(this) - (window.__clavier || 0); } });
  } catch (_) {}
}
function base() {
  const b = P.base();
  // le titre le plus récent de chaque compte devient long (données inventées ; les trois ont la même date : l'un d'eux est en tête)
  for (const l of b.rows.filter((r) => /^harvest_\d+_listings$/.test(r.id))) {
    const it = l.data.payload.items[0]; it.title = LONG;
    // la lecture « en ligne » (`harvest_{uid}_enligne`) porte sa copie de l'annonce : le même titre
    const e = b.rows.find((r) => r.id === l.id.replace(/_listings$/, '_enligne'));
    for (const x of (e && e.data && e.data.items) || []) if (x && x.id === it.id) x.title = LONG;
  }
  return b;
}
function barre() {
  const n = document.querySelector('.n-onglets');
  if (!n) return { rendue: false };
  const r = n.getBoundingClientRect(), cs = getComputedStyle(n);
  return { rendue: true, hidden: n.hidden, display: cs.display, visibility: cs.visibility, haut: Math.round(r.top), bas: Math.round(r.bottom), h: Math.round(r.height), vh: innerHeight };
}
const barreLa = (x) => x.rendue && !x.hidden && x.display !== 'none' && x.visibility !== 'hidden' && x.h >= 44 && Math.abs(x.bas - x.vh) <= 2;

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--use-angle=swiftshader', '--disable-dev-shm-usage'] });
  const defauts = []; let juges = 0;
  const dire = (ok, l) => { juges++; console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) defauts.push(l); };
  try {
    for (const theme of THEMES) {
      const sombre = theme === 'sombre';
      for (const ecran of ECRANS) {
        const o = await P.ouvrir(nav, { W: 390, sombre, b: base(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: SHOTS ? 3 : 2, contexte: { userAgent: IPHONE.userAgent },
          ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
        await o.pg.addInitScript(clavierFactice);
        await o.pg.goto(`http://localhost:${P.PORT}/?tab=${ecran}`, { waitUntil: 'domcontentloaded' });
        await P.pret(o.pg); await o.pg.waitForTimeout(1200);
        const nom = `${ecran} · 390 ${theme}`;
        const b1 = await o.pg.evaluate(barre);
        dire(barreLa(b1), `B1 ${nom} : barre d'onglets ${barreLa(b1) ? 'là' : 'ABSENTE ' + JSON.stringify(b1)}`);
        if (SHOTS && ecran === 'annonces') { fs.mkdirSync(SHOTS, { recursive: true }); await o.pg.screenshot({ path: path.join(SHOTS, `annonces-390-${theme}.png`) }); }

        if (ecran === 'annonces') {
          await o.pg.waitForSelector('[data-ad-v4] .n-v4a-liste .n-ar', { timeout: 30000 }).catch(() => {});   // la liste lue (machine chargée)
          await o.pg.waitForTimeout(600);
          // P1 / P2 — les pilules
          const pil = await o.pg.evaluate(() => ['enligne', 'apublier', 'toutes'].map((k) => {
            const b = document.querySelector(`[data-ad-v4-pilules] [data-eg-segment="${k}"]`); if (!b) return { k, absente: true };
            const n = b.querySelector('.n-segmente-n'); const peint = n ? n.textContent.replace(/\s/g, '') : '';
            let texte = 0; if (n && n.firstChild) { const r = document.createRange(); r.selectNodeContents(n); texte = r.getBoundingClientRect().width; }
            return { k, attr: b.getAttribute('data-eg-segment-n'), peint, boite: n ? n.getBoundingClientRect().width : 0, texte };
          }));
          for (const p of pil) {
            const ok = !p.absente && p.attr != null && /^\d+$/.test(p.peint) && p.peint === String(p.attr);
            dire(ok, `P1 ${nom} : pilule « ${p.k} » porte son nombre (attribut ${p.attr ?? '—'}, peint « ${p.peint ?? ''} »)`);
            dire(!p.absente && p.texte > 0 && p.boite - p.texte <= p.texte / Math.max(1, p.peint.length) + 1, `P2 ${nom} : pilule « ${p.k} » sans case vide (boîte ${Math.round(p.boite || 0)} px, texte ${Math.round(p.texte || 0)} px)`);
          }
          // L1 / L2 — les rangées
          let rg = await o.pg.evaluate(() => {
            const vis = (e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.bottom > 0 && r.top < innerHeight - 90; };
            const rows = [...document.querySelectorAll('[data-ad-v4] .n-v4a-liste .n-ar')].filter((e) => e.getBoundingClientRect().height > 0);
            return rows.map((r) => {
              const t = r.querySelector('.n-ar-titre'), p = r.querySelector('.n-ar-prix'), f = r.querySelector('.n-ar-v4-fav'), m = r.querySelector('.n-ar-meta');
              const R = (e) => e.getBoundingClientRect();
              const fs = f && f.firstElementChild ? R(f) : null;
              return { vu: vis(r), titre: t.textContent, th: R(t).height, tt: R(t).top, lh: parseFloat(getComputedStyle(t).lineHeight) || 20, rh: R(r).height,
                pd: R(p).right, pt: R(p).top, fd: fs ? fs.right : null, fc: fs ? fs.top + fs.height / 2 : null, mc: m ? R(m).top + R(m).height / 2 : null, mt: m ? R(m).top : null, mb: m ? R(m).bottom : null, rb: R(r).bottom };
            });
          });
          if (!rg.some((x) => x.titre.startsWith('Adidas Handball'))) {   // la rangée du titre long : amenée à l'écran
            await o.pg.evaluate(() => { const t = [...document.querySelectorAll('[data-ad-v4] .n-v4a-liste .n-ar-titre')].find((e) => e.textContent.startsWith('Adidas Handball')); if (t) t.scrollIntoView({ block: 'center' }); });
          }
          if (process.env.DEBUG) console.log(rg.map((x) => x.titre));
          const long = rg.find((x) => x.titre.startsWith('Adidas Handball'));
          dire(!!long && long.th >= long.lh * 2 - 1, `L1 ${nom} : le titre long se lit sur deux lignes (${long ? Math.round(long.th) + ' px, ligne ' + long.lh : 'rangée introuvable'})`);
          const lu = rg; rg = rg.filter((x) => x.vu);
          const hauteurs = [...new Set(lu.map((x) => Math.round(x.rh)))];
          dire(rg.length > 3 && hauteurs.length === 1, `L1 ${nom} : toutes les rangées à la même hauteur (${hauteurs.join(', ')} px)`);
          const pd = rg.map((x) => x.pd), fd = rg.filter((x) => x.fd != null).map((x) => x.fd);
          const etale = (a) => (a.length ? Math.max(...a) - Math.min(...a) : 0);
          dire(rg.length > 3 && etale(pd) <= 1 && etale(fd) <= 1, `L2 ${nom} : prix et cœur au même bord droit (écarts ${etale(pd).toFixed(1)} / ${etale(fd).toFixed(1)} px)`);
          const decal = rg.filter((x) => Math.abs(x.pt - x.tt) > 2 || (x.fc != null && x.mc != null && Math.abs(x.fc - x.mc) > 2));
          dire(rg.length > 3 && !decal.length, `L2 ${nom} : prix sur la ligne du titre, cœur sur la ligne d'infos (${decal.length} rangée(s) décalée(s))`);
          // L3 (19 déc., clic-partout) — le titre sur deux lignes ne passe pas SOUS la ligne d'infos, et les infos restent dans la rangée
          const chev = lu.filter((x) => (x.vu || x === long) && x.mt != null && (x.tt + x.th > x.mt + 0.5 || x.mb > x.rb + 0.5));
          dire(!!long && !chev.length, `L3 ${nom} : titre et ligne d'infos ne se chevauchent pas (${chev.length} rangée(s)${chev[0] ? ' : « ' + chev[0].titre + ' » titre jusqu’à ' + Math.round(chev[0].tt + chev[0].th) + ', infos dès ' + Math.round(chev[0].mt) : ''})`);
        }

        // B2 / B3 — le focus dans un champ
        const champ = await o.pg.evaluate(() => {
          const SANS = /^(checkbox|radio|range|file|button|submit|reset|color|image|hidden)$/i;
          const c = [...document.querySelectorAll('.vrm-main input, .vrm-main textarea')].find((e) => !SANS.test(e.type || '') && e.getClientRects().length && !e.disabled);
          if (!c) return false; c.setAttribute('data-banc-champ', ''); return true;
        });
        if (champ) {
          await o.pg.evaluate(() => { document.querySelector('[data-banc-champ]').focus({ preventScroll: true }); });
          await o.pg.waitForTimeout(400);
          const b2 = await o.pg.evaluate(barre);
          dire(barreLa(b2), `B2 ${nom} : champ pris SANS clavier — la barre reste (${barreLa(b2) ? 'là' : 'cachée ' + JSON.stringify(b2)})`);
          if (SHOTS && ecran === 'annonces') await o.pg.screenshot({ path: path.join(SHOTS, `annonces-390-${theme}-focus.png`) });
          await o.pg.evaluate(() => { window.__clavier = 320; window.visualViewport.dispatchEvent(new Event('resize')); });
          await o.pg.waitForTimeout(300);
          const b3 = await o.pg.evaluate(barre);
          dire(!barreLa(b3), `B3 ${nom} : clavier là — la barre se cache (${barreLa(b3) ? 'encore là' : 'cachée'})`);
          await o.pg.evaluate(() => { window.__clavier = 0; window.visualViewport.dispatchEvent(new Event('resize')); });
          await o.pg.waitForTimeout(300);
          const b4 = await o.pg.evaluate(barre);
          dire(barreLa(b4), `B3 ${nom} : clavier baissé, focus gardé — la barre revient (${barreLa(b4) ? 'là' : 'cachée'})`);
        } else console.log(`ℹ️ ${nom} : aucun champ à clavier sur l'écran (B2/B3 non joués)`);
        if (o.erreurs.length) dire(false, `${nom} : erreurs JS ${o.erreurs.slice(0, 2).join(' | ')}`);
        await o.ctx.close().catch(() => {});
      }
    }
    // O1 / O2 — l'ordinateur (audit visuel du 14 déc. #15, #16) : la plaque N° du tableau sans trait d'encre à gauche (le « [ » blanc),
    // et le dossier « En attente de publication » VIDE à la hauteur de son contenu (pas une fenêtre de 600 px vide).
    {
      const o = await P.ouvrir(nav, { W: 1512, sombre: true, b: base(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 1, ls: { vrm_design_v2: '1' } });
      await o.pg.goto(`http://localhost:${P.PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
      await o.pg.waitForSelector('.n-plaque', { timeout: 20000 }).catch(() => {}); await o.pg.waitForTimeout(800);
      const ombre = await o.pg.evaluate(() => { const e = document.querySelector('.n-tt .n-plaque, .n-plaque'); return e ? getComputedStyle(e).boxShadow : null; });
      dire(ombre === 'none', `O1 ordi : plaque N° sans trait d'encre à gauche (box-shadow ${ombre})`);
      await o.pg.evaluate(() => { const t = [...document.querySelectorAll('button,[role=button],a')].find((e) => /En attente de publication/.test(e.textContent) && e.getBoundingClientRect().height < 80); if (t) t.click(); });
      await o.pg.waitForTimeout(1500);
      const f = await o.pg.evaluate(() => { const e = document.querySelector('[data-ea-feuille]'); if (!e) return null; const b = (e.closest('[role=dialog]') || e).getBoundingClientRect(); return { h: Math.round(b.height), articles: document.querySelectorAll('[data-ea-fiche]').length }; });
      dire(!!f && (f.articles > 0 || f.h <= 420), `O2 ordi : dossier « En attente » vide à sa hauteur (${f ? f.h + ' px, ' + f.articles + ' fiche(s)' : 'non ouvert'})`);
      if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, 'annonces-1512-sombre-en-attente.png') });
      await o.ctx.close().catch(() => {});
    }
    if (SHOTS) {   // l'ordinateur : Annonces à 1512 (regardée, pas jugée)
      for (const sombre of [true, false]) {
        const o = await P.ouvrir(nav, { W: 1512, sombre, b: base(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 1, ls: { vrm_design_v2: '1' } });
        await o.pg.goto(`http://localhost:${P.PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg); await o.pg.waitForSelector('[data-eg-article]', { timeout: 20000 }).catch(() => {}); await o.pg.waitForTimeout(1500);
        await o.pg.screenshot({ path: path.join(SHOTS, `annonces-1512-${sombre ? 'sombre' : 'clair'}.png`) }); await o.ctx.close().catch(() => {});
      }
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${defauts.length ? '❌' : '✅'} annonces-finition : ${juges} contrôles, ${defauts.length} défaut(s)`);
  process.exit(defauts.length || !juges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
