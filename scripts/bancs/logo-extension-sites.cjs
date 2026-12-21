// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE LOGO, LE VOYANT DE L'EXTENSION, LES MARQUES DES SITES (20 déc., logo-extension-sites)
//
//  Julien, à l'ordinateur (sombre) :
//    « c'est quoi ce logo ? Fais le même logo qu'il y a dans l'application » ;
//    voir si l'extension est allumée, et sur combien de ses navigateurs ;
//    les logos des sites dans Stock « sont même pas droits, même pas bien mis ».
//  L'app RENDUE (`dist/`, ou `BANC_DIST=…`), base « comme Julien » (_comme-julien.cjs, sombre, trois comptes Vinted) + Leboncoin,
//  eBay et Vestiaire remplis ; garde réseau : rien ne sort. 1512 sombre « comme Julien », 1512 clair, 390 sombre.
//    L1 LE LOGO est le mot de l'icône de l'application : la marque de la barre latérale, rastérisée, recouvre le mot de
//       public/vrm-wordmark-v3.png (la source de scripts/export-icones-v5.py) à IoU ≥ 0,92 ; elle se voit (73 × 18 ± 1) et
//       son centre est sur celui du voyant (± 1 px).
//    L2 LE VOYANT dit les TROIS états, depuis des présences SERVIES (lignes `presence_*`, `ext_appareil_*`) :
//       on (2 navigateurs allumés, « 2 »), off (vus il y a 2 h), pas su (la lecture des présences refusée, 503) ;
//       touché (on) : une rangée par navigateur, sa version « à jour » / « à mettre à jour », quand il a été vu, ses comptes.
//    L3 LES MARQUES DES SITES (Vinted, Leboncoin, eBay, Vestiaire, Kops) — Stock, Annonces, Achats, et la feuille du voyant :
//       M1 un seul composant (`.vrm-marque-site`), Kops compris ; M2 une boîte par taille (hauteur = la taille, largeur
//       1,5 × la taille pour « seule ») à 1 px ; M3 le dessin centré dans sa boîte (± 1 px, les deux axes) ; M4 droites
//       (aucune rotation ni inclinaison : la boîte affichée = la boîte posée, ± 1 px) ; M5 une rangée de marques partage
//       sa ligne médiane (± 1 px) ; dans une pastille ou un état, la marque est centrée sur le texte (± 1 px).
//  `CAS=` (sous-ensemble : logo-on,logo-off,logo-passu,stock,annonces,achats,filtre,avatar), `LARGEURS=`, `THEMES=`, `SORTIE=`.
//  Un banc ne meurt pas, il rapporte (`rapport.json`).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const { baseSite } = require('./minimaliste.cjs');

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-logo-extension-sites');
fs.mkdirSync(SORTIE, { recursive: true });
const VUES = liste('VUES', '1512-sombre,1512-clair,390-sombre').map((x) => { const [w, t] = x.split('-'); return { W: Number(w), sombre: t === 'sombre', nom: x }; });
// `avatar` n'est pas dans la liste par défaut : la pastille d'état du haut est rendue MUETTE (App.jsx, `data-n-etat-muet`, display:none) ;
// CAS=avatar la vérifie le jour où elle revient à l'écran.
const CAS = liste('CAS', 'logo-on,logo-off,logo-passu,stock,annonces,achats,ventes,filtre');
const MOT = path.join(__dirname, '..', '..', 'public', 'vrm-wordmark-v3.png');
const EXT_ATTENDUE = (/const EXT_ATTENDUE = '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8')) || [])[1] || '5.300.0';

// ── La base : « comme Julien » + les trois autres sites ; l'extension SERVIE selon le cas ───────────────────────────────
const A1 = '1a2b3c4d5e6f7081', A2 = '9f8e7d6c5b4a3921';
function base(cas) {
  const b = J.base();
  for (const site of ['leboncoin', 'ebay', 'vestiaire']) {
    const x = baseSite(site);
    const ids = new Set(x.rows.filter((r) => /^(lbc_|ebay_|vc_)/.test(r.id)).map((r) => r.id));
    b.rows = b.rows.filter((r) => !ids.has(r.id)); b.rows.push(...x.rows.filter((r) => ids.has(r.id)));
  }
  b.main[0].data.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: new Date(Date.now() - 20 * 86400000).toISOString() };
  // L'extension : on retire la fiche de la base v4, on sert la nôtre.
  b.rows = b.rows.filter((r) => !/^(ext_appareil_|presence_)/.test(r.id));
  const now = Date.now();
  const age = cas === 'logo-on' ? 30000 : 2 * 3600000;
  const vus = {}; for (const c of J.COMPTES) vus[c.uid] = now - 5 * 60000;
  b.rows.push({ id: 'ext_appareil_' + A1, data: { appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, ver: EXT_ATTENDUE, code: EXT_ATTENDUE, atMs: now - age, flux: {}, vus: { vinted: vus } } });
  b.rows.push({ id: 'ext_appareil_' + A2, data: { appareil: { paquet: 'chromium', nav: 'edge', systeme: 'windows' }, ver: '5.640.0', code: '5.640.0', atMs: now - age - 60000, flux: {}, vus: { vinted: { [J.COMPTES[2].uid]: now - 5 * 60000 } } } });
  b.rows.push({ id: 'presence_' + A1, data: { atMs: now - age, ver: EXT_ATTENDUE, appareil: { nav: 'chrome', systeme: 'mac' }, comptes: [{ site: 'vinted', id: J.COMPTES[0].uid, nom: J.COMPTES[0].login }, { site: 'leboncoin', id: '11223344', nom: 'Boutique' }] } });
  b.rows.push({ id: 'presence_' + A2, data: { atMs: now - age - 60000, ver: '5.640.0', appareil: { nav: 'edge', systeme: 'windows' }, comptes: [{ site: 'vinted', id: J.COMPTES[2].uid, nom: J.COMPTES[2].login }] } });
  if (cas === 'logo-passu') b.refuser = /id=like\.presence_/;
  return b;
}

// Un pont d'extension SIMULÉ (forme de indicateur-pro.cjs) : à jour, connectée à VRM, le compte `uid` ouvert dans ce navigateur.
const PONT_MINI = ({ version, uid, login }) => {
  const post = (m) => window.postMessage(m, '*'); const extId = 'abcdefghijklmnopabcdefghijklmnop';
  window.chrome = { runtime: { lastError: null, sendMessage(id, msg, cb) { setTimeout(() => cb && cb(msg && msg.type === 'liaison' ? { ok: true, besoin: false } : { ok: true }), 5); } } };
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version, id: extId });
    if (d.__vmr === 'etat' && d.reqId) post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, ext: extId, vrm: { ok: true, connecte: true, email: '' }, vinted: { uid, login }, cmds: {} } });
    if (d.__vmr === 'cmd' && d.reqId) post({ __vmr: 'cmd:result', reqId: d.reqId, resp: { accepte: false } });
  });
  post({ __vmr: 'ready', version, id: extId });
};


// ── L'état choisi (F3/F4) ──
// Ce qu'on VOIT : le fond du bouton, et celui de son ::before seulement s'il est dessiné (content ≠ none) ; le rayon de la forme peinte.
const fondDe = (pg, sel) => pg.evaluate((sel) => { const e = [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length); if (!e) return null;
  const rgba = (c) => { const m = (c.match(/[\d.]+/g) || []).map(Number); if (/^color\(srgb/.test(c)) return { r: m[0] * 255, g: m[1] * 255, b: m[2] * 255, a: m.length > 3 ? m[3] : 1 }; return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const cs = getComputedStyle(e), cb = getComputedStyle(e, '::before'), d = getComputedStyle(e, '::after');
  const bord = cs.backgroundClip === 'padding-box' ? parseFloat(cs.borderTopWidth) || 0 : 0; const couches = [{ c: cs.backgroundColor, ray: Math.max(0, parseFloat(cs.borderTopLeftRadius) - bord) }]; if (cb.content !== 'none' && cb.content !== 'normal') couches.push({ c: cb.backgroundColor, ray: parseFloat(cb.borderTopLeftRadius) });
  const vues = couches.map((k) => ({ ...k, ...rgba(k.c) })).filter((k) => k.a > 0.02);
  const pire = vues.reduce((m, k) => { const L = (0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b) / 255 * k.a; return !m || L > m.L ? { L, c: k.c, a: k.a, rayon: k.ray } : m; }, null);
  return { L: pire ? pire.L : 0, c: pire ? pire.c : 'transparent', rayon: pire ? pire.rayon : null, couches: vues.length, diode: (d.content !== 'none' && d.content !== 'normal' && parseFloat(d.width) > 0 && parseFloat(d.width) <= 8) || /radial-gradient/.test(cs.backgroundImage) }; }, sel);
async function f4(pg, ou) {
  // F4 : TOUT état choisi de l'en-tête (pilules, segmentés, bascule liste/grille) a la même forme : tuile éclaircie + diode, jamais la capsule blanche.
  const choisis = await pg.evaluate(() => [...document.querySelectorAll('.vrm-main [aria-pressed="true"], .vrm-main [aria-checked="true"], .vrm-main .is-actif')]
    .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.top < 320 && /^(BUTTON|A)$/.test(e.tagName); })
    .map((e, i) => { e.setAttribute('data-banc-choisi', String(i)); return i; }));
  const mauvais = [];
  for (const i of choisis) { const f = await fondDe(pg, `[data-banc-choisi="${i}"]`); if (!f || !(f.couches > 0 && f.L < 0.35 && f.diode && f.rayon <= 12)) mauvais.push({ i, f, quoi: await pg.evaluate((i) => { const e = document.querySelector(`[data-banc-choisi="${i}"]`); return String(e.className).slice(0, 60) + ' · ' + (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24); }, i) }); }
  dit(choisis.length >= 1 && !mauvais.length, `${ou} F4 : les ${choisis.length} états choisis de l'en-tête = tuile éclaircie + diode, rayon ≤ 12 (aucune capsule blanche)`, mauvais.slice(0, 4));
}

// ── Mesures DANS la page ──────────────────────────────────────────────────────
async function mesurerLogo(pg) {
  const png = 'data:image/png;base64,' + fs.readFileSync(MOT).toString('base64');
  return pg.evaluate(async (png) => {
    const m = document.querySelector('[data-marque-vrm]');
    if (!m) return { absent: true };
    const r = m.getBoundingClientRect();
    const ie = document.querySelector('[data-ie]');
    const ri = ie ? ie.getBoundingClientRect() : null;
    const use = m.querySelector('use'); const href = use ? (use.getAttribute('href') || use.getAttribute('xlink:href') || '') : '';
    // Le symbole tel que servi, dessiné seul (encre noire), comparé au mot de l'icône, à la même boîte.
    const [fichier, ancre] = href.split('#');
    let svgTxt = ''; try { svgTxt = await (await fetch(fichier)).text(); } catch (_) { svgTxt = ''; }
    const doc = new DOMParser().parseFromString(svgTxt, 'image/svg+xml');
    const sym = doc.getElementById(ancre);
    const W = 400, H = 100;
    const masque = (img) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data; const a = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) a[i] = d[i * 4 + 3] > 127 ? 1 : 0; return a; };
    const charger = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
    let iou = 0;
    if (sym) {
      // Le cadre serré du dessin (comme le PNG, rogné sur ses lettres).
      const vb = (sym.getAttribute('viewBox') || '0 0 1 1').split(/[ ,]+/).map(Number);
      const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); tmp.setAttribute('viewBox', vb.join(' ')); tmp.style.cssText = 'position:absolute;left:-9999px;width:400px;height:100px';
      tmp.innerHTML = sym.innerHTML; document.body.appendChild(tmp); let bb = null; try { bb = tmp.getBBox(); } catch (_) {} tmp.remove();
      const cadre = bb && bb.width > 0 ? [bb.x, bb.y, bb.width, bb.height].join(' ') : vb.join(' ');
      const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${cadre}" preserveAspectRatio="none" width="${W}" height="${H}" style="color:#000">${sym.innerHTML.replace(/currentColor/g, '#000')}</svg>`;
      const [a, b] = await Promise.all([charger('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s)), charger(png)]);
      if (a && b) { const A = masque(a), Bm = masque(b); let inter = 0, uni = 0; for (let i = 0; i < A.length; i++) { if (A[i] && Bm[i]) inter++; if (A[i] || Bm[i]) uni++; } iou = uni ? inter / uni : 0; }
    }
    return { href, w: r.width, h: r.height, cy: r.top + r.height / 2, cyIe: ri ? ri.top + ri.height / 2 : null, iou };
  }, png);
}

function releverMarques() {
  const vis = (e) => {
    if (!e.isConnected || e.closest('[hidden], [inert], .vrm-sr-only, .sr-only')) return false;
    if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = e.getBoundingClientRect();
    return r.width >= 3 && r.height >= 3 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  };
  const SEL = '[data-marque-site], .n-logo-outil, [data-site="kops"], [data-site="vtools"]';
  const els = [...new Set(document.querySelectorAll(SEL))].filter(vis);
  const racines = els.filter((e) => !els.some((x) => x !== e && x.contains(e)));
  const r1 = (v) => Math.round(v * 10) / 10;
  const marques = racines.map((e) => {
    const r = e.getBoundingClientRect();
    const t = Number(e.getAttribute('data-ms-taille')) || 0;
    const forme = e.getAttribute('data-ms-forme') || '';
    const d = e.querySelector('.vrm-ms-dessin, svg') || e.querySelector('*');
    let dr = d ? d.getBoundingClientRect() : r;
    // Le dessin RÉEL : la boîte des tracés (getBBox) ramenée à l'écran, pas le cadre du <svg>.
    if (d && d.tagName && d.tagName.toLowerCase() === 'svg' && d.getBBox) {
      try { const bb = d.getBBox(); const ctm = d.getScreenCTM(); if (ctm && bb.width > 0) { const p1 = new DOMPoint(bb.x, bb.y).matrixTransform(ctm), p2 = new DOMPoint(bb.x + bb.width, bb.y + bb.height).matrixTransform(ctm); dr = { left: Math.min(p1.x, p2.x), right: Math.max(p1.x, p2.x), top: Math.min(p1.y, p2.y), bottom: Math.max(p1.y, p2.y) }; } } catch (_) {}
    }
    // La boîte posée (avant toute transformation des parents) contre la boîte affichée : une rotation ou une inclinaison les sépare.
    const posee = { w: e.offsetWidth || 0, h: e.offsetHeight || 0 };
    const par = e.parentElement;
    const rangee = par ? [...par.children].filter((x) => x !== e && x.matches(SEL) && vis(x)).length : 0;
    const texte = e.closest('[data-pastille-site], [data-etat-site]');
    let txt = null;
    if (texte) { const s = texte.querySelector('[data-pastille-n], [data-etat-site-mot]'); if (s && vis(s)) { const q = s.getBoundingClientRect(); txt = q.top + q.height / 2; } }
    const rot = (() => { for (let p = e; p && p !== document.body; p = p.parentElement) { const tf = getComputedStyle(p).transform; if (tf && tf !== 'none') { const m = new DOMMatrix(tf); if (Math.abs(m.b) > 0.001 || Math.abs(m.c) > 0.001) return p.className && String(p.className).slice(0, 40) || p.tagName; } } return ''; })();
    return { site: e.getAttribute('data-marque-site') || e.getAttribute('data-site') || '', composant: e.classList.contains('vrm-marque-site'), forme, t,
      w: r1(r.width), h: r1(r.height), pw: posee.w, ph: posee.h, x: Math.round(r.left), y: Math.round(r.top),
      dx: r1((dr.left + dr.right) / 2 - (r.left + r.right) / 2), dy: r1((dr.top + dr.bottom) / 2 - (r.top + r.bottom) / 2),
      cy: r1(r.top + r.height / 2), rangee, parent: par ? (par.className && String(par.className).split(' ')[0]) || par.tagName : '', idParent: par ? [...document.querySelectorAll('*')].indexOf(par) : -1,
      txt: txt == null ? null : r1(txt - (r.top + r.height / 2)), rot, colonneSite: !!(par && par.matches('.n-tt-td[data-tt-col="site"]')) };
  });
  return { marques, debord: document.documentElement.scrollWidth > innerWidth + 1 };
}

let rouges = 0, verts = 0;
const rapport = [];
const dit = (ok, quoi, d) => { if (ok) verts++; else rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 700))); return ok; };

function jugerMarques(ou, res) {
  const M = res.marques;
  if (!M.length) { dit(false, `${ou} : des marques de site visibles`, 'aucune'); return; }
  dit(M.every((m) => m.composant), `${ou} M1 : ${M.length} marques, toutes par le composant unique (Kops compris)`, M.filter((m) => !m.composant).slice(0, 4));
  const malTaille = M.filter((m) => !m.t || Math.abs(m.h - m.t) > 1 || (m.forme !== 'tuile' && Math.abs(m.w - m.t * 1.5) > 1) || (m.forme === 'tuile' && Math.abs(m.w - m.t) > 1));
  dit(!malTaille.length, `${ou} M2 : une boîte par taille (hauteur = taille, largeur 1,5 × la taille hors tuile) à 1 px`, malTaille.slice(0, 4));
  // Seule exception, voulue (17 déc., banc ordi-sobre H) : dans la colonne « Site » d'un tableau, le dessin part du bord gauche, au
  // droit du nom de la colonne ; il y reste centré en hauteur.
  const decentre = M.filter((m) => (!m.colonneSite && Math.abs(m.dx) > 1) || Math.abs(m.dy) > 1);
  dit(!decentre.length, `${ou} M3 : chaque dessin centré dans sa boîte (± 1 px)`, decentre.slice(0, 4));
  const penche = M.filter((m) => m.rot || Math.abs(m.w - m.pw) > 1 || Math.abs(m.h - m.ph) > 1);
  dit(!penche.length, `${ou} M4 : marques droites (ni rotation ni inclinaison)`, penche.slice(0, 4));
  const groupes = {}; for (const m of M) if (m.rangee) (groupes[m.idParent] = groupes[m.idParent] || []).push(m);
  const tordues = Object.values(groupes).filter((g) => g.length > 1 && Math.max(...g.map((m) => m.cy)) - Math.min(...g.map((m) => m.cy)) > 1);
  dit(!tordues.length, `${ou} M5 : chaque rangée de marques sur une même ligne médiane (± 1 px)`, tordues.slice(0, 2).map((g) => g.map((m) => [m.site, m.cy, m.parent])));
  const horsTexte = M.filter((m) => m.txt != null && Math.abs(m.txt) > 1);
  dit(!horsTexte.length, `${ou} M5 : dans une pastille ou un état, la marque centrée sur le texte (± 1 px)`, horsTexte.slice(0, 4));
}

(async () => {
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const URL = { filtre: '?tab=annonces', 'logo-on': '?tab=journee', 'logo-off': '?tab=journee', 'logo-passu': '?tab=journee', stock: '?tab=garage', annonces: '?tab=annonces', achats: '?tab=achats', avatar: '?tab=journee', ventes: '?tab=ventes' };
  for (const vue of VUES) {
    for (const cas of CAS) {
      if (vue.W < 600 && /^logo-/.test(cas)) continue;   // la barre latérale est celle de l'ordinateur
      if (vue.W >= 600 && cas === 'avatar') continue;   // la pastille d'état du haut est celle du téléphone (l'ordinateur a « État des actions » dans la barre latérale)
      const ou = `${cas} · ${vue.nom}`;
      console.log(`\n── ${ou}`);
      let o = null;
      try {
        o = await P.ouvrir(nav, { W: vue.W, sombre: vue.sombre, dsf: vue.W < 600 ? 2 : 1, b: base(cas), url: '/' + URL[cas], api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(vue.W) });
        const { pg } = o;
        await P.pret(pg);
        await pg.waitForTimeout(2500);
        const r = { cas, vue: vue.nom };
        if (/^logo-/.test(cas)) {
          await pg.waitForSelector('[data-ie]', { timeout: 6000 }).catch(() => {});
          const attendu = cas.slice(5);
          // Le voyant passe de « lecture » à son état quand la porte a lu ses deux sources.
          await pg.waitForFunction((e) => { const x = document.querySelector('[data-ie]'); return x && x.getAttribute('data-ie-etat') === e; }, attendu, { timeout: 8000 }).catch(() => {});
          const L = await mesurerLogo(pg); r.logo = L;
          if (cas === 'logo-on') {
            dit(!L.absent && /vrm-marque-icone\.svg#vrm$/.test(L.href), `${ou} L1 : la marque est celle de l'icône (vrm-marque-icone.svg)`, L.href);
            dit(L.iou >= 0.92, `${ou} L1 : la marque recouvre le mot de l'icône (IoU ${(L.iou || 0).toFixed(3)} ≥ 0,92)`, L.iou);
            dit(Math.abs(L.w - 73) <= 1 && Math.abs(L.h - 18) <= 1, `${ou} L1 : 73 × 18 (± 1)`, [L.w, L.h]);
            dit(L.cyIe != null && Math.abs(L.cy - L.cyIe) <= 1, `${ou} L1 : le voyant sur la ligne médiane du logo (± 1 px)`, [L.cy, L.cyIe]);
          }
          const ie = await pg.evaluate(() => { const x = document.querySelector('[data-ie]'); return x ? { etat: x.getAttribute('data-ie-etat'), n: x.getAttribute('data-ie-n'), txt: x.textContent.trim(), label: x.getAttribute('aria-label') } : null; });
          r.voyant = ie;
          dit(!!ie && ie.etat === attendu, `${ou} L2 : le voyant dit « ${attendu} »`, ie);
          if (cas === 'logo-on') dit(!!ie && ie.n === '2' && ie.txt === '2', `${ou} L2 : « 2 » navigateurs allumés`, ie);
          if (cas === 'logo-off') dit(!!ie && ie.n === '0', `${ou} L2 : aucun navigateur allumé (0)`, ie);
          if (cas === 'logo-passu') dit(!!ie && ie.n === '' && ie.txt === '?', `${ou} L2 : pas su ⇒ « ? », aucun nombre affirmé`, ie);
          await pg.screenshot({ path: path.join(SORTIE, `${cas}-${vue.nom}.png`) });
          if (ie) {
            await pg.click('[data-ie]').catch(() => {});
            await pg.waitForSelector('[data-ie-feuille]', { timeout: 3000 }).catch(() => {});
            await pg.waitForTimeout(400);
            const f = await pg.evaluate(() => {
              const s = document.querySelector('[data-ie-feuille]'); if (!s) return null;
              return { navs: [...s.querySelectorAll('[data-ie-nav]')].map((n) => ({ allume: n.getAttribute('data-ie-allume'), version: n.getAttribute('data-ie-version'), ver: (n.querySelector('[data-ie-ver]') || {}).textContent, maj: (n.querySelector('[data-ie-maj]') || {}).textContent, vu: (n.querySelector('[data-ie-vu]') || {}).textContent, comptes: n.querySelectorAll('[data-ie-compte]').length })), vide: !!s.querySelector('[data-ie-vide]') };
            });
            r.feuille = f;
            if (cas === 'logo-on') {
              dit(!!f && f.navs.length === 2 && f.navs.every((n) => n.allume === '1'), `${ou} L2 : la feuille liste les 2 navigateurs allumés`, f);
              dit(!!f && f.navs.some((n) => n.version === 'a-jour') && f.navs.some((n) => n.version === 'ancienne'), `${ou} L2 : « à jour » et « à mettre à jour » selon la version servie`, f && f.navs);
              dit(!!f && f.navs.every((n) => n.vu && n.vu.trim().length > 2 && n.comptes > 0), `${ou} L2 : quand il a été vu, et ses comptes`, f && f.navs);
              const M = await pg.evaluate(releverMarques);
              jugerMarques(ou + ' (feuille)', { marques: M.marques.filter((m) => m.parent === 'n-ie-compte') });
            }
            if (cas === 'logo-off') dit(!!f && f.navs.length === 2 && f.navs.every((n) => n.allume === '0'), `${ou} L2 : la feuille liste les navigateurs, éteints`, f);
            await pg.screenshot({ path: path.join(SORTIE, `${cas}-${vue.nom}-feuille.png`) });
          }
        } else if (cas === 'avatar') {
          // A : la pastille d'état du haut montre la PHOTO du compte Vinted ouvert (pas seulement son initiale) ; sans photo, l'initiale.
          const uid = J.COMPTES[0].uid, login = J.COMPTES[0].login;
          await pg.route(/harvest_\*_profile|harvest_%2A_profile/, (rt) => rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': '0-0/1' },
            body: JSON.stringify([{ id: 'harvest_' + uid + '_profile', th: [{ type: 'thumb100', url: 'https://images1.vinted.net/t/banc-avatar/100x100/avatar.jpeg' }] }]) }));
          await pg.addInitScript(PONT_MINI, { version: EXT_ATTENDUE, uid, login });
          await pg.reload(); await P.pret(pg);
          await pg.waitForFunction(() => [...document.querySelectorAll('[data-etat-actions]')].some((e) => e.getClientRects().length && e.getAttribute('data-etat-actions') === 'ok'), null, { timeout: 15000 }).catch(() => {});
          await pg.waitForTimeout(2500);
          const a = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-etat-actions]')].find((e) => e.getClientRects().length); if (!b) return null;
            const av = b.querySelector('.vrm-etat-avatar'); const img = av && av.querySelector('img'); const r = av && av.getBoundingClientRect(); const ri = img && img.getBoundingClientRect();
            return { niveau: b.getAttribute('data-etat-actions'), photo: !!img && img.complete && img.naturalWidth > 0, src: img ? img.getAttribute('src') : '', w: r ? r.width : 0, wi: ri ? ri.width : 0, hi: ri ? ri.height : 0, initiale: !!(av && av.querySelector('.vrm-etat-initiale')) }; });
          r.avatar = a;
          await pg.screenshot({ path: path.join(SORTIE, `${cas}-${vue.nom}.png`) });
          if (a) await pg.screenshot({ path: path.join(SORTIE, `${cas}-${vue.nom}-zoom.png`), clip: await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-etat-actions]')].find((e) => e.getClientRects().length).getBoundingClientRect(); return { x: Math.max(0, b.x - 12), y: Math.max(0, b.y - 12), width: b.width + 24, height: b.height + 24 }; }) }).catch(() => {});
          dit(!!a && a.niveau === 'ok', `${ou} A1 : la pastille d'état voit le compte Vinted ouvert`, a);
          dit(!!a && a.photo && /banc-avatar/.test(a.src) && !a.initiale, `${ou} A2 : la pastille montre la PHOTO du compte, pas l'initiale`, a);
          dit(!!a && a.photo && Math.abs(a.wi - a.w) <= 1 && Math.abs(a.hi - a.w) <= 1, `${ou} A3 : la photo remplit le rond (± 1 px)`, a);
        } else if (cas === 'filtre') {
          // F : UN filtre — la plateforme d'abord, puis les comptes de la plateforme choisie, sans marque répétée ; choisie = tuile
          // éclaircie + diode (jamais la capsule blanche).
          const tel = vue.W < 600;
          const toucher = async (sel) => { const l = pg.locator(sel).filter({ visible: true }).first(); if (!(await l.count())) return false; await (tel ? l.tap() : l.click()).catch(() => {}); await pg.waitForTimeout(700); return true; };
          if (tel) {
            await toucher('[data-ad-v4-rond-filtres]');
            await pg.waitForSelector('[data-af-feuille]', { timeout: 8000 }).catch(() => {});
            await pg.waitForTimeout(600);
            await pg.screenshot({ path: path.join(SORTIE, `${cas}-${vue.nom}-1.png`) });
            const avant = await pg.evaluate(() => ({ sectionCompte: !!document.querySelector('[data-af-feuille] [data-af-section="compte"]'), comptes: [...document.querySelectorAll('[data-af-feuille] [data-af-compte]')].filter((x) => x.getClientRects().length).length }));
            dit(!avant.sectionCompte && avant.comptes === 0, `${ou} F1 : un seul filtre, la plateforme d'abord (aucun compte avant la plateforme)`, avant);
            await toucher('[data-af-feuille] [data-af-site="vinted"]');
            await pg.screenshot({ path: path.join(SORTIE, `${cas}-${vue.nom}-2.png`) });
            const apres = await pg.evaluate(() => { const l = [...document.querySelectorAll('[data-af-feuille] [data-af-compte]')].filter((x) => x.getClientRects().length);
              return { n: l.length, autres: l.filter((x) => x.getAttribute('data-af-compte-site') !== 'vinted').length, marques: l.filter((x) => x.querySelector('[data-marque-site]')).length }; });
            dit(apres.n >= 2 && !apres.autres && !apres.marques, `${ou} F2 : Vinted choisi ⇒ ses comptes seulement, sans marque répétée`, apres);
            const f = await fondDe(pg, '[data-af-feuille] [data-af-site="vinted"]');
            dit(!!f && f.couches > 0 && f.L < 0.35 && f.diode && f.rayon >= 9 && f.rayon <= 12, `${ou} F3 : choisie = tuile éclaircie + diode, rayon 10–12 (pas de capsule blanche)`, f);
            // F5 : TOUTE la feuille en tuiles (Marque, Taille, Couleur comme Plateforme) : aucune capsule ; la marque choisie = tuile + diode ;
            // le bouton plein du bas en rayon ≤ 12.
            await toucher('[data-af-feuille] [data-af-liste="marque"] .n-af-puce');
            await pg.screenshot({ path: path.join(SORTIE, `${cas}-${vue.nom}-3.png`) });
            const tuiles = await pg.evaluate(() => { const l = [...document.querySelectorAll('[data-af-feuille] .n-af-puce')].filter((x) => x.getClientRects().length);
              const ray = (x) => { const b = getComputedStyle(x, '::before'); return b.content !== 'none' ? parseFloat(b.borderTopLeftRadius) : parseFloat(getComputedStyle(x).borderTopLeftRadius); };
              const v = [...document.querySelectorAll('[data-ad-v4-voir]')].find((x) => x.getClientRects().length);
              return { n: l.length, capsules: l.filter((x) => ray(x) > 12).map((x) => x.textContent.trim().slice(0, 16)).slice(0, 5), voir: v ? parseFloat(getComputedStyle(v).borderTopLeftRadius) : null }; });
            dit(tuiles.n >= 10 && !tuiles.capsules.length, `${ou} F5 : les ${tuiles.n} puces de la feuille (Marque, Taille, Couleur…) en tuiles de rayon ≤ 12, aucune capsule`, tuiles);
            dit(tuiles.voir != null && tuiles.voir <= 12, `${ou} F5 : « Voir N annonces » en rayon ≤ 12 (pas de capsule ; le rayon unique du bouton plein, audit-bouton-plein)`, tuiles.voir);
            // (21 déc.) Le rayon du bouton plein (« Voir N annonces ») : UN rayon pour tous, tenu par audit-bouton-plein et le banc bouton-plein.
            // F6 (21 déc., le cas vu sur la feuille : « New 47 » ET « New Balance 12 ») : une marque n'est jamais le PREMIER MOT d'une
            // autre marque de la liste (« New » à côté de « New Balance ») ; et « New Balance » est bien là (la base en porte).
            const marquesF = await pg.evaluate(() => [...document.querySelectorAll('[data-af-feuille] [data-af-liste="marque"] .n-af-puce[data-af-valeur]')]
              .filter((x) => x.getAttribute('data-af-valeur') !== '__nr').map((x) => (x.querySelector('.n-af-puce-t') || x).textContent.trim()));
            const coupees = marquesF.filter((m) => marquesF.some((o) => o !== m && o.toLowerCase().startsWith(m.toLowerCase() + ' ')));
            dit(marquesF.some((m) => /^new balance$/i.test(m)) && !coupees.length, `${ou} F6 : aucune marque coupée au premier mot (« New » à côté de « New Balance »)`, { marquesF, coupees });
            const fm = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-af-feuille] [data-af-liste="marque"] .n-af-puce.on')].find((x) => x.getClientRects().length); if (!e) return null;
              const b = getComputedStyle(e, '::before'), d = getComputedStyle(e, '::after'); const m = (b.backgroundColor.match(/[\d.]+/g) || []).map(Number); const lum = (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255;
              return { lum, rayon: parseFloat(b.borderTopLeftRadius), diode: d.content !== 'none' && parseFloat(d.width) > 0 && parseFloat(d.width) <= 8 }; });
            dit(!!fm && fm.lum < 0.6 && fm.diode && fm.rayon >= 9 && fm.rayon <= 12, `${ou} F5 : la marque choisie = tuile éclaircie + diode (jamais pleine de blanc)`, fm);
          } else {
            await pg.waitForSelector('[data-fsc="annonces"] button[data-fsc-site="vinted"]', { state: 'visible', timeout: 15000 }).catch(() => {});
            await toucher('[data-fsc="annonces"] button[data-fsc-site="vinted"]');
            await pg.screenshot({ path: path.join(SORTIE, `${cas}-${vue.nom}-1.png`) });
            const f = await fondDe(pg, '[data-fsc="annonces"] button[data-fsc-site="vinted"]');
            dit(!!f && f.couches > 0 && f.L < 0.35 && f.diode && f.rayon >= 9 && f.rayon <= 12, `${ou} F3 : choisie = tuile éclaircie + diode, rayon 10–12 (pas de capsule blanche)`, f);
            await f4(pg, ou);
            await toucher('[data-fsc="annonces"] [data-fsc-ouvrir="comptes"]');
            await pg.screenshot({ path: path.join(SORTIE, `${cas}-${vue.nom}-2.png`) });
            const c = await pg.evaluate(() => { const fe = [...document.querySelectorAll('[data-fsc-feuille="comptes"]')].find((x) => x.getClientRects().length); if (!fe) return null;
              const l = [...fe.querySelectorAll('[data-fsc-compte]')]; return { n: l.length, autres: l.filter((x) => !/^vinted:/.test(x.getAttribute('data-fsc-compte'))).length, marques: l.filter((x) => x.querySelector('[data-marque-site]')).length }; });
            dit(!!c && c.n >= 2 && !c.autres && !c.marques, `${ou} F2 : Vinted choisi ⇒ « Comptes » ne montre que ses comptes, sans marque répétée`, c);
          }
        } else {
          if (cas === 'stock') { await pg.evaluate(() => window.scrollTo(0, 0)); }
          const M = await pg.evaluate(releverMarques);
          r.marques = M.marques;
          await pg.screenshot({ path: path.join(SORTIE, `${cas}-${vue.nom}.png`) });
          jugerMarques(ou, M);
          if (vue.W >= 600) await f4(pg, ou);
        }
        r.erreurs = o.erreurs;
        dit(!o.erreurs.length, `${ou} : aucune erreur de page`, o.erreurs.slice(0, 3));
        rapport.push(r);
      } catch (e) { dit(false, `${ou} : rendu`, String(e && e.message || e).slice(0, 300)); }
      finally { if (o) await o.ctx.close().catch(() => {}); }
    }
  }
  await nav.close(); P.srv.close();
  fs.writeFileSync(path.join(SORTIE, 'rapport.json'), JSON.stringify(rapport, null, 1));
  console.log(`\n${verts} vert(s), ${rouges} rouge(s) — captures : ${SORTIE}`);
  process.exit(rouges ? 1 : 0);
})();
