// ═════════════════════════════════════════════════════════════════════════════
//  BANC « L'EN-TÊTE DE VENTES » (17 déc. 2026). Capture iPhone de Julien (Ventes, sombre, 390 px), le haut entouré :
//  « Tous » gris, puis une pilule blanche où le « V » de Vinted était un RECTANGLE NOIR, son « 2 172 » redit par l'onglet
//  « Terminées 2 172 », « Toutes · 2 501 » dessous, des carrés vides à la place des photos, la carte de la liste plus étroite
//  que « Litiges et retours ». Puis : « En haut le Tous est moche, je sais pas ce qu'il vient faire ici », et : dans la barre
//  du bas, l'onglet « Vinted » ALLUMÉ perd son V (noir sur noir).
//  Puis (17 déc., coordinateur : « les boutons de merde en haut de Ventes ET Annonces ») : l'en-tête des deux écrans est refait.
//  Vendeur INVENTÉ (_base-volume.cjs, aucune donnée réelle) : `un` = Vinted seul (1 compte) ; `deux` = Vinted + Leboncoin.
//  Le CDN des photos sert des baskets DESSINÉES (SVG inventés). Barre du bas de Julien (`vrm_onglets_barre` : Aujourd'hui ·
//  Annonces · Ventes · Vinted · Plus). Vues : 390 tactile sombre, 1512 sombre (`VUES`). Écrans : Ventes (Terminées), Annonces.
//    H  sous le titre, au plus UNE rangée de contrôles (rien filtré, puis Vinted filtré : la puce posée ne compte pas) ;
//    Z  aucun contrôle de l'en-tête ne dit « 0 » (ni « Brouillons 0 », ni un site à 0) ;
//    M  le même composant sur les deux écrans : les statuts en segmenté `n-seg-statut`, le rond « Filtrer » dans la barre du titre ;
//    K  le rail des statuts commence au bord du titre (± 1 px) ;
//    C  aucun contrôle de l'en-tête (statuts, puces, rond) n'a de bordure, d'outline ou d'anneau ; le choisi se dit par son fond ;
//    F  (deux sites) le rond ouvre la feuille : chaque site par son logo ET son nom, aucun site à 0 ; Vinted choisi ⇒ UNE puce
//       « Vinted × » au logo lisible (jamais un bloc) ; la toucher retire le filtre ;
//    P  photo chargée ou silhouette, jamais un carré vide ;  A  « Litiges et retours » au bord de la liste ;
//    J  la date se lit en entier, « Vendue » n'est pas redit sous Terminées ;  R  rangées larges ;  $  prix à droite ;
//    L  (revue du soir) le titre d'une rangée tient sur UNE ligne, la taille entière ; jamais « Transporteur inconnu », ligne du transport entière ;
//    O  après 600 px, les statuts restent entiers sous la barre du titre, rien ne les traverse ;
//    B  la barre du bas : l'onglet d'un site, allumé ou éteint, montre son logo (≥ 3:1, jamais un bloc) ;
//    B2 la barre de côté (ordinateur), Vinted ouvert : son logo se voit (≥ 3:1).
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
const ECRANS = (process.env.ECRANS || 'ventes,annonces').split(',');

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
      ...(() => { // L : le titre sur UNE ligne, la taille entière à sa fin ; jamais « Transporteur inconnu » sur la rangée
        const ti = r.querySelector('.n-v3-ligne-titre'); if (!ti || !vis(ti)) return { titre: null };
        const lh = parseFloat(getComputedStyle(ti).lineHeight) || 20; const tb = ti.getBoundingClientRect();
        const ta = ti.querySelector('.n-titre-1l-t'); const tab = ta ? ta.getBoundingClientRect() : null;
        const tr3 = r.querySelector('.n-v4-transport'); const t3b = tr3 && vis(tr3) ? tr3 : null;
        return { titre: (ti.textContent || '').trim(), titreLignes: Math.round(tb.height / lh * 10) / 10, taille: ta ? (ta.textContent || '').trim() : '',
          tailleEntiere: !ta || (tab.width > 4 && tab.right <= tb.right + 1), inconnu: /Transporteur inconnu/i.test(r.innerText || '') || !!r.querySelector('.n-v4-transport-inconnu'),
          transportCoupe: !!t3b && [...t3b.querySelectorAll('.n-v4-choix-mot, .n-v4-transport-nom')].some((x) => x.scrollWidth > x.clientWidth + 1) };
      })(),
      ...(() => { // la ligne sous le titre : jamais coupée (date entière) ; le mot d'état VU ou pas
        const st = r.querySelector('.n-v3-sous-texte'); if (!st || !vis(st)) return { sous: null };
        const sb = st.getBoundingClientRect(); const j = st.querySelector('[data-vt-jour]'); const jb = j ? j.getBoundingClientRect() : null;
        // VU : ni lui ni un parent dans la ligne n'est réduit à 1 px ou découpé (le texte réservé au lecteur d'écran ne compte pas).
        const cache = (m) => { for (let x = m; x && x !== st; x = x.parentElement) { const c = getComputedStyle(x); const q = x.getBoundingClientRect(); if (q.width <= 2 || q.height <= 2 || /inset\(50%\)/.test(c.clipPath || '') || (c.clip && c.clip !== 'auto')) return true; } return false; };
        const mot = [...st.querySelectorAll('.n-vr-mot')].find((m) => vis(m) && !cache(m));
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
  const pilules = [...document.querySelectorAll('[data-fsc] [data-fsc-site], [data-fsc] [data-fsc-choix="toutes"], .n-fsc-puce')].filter((e) => vis(e) && !e.closest('.n-feuille, [role="dialog"]')).map((e) => ({ e, k: 'pilule:' + (e.getAttribute('data-fsc-site') || e.getAttribute('data-fsc-puce') || 'toutes'), x: boite(e) }));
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
    return { k, presse: e.getAttribute('aria-pressed') === 'true' || e.getAttribute('aria-checked') === 'true', propre: t.every((x) => x.bord === 0 && x.outline === 0 && !x.ombre), traits: t.filter((x) => x.bord || x.outline || x.ombre), fond: fondVu }; };
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  const onglets = [...document.querySelectorAll('[data-vq-case], [data-vq-toutes], [data-eg-segment]')].filter((e) => vis(e) && !e.closest('.n-feuille, [role="dialog"], [data-fsc-feuille]')).map((e) => lire(e, 'onglet:' + (e.getAttribute('data-vq-case') || e.getAttribute('data-eg-segment') || 'toutes')));
  const pilules = [...document.querySelectorAll('[data-fsc] button[data-fsc-site], [data-fsc] [data-fsc-choix="toutes"], .n-fsc-puce, [data-fsc-rond]')].filter((e) => vis(e) && !e.closest('.n-feuille, [role="dialog"]')).map((e) => lire(e, 'pilule:' + (e.getAttribute('data-fsc-site') || e.getAttribute('data-fsc-puce') || (e.hasAttribute('data-fsc-rond') ? 'rond' : 'toutes'))));
  return { onglets, pilules };
};

// H : sous le titre de l'écran, les RANGÉES de contrôles (boutons, choix, champs), jusqu'au contenu (la première carte, liste,
// tableau, état vide). Deux contrôles à ±12 px de hauteur sont la même rangée. Les puces des filtres posés ne comptent pas
// (elles n'existent que si on a filtré). Z : aucun nombre « 0 » sur un contrôle de l'en-tête. M : le composant des statuts et
// le rond « Filtrer » (même classe sur les deux écrans).
const TETE = () => {
  const { vis } = window.__ve;
  const h1 = [...document.querySelectorAll('h1')].find((h) => vis(h) && !h.closest('.n-feuille, [role="dialog"]'));
  const hb = h1 ? h1.getBoundingClientRect() : null;
  const g = document.createRange(); if (h1) g.selectNodeContents(h1);
  const tg = h1 ? ([...g.getClientRects()].find((x) => x.width > 0) || hb).left : null;
  const exclu = (e) => e.closest('header.n-barre-titre, .vrm-barre-haut, .n-onglets, nav, aside, .vrm-sidebar, .n-feuille, [role="dialog"], [data-fsc-feuille], .n-fsc-puces');
  const contenu = [...document.querySelectorAll('.n-v3-liste, .n-groupe, [data-eg-liste], .n-tt, table, [data-vn-v4-section], .n-v4-col, .vq-retours-bloc, .n-vide, [data-ad-attente], .n-v4a-liste, .n-v4a-grille, [data-vn-acces], .n-ligne-etat, .n-v3-carte, [data-vt-rang]')]
    .filter((e) => vis(e) && !exclu(e) && hb && e.getBoundingClientRect().top > hb.bottom - 2).map((e) => e.getBoundingClientRect().top);
  const fin = contenu.length ? Math.min(...contenu) : innerHeight;
  const ctrls = [...document.querySelectorAll('button, [role="radio"], [role="tab"], input, select, a[href]')].filter((e) => {
    if (!vis(e) || exclu(e) || !hb) return false; const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false;
    // Une carte ou une rangée de contenu (plus de 60 % de la largeur : « Litiges et retours », « Imprimer ») n'est pas un contrôle de l'en-tête.
    if (r.width > innerWidth * 0.6) return false;
    const cy = r.top + r.height / 2; if (!(cy > hb.bottom && cy < fin)) return false;
    // Un contrôle qu'on ne voit ni ne touche (sous une autre couche, transparent) n'est pas une rangée de l'écran.
    let op = 1; for (let x = e; x; x = x.parentElement) op *= Number(getComputedStyle(x).opacity);
    const ici = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, cy)));
    return op > 0.05 && !!ici && (ici === e || e.contains(ici) || ici.contains(e)); });
  const rangs = [];
  for (const e of ctrls) { const r = e.getBoundingClientRect(); const cy = r.top + r.height / 2; let x = rangs.find((y) => Math.abs(y.cy - cy) <= 12); if (!x) { x = { cy, els: [] }; rangs.push(x); } x.els.push(e); }
  const nom = (e) => { const r = e.getBoundingClientRect(); return (e.getAttribute('aria-label') || e.textContent || e.getAttribute('placeholder') || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 28) + ` <${String(e.className || '').slice(0, 40)} ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}>`; };
  const zeros = ctrls.concat([...document.querySelectorAll('[data-fsc] [data-fsc-site]')].filter(vis)).filter((e) => [...e.querySelectorAll('*')].concat([e]).some((x) => x.children.length === 0 && /^0$/.test((x.textContent || '').trim()) && vis(x))).map(nom);
  const seg = [...document.querySelectorAll('.n-segmente')].filter((e) => vis(e) && !exclu(e) && hb && e.getBoundingClientRect().top > hb.bottom - 2);
  const statut = seg.find((e) => e.querySelector('[data-vq-case], [data-eg-segment]')) || null;
  const premier = statut ? statut.querySelector('[role="radio"]') : null;
  const rond = [...document.querySelectorAll('[data-fsc-rond], [data-af-filtrer]')].find(vis) || null;
  return { rangs: rangs.sort((a, b) => a.cy - b.cy).map((x) => ({ y: Math.round(x.cy), c: x.els.map(nom) })), zeros,
    statut: statut ? { classe: String(statut.className), gauche: Math.round(statut.getBoundingClientRect().left), parent: (() => { const pp = statut.parentElement; const cs = getComputedStyle(pp); return String(pp.className).slice(0, 40) + ' ' + Math.round(pp.getBoundingClientRect().left) + ' pl ' + cs.paddingLeft + ' ml ' + getComputedStyle(statut).marginLeft; })(), premier: Math.round(premier.getBoundingClientRect().left) } : null, titreG: tg != null ? Math.round(tg) : null,
    rond: rond ? { k: rond.getAttribute('data-fsc-rond') || 'af', dansBarre: !!rond.closest('header.n-barre-titre, .vrm-barre-haut, .n-barre-droite') } : null };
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
        // Le CDN des photos : une basket dessinée (route posée APRÈS les routes communes : elle passe en premier, §6.6).
        await pg.route(/images\d*\.vinted\.net/, (r) => /\/mort/.test(r.request().url()) ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin' }, body: basket(r.request().url()) }));
        await pg.addInitScript(OUTILS);
        await pg.addInitScript(() => { try { localStorage.setItem('vrm_banc_vends', '1'); localStorage.setItem('vrm_je_vends', JSON.stringify({ choix: 'sneakers', at: new Date().toISOString() })); } catch (_) {} });
        // (17 déc.) La barre du bas de Julien : Aujourd'hui · Annonces · Ventes · Vinted · Plus (`vrm_onglets_barre`, src/ongletsChoix.js).
        if (tel) await pg.addInitScript(() => { try { localStorage.setItem('vrm_onglets_barre', JSON.stringify({ v: 1, barre: ['journee', 'paires', 'ventes', 'vinted'], rev: 1, at: new Date().toISOString() })); } catch (_) {} });
        await B.demarrer(pg, ICI, ecran);
        await pg.waitForTimeout(3000);
        if (ecran === 'ventes') {
          const c = pg.locator('[data-vq-case="terminees"]').filter({ visible: true }).first();
          if (await c.count()) { await (tel ? c.tap() : c.click()).catch(() => {}); await pg.waitForTimeout(3500); }
        }
        const plusieurs = cas === 'deux' && ecran === 'ventes';
        await pg.evaluate(() => { const m = document.querySelector('#vrm-contenu'); if (m) m.scrollTop = 0; window.scrollTo(0, 0); });
        await pg.waitForTimeout(600);
        const T = await pg.evaluate(TETE);
        if (process.env.DUMP) console.log(JSON.stringify({ nom, T }, null, 1));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-${cas}-${ecran}.png`) });
        // H — une seule rangée de contrôles sous le titre
        J.dit(nom, 'H sous le titre, au plus UNE rangée de contrôles (rien filtré)', T.rangs.length <= 1, JSON.stringify(T.rangs));
        // Z — aucun « 0 »
        J.dit(nom, 'Z aucun contrôle de l’en-tête ne dit « 0 »', T.zeros.length === 0, JSON.stringify(T.zeros));
        // M — le même composant : les statuts en segmenté `n-seg-statut`, le rond « Filtrer » dans la barre du titre
        if (!(ecran === 'annonces' && !tel)) J.dit(nom, 'M les statuts : le contrôle segmenté partagé (`n-seg-statut`)', !!T.statut && /\bn-seg-statut\b/.test(T.statut.classe), JSON.stringify(T.statut));
        if (!(ecran === 'annonces' && !tel)) J.dit(nom, 'K le rail des statuts commence au bord du titre (± 1 px)', !!T.statut && T.titreG != null && Math.abs(T.statut.gauche - T.titreG) <= 1, JSON.stringify({ s: T.statut, t: T.titreG }));
        // (À l'ordinateur, Annonces est un TABLEAU : son « Filtrer » vit dans SA barre d'outils, la seule rangée — dit tel quel.)
        if (ecran === 'annonces' && !tel) J.dit(nom, 'M (tableau) « Filtrer » est dans la barre d’outils du tableau, pas dans une rangée de plus', !!T.rond && !T.rond.dansBarre && T.rangs.length <= 1, JSON.stringify(T.rond));
        else if (ecran === 'annonces' || plusieurs) J.dit(nom, 'M le rond « Filtrer » est dans la barre du titre', !!T.rond && T.rond.dansBarre, JSON.stringify(T.rond));
        // C — aucun contour (statuts, puces, rond)
        if (!(ecran === 'annonces' && !tel)) {
        const C0 = await pg.evaluate(BORDS);
        const tousC = [...C0.onglets, ...C0.pilules];
        J.dit(nom, 'C aucun contrôle de l’en-tête n’a de bordure, d’outline ou d’anneau', C0.onglets.length >= 2 && tousC.every((x) => x.propre), JSON.stringify(tousC.filter((x) => !x.propre).slice(0, 4)));
        const ch = C0.onglets.find((x) => x.presse); const re = C0.onglets.find((x) => !x.presse);
        J.dit(nom, 'C le statut choisi se dit par son fond (différent du repos)', !!ch && !!re && !!ch.fond && ch.fond !== re.fond, JSON.stringify({ choisi: ch && ch.fond, repos: re && re.fond }));
        }
        // F — plusieurs sites : le rond ouvre la feuille (logo + nom de chaque site, aucun 0), choisir Vinted ⇒ UNE puce « Vinted × »
        if (plusieurs) {
          const rond = pg.locator('[data-fsc-rond="ventes"]').filter({ visible: true }).first();
          if (await rond.count()) { await (tel ? rond.tap() : rond.click()).catch(() => {}); await pg.waitForTimeout(1200); }
          const F = await pg.evaluate(() => { const { vis } = window.__ve; const f = [...document.querySelectorAll('[data-fsc-feuille="filtrer"]')].find(vis); if (!f) return null;
            return { sites: [...f.querySelectorAll('[data-fsc-site]')].filter(vis).map((r) => ({ s: r.getAttribute('data-fsc-site'), logo: !!r.querySelector('.vrm-marque-site'), texte: (r.textContent || '').replace(/\s+/g, ' ').trim() })) }; });
          if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-${cas}-${ecran}-feuille.png`) });
          J.dit(nom, 'F le rond ouvre la feuille : chaque site par son logo ET son nom, aucun site à 0', !!F && F.sites.length >= 2 && F.sites.every((x) => x.logo && /[A-Za-z]{3}/.test(x.texte) && !/(^|\s)0$/.test(x.texte)), JSON.stringify(F));
          const v = pg.locator('[data-fsc-feuille="filtrer"] [data-fsc-site="vinted"]').filter({ visible: true }).first();
          if (await v.count()) { await (tel ? v.tap() : v.click()).catch(() => {}); await pg.waitForTimeout(800); }
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(1200);
          const P2 = await pg.evaluate(() => { const { vis, logo } = window.__ve; return [...document.querySelectorAll('.n-fsc-puce')].filter(vis).map((p) => ({ k: p.getAttribute('data-fsc-puce'), t: (p.textContent || '').trim(), logo: logo(p.querySelector('.vrm-marque-site'), p.querySelector('.n-fsc-puce-forme') || p) })); });
          const T2 = await pg.evaluate(TETE);
          if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-${cas}-${ecran}-vinted.png`) });
          J.dit(nom, 'F Vinted choisi : UNE puce « Vinted × » (logo lisible, jamais un bloc), le rond dit 1', P2.length === 1 && /Vinted/.test(P2[0].t) && P2[0].logo && !P2[0].logo.blocPeint && P2[0].logo.contraste >= 3, JSON.stringify(P2));
          J.dit(nom, 'F Vinted choisi : toujours une seule rangée de contrôles (la puce ne compte pas)', T2.rangs.length <= 1, JSON.stringify(T2.rangs));
          const x = pg.locator('.n-fsc-puce[data-fsc-puce="site:vinted"]').filter({ visible: true }).first();
          if (await x.count()) { await (tel ? x.tap() : x.click()).catch(() => {}); await pg.waitForTimeout(1200); }
          const P3 = await pg.evaluate(() => [...document.querySelectorAll('.n-fsc-puce')].filter((p) => window.__ve.vis(p)).length);
          J.dit(nom, 'F toucher la puce retire le filtre (plus aucune puce)', P3 === 0, String(P3));
        }
        if (ecran === 'ventes') {
          const L = await pg.evaluate(LISTE);
          if (!tel) J.dit(nom, 'A « Litiges et retours » et le tableau : même bord gauche, même largeur (± 1 px)', !!L.litiges && !!L.liste && Math.abs(L.litiges.left - L.liste.left) <= 1 && Math.abs(L.litiges.w - L.liste.w) <= 1, JSON.stringify({ litiges: L.litiges, liste: L.liste }));
          if (!tel) {   // H à l'ordinateur sous « En cours » : À envoyer · En route sont DANS la rangée des statuts (plus de seconde rangée)
            const e = pg.locator('[data-vq-sous="envoyer"]').filter({ visible: true }).first();
            if (await e.count()) { await e.click().catch(() => {}); await pg.waitForTimeout(3500); }
            const T4 = await pg.evaluate(TETE);
            const memeRail = await pg.evaluate(() => { const a = document.querySelector('[data-vq-sous="envoyer"]'), b = document.querySelector('[data-vq-sous="envoyes"]'); return !!a && !!b && a.closest('.n-segmente') === b.closest('.n-segmente') && !!a.closest('.n-seg-statut'); });
            if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-${cas}-ventes-envoyer.png`) });
            J.dit(nom + ' [À envoyer]', 'H sous le titre, au plus UNE rangée de contrôles ; À envoyer et En route dans le rail des statuts', T4.rangs.length <= 1 && memeRail, JSON.stringify({ rangs: T4.rangs, memeRail }));
            J.dit(nom + ' [À envoyer]', 'Z aucun contrôle de l’en-tête ne dit « 0 »', T4.zeros.length === 0, JSON.stringify(T4.zeros));
          }
          if (tel) {
            const avec = L.rangs.filter((r) => r.img); const sans = L.rangs.filter((r) => !r.img || !r.img.w);
            J.dit(nom, 'P les rangées avec photo montrent une image chargée (naturalWidth > 0)', avec.length > 0 && avec.filter((r) => r.img.w > 0).length >= Math.min(3, L.rangs.length - 2), JSON.stringify(L.rangs.slice(0, 6)));
            J.dit(nom, 'P une rangée sans image chargée montre la silhouette, jamais un carré vide', L.rangs.length > 0 && sans.every((r) => r.silhouette), JSON.stringify(sans.slice(0, 4)));
            J.dit(nom, 'A « Litiges et retours » et la liste : même bord gauche, même largeur (± 1 px)', !!L.litiges && !!L.liste && Math.abs(L.litiges.left - L.liste.left) <= 1 && Math.abs(L.litiges.w - L.liste.w) <= 1, JSON.stringify({ litiges: L.litiges, liste: L.liste }));
            for (const ong of ['terminees', 'cours']) {
              const sous = `${nom} [${ong}]`;
              if (ong !== 'terminees') { const c = pg.locator(`[data-vq-case="${ong}"]`).filter({ visible: true }).first(); if (await c.count()) { await c.tap().catch(() => {}); await pg.waitForTimeout(3500); } }
              await pg.evaluate(() => { const m = document.querySelector('#vrm-contenu'); if (m) m.scrollTop = 0; window.scrollTo(0, 0); });
              await pg.waitForTimeout(800);
              if (ong !== 'terminees') { const T3 = await pg.evaluate(TETE); J.dit(sous, 'H sous le titre, au plus UNE rangée de contrôles', T3.rangs.length <= 1, JSON.stringify(T3.rangs)); J.dit(sous, 'Z aucun contrôle de l’en-tête ne dit « 0 »', T3.zeros.length === 0, JSON.stringify(T3.zeros)); }
              const Rg = await pg.evaluate(RANGEES);
              if (process.env.DUMP) console.log(JSON.stringify({ sous, Rg }, null, 1));
              if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-${cas}-ventes-${ong}-haut.png`) });
              const avecSous = Rg.rangs.filter((r) => r.sous);
              J.dit(sous, 'J la ligne sous le titre n’est jamais coupée (la date se lit en entier)', avecSous.length > 0 && avecSous.every((r) => !r.coupe), JSON.stringify(avecSous.filter((r) => r.coupe).slice(0, 4).map((r) => r.sous)));
              if (ong === 'terminees') J.dit(sous, 'J sous Terminées, aucune rangée ne redit « Vendue » (l’onglet le dit)', Rg.rangs.length > 0 && Rg.rangs.every((r) => !/^vendu/i.test(r.motVu || '')), JSON.stringify(Rg.rangs.map((r) => r.motVu).slice(0, 6)));
              const avecTitre = Rg.rangs.filter((r) => r.titre);
              J.dit(sous, 'L le titre de chaque rangée tient sur UNE ligne, la taille entière à sa fin', avecTitre.length > 0 && avecTitre.every((r) => r.titreLignes <= 1.3 && r.tailleEntiere), JSON.stringify(avecTitre.filter((r) => !(r.titreLignes <= 1.3 && r.tailleEntiere)).slice(0, 4).map((r) => [r.titre, r.titreLignes, r.taille])));
              J.dit(sous, 'L aucune rangée ne dit « Transporteur inconnu » ; la ligne du transport n’est jamais coupée', avecTitre.length > 0 && avecTitre.every((r) => !r.inconnu && !r.transportCoupe), JSON.stringify(avecTitre.filter((r) => r.inconnu || r.transportCoupe).slice(0, 4).map((r) => r.titre)));
              J.dit(sous, 'R chaque rangée fait au moins la largeur de l’écran − 32 px', Rg.rangs.length > 0 && Rg.rangs.every((r) => r.w >= Rg.vw - 32 - 1), JSON.stringify({ vw: Rg.vw, w: Rg.rangs.map((r) => r.w).slice(0, 6) }));
              const dr = Rg.rangs.map((r) => r.droite).filter((x) => x != null);
              J.dit(sous, '$ chaque rangée montre son prix (montant ou « — »), aligné à droite', Rg.rangs.length > 0 && Rg.rangs.every((r) => r.prixOk) && dr.length === Rg.rangs.length && Math.max(...dr) - Math.min(...dr) <= 1 && Rg.rangs.every((r) => Math.abs(r.droite - r.contenuDroite) <= 2),
                JSON.stringify(Rg.rangs.slice(0, 8).map((r) => ({ p: r.prix, d: r.droite, c: r.contenuDroite }))));
              await pg.evaluate(() => { const m = document.querySelector('#vrm-contenu'); if (m && m.scrollHeight > m.clientHeight + 10) m.scrollTop = 600; else window.scrollTo(0, 600); });
              await pg.waitForTimeout(1200);
              const O = await pg.evaluate(ENTETE);
              if (process.env.DUMP) console.log(JSON.stringify({ sous, O }, null, 1));
              if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-${cas}-ventes-${ong}-defile.png`) });
              J.dit(sous, 'O après 600 px : les statuts restent sous la barre du titre, entiers', O.n.onglets >= 3 && O.sousBarre.filter((x) => /^onglet/.test(x.k)).length >= 2 && O.sousBarre.every((x) => x.ok), JSON.stringify({ barre: O.barre, n: O.n, s: O.sousBarre.slice(0, 8) }));
              J.dit(sous, 'O rien ne traverse l’en-tête (le centre de chaque statut est bien lui ; le fond n’est jamais la liste)', O.traverse.length >= 2 && O.traverse.every((x) => x.ok) && O.fond.every((x) => x.ok), JSON.stringify({ t: O.traverse.filter((x) => !x.ok).slice(0, 4), f: O.fond.filter((x) => !x.ok).slice(0, 3) }));
            }
          }
        }
        J.dit(nom, 'aucune erreur de page', !Jp.erreurs.filter((e) => /pageerror/.test(e)).length, Jp.erreurs.slice(0, 2).join(' | '));
      } catch (e) { J.dit(nom, 'le banc a levé', false, String(e && e.message || e)); }
      await ctx.close().catch(() => {});
    }
  }
  // B2 — (revue du soir) la barre de côté de l'ordinateur, onglet Vinted OUVERT : son logo se voit (jamais noir sur noir).
  for (const vue of VUES.filter((v) => /ordi/.test(v))) {
    const nom = `${vue} barre de côté`;
    const { pg, ctx } = await B.ouvrir(nav, vue, base('deux'));
    try {
      // Sa barre (Aujourd'hui · Annonces · Ventes · Vinted) : la barre de côté de l'ordinateur suit le même choix.
      await pg.addInitScript(() => { try { localStorage.setItem('vrm_onglets_barre', JSON.stringify({ v: 1, barre: ['journee', 'paires', 'ventes', 'vinted'], rev: 1, at: new Date().toISOString() })); } catch (_) {} });
      await pg.addInitScript(OUTILS);
      await B.demarrer(pg, ICI, 'espace_vinted'); await pg.waitForTimeout(2500);
      const x = await pg.evaluate(() => { const { vis, logo } = window.__ve;
        const e = [...document.querySelectorAll('[aria-current="page"]')].filter(vis).find((a) => a.querySelector('.vrm-marque-site, .vrm-nav-logo'));
        if (!e) return null; const m = e.querySelector('.vrm-marque-site') || e.querySelector('.vrm-nav-logo');
        return { site: m.getAttribute('data-marque-site') || m.getAttribute('data-nav-logo'), logo: logo(m, e) }; });
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${vue}-barre-cote-vinted.png`), clip: { x: 0, y: 0, width: 260, height: 420 } });
      J.dit(nom, 'B2 l’entrée Vinted ouverte : son logo se voit (≥ 3:1 sur l’entrée, jamais un bloc)', !!x && x.site === 'vinted' && !!x.logo && !x.logo.blocPeint && x.logo.contraste >= 3, JSON.stringify(x));
    } catch (e) { J.dit(nom, 'le banc a levé', false, String(e && e.message || e)); }
    await ctx.close().catch(() => {});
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
