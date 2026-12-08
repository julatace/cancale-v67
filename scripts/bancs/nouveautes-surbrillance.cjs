// ════════════════════════════════════════════════════════════════════════════
//  BANC « nouveautes-surbrillance » (8 déc.) — Julien : « quand on arrive sur VRM, le pop-up qui informe ce qui a été
//  ajouté depuis la dernière fois […] quand on clique sur le pop-up ça nous redirige, peu importe de quoi il parle, sur
//  l'info qu'il dit ; je veux que ce qui a été ajouté soit entouré en surbrillance ».
//  (8 déc., le soir — Julien : « Le pop-up, c'est vraiment de la grosse merde, ne le mettez pas. Je fais les petits pop-up
//  tout simples qu'on a qui arrivent en haut de l'écran, un peu comme les iPhones. ») La feuille « Nouveau » et la carte
//  d'explication sont RETIRÉES : une petite île en haut (src/natif/ile.js) par nouveauté À CIBLE.
//  Base INVENTÉE (harnais `_ux-harnais.cjs`, rien ne sort), le vrai `dist/`. Pour chaque largeur et thème, une page neuve
//  par nouveauté jouée :
//   S0  AUCUNE feuille « Nouveau » à l'ouverture (`[data-ux-nouveau]`) — rouge sur l'ancien `main`, où elle s'ouvrait ;
//   S1  UNE île en haut (≤ 20 % de la hauteur), la sienne (`data-ux-nouveau-ile`), qu'on peut toucher (`data-n-ile-ouvrir`) ;
//   S2  l'île touchée ouvre SON écran (`.vrm-main[data-ecran]` = son `tab`) ;
//   S3  un élément visible porte la cible et l'état est « trouve » ; le nombre d'éléments entourés
//       (`[data-vrm-surbrillance=<id>]`) = le nombre que publie l'écran (`data-vrm-surbrillance-n`) = le nombre d'éléments
//       VISIBLES qui portent la cible (par attribut, jamais par texte) ; ≥ 1 ;
//   S4  chaque élément entouré porte la cible (identité) ; aucun autre élément de la page n'est entouré ;
//   S5  le premier élément entouré est DANS l'écran visible ;
//   S6  anneau ardoise (outline 2 px, ni orange ni rouge), rogné par AUCUNE carte (overflow) ; réduit ⇒ aucune animation ;
//   S7  un toucher sur l'élément entouré efface tout ; « vu » rangé ; rechargée : ni île ni feuille, rien d'entouré ;
//   S9  l'anneau se VOIT à l'écran : pixels de sa couleur autour de l'élément, avec lui vs sans lui (ni rogné ni couvert).
//  LA FILE (F0–F2) : trois nouveautés à cible et une sans : aucune feuille, une île à la fois, chacune une fois, la
//  sans-cible jamais.
//  `BANC_DIST` (un autre build), `BANC_RACINE`, `LARGEURS=390,1512`, `THEMES=sombre,clair`, `GROUPES`, `FILE`, `SANS_FILE`,
//  `SANS_REDUIT`, `SHOTS=<dossier>` (l'île, puis l'écran entouré), `VIDEO=<dossier>` (un film 390 sombre : l'île descend,
//  le toucher, le défilement, l'anneau). Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), url = require('url');
const H = require('./_ux-harnais.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const RACINE = process.env.BANC_RACINE || path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT) || (5210 + Math.floor(Math.random() * 200));
const SHOTS = process.env.SHOTS || '';
const VIDEO = process.env.VIDEO || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
// Une nouveauté par page (`;` entre deux pages, `,` pour en jouer plusieurs sur la même) : une cible à DEUX éléments (Ventes),
// une à un élément (Messages › Favoris), une sur Mes comptes (rien de Kops lu : la rangée « VRM Kops » seule). La FILE
// (`FILE`) : trois nouveautés à cible et une sans, sur une page — une île à la fois, la sans-cible jamais.
const GROUPES = String(process.env.GROUPES || 'ventes-envoyer-juste;favoris-modeles;kops-copieur').split(';').map((g) => g.split(',').map((x) => x.trim()).filter(Boolean)).filter((g) => g.length);
const FILE = String(process.env.FILE || 'ventes-envoyer-juste,favoris-modeles,kops-copieur,nouveautes-surbrillance').split(',').map((x) => x.trim()).filter(Boolean);
let IDS = [];
let ko = 0, ok = 0; const rouges = [];
const dit = (bon, quoi, det) => { if (bon) ok++; else { ko++; rouges.push(quoi); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le banc a pu jouer', String(e && e.message || e).slice(0, 300)); } };
const iso = H.iso;
const AIDES_OFF = { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} };

// La base : toutes les nouveautés vues et la feuille déjà montrée, SAUF celles jouées.
let TOUTES = [];
const base = (ids) => {
  const deja = TOUTES.filter((n) => !ids.includes(n.id)).map((n) => n.id);
  return { lignes: [H.MAIN({ vrm_aides_accueil: AIDES_OFF, vrm_nouveau_feuille: { ids: deja, at: iso(1) }, vrm_nouveautes_vues: { vues: Object.fromEntries(deja.map((id) => [id, iso(1)])) } })], comptes: H.COMPTE, panne: null };
};

// Ce que la page dit de la surbrillance, et ce qu'elle DEVRAIT entourer (la cible, par attribut).
const sonde = (pg, id, cible) => pg.evaluate(([id, cible]) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (s.display === 'none' || s.visibility === 'hidden') return false; } return !e.closest('[inert]'); };
  const m = document.querySelector(`[data-vrm-surbrillance-etat][data-vrm-surbrillance-id="${id}"]`);
  const entoures = [...document.querySelectorAll('[data-vrm-surbrillance]')];
  const a = entoures.filter((e) => e.getAttribute('data-vrm-surbrillance') === id);
  const attendus = cible ? [...document.querySelectorAll(cible)].filter(vis) : [];
  const p = a[0]; let dedans = false, style = null;
  if (p) {
    const r = p.getBoundingClientRect(); const H = window.innerHeight, W = window.innerWidth;
    dedans = r.top >= 0 && r.top < H - 40 && r.left >= -1 && r.left < W && r.bottom > 0;
    const s = getComputedStyle(p); style = { ow: s.outlineWidth, os: s.outlineStyle, oc: s.outlineColor, oo: s.outlineOffset, anim: s.animationName, dedans: p.hasAttribute('data-vrm-surbrillance-dedans') };
    // Rognée ⇒ l'anneau est le calque ::after par-dessus l'élément : c'est lui qu'on lit.
    if (style.dedans) { const a = getComputedStyle(p, '::after'); Object.assign(style, { ow: a.borderTopWidth, os: a.borderTopStyle, oc: a.borderTopColor, oo: '-' + a.top, anim: a.animationName, pos: a.position, z: a.zIndex }); }
    // S6 · l'anneau se VOIT : son tour (décalage + épaisseur, ≥ 0 si dehors) n'est rogné par aucune carte (overflow).
    const tour = style.dedans ? 0 : parseFloat(s.outlineOffset) + parseFloat(s.outlineWidth);
    style.coupe = [];
    if (tour > 0) for (let q = p.parentElement; q && q !== document.body; q = q.parentElement) {
      if (q.classList.contains('vrm-main')) break;
      const t = getComputedStyle(q); if (t.overflowX === 'visible' && t.overflowY === 'visible') continue;
      const b = q.getBoundingClientRect();
      if (r.left - tour < b.left - 0.5 || r.right + tour > b.right + 0.5 || r.top - tour < b.top - 0.5 || r.bottom + tour > b.bottom + 0.5) style.coupe.push(q.className || q.tagName);
    }
  }
  return { etat: m ? m.getAttribute('data-vrm-surbrillance-etat') : null, n: m ? Number(m.getAttribute('data-vrm-surbrillance-n')) : null,
    nEntoures: a.length, autres: entoures.length - a.length, nAttendus: attendus.length, tousCible: cible ? a.every((e) => e.matches(cible)) : true,
    memes: attendus.every((e) => e.getAttribute('data-vrm-surbrillance') === id), dedans, style,
    ecran: (document.querySelector('.vrm-main[data-ecran]') || { getAttribute: () => '' }).getAttribute('data-ecran') };
}, [id, cible]);
// L'écran où un `tab` mène (la coque range certains écrans sous un autre : Favoris est un segment de Messages).
const ECRAN_DE = { favoris: 'messages' };
const rgb = (c) => (String(c).match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
const ardoise = (c) => { const [r, g, b] = rgb(c); return b >= r && b >= g - 4 && !(r > 180 && g < 150); };   // bleuté-gris : ni orange ni rouge

// PNG (RGBA 8 bits, non entrelacé — ce que Chromium rend) ⇒ pixels, sans dépendance.
function lirePng(buf) {
  const zlib = require('zlib'); let o = 8, w = 0, h = 0, ct = 6; const idat = [];
  while (o < buf.length) { const n = buf.readUInt32BE(o), t = buf.toString('ascii', o + 4, o + 8), d = buf.slice(o + 8, o + 8 + n);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } else if (t === 'IDAT') idat.push(d); else if (t === 'IEND') break; o += 12 + n; }
  const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), st = w * bpp, px = Buffer.alloc(h * st);
  for (let y = 0; y < h; y++) { const f = raw[y * (st + 1)], li = raw.slice(y * (st + 1) + 1, (y + 1) * (st + 1));
    for (let x = 0; x < st; x++) { const a = x >= bpp ? px[y * st + x - bpp] : 0, b = y ? px[(y - 1) * st + x] : 0, c = x >= bpp && y ? px[(y - 1) * st + x - bpp] : 0; let v = li[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1; else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[y * st + x] = v & 255; } }
  return { w, h, bpp, px };
}
async function anneauVu(pg, id) {
  const z = await pg.evaluate((id) => { const e = document.querySelector(`[data-vrm-surbrillance="${id}"]`); if (!e) return null;
    const r = e.getBoundingClientRect(); const c = getComputedStyle(document.documentElement).getPropertyValue('--vrm-surb').trim();
    return { x: Math.max(0, r.left - 6), y: Math.max(0, r.top - 6), w: Math.min(window.innerWidth, r.right + 6) - Math.max(0, r.left - 6), h: Math.min(window.innerHeight, r.bottom + 6) - Math.max(0, r.top - 6), c, per: 2 * (r.width + r.height) }; }, id);
  if (!z || z.w < 4 || z.h < 4) return null;
  const hex = z.c.replace('#', ''); const ref = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const compte = (b) => { const { w, h, bpp, px } = lirePng(b); let n = 0; for (let i = 0; i < w * h; i++) { const d = Math.abs(px[i * bpp] - ref[0]) + Math.abs(px[i * bpp + 1] - ref[1]) + Math.abs(px[i * bpp + 2] - ref[2]); if (d <= 36) n++; } return n; };
  const clip = { x: z.x, y: z.y, width: z.w, height: z.h };
  const avec = compte(await pg.screenshot({ clip }));
  // Sans lui : une feuille de style qui l'éteint (le composant repose ses attributs à chaque passe : on n'y touche pas).
  await pg.evaluate(() => { const st = document.createElement('style'); st.id = 'banc-sans-anneau'; st.textContent = 'html:root:root:root:root:root body [data-vrm-surbrillance], html:root:root:root:root:root body [data-vrm-surbrillance][data-vrm-surbrillance-dedans] { outline: none !important; box-shadow: none !important; } html:root:root:root:root:root body [data-vrm-surbrillance]::after, html:root:root:root:root:root body [data-vrm-surbrillance][data-vrm-surbrillance-dedans]::after { display: none !important; }'; document.head.appendChild(st); });
  await pg.waitForTimeout(120);
  const sans = compte(await pg.screenshot({ clip }));
  await pg.evaluate(() => { const st = document.getElementById('banc-sans-anneau'); if (st) st.remove(); });
  // Un trait de 2 px sur le tour : au moins la moitié du périmètre (×2 px) en plus.
  return { avec, sans, gain: avec - sans, attendu: Math.round(z.per * 0.5 * 2 * 0.5), couleur: z.c };
}

async function uneLigne(nav, W, th, n, { video = false, reduit = false, groupe } = {}) {
  IDS = groupe;
  const T = `[${W} ${th}${reduit ? ' réduit' : ''} · ${n.id}]`;
  const b0 = base(IDS);
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: b0, tab: 'journee', creeLe: iso(30), reduit, ...(video ? { video } : {}) });
  // Le harnais n'applique pas l'écriture de `main` (PATCH id=eq.main, corps sans id) : le banc la range, pour qu'une page
  // rechargée relise ce que l'app a écrit (« vu », « montrée ») — sinon S7 jugerait un nuage qui n'a rien reçu.
  await o.pg.route('**/rest/v1/app_data**', async (route) => {
    const r = route.request();
    if (r.method() === 'PATCH' && /id=eq\.main(&|$)/.test(decodeURIComponent(r.url()))) {
      try { const c = JSON.parse(r.postData() || 'null'); const m = b0.lignes.find((l) => l.id === 'main'); if (c && c.data && typeof c.data === 'object' && m) m.data = c.data; } catch (_) {}
    }
    return route.fallback();
  });
  try {
    // S0 · AUCUNE feuille « Nouveau » (refusée par Julien le 8 déc.) — jugée pendant toute l'attente de l'île, puis 1,5 s après.
    let feuille = 0;
    const regarde = () => o.pg.evaluate(() => ({ f: [...document.querySelectorAll('[data-ux-nouveau]')].filter((e) => e.getClientRects().length).length,
      iles: [...document.querySelectorAll('.n-ile')].filter((e) => e.getClientRects().length).map((e) => ({ id: e.getAttribute('data-ux-nouveau-ile') || '', phase: e.getAttribute('data-n-ile-phase'), ouvrir: e.getAttribute('data-n-ile-ouvrir'), top: Math.round(e.getBoundingClientRect().top), h: window.innerHeight })) }));
    const vue = await H.attendre(o.pg, async () => { const x = await regarde(); feuille = Math.max(feuille, x.f); return x.iles.some((i) => i.id === n.id && i.phase === 'ouvert'); }, 22000);
    await o.pg.waitForTimeout(900);   // l'île finie de descendre (la capture)
    const x = await regarde(); feuille = Math.max(feuille, x.f);
    dit(feuille === 0, `${T} S0 aucune feuille « Nouveau » à l'ouverture (refusée le 8 déc.)`, { feuille });
    // S1 · UNE petite île en haut, la sienne, qu'on peut toucher.
    const ile = x.iles.find((i) => i.id === n.id);
    dit(vue && x.iles.length === 1 && !!ile && ile.ouvrir === '1' && ile.top >= 0 && ile.top < 0.2 * ile.h, `${T} S1 une île en haut (une à la fois) : la nouveauté, à toucher`, x.iles);
    if (!ile) return;
    await capture(o.pg, `${W}-${th}-1-ile-${n.id}`);
    if (video) await o.pg.waitForTimeout(900);
    const t = o.pg.locator(`[data-ux-nouveau-ile="${n.id}"] .n-ile-toucher`).first();
    await t.click({ timeout: 8000 }).catch(async () => { const b = await t.boundingBox(); if (b) await o.pg.mouse.click(b.x + b.width / 2, b.y + b.height / 2); });
    const cible = n.cible || null;
    await H.attendre(o.pg, async () => (await sonde(o.pg, n.id, cible)).etat === 'trouve', 16000);
    await o.pg.waitForTimeout(reduit ? 300 : 1300);   // le défilement doux
    const s = await sonde(o.pg, n.id, cible);
    dit(s.ecran === (ECRAN_DE[n.tab] || n.tab), `${T} S2 l'écran de la nouveauté s'ouvre (${n.tab})`, s.ecran);
    dit(s.nAttendus > 0 && s.etat === 'trouve' && s.nEntoures >= 1 && s.nEntoures === s.n && s.nEntoures === s.nAttendus && s.memes, `${T} S3 entourés = publiés = éléments de la cible (${s.nEntoures}/${s.n}/${s.nAttendus})`, s);
    dit(s.autres === 0 && s.tousCible, `${T} S4 seuls les éléments de la cible (identité) sont entourés`, s);
    dit(s.dedans, `${T} S5 le premier élément entouré est dans l'écran`, s);
    dit(!!s.style && parseFloat(s.style.ow) >= 2 && s.style.os === 'solid' && ardoise(s.style.oc) && s.style.coupe.length === 0 && (reduit ? s.style.anim === 'none' : true), `${T} S6 anneau ardoise, rogné par aucune carte${reduit ? ', aucune animation' : ''}`, s.style);
    // S9 · l'anneau se VOIT À L'ÉCRAN (pixels, pas le style) : autour du premier élément entouré, les pixels de la couleur de
    // l'anneau sont bien plus nombreux AVEC lui que sans lui (mêmes pixels, attributs ôtés le temps d'une capture). Un anneau
    // rogné par une carte, ou couvert par le fond d'un enfant, ne passe pas.
    if (!reduit) await o.pg.waitForTimeout(1800);   // les deux battements finis : l'anneau au repos
    const vu9 = await anneauVu(o.pg, n.id);
    dit(vu9 && vu9.gain >= vu9.attendu, `${T} S9 l'anneau se voit à l'écran (pixels)`, vu9);
    await capture(o.pg, `${W}-${th}-2-ecran-${n.id}`);
    if (video) await o.pg.waitForTimeout(1500);
    // S7 : le toucher sur l'élément efface ; rechargée, plus rien (ni île ni feuille).
    await o.pg.locator(`[data-vrm-surbrillance="${n.id}"]`).first().dispatchEvent('pointerdown').catch(() => {});
    await o.pg.waitForTimeout(500);
    const apres = await o.pg.evaluate(() => document.querySelectorAll('[data-vrm-surbrillance]').length);
    // « vu » : la valeur que `save` range (localStorage, et la même au nuage) porte l'identité de la nouveauté ⇒ `nouveautesAVoir`
    // ne la propose plus (audit-quoi-de-neuf). ⚠️ Le harnais n'applique pas les PATCH de `main` (corps sans `id`) : une page
    // rechargée relirait l'ANCIEN `main` : la route ci-dessus range l'écriture.
    const vu = await o.pg.evaluate((id) => { try { const v = JSON.parse(localStorage.getItem('vrm_nouveautes_vues') || 'null'); return !!(v && v.vues && v.vues[id]); } catch (_) { return false; } }, n.id);
    await o.pg.reload({ waitUntil: 'domcontentloaded' });
    let revient = false; const fin = Date.now() + 11000;
    while (Date.now() < fin) { if (await o.pg.evaluate((id) => !!document.querySelector(`[data-ux-nouveau-ile="${id}"], [data-ux-nouveau]`), n.id)) { revient = true; break; } await o.pg.waitForTimeout(300); }
    const recharge = await o.pg.evaluate(() => document.querySelectorAll('[data-vrm-surbrillance]').length);
    dit(apres === 0 && vu && recharge === 0 && !revient, `${T} S7 touché ⇒ effacé ; « vu » rangé ; rechargée ⇒ ni île ni feuille, rien d'entouré`, { apres, vu, recharge, revient });
    if (process.env.DEBUG) console.log("écritures", JSON.stringify(o.journal.ecritures), await o.pg.evaluate(() => [localStorage.getItem("vrm_nouveautes_vues"), localStorage.getItem("vrm_nouveau_feuille")].join(" ¦ ").slice(0, 600)));
    dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  } finally {
    const v = o.pg.video && o.pg.video();
    await o.ctx.close();
    if (v && video) { try { const p = await v.path(); fs.renameSync(p, path.join(video, 'nouveautes-surbrillance-390-sombre.webm')); } catch (_) {} }
  }
}

// LA FILE : les îles passent une à une (jamais deux à l'écran), chaque nouveauté À CIBLE une fois, la sans-cible jamais,
// aucune feuille. 390 sombre.
async function laFile(nav, W = 390, th = 'sombre') {
  const T = `[${W} ${th} · file]`;
  IDS = FILE;
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: base(FILE), tab: 'journee', creeLe: iso(30) });
  try {
    const attendues = FILE.filter((id) => (TOUTES.find((n) => n.id === id) || {}).cible);
    const vues = []; let max = 0, feuille = 0; const fin = Date.now() + 45000;
    while (Date.now() < fin) {
      const x = await o.pg.evaluate(() => ({ f: [...document.querySelectorAll('[data-ux-nouveau]')].filter((e) => e.getClientRects().length).length,
        iles: [...document.querySelectorAll('.n-ile')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-ux-nouveau-ile') || '?') }));
      feuille = Math.max(feuille, x.f); max = Math.max(max, x.iles.length);
      for (const i of x.iles) if (i !== '?' && vues[vues.length - 1] !== i) vues.push(i);
      if (attendues.every((id) => vues.includes(id)) && !x.iles.length) break;
      await o.pg.waitForTimeout(200);
    }
    dit(feuille === 0, `${T} F0 aucune feuille « Nouveau »`, { feuille });
    dit(max <= 1, `${T} F1 une île à la fois`, { max });
    dit(vues.length === attendues.length && attendues.every((id) => vues.includes(id)), `${T} F2 chaque nouveauté à cible passe UNE fois, la sans-cible jamais`, { vues, attendues });
    dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  } finally { await o.ctx.close(); }
}

(async () => {
  const N = await import(url.pathToFileURL(path.join(RACINE, 'src', 'nouveautes.js')).href);
  TOUTES = N.NOUVEAUTES;
  const tous = [...new Set([...GROUPES.flat(), ...FILE])];
  const jouee = (id) => TOUTES.find((n) => n.id === id);
  dit(tous.every(jouee), `les nouveautés jouées existent (${tous.join(', ')})`, tous.filter((id) => !jouee(id)));
  const srv = H.serveur(DIST); await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const W of LARGEURS) for (const th of THEMES) for (const g of GROUPES) for (const id of g) if (jouee(id)) await essaie(`[${W} ${th} ${id}]`, () => uneLigne(nav, W, th, jouee(id), { groupe: g }));
    if (!process.env.SANS_FILE) await essaie('[file]', () => laFile(nav));
    // prefers-reduced-motion : la première nouveauté, 390 sombre.
    const g0 = GROUPES[0], c = jouee(g0[0]);
    if (c && !process.env.SANS_REDUIT) await essaie('[réduit]', () => uneLigne(nav, 390, 'sombre', c, { reduit: true, groupe: g0 }));
    const film = jouee(process.env.FILM || 'favoris-modeles') || c;
    if (VIDEO && film) { fs.mkdirSync(VIDEO, { recursive: true }); await essaie('[film]', () => uneLigne(nav, 390, 'sombre', film, { video: VIDEO, groupe: [film.id] })); }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} OK · ${ko} KO`);
  if (ko) { console.log('Rouges :'); for (const r of rouges) console.log(' - ' + r); }
  process.exit(ko ? 1 : 0);
})();
