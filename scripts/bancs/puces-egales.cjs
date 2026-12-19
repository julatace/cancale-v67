// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC — LA PUCE CHOISIE EST « COMME LES AUTRES » (19 déc.)
//  Julien, sur ses captures d'Achats et d'Annonces à 390 : « c'est surtout le contour quand on sélectionne qui est moche »,
//  « il est pas comme les autres, c'est tout bête, mais c'est moche » — la puce choisie (« En cours 6 », « Tous ») était une
//  bulle blanche PLUS HAUTE que ses voisines, pas alignée, rayon et marges différents, parfois coupée au bord gauche.
//  (Cause mesurée : la règle de l'état choisi posait `background:` en raccourci, qui remet `background-clip` à `border-box` :
//  la choisie se peignait sur ses bordures transparentes de 5 px, les autres non.)
//
//  Sur l'app RENDUE (vrai `dist/`, bases INVENTÉES, garde réseau), au téléphone (390 tactile) — et 1512 si VUES le dit — pour
//  chaque rangée de choix (puces de statut `StatutsChoix`, pilules des sites, segmentés, onglets) des écrans montés :
//    E1 toutes les puces d'une rangée ont la MÊME boîte : même haut, même hauteur (±0,5 px) ;
//    E2 la partie PEINTE (le fond, bordures transparentes déduites) : même haut et même hauteur pour la choisie et les autres ;
//    E3 même rayon, même taille de texte, même découpe du fond (`background-clip`) entre la choisie et les autres ;
//    E4 la première puce n'est jamais coupée : sa partie peinte commence dans sa rangée qui défile, à 12 px au moins de l'écran ;
//    E5 aucun éclair au toucher : `-webkit-tap-highlight-color` transparent sur chaque puce ;
//    E7 jamais une bulle seule : une choisie peinte a des voisines peintes, ou la rangée est un rail (fond propre) ;
//    E8 (19 déc., « la puce eBay coupée sous le bouton des comptes ») au téléphone, la rangée des SITES avec 4 sites au plus :
//       chaque pilule et son NOMBRE sont entiers dans la rangée, aucun fondu posé, et rien ne les recouvre (le point au milieu
//       du nombre et les deux bords de la pilule désignent la pilule elle-même, jamais « Comptes » ni un autre contrôle) ;
//    E6 un TOUCHER (écran tactile) sur une autre puce : la rangée ne bouge pas (hauts et hauteurs inchangés), et la puce
//       touchée ne porte aucun anneau (contour ou ombre) que le clavier seul doit montrer (`:focus` sans `:focus-visible`).
//  Profils (PROFILS=…) : `julien` (3 comptes Vinted + Leboncoin + eBay + Vestiaire), `lbc` (Leboncoin seul), `vc` (Vestiaire
//  seul), `vide` (vendeur neuf), `en` (anglais), `clair` (mode clair). ÉCRANS=… (défaut : annonces, ventes, achats, messages,
//  argent). NAVIGATEUR=webkit : le moteur de Safari (iPhone 13), sinon Chromium. `BANC_DIST=` juge un autre build.
//  Rouge sur le code d'avant (claude/stats-vendeur-19dec, ae4be8880c) : E2 (Ventes, Achats : « En cours » peinte sur 44 px,
//  les autres sur 34).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('../_horloge-notif.cjs');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const { baseVide, baseSite } = require('./minimaliste.cjs');

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const PROFILS = liste('PROFILS', 'julien,lbc,vc,vide,en,clair');
const ECRANS = liste('ECRANS', 'cat_annonces,ventes,achats,messages,compta');
const VUES = liste('VUES', '390');
const SORTIE = process.env.SHOTS || path.join(os.tmpdir(), 'banc-puces-egales');
fs.mkdirSync(SORTIE, { recursive: true });
const WEBKIT = process.env.NAVIGATEUR === 'webkit';

function ajouterSite(b, site) {
  const x = baseSite(site);
  const ids = new Set(x.rows.filter((r) => /^(lbc_|ebay_|vc_)/.test(r.id)).map((r) => r.id));
  b.rows = b.rows.filter((r) => !ids.has(r.id)); b.rows.push(...x.rows.filter((r) => ids.has(r.id)));
  return b;
}
const PROFIL = {
  julien: () => ({ b: ['leboncoin', 'ebay', 'vestiaire'].reduce((x, s) => ajouterSite(x, s), J.base()), ls: J.ls(), sombre: true }),
  lbc: () => ({ b: baseSite('leboncoin'), ls: J.ls(), sombre: true }),
  vc: () => ({ b: baseSite('vestiaire'), ls: J.ls(), sombre: true }),
  vide: () => ({ b: baseVide(), ls: J.ls(), sombre: true }),
  en: () => ({ b: ['leboncoin'].reduce((x, s) => ajouterSite(x, s), J.base()), ls: J.ls({ vrm_langue: 'en' }), sombre: true }),
  clair: () => ({ b: ['leboncoin', 'vestiaire'].reduce((x, s) => ajouterSite(x, s), J.base()), ls: J.ls(), sombre: false }),
};

// Dans la page : chaque rangée de choix, chaque puce, sa boîte et sa partie peinte.
const LIRE = () => {
  const GROUPES = '.stc-defile, .n-fsc-defile, .n-segmente, [role="radiogroup"], [role="tablist"]';
  const vu = new Set(), out = [];
  const choisie = (k) => k.getAttribute('aria-checked') === 'true' || k.getAttribute('aria-pressed') === 'true' || k.getAttribute('aria-selected') === 'true' || k.classList.contains('is-actif');
  const px = (v) => parseFloat(v) || 0;
  const transp = (c) => !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c) || /\/\s*0\)$/.test(c);
  for (const g of document.querySelectorAll(GROUPES)) {
    if (vu.has(g)) continue; vu.add(g);
    const bg = g.getBoundingClientRect();
    if (!bg.width || !bg.height || bg.bottom < 0 || bg.top > innerHeight) continue;
    if (g.closest('[aria-hidden="true"], [inert], .vrm-apercu-flou')) continue;
    const kids = [...g.querySelectorAll(':scope > button, :scope > [role="radio"], :scope > [role="tab"], :scope > a[href]')]
      .filter((k) => { const b = k.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(k).visibility !== 'hidden'; });
    if (kids.length < 2) continue;
    // La partie peinte : la pilule intérieure si la puce en a une (pilules des sites), sinon la puce.
    const peinture = (pe) => {
      const c = getComputedStyle(pe), r = pe.getBoundingClientRect(), clip = c.backgroundClip;
      const bt = clip === 'border-box' ? 0 : px(c.borderTopWidth) + (clip === 'content-box' ? px(c.paddingTop) : 0);
      const bb = clip === 'border-box' ? 0 : px(c.borderBottomWidth) + (clip === 'content-box' ? px(c.paddingBottom) : 0);
      const bl = clip === 'border-box' ? 0 : px(c.borderLeftWidth) + (clip === 'content-box' ? px(c.paddingLeft) : 0);
      return { pTop: r.top + bt, pH: r.height - bt - bb, pL: r.left + bl, peint: !transp(c.backgroundColor) || c.backgroundImage !== 'none',
        rayon: c.borderTopLeftRadius, clip, police: c.fontSize, graisse: c.fontWeight };
    };
    // La partie peinte : la puce, ou sa pilule intérieure (pilules des sites) — celle que la CHOISIE peint (juger() la retient).
    const puces = kids.map((k, i) => {
      const rk = k.getBoundingClientRect(), ck = getComputedStyle(k), int = k.querySelector(':scope > .n-ad-puce-pilule');
      return { i, nom: (k.getAttribute('aria-label') || k.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24), choisie: choisie(k),
        top: rk.top, h: rk.height, lt: k.offsetTop, lh: k.offsetHeight, b: peinture(k), int: int ? peinture(int) : null, eclair: ck.webkitTapHighlightColor || '' };
    });
    // Le rail : la rangée (ou son parent) a son propre fond — une puce peinte seule y est « la pastille du rail », pas une bulle seule.
    const fondDe = (e) => e && !transp(getComputedStyle(e).backgroundColor);
    const rail = fondDe(g) || fondDe(g.parentElement);
    const sc = (() => { let e = g; while (e && e !== document.body) { const s = getComputedStyle(e); if (/(auto|scroll|hidden)/.test(s.overflowX)) return e; e = e.parentElement; } return null; })();
    const rs = sc ? sc.getBoundingClientRect() : { left: 0 };
    out.push({ groupe: (g.className && String(g.className).split(' ').filter(Boolean).slice(0, 2).join('.')) || g.getAttribute('role'),
      sel: (g.getAttribute('data-fsc') || g.closest('[data-fsc]')?.getAttribute('data-fsc') || '') + '|' + [...g.parentElement.children].indexOf(g) + '|' + String(g.className).slice(0, 40),
      gauche: Math.max(rs.left, 0), defile: sc ? sc.scrollLeft : 0, rail, puces });
  }
  return out;
};

const egal = (a, b, t = 0.5) => Math.abs(a - b) <= t;
let rouges = 0, verts = 0;
const dit = (ok, quoi, detail) => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${ok || detail == null ? '' : ' — ' + JSON.stringify(detail).slice(0, 400)}`); };

function juger(ou, groupes) {
  for (const g of groupes) {
    const q = `${ou} · ${g.groupe}`;
    const P0 = g.puces;
    dit(P0.every((p) => egal(p.top, P0[0].top) && egal(p.h, P0[0].h)), `E1 ${q} : même boîte (haut, hauteur)`, P0.map((p) => `${p.choisie ? '*' : ''}${p.nom} ${p.top.toFixed(1)}+${p.h.toFixed(1)}`));
    const ch = P0.filter((p) => p.choisie), au = P0.filter((p) => !p.choisie);
    const cle = ch.length && !ch[0].b.peint && ch[0].int && ch[0].int.peint ? 'int' : 'b';
    const pe = (p) => p[cle] || p.b;
    if (ch.length && au.length) {
      const c = pe(ch[0]);
      dit(au.every((p) => egal(pe(p).pTop, c.pTop) && egal(pe(p).pH, c.pH)), `E2 ${q} : la choisie peinte comme les autres`, P0.map((p) => `${p.choisie ? '*' : ''}${p.nom} peint ${pe(p).pTop.toFixed(1)}+${pe(p).pH.toFixed(1)}`));
      dit(au.every((p) => pe(p).rayon === c.rayon && pe(p).police === c.police && pe(p).graisse === c.graisse && pe(p).clip === c.clip), `E3 ${q} : même rayon, même texte (taille, graisse), même découpe`, P0.map((p) => `${p.choisie ? '*' : ''}${p.nom} r${pe(p).rayon} ${pe(p).police}/${pe(p).graisse} ${pe(p).clip}`));
      if (c.peint && !g.rail) dit(au.some((p) => pe(p).peint), `E7 ${q} : jamais une bulle seule parmi des mots nus (les autres ont leur fond, ou la rangée est un rail)`, P0.map((p) => `${p.choisie ? '*' : ''}${p.nom} ${pe(p).peint ? 'peinte' : 'nue'}`));
    }
    if (g.defile < 1) {
      const p = pe(P0[0]);
      dit(p.pL >= g.gauche - 0.5 && p.pL >= 12 - 0.5, `E4 ${q} : la première puce n'est pas coupée`, { gauche: p.pL, rangee: g.gauche, nom: P0[0].nom });
    }
    dit(P0.every((p) => /^(transparent|rgba\(0, 0, 0, 0\))$/.test(p.eclair) || p.eclair === ''), `E5 ${q} : aucun éclair au toucher`, P0.map((p) => p.eclair));
  }
}

(async () => {
  const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = WEBKIT ? await pw.webkit.launch() : await pw.chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const nomP of PROFILS) for (const Ws of VUES) {
      const W = Number(Ws); const pr = PROFIL[nomP]();
      const ctxPlus = WEBKIT && W < 600 ? { ...pw.devices['iPhone 13'] } : J.contexte(W);
      for (const tab of ECRANS) {
        const o = await P.ouvrir(nav, { W, sombre: pr.sombre, dsf: 2, b: pr.b, url: '/manifest.webmanifest', api: B.apiVolume, ls: pr.ls, vignette: J.vignette, contexte: ctxPlus });
        const ou = `${nomP} ${tab} ${W}`;
        try {
          await o.pg.goto(`http://localhost:${P.PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
          await o.pg.waitForTimeout(Number(process.env.ATTENTE || (tab === 'cat_annonces' ? 8000 : 4000)));
          const avant = await o.pg.evaluate(LIRE);
          await o.pg.screenshot({ path: path.join(SORTIE, `${nomP}-${tab}-${W}.png`), clip: { x: 0, y: 0, width: W, height: Math.min(520, W < 600 ? 844 : 950) } });
          if (!avant.length) { console.log(`· ${ou} : aucune rangée de choix montée`); continue; }
          juger(ou, avant);
          if (W < 600) {
            const rangs = await o.pg.evaluate(() => [...document.querySelectorAll('.n-fsc-sec')].filter((f) => f.getBoundingClientRect().height > 0 && !f.closest('[aria-hidden="true"], [inert], .vrm-apercu-flou')).map((f) => {
              const d = f.querySelector('.n-fsc-defile'); if (!d) return null; const rd = d.getBoundingClientRect();
              const sites = d.querySelectorAll('[data-fsc-site]').length;
              const dedans = (x, y, k) => { const e = document.elementFromPoint(x, y); return !!e && k.contains(e); };
              const pil = [...d.children].map((k) => {
                const r = k.getBoundingClientRect(), n = k.querySelector('.n-ad-puce-n'); const rn = n ? n.getBoundingClientRect() : null;
                const pein = k.querySelector(':scope > .n-ad-puce-pilule') || k; const rp = pein.getBoundingClientRect();
                const cy = r.top + r.height / 2;
                return { nom: (k.getAttribute('aria-label') || k.textContent || '').trim().slice(0, 20), g: r.left, d: r.right,
                  entier: r.left >= rd.left - 0.5 && r.right <= rd.right + 0.5 && (!rn || !rn.width || (rn.left >= rd.left - 0.5 && rn.right <= rd.right + 0.5)),
                  libre: (!rn || !rn.width || dedans(rn.left + rn.width / 2, rn.top + rn.height / 2, k)) && dedans(rp.left + 3, cy, k) && dedans(rp.right - 3, cy, k) };
              });
              return { ecran: f.getAttribute('data-fsc'), sites, deborde: f.getAttribute('data-fsc-deborde') || '', defile: [rd.left, rd.right], pil };
            }).filter(Boolean));
            for (const r of rangs) if (r.sites >= 2 && r.sites <= 4) {
              dit(r.pil.every((p) => p.entier) && !r.deborde, `E8 ${ou} · sites (${r.sites}) : chaque pilule et son nombre entiers, sans fondu`, { deborde: r.deborde, defile: r.defile, pil: r.pil.map((p) => `${p.nom} ${p.g.toFixed(0)}–${p.d.toFixed(0)}${p.entier ? '' : ' COUPÉE'}`) });
              dit(r.pil.every((p) => p.libre), `E8 ${ou} · sites (${r.sites}) : rien ne recouvre une pilule`, r.pil.filter((p) => !p.libre).map((p) => p.nom));
            }
          }
          // E6 : un toucher sur une puce NON choisie de chaque rangée (la première qui en a une), au doigt.
          if (W < 600) for (let gi = 0; gi < avant.length; gi++) {
            const g0 = avant[gi]; const g = (await o.pg.evaluate(LIRE)).find((x) => x.sel === g0.sel); if (!g) continue;
            const cible = g.puces.find((p) => !p.choisie && p.b.pL > 0 && p.b.pL < W - 30);
            if (!cible) continue;
            const tap = await o.pg.evaluate(([sel, i]) => {
              const gs = [...document.querySelectorAll('.stc-defile, .n-fsc-defile, .n-segmente, [role="radiogroup"], [role="tablist"]')];
              const g = gs.find((x) => ((x.getAttribute('data-fsc') || x.closest('[data-fsc]')?.getAttribute('data-fsc') || '') + '|' + [...x.parentElement.children].indexOf(x) + '|' + String(x.className).slice(0, 40)) === sel);
              if (!g) return null;
              const k = [...g.querySelectorAll(':scope > button, :scope > [role="radio"], :scope > [role="tab"], :scope > a[href]')][i];
              if (!k) return null; k.setAttribute('data-banc-touche', '1'); const r = k.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
            }, [g.sel, cible.i]);
            if (!tap) continue;
            await o.pg.touchscreen.tap(tap.x, tap.y); await o.pg.waitForTimeout(450);
            const apres = await o.pg.evaluate(([sel]) => {
              const k = document.querySelector('[data-banc-touche="1"]');
              const anneau = (el) => { const c = getComputedStyle(el); return { o: c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 ? c.outlineStyle + ' ' + c.outlineWidth : '', s: c.boxShadow }; };
              let r = null;
              if (k && k.isConnected) {
                const focus = document.activeElement === k, fv = focus && k.matches(':focus-visible');
                const a = anneau(k); k.blur(); const b = anneau(k);
                r = { focus, fv, avec: a, sans: b };
              }
              return r;
            }, [g.sel]);
            const apresG = (await o.pg.evaluate(LIRE)).find((x) => x.sel === g.sel);
            if (apresG && apresG.puces.length === g.puces.length) {
              dit(apresG.puces.every((p, i) => egal(p.top, g.puces[i].top, 1.5) && egal(p.lh, g.puces[i].lh) && (!p.b.peint || !apresG.puces.find((x) => x.b.peint) || (egal(p.b.pTop, apresG.puces.find((x) => x.b.peint).b.pTop, 1.5) && egal(p.b.pH, apresG.puces.find((x) => x.b.peint).b.pH, 1.5)))),
                `E6 ${ou} · ${g.groupe} : un toucher ne fait pas bouger la rangée`, apresG.puces.map((p, i) => `${p.choisie ? '*' : ''}${p.nom} ${g.puces[i].top.toFixed(1)}→${p.top.toFixed(1)} peint ${p.b.pTop.toFixed(1)}+${p.b.pH.toFixed(1)}`));
            }
            if (apres && apres.focus && !apres.fv) dit(!apres.avec.o && apres.avec.s === apres.sans.s, `E6 ${ou} · ${g.groupe} : aucun anneau au toucher`, apres);
            await o.pg.screenshot({ path: path.join(SORTIE, `${nomP}-${tab}-${W}-touche${gi}.png`), clip: { x: 0, y: 0, width: W, height: 520 } });
            await o.pg.evaluate(() => { const k = document.querySelector('[data-banc-touche]'); if (k) k.removeAttribute('data-banc-touche'); });
          }
        } catch (e) { dit(false, `${ou} : le contrôle est allé au bout`, String(e.message || e).slice(0, 200)); }
        finally { await o.ctx.close().catch(() => {}); }
      }
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${rouges ? '❌' : '✅'} puces-egales : ${verts} verts, ${rouges} rouges — captures : ${SORTIE}${WEBKIT ? ' (WebKit)' : ' (Chromium)'}`);
  process.exitCode = rouges ? 1 : 0;
})();
