require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ═══════════════════════════════════════════════════════════════════════════
// BANC : L'ORDINATEUR, SIMPLE ET SOBRE, PAREIL QUE L'iPHONE (14 déc., lot ordi-sobre)
// Julien, photo d'Argent → Statistiques sur son MacBook : « ça pue la merde » ; « regarde les finitions de merde des boutons,
// je veux que ce soit pareil que l'iPhone ». On juge la RÈGLE (mesures rendues), jamais un libellé :
//   P. PARITÉ DES BOUTONS : chaque famille de bouton (le bouton blanc, la pilule, le segmenté, la case chiffrée, la rangée v4) a
//      à 1512 px le MÊME dessin qu'à 390 px : hauteur peinte ±1 px, rayon peint, police (taille, graisse), fond et encre exacts.
//   S. LE SEGMENTÉ : la pastille peinte est DANS son rail (2 à 4 px de retrait sur les quatre côtés), le rail se voit (son fond
//      diffère de celui de dessous), la pastille n'est pas blanche criarde la nuit (luminance < 0,35).
//   L. LA LARGEUR DE LECTURE (Argent → Statistiques, 1512) : aucune rangée de liste plus large que 900 px.
//   T. LE TEXTE : au plus UNE phrase visible de plus de 8 mots par bloc (carte) d'Argent → Statistiques.
// Données INVENTÉES (base de volume + un relevé de ventes inventé). Sombre (le défaut) et clair.
// Lancer : npx vite build && BANC_DESIGN_V2=defaut BANC_PORT=47xx node scripts/bancs/ordi-sobre.cjs   (SHOTS=<dossier> : captures)
// ═══════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const P = require('./design-passe.cjs');
const { fabriquer } = require('./_base-volume.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const b = fabriquer({ comptes: 3, ventes: 2000 });
const m = b.main[0].data; const at = '2026-11-01T10:00:00.000Z';
Object.assign(m, { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 },
  vrm_plateformes_affichees: { sites: ['vinted'], at }, vrm_parcours: { etat: 'fini', at }, vrm_bilan_minute: { vu: at, fin: 'vu' } });
// Le relevé de la période (`vrm_stats_ventes`, la forme publiée par Ventes) : des modèles et tailles reliés à leur achat.
const J = 86400000, NOW = Date.now();
const GROUPES = [['Nike Dunk Low Panda', '42', 10, 120, 60, 4], ['Adidas Samba OG', '40', 12, 90, 50, 6], ['New Balance 9060', '38', 8, 100, 50, 2], ['Asics Gel-Kayano 14', '41', 9, 150, 70, 3],
  ['Salomon XT-6', '44', 7, 130, 85, 5], ['Nike Air Max 1', '45', 6, 70, 40, 4], ['Adidas Spezial', '38', 5, 80, 45, 1], ['Nike P-6000', '38', 4, 75, 48, 1]];
const login = (b.accounts[0] && b.accounts[0].login) || 'vendeur_1';
const REL = []; let tx = 990000;
for (const [titre, taille, n, eur, achat, sans] of GROUPES) for (let i = 0; i < n + sans; i++) { tx++; const ts = NOW - ((tx % 25) + 1) * J; REL.push(['Vinted', login, String(tx), ts, eur, i < n ? achat : null, null, `${titre} taille ${taille}`, '', new Date(ts + J).toISOString()]); }
const ls = { vrm_stats_ventes: JSON.stringify({ v: 1, l: REL, at: NOW }) };

let ok = 0, ko = 0;
const dit = (c, msg, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + msg + (d !== undefined && !c ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')); };

// Le dessin PEINT d'un bouton : sa boîte moins un bord transparent (`background-clip: padding-box`), ou son ::before plein.
const MESURE_BOUTONS = () => {
  const FAMILLES = {
    'bouton blanc': '.n-v4-plein',
    'pilule': '.n-segmente[data-v3-forme="pilules"] > .n-segmente-choix, .n-v3-pilule:not(.n-v3-rond):not(.n-v3-grand)',
    'segmenté': '.n-segmente[data-v3-forme="capsule"]:not(.vrm-cp-regles) > .n-segmente-choix, .n-v3-capsule-choix',
    'case chiffrée': '.n-v4-case',
    'rangée v4': '.n-v4-r',
    'rond': '.n-bouton-icone-seule, .n-v3-pilule.n-v3-rond',
  };
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 4 && r.height > 4 && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('[aria-hidden="true"], .n-laterale, .n-onglets'); };
  const transp = (c) => !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c);
  const peint = (e) => {
    const cs = getComputedStyle(e), r = e.getBoundingClientRect();
    const av = getComputedStyle(e, '::before');
    if (transp(cs.backgroundColor) && av && av.content !== 'none' && !transp(av.backgroundColor) && av.position === 'absolute') {
      const t = parseFloat(av.top) || 0, bo = parseFloat(av.bottom) || 0;
      return { h: Math.round(r.height - t - bo), rad: av.borderTopLeftRadius, bg: av.backgroundColor };
    }
    const bt = cs.backgroundClip === 'padding-box' || cs.backgroundClip === 'content-box' ? parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth) : 0;
    return { h: Math.round(r.height - bt), rad: cs.borderTopLeftRadius, bg: cs.backgroundColor };
  };
  const out = {};
  for (const [fam, sel] of Object.entries(FAMILLES)) {
    for (const e of document.querySelectorAll(sel)) {
      if (!vis(e)) continue;
      const on = e.getAttribute('aria-checked') === 'true' || e.getAttribute('aria-pressed') === 'true' || e.classList.contains('is-actif');
      const k = fam + (on ? ' (choisi)' : '');
      if (out[k]) continue;
      const cs = getComputedStyle(e), p = peint(e);
      out[k] = { t: (e.innerText || '').trim().split('\n')[0].slice(0, 24), cls: String(e.className).slice(0, 60) + ' < ' + String(e.parentElement?.className || '').slice(0, 50), h: p.h, rad: p.rad, bg: p.bg, fs: cs.fontSize, fw: cs.fontWeight, col: cs.color };
    }
  }
  return out;
};

const MESURE_SEGMENTES = () => {
  const lum = (c) => { const m = /rgba?\(([^)]+)\)|color\(srgb ([^)]+)\)/.exec(c || ''); if (!m) return null; const v = (m[1] || m[2]).split(/[\s,\/]+/).filter(Boolean).map(Number); const [r, g, bb] = m[2] ? v.slice(0, 3).map((x) => x * 255) : v.slice(0, 3);
    const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bb); };
  const transp = (c) => !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c);
  const fondDessous = (e) => { let x = e.parentElement; while (x) { const c = getComputedStyle(x).backgroundColor; if (!transp(c)) return c; x = x.parentElement; } return 'rgb(255, 255, 255)'; };
  const res = [];
  for (const g of document.querySelectorAll('.n-segmente[data-v3-forme="capsule"]:not(.vrm-cp-regles), .n-v3-capsule')) {
    const rg = g.getBoundingClientRect(); if (rg.width < 10 || rg.height < 10 || rg.bottom < 0 || rg.top > innerHeight * 6) continue;
    const c = g.querySelector('[aria-checked="true"]'); if (!c) continue;
    const cs = getComputedStyle(c), r = c.getBoundingClientRect();
    const clip = cs.backgroundClip === 'padding-box';
    const p = { top: r.top + (clip ? parseFloat(cs.borderTopWidth) : 0), bottom: r.bottom - (clip ? parseFloat(cs.borderBottomWidth) : 0), left: r.left + (clip ? parseFloat(cs.borderLeftWidth) : 0), right: r.right - (clip ? parseFloat(cs.borderRightWidth) : 0) };
    const rail = getComputedStyle(g).backgroundColor;
    // la pastille touche les bords du rail seulement de son côté : le premier choix à gauche, le dernier à droite ;
    // un choix du milieu se mesure en haut et en bas seulement (ses côtés sont ceux des voisins)
    const sœurs = [...c.parentElement.children].filter((x) => x.getBoundingClientRect().width > 0);
    const premier = sœurs[0] === c, dernier = sœurs[sœurs.length - 1] === c;
    const ret = [p.top - rg.top, dernier ? rg.right - p.right : 3, rg.bottom - p.bottom, premier ? p.left - rg.left : 3];
    res.push({ nom: g.getAttribute('aria-label') || '', retraits: ret.map((x) => Math.round(x * 10) / 10), clip: cs.backgroundClip, bord: cs.borderTopWidth, marge: cs.marginTop, h: Math.round(r.height), hRail: Math.round(rg.height),
      railVu: !transp(rail) && rail !== fondDessous(g), rail, pastille: cs.backgroundColor, lum: lum(cs.backgroundColor), largeur: Math.round(rg.width) });
  }
  return res;
};

const MESURE_LISTES = () => {
  const lignes = [...document.querySelectorAll('.vrm-stats-vitrine :is(li, .n-rangee, [data-qr-ligne], [data-cr-ligne], .vrm-sv-ligne-rapide, .vrm-sv-ligne-compte)')]
    .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  const larges = lignes.map((e) => ({ w: Math.round(e.getBoundingClientRect().width), t: (e.innerText || '').split('\n')[0].slice(0, 40) })).filter((x) => x.w > 900);
  return { n: lignes.length, larges: larges.slice(0, 6), max: Math.max(0, ...lignes.map((e) => Math.round(e.getBoundingClientRect().width))) };
};

const MESURE_TEXTE = () => {
  const blocs = [...document.querySelectorAll('.vrm-stats-vitrine [data-stats-carte]')];
  const res = [];
  for (const bl of blocs) {
    const longues = [];
    const w = document.createTreeWalker(bl, NodeFilter.SHOW_TEXT);
    const vus = new Set();
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const el = n.parentElement; if (!el || vus.has(el)) continue;
      const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden' || el.closest('details:not([open]) > :not(summary), [hidden], [aria-hidden="true"], dialog:not([open])')) continue;
      vus.add(el);
      const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
      if (el.children.length > 3) continue;   // un conteneur : ses phrases sont comptées dans leurs enfants
      const mots = t.split(' ').filter((x) => /\p{L}/u.test(x)).length;
      if (mots > 8) longues.push(t.slice(0, 90));
    }
    if (longues.length > 1) res.push({ bloc: bl.getAttribute('data-stats-carte'), longues: longues.slice(0, 3) });
  }
  return res;
};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const ouvre = async (W, sombre, url) => { const o = await P.ouvrir(nav, { W, sombre, b, url, ls }); await P.pret(o.pg); await o.pg.waitForTimeout(3500); return o; };
  const vues = (process.env.THEMES || 'sombre,clair').split(',');
  try {
    for (const th of vues) {
      const sombre = th === 'sombre';
      console.log(`── ${th}`);
      // P. La parité des boutons
      for (const [nom, url] of [['Aujourd’hui', '/?tab=journee'], ['Argent', '/?tab=compta'], ['Achats', '/?tab=achats']].filter(([n]) => !process.env.ECRANS_P || process.env.ECRANS_P.split(',').includes(n))) {
        const mes = {};
        for (const W of [390, 1512]) { const o = await ouvre(W, sombre, url); mes[W] = await o.pg.evaluate(MESURE_BOUTONS); await o.ctx.close(); }
        const communs = Object.keys(mes[390]).filter((k) => mes[1512][k]);
        const ecarts = [];
        for (const k of communs) {
          const a = mes[390][k], z = mes[1512][k];
          const d = {};
          if (Math.abs(a.h - z.h) > 1) d.h = [a.h, z.h];
          for (const f of ['rad', 'bg', 'fs', 'fw', 'col']) if (a[f] !== z[f]) d[f] = [a[f], z[f]];
          if (Object.keys(d).length) ecarts.push({ famille: k, '390': a.t, '1512': z.t, cls: [a.cls, z.cls], ...d });
        }
        dit(communs.length > 0, `P ${th} ${nom} : au moins une famille de boutons présente aux deux largeurs`, { 390: Object.keys(mes[390]), 1512: Object.keys(mes[1512]) });
        dit(communs.length > 0 && !ecarts.length, `P ${th} ${nom} : à 1512 chaque bouton a le dessin du téléphone (${communs.join(', ')})`, ecarts);
      }
      // F. Une feuille au téléphone : rien n'y colle à une hauteur faite pour la barre de la PAGE (Stock → ⋯ → Tout le stock)
      {
        const o = await ouvre(390, sombre, '/?tab=garage');
        await o.pg.mouse.click(349, 42);
        const r = await o.pg.waitForSelector('[data-v4st-vers-liste]', { timeout: 8000 }).catch(() => null);
        if (r) { await r.click(); await o.pg.waitForTimeout(1500); }
        const f = await o.pg.evaluate(() => {
          const fe = document.querySelector('[data-v4st-liste]'); if (!fe) return null;
          const colles = [...fe.querySelectorAll('*')].filter((e) => { const cs = getComputedStyle(e); return (cs.position === 'sticky' || cs.position === 'fixed') && e.getBoundingClientRect().height > 0; })
            .map((e) => ({ c: String(e.className).slice(0, 50), pos: getComputedStyle(e).position, top: getComputedStyle(e).top }))
            .filter((x) => x.pos === 'fixed' || parseFloat(x.top) > 1);
          return { colles };
        });
        if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `ordi-sobre-feuille-stock-${th}.png`) });
        dit(!!f, `F ${th} : la feuille « Tout le stock » s’ouvre au téléphone`);
        dit(!!f && !f.colles.length, `F ${th} : dans la feuille, rien ne colle sous une barre de page absente (sticky à top > 0 ou fixe)`, f && f.colles);
        await o.ctx.close();
      }
      // C. La colonne de lecture CENTRÉE dans la zone principale (± 8 px), au plus 1 180 px (880 pour les écrans de lecture)
      // O. Argent : « Ouvre Ventes une fois » écrit au plus UNE fois à l'écran (décision du coordinateur, 14 déc.)
      for (const [nom, url, max] of [['Argent', '/?tab=compta', 882], ['Annonces', '/?tab=annonces', 882], ['Ventes', '/?tab=ventes', 882], ['Achats', '/?tab=achats', 882],
        ['Stock', '/?tab=garage', 882], ['Réglages', '/?tab=settings', 882], ['Mes comptes', '/?tab=vintedaccounts', 882], ['Messages', '/?tab=messages', 1182]]) {
        const o = await ouvre(1512, sombre, url);
        const c = await o.pg.evaluate(() => {
          const m = document.querySelector('.vrm-main'); if (!m) return null;
          const r = m.getBoundingClientRect(), cs = getComputedStyle(m);
          const g = r.left + parseFloat(cs.paddingLeft), d = r.right - parseFloat(cs.paddingRight);
          const enf = [...m.children, ...m.querySelectorAll(':scope > .vrm-ecrans-gardes > .vrm-ecran-vivant > *')].filter((e) => !e.matches('.vrm-barre-haut, .vrm-fraicheur-hote') && e.getBoundingClientRect().height > 30 && getComputedStyle(e).position !== 'absolute' && getComputedStyle(e).position !== 'fixed');
          if (!enf.length) return { vide: true };
          const larg = enf.map((e) => e.getBoundingClientRect()).sort((a, b) => b.width - a.width)[0];
          const texte = (m.innerText || '');
          return { zone: [Math.round(g), Math.round(d)], col: [Math.round(larg.left), Math.round(larg.right)], ecart: Math.round(((larg.left + larg.right) / 2) - ((g + d) / 2)), w: Math.round(larg.width),
            ouvre: (texte.match(/ouvre ventes une fois/gi) || []).length };
        });
        dit(c && !c.vide && Math.abs(c.ecart) <= 8 && c.w <= max, `C ${th} ${nom} : la colonne est au centre de la zone (± 8 px) et fait au plus ${max - 2} px`, c);
        if (nom === 'Argent') dit(c && c.ouvre <= 1, `O ${th} Argent : « Ouvre Ventes une fois » écrit au plus une fois`, c && c.ouvre);
        await o.ctx.close();
      }
      // S, L, T : Argent → Statistiques à 1512
      const o = await ouvre(1512, sombre, '/?tab=dashboard');
      await o.pg.evaluate(() => { const e = document.querySelector('[data-stats-carte="sv-rapporte"]'); if (e) e.scrollIntoView({ block: 'start' }); });
      await o.pg.waitForTimeout(900);
      if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `ordi-sobre-stats-${th}.png`) });
      const seg = await o.pg.evaluate(MESURE_SEGMENTES);
      dit(seg.length > 0, `S ${th} : des segmentés mesurés sur Argent → Statistiques`, seg);
      const dehors = seg.filter((s) => s.retraits.some((x) => x < 2 || x > 4.5));
      dit(seg.length > 0 && !dehors.length, `S ${th} : chaque pastille est DANS son rail (2 à 4 px de retrait sur les quatre côtés)`, dehors);
      const invisibles = seg.filter((s) => !s.railVu);
      dit(seg.length > 0 && !invisibles.length, `S ${th} : chaque rail se voit (son fond diffère de celui de dessous)`, invisibles);
      if (sombre) { const criardes = seg.filter((s) => s.lum == null || s.lum > 0.35); dit(seg.length > 0 && !criardes.length, `S ${th} : aucune pastille blanche criarde (luminance ≤ 0,35)`, criardes); }
      const L = await o.pg.evaluate(MESURE_LISTES);
      dit(L.n > 5 && !L.larges.length, `L ${th} : aucune rangée de liste plus large que 900 px (${L.n} rangées, la plus large ${L.max} px)`, L);
      const T = await o.pg.evaluate(MESURE_TEXTE);
      dit(!T.length, `T ${th} : au plus une phrase visible de plus de 8 mots par carte`, T);
      dit(!o.erreurs.length, `E ${th} : aucune erreur de page`, o.erreurs);
      await o.ctx.close();
    }
  } catch (e) { dit(false, 'le banc a pu s’exécuter', String(e && e.stack || e).slice(0, 400)); }
  await nav.close(); P.srv.close();
  console.log(`\n${ko ? '❌' : '✅'} ordi-sobre : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
