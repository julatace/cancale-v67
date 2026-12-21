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
//    S  Argent · Statistiques (T4) : chaque rubrique tient dans sa piste, la période « 30 j » n'en recouvre aucune ;
//    R  Argent · Mois (T5) : aucun montant ne sort de sa carte ;
//    T  tableau « Sur les sites » de la fiche (T9) : rien ne dépasse à droite de la fiche ;
//    X  partout : aucun débordement de page, aucune erreur JS, aucun mot de 6 lettres ou plus coupé en deux
//       lignes dans les écrans jugés ;
//    (17 déc., suite) T7 en portrait la barre latérale ≤ 104 px avec ses libellés ; T9 aucun bouton de la conversation hors de son
//       volet ; T10 les commandes d'ordinateur gardent 44 px au doigt ; T11 avec une barre d'accueil de 20 px (posée par le banc sur
//       `--n-bas-sur`), le bas de la barre latérale reste au-dessus.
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
const ECRANS = liste('ECRANS', 'journee,settings,messages,fiche,stats,argent,achats');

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
    // T7 : chaque entrée de la barre montre son libellé (une vraie boîte de texte, pas le texte caché au lecteur d'écran)
    libelles: lat ? [...lat.querySelectorAll('.n-laterale-entree')].filter(vis).every((e) => { const l = e.querySelector('.n-laterale-libelle'); if (!l) return false; const r = l.getBoundingClientRect(); return r.width > 20 && r.height >= 10; }) : false,
    // T10 : les commandes de l'ordinateur au doigt (barre d'outils d'Achats, période de Stats, prix et tri des tableaux)
    petites: [...document.querySelectorAll('.vrm-main :is(.av3-cherche, .av3-tri, .av3-outils .n-v3-pilule, .n-ps-fenetre select, .n-eg-cellule, .n-tt-tri)')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.bottom > 0 && r.top < innerHeight && (r.height < 43.5 || r.width < 43.5); }).map((e) => e.className.toString().split(' ')[0] + ' ' + Math.round(e.getBoundingClientRect().width) + '×' + Math.round(e.getBoundingClientRect().height)),
    // T11 : avec une barre d'accueil de 20 px (posée par le banc), le bas de la barre latérale reste au-dessus d'elle
    basLaterale: lat && vis(lat) ? (() => { const d = [...lat.querySelectorAll('button, a')].filter(vis).map((b) => b.getBoundingClientRect().bottom); return d.length ? Math.round(Math.max(...d)) : 0; })() : 0,
    vh: innerHeight,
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
  // T9 : aucun bouton ou lien de la conversation ne dépasse le bord droit de son volet (« Ouvrir Vinte… » à 1024 en paysage)
  const horsVolet = chat ? [...chat.querySelectorAll('button, a[href]')].filter((b) => { const q = b.getBoundingClientRect(); return q.width > 2 && q.height > 2 && getComputedStyle(b).visibility !== 'hidden' && q.right > r.right + 1; }).map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 20) + ' → ' + Math.round(b.getBoundingClientRect().right) + '/' + Math.round(r.right)) : [];
  const esp = document.querySelector('.vrm-main .vrm-message-workspace');
  const ouverte = !!(chat && (chat.getAttribute('data-conv-ouverte') || (esp && esp.hasAttribute('data-fil-ouvert')) || (chat.firstElementChild && !chat.querySelector(':scope > .vrm-chat-empty'))));
  return { trouve: !!chat, ouverte, largeur: r ? Math.round(r.width) : 0, gauche: r ? Math.round(r.left) : 0, hors, horsVolet };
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
  // La photo de la fiche est une CARTE, jamais une gélule : le rayon dessiné (borné à la moitié du petit côté, comme le navigateur)
  // de la photo et de chaque boîte qui la rogne, jusqu'à la fiche.
  const img = f.querySelector('.n-v4f-photo img, .nf-galerie img, .nf-photo img, .n-v4f-photo, .nf-defile');
  let rayon = -1;
  if (img) for (let e = img; e && e !== f; e = e.parentElement) {
    const cs = getComputedStyle(e), q = e.getBoundingClientRect(); if (q.width < 40 || q.height < 40) continue;
    const brut = parseFloat(cs.borderTopLeftRadius) || 0; const vu = Math.min(brut, Math.min(q.width, q.height) / 2);
    if (brut > 0 && (cs.overflow !== 'visible' || cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || e.tagName === 'IMG')) rayon = Math.max(rayon, Math.round(vu));
  }
  return { trouve: true, gauche: Math.round(r.left), largeur: Math.round(r.width), texteG: Number.isFinite(minG) ? Math.round(minG - r.left) : -1, retours, sites: !!sites, sitesScroll: sites ? sites.scrollWidth - sites.clientWidth : 0, deborde, rayon };
};

// Argent · Statistiques : la barre « Aperçu · Pilotage · Finances · Gains · Livreurs » et sa période (« 30 j »). Aucun choix ne sort
// de sa piste ni de la vue, et la période ne se pose sur aucune rubrique (le centre de chaque rubrique reçoit SON toucher).
// Aujourd'hui : le titre, la barre « 1 alerte », « Vendu cette semaine » et le bouton plein partent du MÊME bord gauche.
const JOURNEE = () => {
  const vis = (e) => e && e.getBoundingClientRect().width > 2;
  const j = document.querySelector('.vrm-main .n-v4-journee');
  if (!j) return { trouve: false };
  const bords = {};
  const h = j.querySelector(':scope > .n-tb-tete h1'); if (vis(h)) bords.titre = Math.round(h.getBoundingClientRect().left);
  const al = [...j.querySelectorAll(':scope > div > section.n-groupe')].find(vis); if (al) bords.alerte = Math.round(al.getBoundingClientRect().left);
  const v = j.querySelector('.n-v4-heros .n-v4-lab, .n-v4-lab'); if (vis(v)) bords.vendu = Math.round(v.getBoundingClientRect().left);
  const b = j.querySelector('.n-v4-plein'); if (vis(b)) bords.bouton = Math.round(b.getBoundingClientRect().left);
  const vals = Object.values(bords);
  return { trouve: true, bords, ecart: vals.length ? Math.max(...vals) - Math.min(...vals) : 0 };
};

const STATS = () => {
  const barre = document.querySelector('.vrm-main .n-ps-barre');
  if (!barre) return { trouve: false };
  const seg = barre.querySelector('.n-segmente, .n-ps-rubriques');   // (20 déc.) les rubriques : le choix tuile + diode, même contrôle
  const per = barre.querySelector('.n-ps-fenetre');
  const s = seg ? seg.getBoundingClientRect() : null;
  const choix = seg ? [...seg.querySelectorAll('.n-segmente-choix, .n-st2-choix-c')] : [];
  const sorties = choix.filter((c) => { const q = c.getBoundingClientRect(); return q.right > s.right + 1 || q.right > innerWidth + 1; }).map((c) => (c.innerText || '').trim() + ' → ' + Math.round(c.getBoundingClientRect().right));
  const caches = choix.filter((c) => { const q = c.getBoundingClientRect(); const x = q.left + q.width / 2, y = q.top + q.height / 2; if (x < 0 || x > innerWidth) return true; const e = document.elementFromPoint(x, y); return !e || !(c.contains(e) || e.contains(c)) && !(seg.contains(e) && !per.contains(e)); }).map((c) => (c.innerText || '').trim());
  const p = per ? per.getBoundingClientRect() : null;
  const chev = p && s && p.left < s.right - 1 && s.left < p.right - 1 && p.top < s.bottom - 1 && s.top < p.bottom - 1 ? `période ${Math.round(p.left)}–${Math.round(p.right)} sur rubriques ${Math.round(s.left)}–${Math.round(s.right)}` : '';
  return { trouve: true, sorties, caches, chev };
};

// Argent · Mois : aucun montant ne sort de sa carte (« Vendu en décembre 1 680 € » serré dans 212 px).
const MOIS = () => {
  const cartes = [...document.querySelectorAll('.vrm-main .n-v4-rep, .vrm-main .n-v4a-tete2 > *')].filter((e) => e.getBoundingClientRect().width > 2);
  if (!cartes.length) return { trouve: false };
  const sortent = [];
  for (const c of cartes) { const r = c.getBoundingClientRect(); for (const e of c.querySelectorAll('*')) { if (e.children.length) continue; const q = e.getBoundingClientRect(); if (q.width > 1 && (q.right > r.right + 1 || q.left < r.left - 1)) sortent.push((e.textContent || '').trim().slice(0, 20) + ' → ' + Math.round(q.right) + '/' + Math.round(r.right)); } }
  return { trouve: true, sortent, min: Math.round(Math.min(...cartes.map((e) => e.getBoundingClientRect().width))) };
};

async function vue(nav, cf, sombre, url) {
  const contexte = cf.souris ? { viewport: { width: cf.w, height: cf.h } }
    : { viewport: { width: cf.w, height: cf.h }, isMobile: true, hasTouch: true, userAgent: cf.telephone ? UA_IPHONE : UA_IPAD };
  const o = await P.ouvrir(nav, { W: cf.telephone ? 390 : 1512, sombre, b: P.base(), url, contexte });
  // T11 : Chromium ne connaît pas `env(safe-area-inset-bottom)` (0) : la tablette reçoit la barre d'accueil d'un iPad installé (20 px)
  // par le jeton qui la porte (`--n-bas-sur`, src/natif/jetons.css).
  if (!cf.telephone && !cf.souris) await o.pg.addStyleTag({ content: ':root:root:root { --n-bas-sur: 20px !important; }' }).catch(() => {});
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
      const url = { journee: '/?tab=journee', settings: '/?tab=settings', messages: '/?tab=messages', fiche: '/?tab=annonces', stats: '/?tab=stats', argent: '/?tab=argent', achats: '/?tab=achats' }[e];
      if (!url) continue;
      let o;
      try { o = await vue(nav, cf, sombre, url); } catch (x) { dit(false, `${cf.id} ${e} : la vue s'ouvre`, String(x.message).slice(0, 120)); continue; }
      const { ctx, pg, erreurs } = o;
      const nom = `${cf.id} ${e}`;
      try {
        if (e === 'messages') { await toucher(pg, '.vrm-main .vrm-inbox-column button.vg-fil, .vrm-main button.vrm-inbox-row[data-conv]'); await pg.waitForTimeout(1500); }
        if (e === 'fiche') { await toucher(pg, '.vrm-main tr[data-tt-ligne] .n-tt-article-titre, .vrm-main .n-ar-corps'); await pg.waitForTimeout(1800); }
        const k = await pg.evaluate(COQUE);
        await capture(pg, `${cf.id}-${e}-${theme}`);
        dit(!k.mort && erreurs.length === 0, `${nom} : l'écran s'affiche sans erreur`, erreurs.slice(0, 2).join(' | '));
        dit(k.docSw <= k.vw + 1, `${nom} : aucun débordement de la page`, `${k.docSw}/${k.vw}`);
        if (tab) {
          dit(k.coarse && k.laterale && !k.onglets && k.tablette === cf.tablette, `${nom} : coque tablette (barre latérale, pas de barre du bas, « ${cf.tablette} »)`, `doigt ${k.coarse} · latérale ${k.laterale} · onglets ${k.onglets} · data-tablette « ${k.tablette} »`);
          if (cf.tablette === 'etroite') dit(k.lateraleDroite > 0 && k.lateraleDroite <= 104 && k.libelles, `${nom} : en portrait, barre latérale étroite (≤ 104 px) et chaque entrée montre son libellé (T7)`, `${k.lateraleDroite} px · libellés ${k.libelles}`);
          dit(k.petites.length === 0, `${nom} : les commandes d'ordinateur gardent 44 px au doigt (T10)`, k.petites.slice(0, 5).join(' | '));
          if (e === 'settings') dit(k.basLaterale > 0 && k.basLaterale <= k.vh - 20, `${nom} : avec une barre d'accueil de 20 px, le bas de la barre latérale reste au-dessus (T11)`, `dernier bouton jusqu'à ${k.basLaterale} sur ${k.vh}`);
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
            dit(r.hors.length === 0, `${nom} : aucun bouton hors de la vue (T2)`, r.hors.slice(0, 4).join(' | '));
            dit(r.horsVolet.length === 0, `${nom} : aucun bouton de la conversation hors de son volet (T9)`, r.horsVolet.slice(0, 4).join(' | '));
          }
        }
        if (e === 'fiche') {
          const r = await pg.evaluate(FICHE);
          dit(r.trouve, `${nom} : la fiche s'ouvre au toucher d'une annonce`);
          if (r.trouve) {
            if (k.laterale) dit(r.gauche >= k.lateraleDroite - 1, `${nom} : la fiche s'ouvre à droite de la barre latérale, jamais par-dessus (T3)`, `fiche à x=${r.gauche}, barre jusqu'à ${k.lateraleDroite}`);
            dit(r.texteG >= 12, `${nom} : le contenu de la fiche a sa marge (≥ 12 px du bord) (T3)`, `${r.texteG} px`);
            if (r.sites) dit(r.deborde === 0 && r.sitesScroll <= 1, `${nom} : le tableau « Sur les sites » tient dans la fiche (T9)`, `${r.deborde} éléments dépassent · défilement caché ${r.sitesScroll} px`);
            dit(r.rayon >= 0 && r.rayon <= 28, `${nom} : la photo de la fiche est une carte (rayon ≤ 28 px), jamais une gélule`, `rayon dessiné ${r.rayon} px`);
          }
        }
        if (e === 'journee') {
          const r = await pg.evaluate(JOURNEE);
          if (!r.trouve) console.log(`  · ${nom} : Aujourd'hui sans la vue v4 (rapporté)`);
          else if (k.laterale) dit(r.ecart <= 1, `${nom} : Aujourd'hui — titre, « 1 alerte », « Vendu cette semaine » et bouton au même bord gauche`, JSON.stringify(r.bords));
        }
        if (e === 'stats') {
          const r = await pg.evaluate(STATS);
          // Au téléphone, Statistiques est l'écran v4 du téléphone (sans la barre des rubriques) : rapporté, pas jugé.
          if (!r.trouve && !k.laterale) console.log(`  · ${nom} : écran Statistiques du téléphone, sans barre de rubriques (rapporté)`);
          else dit(r.trouve, `${nom} : Argent · Statistiques rendu`);
          if (r.trouve) {
            dit(r.sorties.length === 0, `${nom} : chaque rubrique tient dans sa piste et dans la vue (T4)`, r.sorties.join(' | '));
            dit(!r.chev && r.caches.length === 0, `${nom} : la période ne recouvre aucune rubrique (T4)`, [r.chev, ...r.caches.map((c) => 'caché : ' + c)].filter(Boolean).slice(0, 3).join(' | '));
          }
        }
        if (e === 'argent') {
          const r = await pg.evaluate(MOIS);
          dit(r.trouve, `${nom} : Argent · Mois rendu`);
          if (r.trouve) dit(r.sortent.length === 0, `${nom} : aucun montant ne sort de sa carte (T5)`, `carte la plus étroite ${r.min} px · ${r.sortent.slice(0, 3).join(' | ')}`);
        }
      } catch (x) { dit(false, `${nom} : mesuré`, String(x.message).slice(0, 160)); }
      await ctx.close();
    }
  }
  await nav.close(); P.srv.close();
  console.log(`\n${ok} conformes · ${ko} non conformes`);
  process.exit(ko ? 1 : 0);
})();
