require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC : LA TABLETTE (iPad) — refait le 17 déc. sur le VRAI DOM v4.
//  Récit : docs/audits/2026-12-17-tablette.md (T1–T14) · docs/passation/2026-12-17-tablette.md.
//
//  L'ancien banc (11 nov.) cherchait `.vrm-sidebar`, `.vrm-tabbar`, `.vrm-rail-button` et les écrans
//  `cat_annonces`, `cat_msg` : la coque v4 ne les rend plus ⇒ 207 rouges qui ne voulaient rien dire, et les
//  défauts S1 de l'audit tablette (T1–T4) sont passés sans alerte. Celui-ci lit la coque native
//  (`.n-laterale`, `.n-onglets`, `data-tablette`, `data-n-volets`) et juge la RÈGLE, jamais un libellé :
//
//    K  coque : tablette au doigt ⇒ barre latérale, aucune barre du bas, `data-tablette` juste ;
//       ACCORD : les écrans natifs se croient à l'ordinateur (`data-n-volets` posé par useOrdinateur de
//       src/natif/Coque.jsx) EXACTEMENT quand la coque est celle de l'ordinateur (src/coque.js) — la cause
//       commune de l'audit (deux seuils : 744 et 1024) ;
//    P  Paramètres (T1) : chaque colonne de la grille ≥ 240 px, le grand titre visible dans la coque d'ordinateur ;
//    M  Messages (T2) : la conversation ouverte ≥ 320 px de large, aucun bouton hors de la vue ;
//    F  fiche d'une annonce (T3) : à droite de la barre latérale (jamais par-dessus), son contenu ≥ 12 px
//       du bord gauche de la fiche, et un seul « retour » ;
//    S  Argent · Statistiques (T4) : le choix de période ne recouvre aucun onglet d'Argent ;
//    R  Argent · Résumé (T5) : chaque case des quatre chiffres ≥ 110 px ;
//    T  tableau « Sur les sites » de la fiche (T9) : rien ne dépasse à droite de la fiche ;
//    X  partout : aucun débordement de page, aucune erreur JS, aucun mot de 6 lettres ou plus coupé en deux
//       lignes dans les écrans jugés.
//  Témoins : 390 au doigt (coque téléphone) et 1512 à la souris (coque ordinateur, sans règle tablette) — rien
//  ne doit y changer.
//
//  Tailles (au doigt, agent utilisateur iPadOS « Macintosh » : le choix ne lit JAMAIS le nom de l'appareil) :
//  744, 768, 820, 834, 1024 en portrait ET paysage (1133, 1024, 1180, 1194, 1366).
//
//  ⚠️ Lancer AVEC `BANC_DESIGN_V2=defaut` (posé ici par défaut) : sans lui, _garde-reseau rend le DOM d'avant le
//  17 nov., que personne ne voit.
//    npm run build && node scripts/bancs/ipad.cjs
//    ONLY=air-portrait,ipad9-portrait  THEMES=clair,sombre (défaut sombre)  SHOTS=dossier  BANC_DIST=autre/dist
//  Base INVENTÉE (design-passe : vendeur_1…3, exemple.test). Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const THEMES = liste('THEMES', 'sombre');

const UA_IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const CONFIGS = [
  { id: 'mini-portrait', w: 744, h: 1133, tablette: 'etroite' },
  { id: 'mini-paysage', w: 1133, h: 744, tablette: 'large' },
  { id: 'ipad9-portrait', w: 768, h: 1024, tablette: 'etroite' },
  { id: 'ipad9-paysage', w: 1024, h: 768, tablette: 'large' },
  { id: 'ipad10-portrait', w: 820, h: 1180, tablette: 'etroite' },
  { id: 'ipad10-paysage', w: 1180, h: 820, tablette: 'large' },
  { id: 'air-portrait', w: 834, h: 1194, tablette: 'etroite' },
  { id: 'air-paysage', w: 1194, h: 834, tablette: 'large' },
  { id: 'pro-portrait', w: 1024, h: 1366, tablette: 'large' },
  { id: 'pro-paysage', w: 1366, h: 1024, tablette: 'large' },
  { id: 'iphone-390', w: 390, h: 844, telephone: true },
  { id: 'souris-1512', w: 1512, h: 950, souris: true },
].filter((c) => !process.env.ONLY || process.env.ONLY.split(',').includes(c.id));
const ECRANS = liste('ECRANS', 'settings,messages,fiche,stats,argent');

let ok = 0, ko = 0;
const dit = (c, l, d) => { if (c) { ok++; console.log('  ✅ ' + l); } else { ko++; console.log('  ❌ ' + l + (d ? ' — ' + d : '')); } };

// Ce que toute vue mesure : la coque, l'accord écrans/coque, le débordement, les mots coupés.
const COQUE = () => {
  const vis = (e) => { if (!e) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
  const racine = document.querySelector('.vrm-app-shell');
  const lat = document.querySelector('.n-laterale');
  const de = document.documentElement;
  // Un mot (≥ 6 lettres) dont les lettres tombent sur deux lignes : la colonne est trop étroite pour lui.
  const coupes = [];
  const zone = document.querySelector('.vrm-main');
  if (zone) {
    const tw = document.createTreeWalker(zone, NodeFilter.SHOW_TEXT);
    let n = 0;
    while (tw.nextNode() && n < 4000) {
      const t = tw.currentNode; n++;
      const el = t.parentElement; if (!el || !vis(el) || el.closest('[aria-hidden="true"], .vrm-sr, [hidden], svg')) continue;
      const cs = getComputedStyle(el); if (/break-all|anywhere/.test(cs.wordBreak + cs.overflowWrap) && false) continue;
      for (const m of t.data.matchAll(/[\p{L}]{6,}/gu)) {
        const rg = document.createRange(); rg.setStart(t, m.index); rg.setEnd(t, m.index + m[0].length);
        const rs = [...rg.getClientRects()].filter((r) => r.width > 0.5);
        if (rs.length > 1 && Math.abs(rs[0].top - rs[rs.length - 1].top) > 4 && rs[0].bottom > 0 && rs[0].top < innerHeight) { coupes.push(m[0]); if (coupes.length > 8) break; }
      }
      if (coupes.length > 8) break;
    }
  }
  return {
    tablette: (racine && racine.getAttribute('data-tablette')) || '',
    volets: !!(racine && racine.hasAttribute('data-n-volets')),
    laterale: vis(lat), lateraleDroite: lat && vis(lat) ? Math.round(lat.getBoundingClientRect().right) : 0,
    onglets: vis(document.querySelector('.n-onglets')),
    coarse: matchMedia('(pointer: coarse)').matches,
    mort: /n'a pas pu s'afficher|Cannot access|is not defined/.test(document.body.innerText || ''),
    vw: de.clientWidth, docSw: de.scrollWidth, coupes,
  };
};

const PARAMETRES = () => {
  const set = document.querySelector('.vrm-main .vrm-set');
  if (!set) return { trouve: false };
  const cs = getComputedStyle(set);
  const cols = cs.display === 'grid' ? cs.gridTemplateColumns.split(/\s+/).map(parseFloat).filter((n) => n > 0) : [Math.round(set.getBoundingClientRect().width)];
  const h1 = set.querySelector('.vrm-set-h1');
  const h1r = h1 ? h1.getBoundingClientRect() : null;
  return { trouve: true, cols: cols.map(Math.round), disposition: set.getAttribute('data-reglages-disposition') || '', titre: !!(h1r && h1r.width > 10 && h1r.height > 10 && getComputedStyle(h1).display !== 'none') };
};

const MESSAGES = () => {
  const chat = [...document.querySelectorAll('.vrm-main .vrm-chat-column')].find((e) => e.getBoundingClientRect().width > 2);
  const r = chat ? chat.getBoundingClientRect() : null;
  const hors = [...document.querySelectorAll('.vrm-main button, .vrm-main a[href]')].filter((b) => { const q = b.getBoundingClientRect(); return q.width > 2 && q.height > 2 && getComputedStyle(b).visibility !== 'hidden' && q.right > innerWidth + 1 && q.left < innerWidth; })
    .map((b) => (b.getAttribute('aria-label') || b.innerText || b.className).toString().trim().slice(0, 24) + ' → ' + Math.round(b.getBoundingClientRect().right));
  return { trouve: !!chat, ouverte: !!(chat && chat.getAttribute('data-conv-ouverte')), largeur: r ? Math.round(r.width) : 0, gauche: r ? Math.round(r.left) : 0, hors };
};

const FICHE = () => {
  const f = [...document.querySelectorAll('.n-poussee.n-fiche')].find((e) => { const r = e.getBoundingClientRect(); return r.width > 50 && getComputedStyle(e).visibility !== 'hidden'; });
  if (!f) return { trouve: false };
  const r = f.getBoundingClientRect();
  // Le bord gauche de ce qui est ÉCRIT dans la fiche (textes visibles), comparé au bord de la fiche.
  let minG = Infinity;
  const tw = document.createTreeWalker(f.querySelector('.n-page-contenu') || f, NodeFilter.SHOW_TEXT);
  while (tw.nextNode()) { const t = tw.currentNode; if (!t.data.trim()) continue; const el = t.parentElement; if (!el || el.closest('[aria-hidden="true"], .vrm-sr')) continue; const rg = document.createRange(); rg.selectNodeContents(t); for (const q of rg.getClientRects()) if (q.width > 1 && q.bottom > 0 && q.top < innerHeight) minG = Math.min(minG, q.left); }
  const retours = [...f.querySelectorAll('button, a')].filter((b) => { const q = b.getBoundingClientRect(); return q.width > 2 && q.top < r.top + 160 && /retour|back/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('data-n-retour') != null ? 'retour' : '') + ' ' + b.className); }).length;
  const sites = f.querySelector('.nf-sites'); const sr = sites ? sites.getBoundingClientRect() : null;
  const deborde = sites ? [...sites.querySelectorAll('*')].filter((e) => { const q = e.getBoundingClientRect(); return q.width > 1 && q.right > sr.right + 1; }).length : 0;
  return { trouve: true, gauche: Math.round(r.left), largeur: Math.round(r.width), texteG: Number.isFinite(minG) ? Math.round(minG - r.left) : -1, retours, sites: !!sites, sitesScroll: sites ? sites.scrollWidth - sites.clientWidth : 0, deborde };
};

const STATS = () => {
  const nav = document.querySelector('.vrm-main .vrm-argent-nav');
  const seg = [...document.querySelectorAll('.vrm-main .vrm-screen-actions, .vrm-main [data-stats-periode]')].filter((e) => e.getBoundingClientRect().width > 2);
  if (!nav) return { trouve: false };
  const a = nav.getBoundingClientRect();
  const chev = seg.map((e) => e.getBoundingClientRect()).filter((b) => b.left < a.right - 1 && a.left < b.right - 1 && b.top < a.bottom - 1 && a.top < b.bottom - 1)
    .map((b) => `${Math.round(b.left)}–${Math.round(b.right)}×${Math.round(b.top)}–${Math.round(b.bottom)} sur ${Math.round(a.left)}–${Math.round(a.right)}×${Math.round(a.top)}–${Math.round(a.bottom)}`);
  // Et au toucher : le centre de chaque onglet d'Argent reçoit bien SON toucher.
  const caches = [...nav.querySelectorAll('button, a, [role="tab"]')].filter((o) => { const q = o.getBoundingClientRect(); if (q.width < 2) return false; const x = q.left + q.width / 2, y = q.top + q.height / 2; if (x < 0 || x > innerWidth) return false; const e = document.elementFromPoint(x, y); return e && !o.contains(e) && !e.contains(o); }).map((o) => (o.innerText || '').trim().slice(0, 14));
  return { trouve: true, chev, caches };
};

const RESUME = () => {
  const q = document.querySelector('.vrm-main .vrm-argent-q');
  if (!q) return { trouve: false };
  const cases = [...q.children].filter((e) => e.getBoundingClientRect().width > 2 && getComputedStyle(e).display !== 'none');
  const cs = getComputedStyle(q);
  const cols = cs.display === 'grid' ? cs.gridTemplateColumns.split(/\s+/).map(parseFloat).filter((n) => n > 0).map(Math.round) : [];
  return { trouve: true, cols, min: cases.length ? Math.round(Math.min(...cases.map((e) => e.getBoundingClientRect().width))) : 0 };
};

async function vue(nav, cf, sombre, url) {
  const contexte = cf.souris ? { viewport: { width: cf.w, height: cf.h } }
    : { viewport: { width: cf.w, height: cf.h }, isMobile: true, hasTouch: true, userAgent: cf.telephone ? UA_IPHONE : UA_IPAD };
  const o = await P.ouvrir(nav, { W: cf.telephone ? 390 : 1512, sombre, b: P.base(), url, contexte });
  await P.pret(o.pg);
  return o;
}
const toucher = async (pg, sel) => { const l = pg.locator(sel).first(); try { await l.scrollIntoViewIfNeeded({ timeout: 3000 }); await l.click({ timeout: 4000 }); return true; } catch (_) { return false; } };
const capture = async (pg, nom) => { if (SHOTS) { try { await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }); } catch (_) {} } };

(async () => {
  await new Promise((res, rej) => { P.srv.once('error', rej); P.srv.listen(P.PORT, res); }).catch(() => { console.log('❌ port ' + P.PORT + ' pris — relance avec BANC_PORT=…'); process.exit(1); });
  const nav = await P.chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  for (const theme of THEMES) for (const cf of CONFIGS) {
    const sombre = theme === 'sombre';
    const tab = !cf.telephone && !cf.souris;
    console.log(`\n── ${cf.id} ${cf.w}×${cf.h} (${cf.souris ? 'souris' : 'doigt'}) · ${theme}`);
    for (const e of ECRANS) {
      const url = { settings: '/?tab=settings', messages: '/?tab=messages', fiche: '/?tab=annonces', stats: '/?tab=stats', argent: '/?tab=argent' }[e];
      if (!url) continue;
      let o;
      try { o = await vue(nav, cf, sombre, url); } catch (x) { dit(false, `${cf.id} ${e} : la vue s'ouvre`, String(x.message).slice(0, 120)); continue; }
      const { ctx, pg, erreurs } = o;
      const nom = `${cf.id} ${e}`;
      try {
        if (e === 'messages') { await toucher(pg, '.vrm-main button.vrm-inbox-row[data-conv], .vrm-main [data-conv]'); await pg.waitForTimeout(1500); }
        if (e === 'fiche') { await toucher(pg, '.vrm-main .n-ar-corps'); await pg.waitForTimeout(1800); }
        const k = await pg.evaluate(COQUE);
        await capture(pg, `${cf.id}-${e}-${theme}`);
        dit(!k.mort && erreurs.length === 0, `${nom} : l'écran s'affiche sans erreur`, erreurs.slice(0, 2).join(' | '));
        dit(k.docSw <= k.vw + 1, `${nom} : aucun débordement de la page`, `${k.docSw}/${k.vw}`);
        if (tab) {
          dit(k.coarse && k.laterale && !k.onglets && k.tablette === cf.tablette, `${nom} : coque tablette (barre latérale, pas de barre du bas, « ${cf.tablette} »)`, `doigt ${k.coarse} · latérale ${k.laterale} · onglets ${k.onglets} · data-tablette « ${k.tablette} »`);
        } else if (cf.telephone) {
          dit(!k.laterale && k.onglets && !k.tablette, `${nom} : coque téléphone, sans règle tablette`, `latérale ${k.laterale} · onglets ${k.onglets} · « ${k.tablette} »`);
        } else {
          dit(k.laterale && !k.onglets && !k.tablette, `${nom} : coque ordinateur à la souris, sans règle tablette`, `latérale ${k.laterale} · onglets ${k.onglets} · « ${k.tablette} »`);
        }
        dit(k.volets === k.laterale, `${nom} : les écrans et la coque sont d'accord (écrans « ordinateur » ⇔ barre latérale)`, `écrans ordinateur ${k.volets} · barre latérale ${k.laterale}`);
        dit(k.coupes.length === 0, `${nom} : aucun mot coupé en deux lignes`, k.coupes.slice(0, 6).join(', '));
        if (e === 'settings') {
          const r = await pg.evaluate(PARAMETRES);
          dit(r.trouve, `${nom} : Paramètres rendu`);
          if (r.trouve) {
            dit(r.cols.every((c) => c >= 240), `${nom} : chaque colonne de Paramètres ≥ 240 px (T1)`, `${r.disposition} · colonnes ${r.cols.join(' / ')}`);
            if (k.laterale) dit(r.titre, `${nom} : le grand titre « Paramètres » se voit dans la coque d'ordinateur (T1)`);
          }
        }
        if (e === 'messages') {
          const r = await pg.evaluate(MESSAGES);
          dit(r.trouve && r.ouverte, `${nom} : une conversation s'ouvre au toucher`, `trouvée ${r.trouve} · ouverte ${r.ouverte}`);
          if (r.trouve) {
            dit(r.largeur >= Math.min(320, cf.w - 32), `${nom} : la conversation ouverte ≥ 320 px (T2)`, `${r.largeur} px`);
            dit(r.hors.length === 0, `${nom} : aucun bouton hors de la vue (T2, T10)`, r.hors.slice(0, 4).join(' | '));
          }
        }
        if (e === 'fiche') {
          const r = await pg.evaluate(FICHE);
          dit(r.trouve, `${nom} : la fiche s'ouvre au toucher d'une annonce`);
          if (r.trouve) {
            if (k.laterale) dit(r.gauche >= k.lateraleDroite - 1, `${nom} : la fiche s'ouvre à droite de la barre latérale, jamais par-dessus (T3)`, `fiche à x=${r.gauche}, barre jusqu'à ${k.lateraleDroite}`);
            dit(r.texteG >= 12, `${nom} : le contenu de la fiche a sa marge (≥ 12 px du bord) (T3)`, `${r.texteG} px`);
            if (r.sites) dit(r.deborde === 0 && r.sitesScroll <= 1, `${nom} : le tableau « Sur les sites » tient dans la fiche (T9)`, `${r.deborde} éléments dépassent · défilement caché ${r.sitesScroll} px`);
          }
        }
        if (e === 'stats') {
          const r = await pg.evaluate(STATS);
          dit(r.trouve, `${nom} : Argent · Statistiques rendu`);
          if (r.trouve) dit(r.chev.length === 0 && r.caches.length === 0, `${nom} : le choix de période ne recouvre aucun onglet d'Argent (T4)`, [...r.chev, ...r.caches.map((c) => 'caché : ' + c)].slice(0, 3).join(' | '));
        }
        if (e === 'argent') {
          const r = await pg.evaluate(RESUME);
          if (r.trouve) dit(r.min >= 110, `${nom} : chaque case des chiffres d'Argent ≥ 110 px (T5)`, `colonnes ${r.cols.join(' / ')} · plus étroite ${r.min} px`);
          else console.log(`  · ${nom} : pas de chiffres d'Argent dans cette vue (rapporté)`);
        }
      } catch (x) { dit(false, `${nom} : mesuré`, String(x.message).slice(0, 160)); }
      await ctx.close();
    }
  }
  await nav.close(); P.srv.close();
  console.log(`\n${ok} conformes · ${ko} non conformes`);
  process.exit(ko ? 1 : 0);
})();
