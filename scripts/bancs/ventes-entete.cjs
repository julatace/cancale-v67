// ═════════════════════════════════════════════════════════════════════════════
//  BANC « L'EN-TÊTE DE VENTES » (17 déc. 2026). Capture iPhone de Julien (Ventes, sombre, 390 px), le haut entouré :
//  « Tous » gris, puis une pilule blanche où le « V » de Vinted était un RECTANGLE NOIR, son « 2 172 » redit par l'onglet
//  « Terminées 2 172 », « Toutes · 2 501 » dessous, des carrés vides à la place des photos, la carte de la liste plus étroite
//  que « Litiges et retours ». Puis : « En haut le Tous est moche, je sais pas ce qu'il vient faire ici », et : dans la barre
//  du bas, l'onglet « Vinted » ALLUMÉ perd son V (noir sur noir).
//  Vendeur INVENTÉ (_base-volume.cjs, aucune donnée réelle) : `un` = Vinted seul (1 compte) ; `deux` = Vinted + Leboncoin.
//  Le CDN des photos est servi par le banc (une vraie image PNG). Vues : 390 tactile sombre, 1512 sombre (`VUES`).
//  Écrans : Ventes (Terminées), Annonces, Achats — la MÊME rangée des sites (src/natif/FiltrePlateformes.jsx).
//    L  le logo d'une pilule CHOISIE dessine son glyphe : sa boîte sans fond peint (jamais un bloc), le tracé à l'encre de la
//       pilule (contraste ≥ 3:1 avec le fond de la pilule) ;
//    B  la barre d'onglets du bas (téléphone) : l'onglet d'un site, ALLUMÉ puis éteint, montre son logo (sans bloc peint,
//       contraste ≥ 3:1 avec le fond de la barre) ;
//    S  la sélection est sans ambiguïté : « Tous » allumé ⇔ aucun site allumé ;
//    U  un seul site lu : ni « Tous » ni pilule de site (les onglets suffisent) ;
//    T  plusieurs sites : « Tous » a la forme des autres pilules (même hauteur, un fond ou un contour visible) et son bord
//       gauche est celui du titre de l'écran (± 1 px) ;
//    N  aucun nombre d'une pilule de site n'est redit par un onglet (le même nombre jamais deux fois) ;
//    D  la ligne « Toutes » sous les onglets ne se lit pas comme un onglet de plus (« Toutes les ventes », jamais « Toutes · N ») ;
//    P  une rangée dont la vente a une photo montre un <img> chargé (naturalWidth > 0) ; une rangée sans photo montre la
//       silhouette (jamais un carré vide) ;
//    A  « Litiges et retours » et la carte de la liste ont le même bord gauche et la même largeur (± 1 px).
//  Puis (« augmenter la largeur des annonces pour mettre le prix », « change moi ces boutons de merde »), au téléphone, sous
//  Terminées ET sous En cours (À envoyer) :
//    R  chaque rangée fait au moins la largeur de l'écran moins 32 px (la liste « inset grouped », 16 px de chaque côté) ;
//    $  chaque rangée montre son prix (un montant, ou « — » s'il n'est pas su), aligné à droite (bords droits égaux, ± 1 px) ;
//    O  après 600 px de défilement, l'en-tête collé (barre du titre, rangée des sites, onglets) est entier, rien ne le traverse
//       (le point au centre de chaque pilule et de chaque onglet est bien elle) et aucune boîte n'en chevauche une autre ;
//    K  le premier onglet commence au bord du titre (± 1 px) ;
//    C  ni les onglets ni les pilules des sites n'ont de bordure, d'outline ou d'anneau (border-width 0, outline none, box-shadow
//       none, sur l'élément et ses ::before/::after), à aucun état ; la choisie se dit par son FOND (différent du repos).
//  SHOTS=<dossier> : les captures.  BANC_DIST=<dist d'avant> : doit être ROUGE.  DUMP=1 : ce que le banc a lu.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), zlib = require('zlib');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const VUES = (process.env.VUES || 'tel-sombre,ordi-sombre').split(',');
const CAS = (process.env.CAS || 'un,deux').split(',');
const ECRANS = (process.env.ECRANS || 'ventes,annonces,achats').split(',');

// Une vraie image PNG 8 × 8 (gris) : le CDN des photos, servi par le banc.
function png() {
  const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c >>> 0; };
  const bloc = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(8, 0); ihdr.writeUInt32BE(8, 4); ihdr[8] = 8; ihdr[9] = 2;
  const brut = Buffer.alloc(8 * (1 + 8 * 3), 0x88); for (let y = 0; y < 8; y++) brut[y * 25] = 0;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(brut)), bloc('IEND', Buffer.alloc(0))]);
}
const PNG = png();
// (17 déc., revue du coordinateur : « des illustrations de sneakers plausibles, pas des carrés gris ») Le CDN sert une basket
// DESSINÉE (SVG inventé, aucune photo réelle), sa couleur tirée de l'adresse : chaque vente a la sienne. width/height posés :
// naturalWidth > 0, comme une vraie photo.
const TEINTES = [['#E9E4DA', '#C8102E'], ['#1F2937', '#F3F4F6'], ['#F5F5F4', '#1D4ED8'], ['#D6CFC4', '#3F3F46'], ['#FAFAF9', '#15803D'], ['#27272A', '#E11D48']];
function basket(url) {
  let h = 0; for (const c of url) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [fond, coul] = TEINTES[h % TEINTES.length]; const clair = parseInt(fond.slice(1, 3), 16) > 128;
  const semelle = clair ? '#FFFFFF' : '#E7E5E4';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="200" height="200" fill="${clair ? '#ECEAE6' : '#3A3A40'}"/>`
    + `<path d="M22 128 C24 104 40 92 58 88 L84 70 C92 64 102 66 108 74 L120 92 C140 96 166 104 178 118 C182 124 180 134 172 136 L30 140 C24 140 21 135 22 128Z" fill="${fond}" stroke="#1C1917" stroke-width="2.5"/>`
    + `<path d="M64 108 C84 100 104 104 122 116 C134 110 148 108 160 114" fill="none" stroke="${coul}" stroke-width="9" stroke-linecap="round"/>`
    + `<path d="M86 78 L96 92 M94 72 L104 86 M102 70 L110 82" stroke="#1C1917" stroke-width="2.5" stroke-linecap="round"/>`
    + `<path d="M20 134 L180 128 C182 140 178 148 168 148 L34 150 C24 150 19 144 20 134Z" fill="${semelle}" stroke="#1C1917" stroke-width="2.5"/></svg>`;
}

function base(cas) {
  const b = B.fabriquer({ comptes: 1 });
  { const m = b.rows.find((r) => r.id === 'main'); if (m && m.data) m.data.vrm_je_vends = { choix: 'sneakers', at: new Date().toISOString() }; }
  const sold = b.rows.find((r) => /_orders_sold$/.test(r.id));
  // Deux ventes terminées SANS photo (la forme lue des ventes anciennes : pas de clé `photo`).
  const fin = sold.data.payload.my_orders.filter((o) => o.status === 'Commande finalisée');
  for (const o of fin.slice(1, 3)) delete o.photo;
  // Une vente terminée et une vente à envoyer dont le prix n'a pas été lu : la rangée dit « — », jamais rien (ni 0).
  delete fin[0].price;
  const env = sold.data.payload.my_orders.find((x) => x.status === 'Le paiement a été validé'); if (env) delete env.price;
  // Une vente dont la photo ne se charge pas (le CDN répond 404) : la vignette ne reste jamais un carré vide.
  fin[3].photo = { url: `https://images1.vinted.net/t/mort${fin[3].item_id}/f800/v.jpeg?s=abc` };
  if (cas === 'deux') {
    const iso = (j) => new Date(Date.now() - j * 864e5).toISOString();
    const ventes = {};
    for (let i = 0; i < 4; i++) ventes['LB' + i] = { txId: 'LB' + i, itemId: String(3300000000 + i), isSeller: true, account: 'lbcA', title: 'Basket banc Leboncoin ' + i, price: 4000 + i * 100, stepStatus: 'done', stepLabel: 'Vente finalisée', dateVente: iso(2 + i), at: iso(2 + i) };
    b.rows = b.rows.filter((r) => !/^lbc_(accounts|ventes)$/.test(r.id));
    b.rows.push({ id: 'lbc_accounts', data: { accounts: { lbcA: { id: 'lbcA', name: 'Moi', sessionAt: iso(0.05) } } } });
    b.rows.push({ id: 'lbc_ventes', data: { ventes } });
  }
  return b;
}

// Couleurs et contrastes, dans la page.
const OUTILS = () => {
  // rgb()/rgba(), et color(srgb …) que rend un color-mix() calculé.
  const parse = (c) => { const k = /color\(srgb\s+([^)]+)\)/.exec(c || ''); if (k) { const p = k[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0] * 255, g: p[1] * 255, b: p[2] * 255, a: p.length > 3 ? p[3] : 1 }; }
    const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = (c) => { const t = [c.r, c.g, c.b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2]; };
  const rapport = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const vis = (e) => !!e && e.getClientRects().length > 0 && !e.closest('[hidden],[inert]') && getComputedStyle(e).visibility !== 'hidden';
  // Le fond OPAQUE sous un élément (lui, ses parents, leurs ::before), à défaut celui de la page.
  const fondDe = (el) => { for (let x = el; x; x = x.parentElement) { for (const ps of [null, '::before']) { const s = getComputedStyle(x, ps); if (ps && (s.content === 'none' || s.content === 'normal')) continue; const c = parse(s.backgroundColor); if (c && c.a > 0.9) return c; } } return parse(getComputedStyle(document.body).backgroundColor) || { r: 0, g: 0, b: 0, a: 1 }; };
  // Le logo d'un site (la marque unique) : boîte peinte ? tracé à quelle couleur ? contraste avec le fond sous lui ?
  const logo = (l, fondEl) => {
    if (!l || !vis(l)) return null;
    const s = getComputedStyle(l); const bg = parse(s.backgroundColor);
    const p = l.querySelector('path'); const ps = p ? getComputedStyle(p) : null;
    const fill = ps ? (ps.fill && ps.fill !== 'none' ? parse(ps.fill) : parse(ps.stroke)) : null;
    const op = Number(s.opacity) * (ps ? Number(ps.opacity) : 1);
    // Un filtre `invert(1)` sur la marque ou un parent proche (l'ancien filtre des logos <img> noirs) inverse le tracé peint.
    let inv = false; { let x = l; for (let k = 0; x && k < 6; k++, x = x.parentElement) { if (/invert\((1|100%)\)/.test(getComputedStyle(x).filter || '')) inv = !inv; } }
    if (fill && inv) { fill.r = 255 - fill.r; fill.g = 255 - fill.g; fill.b = 255 - fill.b; }
    const fond = fondDe(fondEl || l);
    const mix = fill ? { r: fill.r * op + fond.r * (1 - op), g: fill.g * op + fond.g * (1 - op), b: fill.b * op + fond.b * (1 - op) } : null;
    return { inverse: inv, blocPeint: !!(bg && bg.a > 0.05) || (s.backgroundImage && s.backgroundImage !== 'none') || (!!s.webkitMaskImage && s.webkitMaskImage !== 'none'), fill, fond, contraste: mix ? Math.round(rapport(mix, fond) * 10) / 10 : 0 };
  };
  window.__ve = { parse, rapport, vis, fondDe, logo };
};

// Ce que le banc lit de l'en-tête : la rangée des sites, les onglets, la ligne « Toutes », le titre.
const LIRE = () => {
  const { parse, vis, logo } = window.__ve;
  // La FORME dessinée d'une pilule : l'élément (elle, sa pilule intérieure, ou leur ::before) qui peint un fond ou un contour.
  const forme = (el) => {
    const cands = [el, el.querySelector('.n-ad-puce-pilule')].filter(Boolean);
    for (const c of cands) for (const ps of [null, '::before']) {
      const s = getComputedStyle(c, ps); if (ps && (s.content === 'none' || s.content === 'normal')) continue;
      const bg = parse(s.backgroundColor); const bw = parseFloat(s.borderTopWidth) || 0; const bc = parse(s.borderTopColor);
      const sh = s.boxShadow && s.boxShadow !== 'none' && !/^(rgba\([^)]*,\s*0\)\s*)/.test(s.boxShadow);
      if ((bg && bg.a > 0.05) || (bw > 0 && bc && bc.a > 0.05) || sh) {
        const r = c.getBoundingClientRect();
        let L = r.left, H = r.height;
        if (ps) { const l = parseFloat(s.left); const h = parseFloat(s.height); if (Number.isFinite(l)) L = r.left + l; if (Number.isFinite(h) && h > 0) H = h; }
        return { left: Math.round(L * 10) / 10, h: Math.round(H) };
      }
    }
    return null;
  };
  const racine = [...document.querySelectorAll('[data-fsc]')].find(vis) || null;
  const titre = [...document.querySelectorAll('h1')].find(vis) || null;
  const rt = titre ? (() => { const g = document.createRange(); g.selectNodeContents(titre); const rr = [...g.getClientRects()].filter((x) => x.width > 0); return rr.length ? rr[0].left : titre.getBoundingClientRect().left; })() : null;
  const num = (t) => (String(t || '').match(/\d[\d\s\u202f\u00a0]*/g) || []).map((x) => x.replace(/[\s\u202f\u00a0]/g, '')).filter(Boolean);
  const pilules = racine ? [...racine.querySelectorAll('[data-fsc-site], [data-fsc-choix="toutes"]')].filter(vis).map((p) => ({
    site: p.getAttribute('data-fsc-site') || 'toutes', presse: p.getAttribute('aria-pressed') === 'true', bouton: p.tagName === 'BUTTON',
    n: [...p.querySelectorAll('.n-ad-puce-n')].filter(vis).flatMap((x) => num(x.textContent)),
    logo: logo(p.querySelector('.vrm-marque-site'), p.querySelector('.n-ad-puce-pilule') || p), forme: forme(p) })) : [];
  const onglets = [...document.querySelectorAll('[data-vq-case], [data-vq-sous], .n-segmente [role="radio"], .n-segmente button, [role="tablist"] [role="tab"]')].filter(vis)
    .filter((x) => !x.closest('[data-fsc], .n-onglets')).map((x) => ({ c: x.getAttribute('data-vq-case') || x.getAttribute('data-vq-sous') || x.textContent.trim().slice(0, 24), n: num(x.textContent) }));
  const toutes = [...document.querySelectorAll('.vq-toutes-ligne .vq-toutes')].filter(vis).map((x) => x.textContent.replace(/\s+/g, ' ').trim());
  return { racine: !!racine, choix: racine && racine.getAttribute('data-fp-choix'), titreG: rt != null ? Math.round(rt * 10) / 10 : null, pilules, onglets, toutes };
};

// La barre d'onglets du bas : chaque onglet qui porte la marque d'un site.
const BARRE = () => {
  const { vis, logo } = window.__ve;
  const barre = [...document.querySelectorAll('.n-onglets')].find(vis);
  if (!barre) return null;
  return [...barre.querySelectorAll('.n-onglet')].filter(vis).map((o) => { const m = o.querySelector('.vrm-marque-site'); return m ? { site: m.getAttribute('data-marque-site'), actif: o.getAttribute('aria-current') === 'page', cle: o.getAttribute('data-nav-entree') || '', logo: logo(m, barre) } : null; }).filter(Boolean);
};

const LISTE = () => {
  const { vis } = window.__ve;
  const rangs = [...document.querySelectorAll('[data-vt-rang]')].filter(vis).slice(0, 40).map((r) => {
    const img = r.querySelector('img'); const sil = r.querySelector('.n-v4-silhouette');
    return { id: r.getAttribute('data-toutes-id') || r.getAttribute('data-vt-rang'), img: img ? { src: (img.currentSrc || img.src || '').slice(0, 70), w: img.naturalWidth } : null,
      silhouette: !!(sil && vis(sil) && sil.getBoundingClientRect().width >= 10) };
  });
  const boite = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { left: Math.round(r.left * 10) / 10, w: Math.round(r.width) }; };
  // Les cartes : « Litiges et retours » (l'accès sous les cases) et la carte de la liste (son groupe).
  const litiges = [...document.querySelectorAll('button, a, [role="button"]')].filter(vis).find((x) => /^Litiges et retours/i.test((x.textContent || '').trim()) && x.getBoundingClientRect().height < 120);
  const premier = [...document.querySelectorAll('[data-vt-rang]')].find(vis);
  // Au téléphone la carte de la liste ; à l'ordinateur, le tableau de Terminées.
  const tableau = [...document.querySelectorAll('.n-tt')].find(vis);
  const carteListe = premier && premier.closest('.n-v3-liste') ? premier.closest('.n-v3-liste') : tableau || (premier ? premier.parentElement : null);
  return { rangs, litiges: boite(litiges), liste: boite(carteListe) };
};

// R, $ : les rangées de la liste visible (Terminées : [data-vt-rang] ; À envoyer : [data-vn-rang]).
const RANGEES = () => {
  const { vis } = window.__ve;
  const rs = [...document.querySelectorAll('.n-vt-rang')].filter((r) => vis(r) && !r.closest('.n-feuille, [role="dialog"]')).slice(0, 12);
  return { vw: document.documentElement.clientWidth, rangs: rs.map((r) => {
    const b = r.getBoundingClientRect(); const cs = getComputedStyle(r);
    const v = r.querySelector('.n-v3-ligne-valeur'); const vb = v && vis(v) ? v.getBoundingClientRect() : null;
    const t = v ? (v.textContent || '').replace(/[\s\u00a0\u202f]+/g, ' ').trim() : '';
    return { id: r.getAttribute('data-vt-rang') || r.getAttribute('data-vn-rang') || r.getAttribute('data-vn-route'), w: Math.round(b.width), prix: t,
      prixOk: !!vb && vb.width > 4 && (/\d,\d{2}\s*€/.test(t) || t === '—'), droite: vb ? Math.round(vb.right) : null, contenuDroite: Math.round(b.right - (parseFloat(cs.paddingRight) || 0)),
      ...(() => { // la ligne sous le titre : jamais coupée (date entière) ; le mot d'état VU ou pas
        const st = r.querySelector('.n-v3-sous-texte'); if (!st || !vis(st)) return { sous: null };
        const sb = st.getBoundingClientRect(); const j = st.querySelector('[data-vt-jour]'); const jb = j ? j.getBoundingClientRect() : null;
        const mot = [...st.querySelectorAll('.n-vr-mot')].find((m) => { const q = m.getBoundingClientRect(); return vis(m) && q.width > 2 && q.height > 2; });
        return { sous: (st.textContent || '').trim(), coupe: st.scrollWidth > st.clientWidth + 1 || (!!jb && jb.right > sb.right + 1), motVu: mot ? mot.textContent.trim() : '' };
      })() };
  }) };
};
// O : l'en-tête collé après défilement.
const ENTETE = () => {
  const { vis } = window.__ve;
  // La boîte PEINTE (sans les bordures transparentes de la zone du doigt des pilules v3).
  const boite = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); const bt = parseFloat(cs.borderTopWidth) || 0, bb2 = parseFloat(cs.borderBottomWidth) || 0;
    const t = r.top + bt, b = r.bottom - bb2; return { l: r.left, t, r: r.right, b, w: r.width, h: b - t }; };
  const vw = document.documentElement.clientWidth;
  const barre = [...document.querySelectorAll('header.n-barre-titre')].find(vis);
  const bb = barre ? boite(barre) : null;
  const dedans = (x) => x.w > 4 && x.h > 4 && x.l >= 0 && x.r <= vw;
  const pilules = [...document.querySelectorAll('[data-fsc] [data-fsc-site], [data-fsc] [data-fsc-choix="toutes"]')].filter(vis).map((e) => ({ e, k: 'pilule:' + (e.getAttribute('data-fsc-site') || 'toutes'), x: boite(e) }));
  const onglets = [...document.querySelectorAll('[data-vq-case], [data-vq-toutes]')].filter(vis).map((e) => ({ e, k: 'onglet:' + (e.getAttribute('data-vq-case') || 'toutes'), x: boite(e) }));
  const items = [...pilules, ...onglets];
  const sousBarre = items.filter((i) => dedans(i.x)).map((i) => ({ k: i.k, haut: Math.round(i.x.t), ok: !bb || i.x.t >= bb.b - 1 }));
  const traverse = items.filter((i) => dedans(i.x) && i.x.t >= 0).map((i) => { const cx = i.x.l + i.x.w / 2, cy = i.x.t + i.x.h / 2; const el = document.elementFromPoint(cx, cy); return { k: i.k, ok: !!el && (i.e === el || i.e.contains(el)), dessus: el ? (el.className && String(el.className).slice(0, 40)) || el.tagName : null }; });
  // Le fond de l'en-tête au bord gauche (x = 4), à la hauteur de chaque onglet : jamais une rangée de la liste.
  const fond = onglets.filter((i) => i.x.t >= 0).map((i) => { const el = document.elementFromPoint(4, i.x.t + i.x.h / 2); return { k: i.k, ok: !!el && !el.closest('.n-vt-rang, .n-v3-liste'), sous: el ? String(el.className || el.tagName).slice(0, 40) : null }; });
  const chev = [];
  for (let a = 0; a < items.length; a++) for (let b2 = a + 1; b2 < items.length; b2++) {
    const p = items[a].x, q = items[b2].x;
    const ix = Math.min(p.r, q.r) - Math.max(p.l, q.l), iy = Math.min(p.b, q.b) - Math.max(p.t, q.t);
    if (ix > 1 && iy > 1 && !items[a].e.contains(items[b2].e) && !items[b2].e.contains(items[a].e)) chev.push(items[a].k + '×' + items[b2].k);
  }
  return { n: { pilules: pilules.length, onglets: onglets.length }, barre: bb && Math.round(bb.b), sousBarre, traverse, fond, chev };
};
// C : les bordures des onglets et des pilules, à leur état du moment.
const BORDS = () => {
  const { vis, parse } = window.__ve;
  const trait = (e, ps) => { const s = getComputedStyle(e, ps); if (ps && (s.content === 'none' || s.content === 'normal')) return null;
    // Une bordure DESSINÉE : largeur > 0, style tracé, couleur visible. (La pilule v3 garde 5 px TRANSPARENTS dessus et dessous :
    // la zone du doigt autour des 34 px peints, `background-clip: padding-box` — rien n'y est tracé.)
    const bw = ['Top', 'Right', 'Bottom', 'Left'].map((k) => { const w = parseFloat(s['border' + k + 'Width']) || 0; const st = s['border' + k + 'Style']; const c = parse(s['border' + k + 'Color']); return w > 0 && st !== 'none' && st !== 'hidden' && c && c.a > 0.05 ? w : 0; });
    const oc = parse(s.outlineColor); const ow = s.outlineStyle !== 'none' && oc && oc.a > 0.05 ? (parseFloat(s.outlineWidth) || 0) : 0;
    return { bord: Math.max(...bw), outline: ow, ombre: s.boxShadow && s.boxShadow !== 'none' ? s.boxShadow.slice(0, 50) : '', fond: s.backgroundColor }; };
  const lire = (e, k) => { const t = [trait(e, null), trait(e, '::before'), trait(e, '::after')].filter(Boolean);
    const fondVu = [trait(e, '::before'), trait(e, null)].filter(Boolean).map((x) => x.fond).find((f) => { const c = parse(f); return c && c.a > 0.05; }) || '';
    return { k, presse: e.getAttribute('aria-pressed') === 'true', propre: t.every((x) => x.bord === 0 && x.outline === 0 && !x.ombre), traits: t.filter((x) => x.bord || x.outline || x.ombre), fond: fondVu }; };
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  const onglets = [...document.querySelectorAll('[data-vq-case], [data-vq-toutes]')].filter(vis).map((e) => lire(e, 'onglet:' + (e.getAttribute('data-vq-case') || 'toutes')));
  const pilules = [...document.querySelectorAll('[data-fsc] button[data-fsc-site], [data-fsc] [data-fsc-choix="toutes"]')].filter(vis).map((e) => lire(e, 'pilule:' + (e.getAttribute('data-fsc-site') || 'toutes')));
  return { onglets, pilules };
};

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('ventes-entete');
  for (const vue of VUES) for (const cas of CAS) {
    const bb = base(cas); const tel = /tel/.test(vue);
    for (const ecran of ECRANS) {
      const nom = `${vue} ${cas} ${ecran}`;
      const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, bb);
      try {
        // Le CDN des photos : une vraie image (route posée APRÈS les routes communes : elle passe en premier, §6.6).
        await pg.route(/images\d*\.vinted\.net/, (r) => /\/mort/.test(r.request().url()) ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin' }, body: basket(r.request().url()) }));
        await pg.addInitScript(OUTILS);
        // (17 déc.) La barre du bas de Julien : Aujourd'hui · Annonces · Ventes · Vinted · Plus (`vrm_onglets_barre`, src/ongletsChoix.js).
        await pg.addInitScript(() => { try { localStorage.setItem('vrm_banc_vends', '1'); localStorage.setItem('vrm_je_vends', JSON.stringify({ choix: 'sneakers', at: new Date().toISOString() })); } catch (_) {} });
        if (tel) await pg.addInitScript(() => { try { localStorage.setItem('vrm_onglets_barre', JSON.stringify({ v: 1, barre: ['journee', 'paires', 'ventes', 'vinted'], rev: 1, at: new Date().toISOString() })); } catch (_) {} });
        await B.demarrer(pg, ICI, ecran);
        await pg.waitForTimeout(3000);
        if (ecran === 'ventes') {
          const c = pg.locator('[data-vq-case="terminees"]').filter({ visible: true }).first();
          if (await c.count()) { await (tel ? c.tap() : c.click()).catch(() => {}); await pg.waitForTimeout(3500); }
        }
        // Plusieurs sites LUS sur CET écran : Ventes du cas `deux` (Leboncoin n'a ni annonce ni achat dans la base inventée :
        // Annonces et Achats y restent à UN site, la règle U).
        const plusieurs = cas === 'deux' && ecran === 'ventes';
        const vinted = pg.locator('[data-fsc] button[data-fsc-site="vinted"]').filter({ visible: true }).first();
        const tout = pg.locator('[data-fsc] [data-fsc-choix="toutes"]').filter({ visible: true }).first();
        if (plusieurs && await tout.count() && (await tout.getAttribute('aria-pressed')) !== 'true') { await tout.click().catch(() => {}); await pg.waitForTimeout(800); }
        const h0 = await pg.evaluate(LIRE);
        if (plusieurs) {
          const noms = await pg.evaluate(() => { const { vis } = window.__ve; return [...document.querySelectorAll('[data-fsc] button[data-fsc-site]')].filter(vis).map((b) => { const n = b.querySelector('.n-fsc-nom'); const q = n && vis(n) ? n.getBoundingClientRect() : null; return { s: b.getAttribute('data-fsc-site'), nom: q && q.width > 4 ? n.textContent.trim() : '' }; }); });
          J.dit(nom, 'M chaque pilule de site dit son logo ET son nom (eBay : son logo est le mot)', noms.length >= 2 && noms.every((x) => x.s === 'ebay' || x.nom.length > 2), JSON.stringify(noms));
        }
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-${cas}-${ecran}-tous.png`) });
        // Plusieurs sites : on choisit Vinted (la capture de Julien), puis on relit.
        if (plusieurs && await vinted.count()) { await (tel ? vinted.tap() : vinted.click()).catch(() => {}); await pg.waitForTimeout(1500); }
        const h = await pg.evaluate(LIRE);
        if (process.env.DUMP) console.log(JSON.stringify({ nom, h0, h }, null, 1));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-${cas}-${ecran}.png`) });
        const sites = (x) => x.pilules.filter((p) => p.site !== 'toutes' && p.bouton);
        const tous = (x) => x.pilules.find((p) => p.site === 'toutes');
        // L — le logo d'une pilule choisie
        const choisies = [...h0.pilules, ...h.pilules].filter((p) => p.presse && p.logo);
        if (plusieurs) J.dit(nom, 'L le logo d’une pilule choisie : un glyphe à l’encre de la pilule, jamais un bloc peint', choisies.length > 0 && choisies.every((p) => !p.logo.blocPeint && p.logo.contraste >= 3), JSON.stringify(choisies.map((p) => ({ s: p.site, ...p.logo }))));
        // S — la sélection
        for (const [quand, x] of [['tous', h0], ['vinted', h]]) {
          const T = tous(x); const allumes = sites(x).filter((p) => p.presse).length;
          if (T) J.dit(nom, `S (${quand}) « Tous » allumé ⇔ aucun site allumé`, T.presse === (allumes === 0), JSON.stringify(x.pilules.map((p) => p.site + ':' + p.presse)));
        }
        if (!plusieurs) {
          J.dit(nom, 'U un seul site : ni « Tous » ni pilule de site', !h.pilules.some((p) => p.bouton), JSON.stringify(h.pilules.map((p) => p.site)));
        } else {
          const T = tous(h0); const autres = sites(h0);
          J.dit(nom, 'T deux sites : « Tous » et deux pilules de site', !!T && autres.length >= 2, JSON.stringify(h0.pilules.map((p) => p.site)));
          J.dit(nom, 'T « Tous » a une forme dessinée, à la hauteur des autres pilules', !!T && !!T.forme && autres.length >= 2 && autres.every((p) => p.forme && Math.abs(p.forme.h - T.forme.h) <= 1), JSON.stringify(h0.pilules.map((p) => ({ s: p.site, f: p.forme }))));
          J.dit(nom, 'T le bord gauche de « Tous » est celui du titre (± 1 px)', !!T && !!T.forme && h0.titreG != null && Math.abs(T.forme.left - h0.titreG) <= 1, JSON.stringify({ tous: T && T.forme, titre: h0.titreG }));
        }
        // N — aucun nombre redit
        const nOnglets = new Set(h.onglets.flatMap((o) => o.n));
        const redits = h.pilules.flatMap((p) => p.n).filter((n) => nOnglets.has(n));
        J.dit(nom, 'N aucun nombre d’une pilule n’est redit par un onglet', redits.length === 0, JSON.stringify({ redits, pil: h.pilules.map((p) => p.site + ':' + p.n.join()), ong: h.onglets.slice(0, 8) }));
        if (ecran === 'ventes') {
          J.dit(nom, 'D la ligne sous les onglets ne dit jamais « Toutes · N » à côté d’un onglet', h.toutes.every((t) => !/^Toutes\s*·/.test(t)), JSON.stringify(h.toutes));
          await pg.evaluate(() => window.scrollTo(0, 0));
          await pg.waitForTimeout(1500);
          const L = await pg.evaluate(LISTE);
          if (process.env.DUMP) console.log(JSON.stringify(L, null, 1));
          if (!tel) J.dit(nom, 'A « Litiges et retours » et le tableau : même bord gauche, même largeur (± 1 px)', !!L.litiges && !!L.liste && Math.abs(L.litiges.left - L.liste.left) <= 1 && Math.abs(L.litiges.w - L.liste.w) <= 1, JSON.stringify({ litiges: L.litiges, liste: L.liste }));
          if (tel) {
            const avec = L.rangs.filter((r) => r.img); const sans = L.rangs.filter((r) => !r.img || !r.img.w);
            J.dit(nom, 'P les rangées avec photo montrent une image chargée (naturalWidth > 0)', avec.length > 0 && avec.filter((r) => r.img.w > 0).length >= Math.min(3, L.rangs.length - 2), JSON.stringify(L.rangs.slice(0, 6)));
            J.dit(nom, 'P une rangée sans image chargée montre la silhouette, jamais un carré vide', L.rangs.length > 0 && sans.every((r) => r.silhouette), JSON.stringify(sans.slice(0, 4)));
            J.dit(nom, 'A « Litiges et retours » et la liste : même bord gauche, même largeur (± 1 px)', !!L.litiges && !!L.liste && Math.abs(L.litiges.left - L.liste.left) <= 1 && Math.abs(L.litiges.w - L.liste.w) <= 1, JSON.stringify({ litiges: L.litiges, liste: L.liste }));
            // R, $, O, C : sous Terminées (ici), puis sous À envoyer.
            for (const ong of ['terminees', 'cours']) {
              const sous = `${nom} [${ong}]`;
              if (ong !== 'terminees') { const c = pg.locator(`[data-vq-case="${ong}"]`).filter({ visible: true }).first(); if (await c.count()) { await c.tap().catch(() => {}); await pg.waitForTimeout(3500); } }
              await pg.evaluate(() => { const m = document.querySelector('#vrm-contenu'); if (m) m.scrollTop = 0; window.scrollTo(0, 0); });
              await pg.waitForTimeout(800);
              const C = await pg.evaluate(BORDS);
              const tous = [...C.onglets, ...C.pilules];
              J.dit(sous, 'C aucun onglet ni pilule n’a de bordure, d’outline ou d’anneau (choisi ou non)', C.onglets.length >= 4 && tous.every((x) => x.propre), JSON.stringify(tous.filter((x) => !x.propre).slice(0, 4)));
              const ch = C.onglets.find((x) => x.presse); const re = C.onglets.find((x) => !x.presse);
              J.dit(sous, 'C l’onglet choisi se dit par son fond (différent du repos)', !!ch && !!re && !!ch.fond && ch.fond !== re.fond, JSON.stringify({ choisi: ch && ch.fond, repos: re && re.fond }));
              const K = await pg.evaluate(() => { const { vis } = window.__ve; const t = [...document.querySelectorAll('h1')].find(vis); const g = document.createRange(); if (t) g.selectNodeContents(t);
                const rt = t ? ([...g.getClientRects()].find((x) => x.width > 0) || t.getBoundingClientRect()).left : null;
                const c = [...document.querySelectorAll('[data-vq-case]')].find(vis); if (c && c.parentElement) c.parentElement.scrollLeft = 0;
                return { titre: rt != null ? Math.round(rt) : null, onglet: c ? Math.round(c.getBoundingClientRect().left) : null }; });
              J.dit(sous, 'K le premier onglet commence au bord du titre (± 1 px)', K.titre != null && K.onglet != null && Math.abs(K.titre - K.onglet) <= 1, JSON.stringify(K));
              const Rg = await pg.evaluate(RANGEES);
              if (process.env.DUMP) console.log(JSON.stringify({ sous, C, Rg }, null, 1));
              if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-${cas}-ventes-${ong}-haut.png`) });
              const avecSous = Rg.rangs.filter((r) => r.sous);
              J.dit(sous, 'J la ligne sous le titre n’est jamais coupée (la date se lit en entier)', avecSous.length > 0 && avecSous.every((r) => !r.coupe), JSON.stringify(avecSous.filter((r) => r.coupe).slice(0, 4).map((r) => r.sous)));
              if (ong === 'terminees') J.dit(sous, 'J sous Terminées, aucune rangée ne redit « Vendue » (l’onglet le dit)', Rg.rangs.length > 0 && Rg.rangs.every((r) => !/^vendu/i.test(r.motVu || '')), JSON.stringify(Rg.rangs.map((r) => r.motVu).slice(0, 6)));
              J.dit(sous, 'R chaque rangée fait au moins la largeur de l’écran − 32 px', Rg.rangs.length > 0 && Rg.rangs.every((r) => r.w >= Rg.vw - 32 - 1), JSON.stringify({ vw: Rg.vw, w: Rg.rangs.map((r) => r.w).slice(0, 6) }));
              const dr = Rg.rangs.map((r) => r.droite).filter((x) => x != null);
              J.dit(sous, '$ chaque rangée montre son prix (montant ou « — »), aligné à droite', Rg.rangs.length > 0 && Rg.rangs.every((r) => r.prixOk) && dr.length === Rg.rangs.length && Math.max(...dr) - Math.min(...dr) <= 1 && Rg.rangs.every((r) => Math.abs(r.droite - r.contenuDroite) <= 2),
                JSON.stringify(Rg.rangs.slice(0, 8).map((r) => ({ p: r.prix, d: r.droite, c: r.contenuDroite }))));
              await pg.evaluate(() => { const m = document.querySelector('#vrm-contenu'); if (m && m.scrollHeight > m.clientHeight + 10) m.scrollTop = 600; else window.scrollTo(0, 600); });
              await pg.waitForTimeout(1200);
              const O = await pg.evaluate(ENTETE);
              if (process.env.DUMP) console.log(JSON.stringify({ sous, O }, null, 1));
              if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-${cas}-ventes-${ong}-defile.png`) });
              J.dit(sous, 'O après 600 px : les onglets restent sous la barre du titre, entiers', O.n.onglets >= 4 && O.sousBarre.filter((x) => /^onglet/.test(x.k)).length >= 2 && O.sousBarre.every((x) => x.ok), JSON.stringify({ barre: O.barre, n: O.n, s: O.sousBarre.slice(0, 8) }));
              J.dit(sous, 'O rien ne traverse l’en-tête (le centre de chaque pilule/onglet est bien lui ; le fond n’est jamais la liste)', O.traverse.length >= 2 && O.traverse.every((x) => x.ok) && O.fond.every((x) => x.ok), JSON.stringify({ t: O.traverse.filter((x) => !x.ok).slice(0, 4), f: O.fond.filter((x) => !x.ok).slice(0, 3) }));
              J.dit(sous, 'O aucune boîte de l’en-tête n’en chevauche une autre', O.chev.length === 0, JSON.stringify(O.chev.slice(0, 6)));
            }
          }
        }
        J.dit(nom, 'aucune erreur de page', !Jp.erreurs.filter((e) => /pageerror/.test(e)).length, Jp.erreurs.slice(0, 2).join(' | '));
      } catch (e) { J.dit(nom, 'le banc a levé', false, String(e && e.message || e)); }
      await ctx.close().catch(() => {});
    }
  }
  // B — la barre d'onglets du bas (téléphone), avec les onglets des quatre sites (son choix, `vrm_onglets_barre`) : chacun ALLUMÉ
  // tour à tour, puis éteint, son logo se voit.
  // La barre a 5 places (4 + « Plus ») : deux choix posés couvrent les quatre sites (Vinted · Leboncoin · eBay, puis Vestiaire).
  const BARRES = [['journee', 'vinted', 'leboncoin', 'ebay'], ['journee', 'vestiaire', 'ventes', 'achats']];
  for (const vue of VUES.filter((v) => /tel/.test(v))) {
    const nom = `${vue} barre`;
    const vus = [], allumes = [], eteints = [];
    for (const barre of BARRES) {
      const { pg, ctx } = await B.ouvrir(nav, vue, base('deux'));
      try {
        await pg.addInitScript((l) => { try { localStorage.setItem('vrm_onglets_barre', JSON.stringify({ v: 1, barre: l, rev: 1, at: new Date().toISOString() })); } catch (_) {} }, barre);
        await pg.addInitScript(OUTILS);
        await B.demarrer(pg, ICI, 'journee');
        const avant = (await pg.evaluate(BARRE)) || [];
        vus.push(...avant.map((o) => o.site)); eteints.push(...avant.filter((o) => !o.actif));
        for (const o of avant) {
          await pg.locator(`.n-onglets .n-onglet:has(.vrm-marque-site[data-marque-site="${o.site}"])`).first().tap().catch(() => {});
          await pg.waitForTimeout(2500);
          const x = ((await pg.evaluate(BARRE)) || []).find((y) => y.site === o.site);
          if (x) allumes.push(x);
          if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-barre-${o.site}-allume.png`) });
        }
      } catch (e) { J.dit(nom, 'le banc a levé', false, String(e && e.message || e)); }
      await ctx.close().catch(() => {});
    }
    const quatre = ['vinted', 'leboncoin', 'ebay', 'vestiaire'];
    J.dit(nom, 'B la barre du bas porte les onglets des quatre sites', quatre.every((x) => vus.includes(x)), JSON.stringify(vus));
    J.dit(nom, 'B l’onglet d’un site ALLUMÉ : son logo se voit (≥ 3:1 sur la barre, jamais un bloc)', quatre.every((x) => allumes.some((o) => o.site === x)) && allumes.every((o) => o.actif && o.logo && !o.logo.blocPeint && o.logo.contraste >= 3), JSON.stringify(allumes.map((o) => ({ s: o.site, a: o.actif, c: o.logo && o.logo.contraste, f: o.logo && o.logo.fill, inv: o.logo && o.logo.inverse, bloc: o.logo && o.logo.blocPeint }))));
    J.dit(nom, 'B l’onglet d’un site éteint : son logo se voit (≥ 3:1)', eteints.length >= 4 && eteints.every((o) => o.logo && !o.logo.blocPeint && o.logo.contraste >= 3), JSON.stringify(eteints.map((o) => ({ s: o.site, c: o.logo && o.logo.contraste, inv: o.logo && o.logo.inverse }))));
  }
  await nav.close(); srv.close();
  const ko = J.fin(); process.exit(ko ? 1 : 0);
})();
