// ════════════════════════════════════════════════════════════════════════════
//  BANC « nouveautes-surbrillance » (8 déc.) — Julien : « quand on arrive sur VRM, le pop-up qui informe ce qui a été
//  ajouté depuis la dernière fois […] quand on clique sur le pop-up ça nous redirige, peu importe de quoi il parle, sur
//  l'info qu'il dit ; je veux que ce qui a été ajouté soit entouré en surbrillance ».
//  Base INVENTÉE (harnais `_ux-harnais.cjs`, rien ne sort), le vrai `dist/`. Pour chaque largeur et thème, et pour CHAQUE
//  ligne de la feuille « Nouveau » (data-ux-nouveau-ligne) — une page neuve par ligne, la feuille ne revient pas :
//   S1  la feuille montre exactement les nouveautés non vues attendues (même source que ses lignes : `feuilleNouveau`) ;
//   S2  la ligne touchée ouvre SON écran (`.vrm-main[data-ecran]` = son `tab`) ;
//   S3  ligne À CIBLE ⇒ un élément visible la porte et l'état est « trouve » (« Pas visible ici » = rouge) ; le nombre d'éléments entourés (`[data-vrm-surbrillance=<id>]`) = le nombre que
//       publie l'écran (`data-vrm-surbrillance-n`) = le nombre d'éléments VISIBLES qui portent la cible (par attribut,
//       jamais par texte) ; ≥ 1 ;  sans cible ⇒ état « absent » : la carte entourée dit la nouveauté ;
//   S4  chaque élément entouré porte la cible (identité) ; aucun autre élément de la page n'est entouré ;
//   S5  le premier élément entouré est DANS l'écran visible ;
//   S6  anneau ardoise (outline 2 px, ni orange ni rouge), rogné par AUCUNE carte (overflow) — sinon il ne se voit pas ; `prefers-reduced-motion` ⇒ aucune animation ;
//   S7  un toucher sur l'élément entouré efface tout ; rechargée, la page n'entoure plus rien (vue une fois) ;
//   S8  la carte (sans cible) est dans le flux : ni fixe ni absolue, aucun texte de l'écran sous elle.
//  `BANC_DIST` (un autre build), `LARGEURS=390,1512`, `THEMES=sombre,clair`, `SHOTS=<dossier>` (captures : la feuille,
//  puis l'écran entouré), `VIDEO=<dossier>` (un film 390 sombre : ouverture, feuille, toucher, défilement, surbrillance),
//  `IDS=a,b,c` (les nouveautés jouées ; défaut ci-dessous). Un banc ne meurt pas : il rapporte.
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
// Des FEUILLES jouées (`;` entre deux feuilles, `,` entre les lignes d'une feuille, 3 au plus) : une cible à DEUX éléments
// (Ventes), une à un élément (Messages › Favoris), une sur Mes comptes (rien de Kops lu : la rangée « VRM Kops » seule) —
// chaque ligne À CIBLE doit mener à un élément visible ; puis une nouveauté sans cible (la carte, dans le flux, sur Aujourd'hui).
const GROUPES = String(process.env.GROUPES || 'ventes-envoyer-juste,favoris-modeles,kops-copieur;nouveautes-surbrillance').split(';').map((g) => g.split(',').map((x) => x.trim()).filter(Boolean)).filter((g) => g.length);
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
  const attendus = cible ? [...document.querySelectorAll(cible)].filter((e) => vis(e) && !e.closest('[data-vrm-surbrillance-carte]')) : [];
  const p = a[0]; let dedans = false, style = null;
  if (p) {
    const r = p.getBoundingClientRect(); const H = window.innerHeight, W = window.innerWidth;
    dedans = r.top >= 0 && r.top < H - 40 && r.left >= -1 && r.left < W && r.bottom > 0;
    const s = getComputedStyle(p); style = { ow: s.outlineWidth, os: s.outlineStyle, oc: s.outlineColor, oo: s.outlineOffset, anim: s.animationName, dedans: p.hasAttribute('data-vrm-surbrillance-dedans') };
    // S6 · l'anneau se VOIT : son tour (décalage + épaisseur, ≥ 0 si dehors) n'est rogné par aucune carte (overflow).
    const tour = parseFloat(s.outlineOffset) + parseFloat(s.outlineWidth);
    style.coupe = [];
    if (tour > 0) for (let q = p.parentElement; q && q !== document.body; q = q.parentElement) {
      if (q.classList.contains('vrm-main')) break;
      const t = getComputedStyle(q); if (t.overflowX === 'visible' && t.overflowY === 'visible') continue;
      const b = q.getBoundingClientRect();
      if (r.left - tour < b.left - 0.5 || r.right + tour > b.right + 0.5 || r.top - tour < b.top - 0.5 || r.bottom + tour > b.bottom + 0.5) style.coupe.push(q.className || q.tagName);
    }
  }
  // S8 · la carte ne couvre rien : ni posée en fixe/absolu, ni sur un texte de l'écran (titre, rangée) hors d'elle.
  const k = document.querySelector(`[data-vrm-surbrillance-carte="${id}"]`); let couvre = null, posCarte = null;
  if (k) {
    posCarte = getComputedStyle(k).position; const rk = k.getBoundingClientRect(); couvre = [];
    for (const e of document.querySelectorAll('.vrm-main *')) {
      if (k.contains(e) || e.contains(k) || !vis(e)) continue;
      if (![...e.childNodes].some((t) => t.nodeType === 3 && t.textContent.trim())) continue;
      let f = e, fixe = false; while (f && f !== document.body) { const ps = getComputedStyle(f).position; if (ps === 'fixed' || ps === 'sticky') { fixe = true; break; } f = f.parentElement; }
      if (fixe) continue;
      const r = e.getBoundingClientRect();
      const ix = Math.min(r.right, rk.right) - Math.max(r.left, rk.left), iy = Math.min(r.bottom, rk.bottom) - Math.max(r.top, rk.top);
      if (ix > 2 && iy > 2) couvre.push((e.textContent || '').trim().slice(0, 30));
    }
  }
  return { couvre, posCarte, etat: m ? m.getAttribute('data-vrm-surbrillance-etat') : null, n: m ? Number(m.getAttribute('data-vrm-surbrillance-n')) : null,
    nEntoures: a.length, autres: entoures.length - a.length, nAttendus: attendus.length, tousCible: cible ? a.every((e) => e.matches(cible)) : true,
    memes: attendus.every((e) => e.getAttribute('data-vrm-surbrillance') === id), carte: !!document.querySelector(`[data-vrm-surbrillance-carte="${id}"]`), absentDit: !!document.querySelector(`[data-vrm-surbrillance-carte="${id}"] [data-vrm-surbrillance-absent]`), dedans, style,
    ecran: (document.querySelector('.vrm-main[data-ecran]') || { getAttribute: () => '' }).getAttribute('data-ecran') };
}, [id, cible]);
// L'écran où un `tab` mène (la coque range certains écrans sous un autre : Favoris est un segment de Messages).
const ECRAN_DE = { favoris: 'messages' };
const rgb = (c) => (String(c).match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
const ardoise = (c) => { const [r, g, b] = rgb(c); return b >= r && b >= g - 4 && !(r > 180 && g < 150); };   // bleuté-gris : ni orange ni rouge

async function uneLigne(nav, W, th, n, { video = false, reduit = false, groupe } = {}) {
  IDS = groupe;
  const T = `[${W} ${th}${reduit ? ' réduit' : ''} · ${n.id}]`;
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: base(IDS), tab: 'journee', creeLe: iso(30), reduit, ...(video ? { video } : {}) });
  try {
    const vue = await H.attendre(o.pg, async () => (await o.pg.evaluate(() => document.querySelectorAll('[data-ux-nouveau-ligne]').length)) > 0, 20000);
    const lignes = await o.pg.evaluate(() => [...document.querySelectorAll('[data-ux-nouveau-ligne]')].map((e) => e.getAttribute('data-ux-nouveau-ligne')));
    const nFeuille = await o.pg.evaluate(() => Number((document.querySelector('[data-ux-nouveau]') || { getAttribute: () => NaN }).getAttribute('data-ux-nouveau')));
    dit(vue && nFeuille === lignes.length && lignes.length === Math.min(3, IDS.length) && lignes.every((x) => IDS.includes(x)), `${T} S1 la feuille « Nouveau » : ${lignes.length} lignes = son nombre = les nouveautés non vues`, { lignes, nFeuille });
    if (!lignes.includes(n.id)) { dit(false, `${T} la ligne est dans la feuille`, lignes); return; }
    await o.pg.waitForTimeout(700);
    await capture(o.pg, `${W}-${th}-1-feuille-${n.id}`);
    const ligne = o.pg.locator(`[data-ux-nouveau-ligne="${n.id}"]`).first();
    await ligne.click({ timeout: 12000 }).catch(async () => { const b = await ligne.boundingBox(); if (b) await o.pg.mouse.click(b.x + b.width / 2, b.y + b.height / 2); });
    const cible = n.cible || null;
    await H.attendre(o.pg, async () => { const s = await sonde(o.pg, n.id, cible); return s.etat === 'trouve' || s.etat === 'absent'; }, 16000);
    await o.pg.waitForTimeout(reduit ? 300 : 1300);   // le défilement doux
    const s = await sonde(o.pg, n.id, cible);
    dit(s.ecran === (ECRAN_DE[n.tab] || n.tab), `${T} S2 l'écran de la nouveauté s'ouvre (${n.tab})`, s.ecran);
    if (cible) {
      // (8 déc., revue) une ligne À CIBLE mène à ce qu'elle annonce : la carte « Pas visible ici » n'est plus une réussite.
      dit(s.nAttendus > 0 && s.etat === 'trouve' && s.nEntoures >= 1 && s.nEntoures === s.n && s.nEntoures === s.nAttendus && s.memes, `${T} S3 entourés = publiés = éléments de la cible (${s.nEntoures}/${s.n}/${s.nAttendus})`, s);
    } else {
      dit(s.etat === 'absent' && s.carte && s.nEntoures === 1, `${T} S3 sans cible : la carte entourée dit la nouveauté`, s);
      dit(s.posCarte !== 'fixed' && s.posCarte !== 'absolute' && Array.isArray(s.couvre) && s.couvre.length === 0, `${T} S8 la carte est dans le flux, elle ne couvre aucun texte de l'écran`, { pos: s.posCarte, couvre: s.couvre });
    }
    dit(s.autres === 0 && (s.etat === 'trouve' ? s.tousCible : s.nEntoures === 1 && s.carte), `${T} S4 seuls les éléments de la cible (identité) sont entourés${s.etat === 'absent' ? ' — ici la carte seule' : ''}`, s);
    dit(s.dedans, `${T} S5 le premier élément entouré est dans l'écran`, s);
    dit(!!s.style && parseFloat(s.style.ow) >= 2 && s.style.os === 'solid' && ardoise(s.style.oc) && s.style.coupe.length === 0 && (reduit ? s.style.anim === 'none' : true), `${T} S6 anneau ardoise, rogné par aucune carte${reduit ? ', aucune animation' : ''}`, s.style);
    await capture(o.pg, `${W}-${th}-2-ecran-${n.id}`);
    if (video) await o.pg.waitForTimeout(1500);
    // S7 : le toucher sur l'élément (ou « OK » de la carte) efface ; rechargée, plus rien.
    if (s.etat === 'trouve') await o.pg.locator(`[data-vrm-surbrillance="${n.id}"]`).first().dispatchEvent('pointerdown').catch(() => {});
    else await o.pg.locator('[data-vrm-surbrillance-ok]').first().click().catch(() => {});
    await o.pg.waitForTimeout(500);
    const apres = await o.pg.evaluate(() => document.querySelectorAll('[data-vrm-surbrillance]').length);
    // « vu » : la valeur que `save` range (localStorage, et la même au nuage) porte l'identité de la nouveauté ⇒ `nouveautesAVoir`
    // ne la propose plus (audit-quoi-de-neuf). ⚠️ Le harnais n'applique pas les PATCH de `main` (corps sans `id`) : une page
    // rechargée relit l'ANCIEN `main` — la feuille peut y revenir ; on juge donc qu'aucune surbrillance ne revient seule.
    const vu = await o.pg.evaluate((id) => { try { const v = JSON.parse(localStorage.getItem('vrm_nouveautes_vues') || 'null'); return !!(v && v.vues && v.vues[id]); } catch (_) { return false; } }, n.id);
    await o.pg.reload({ waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(9000);
    const recharge = await o.pg.evaluate(() => document.querySelectorAll('[data-vrm-surbrillance]').length);
    dit(apres === 0 && vu && recharge === 0, `${T} S7 touché ⇒ effacé ; « vu » rangé ; rechargée ⇒ rien d'entouré`, { apres, vu, recharge });
    if (process.env.DEBUG) console.log("écritures", JSON.stringify(o.journal.ecritures), await o.pg.evaluate(() => [localStorage.getItem("vrm_nouveautes_vues"), localStorage.getItem("vrm_nouveau_feuille")].join(" ¦ ").slice(0, 600)));
    dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  } finally {
    const v = o.pg.video && o.pg.video();
    await o.ctx.close();
    if (v && video) { try { const p = await v.path(); fs.renameSync(p, path.join(video, 'nouveautes-surbrillance-390-sombre.webm')); } catch (_) {} }
  }
}

(async () => {
  const N = await import(url.pathToFileURL(path.join(RACINE, 'src', 'nouveautes.js')).href);
  TOUTES = N.NOUVEAUTES;
  const tous = GROUPES.flat();
  const jouee = (id) => TOUTES.find((n) => n.id === id);
  dit(tous.every(jouee), `les nouveautés jouées existent (${tous.join(', ')})`, tous.filter((id) => !jouee(id)));
  const srv = H.serveur(DIST); await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const W of LARGEURS) for (const th of THEMES) for (const g of GROUPES) for (const id of g) if (jouee(id)) await essaie(`[${W} ${th} ${id}]`, () => uneLigne(nav, W, th, jouee(id), { groupe: g }));
    // prefers-reduced-motion : la première ligne de la première feuille, 390 sombre.
    const g0 = GROUPES[0], c = jouee(g0[0]);
    if (c && !process.env.SANS_REDUIT) await essaie('[réduit]', () => uneLigne(nav, 390, 'sombre', c, { reduit: true, groupe: g0 }));
    if (VIDEO && c) { fs.mkdirSync(VIDEO, { recursive: true }); await essaie('[film]', () => uneLigne(nav, 390, 'sombre', c, { video: VIDEO, groupe: g0 })); }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} OK · ${ko} KO`);
  if (ko) { console.log('Rouges :'); for (const r of rouges) console.log(' - ' + r); }
  process.exit(ko ? 1 : 0);
})();
