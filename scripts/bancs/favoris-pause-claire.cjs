// ════════════════════════════════════════════════════════════════════════════
//  BANC « C'EST QUOI LA PAUSE » — LA FENÊTRE DES MESSAGES AUX FAVORIS ET LE PANNEAU (1er déc., ext. 5.473)
//
//  Julien (capture 10:01) : « En pause (Vinted) jusqu'à 10:15 » sous un gros bouton « Pause », trois « nike shox » identiques,
//  « 0 pas envoyés », pastilles vertes. Le VRAI vrm-ui.js + vrm-action.js (+ vrm-badge.js pour le panneau) sur une page
//  inventée, faux `chrome`, aucune donnée réelle. On juge (data-* et mesures) :
//   W1. envoi : « 3 sur 6 envoyés » une fois, aucun « 0 … » ; les trois messages du même article en UNE rangée « ×3 » ;
//   W2. pause de Vinted : la phrase ≤ 8 mots, l'heure de reprise, un compte à rebours, « Pourquoi ? » (code 429, palier,
//       « ce n'est pas ton bouton Pause », rien n'est perdu) ; AUCUN bouton « Pause » ; ce qui attend porte « En pause » ;
//   W3. pause par lui : « Reprendre » est le SEUL plein ;
//   W4. fin : ✓ Envoyé, aucune pastille verte ni orange (couleurs de l'app) ;
//   P1. panneau, fin d'envoi arrêtée pendant la pause : une ligne (vrai pluriel), « pendant la pause de Vinted » (jamais
//       « comme tu l'as demandé »), « Relancer les 3 » ;
//   W5. (5.476, `favorispage`) « Pourquoi ? » dit que VRM envoie PAR LA PAGE ; un refus reçu par la page pendant un favori est
//       dit comme tel (« La page de Vinted a reçu un refus (403) »), jamais « une lecture de ton compte » ;
//   G. cibles ≥ 44 px, contraste ≥ 4,5:1, aucune erreur — 1280 et 390, sombre et clair. Captures : BANC_CAPTURES.
//  `BANC_RACINE=<arbre d'avant>` : les captures « avant » (rouge attendu).
// ════════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const ICI = path.join(__dirname, '..', '..');
const RACINE = process.env.BANC_RACINE ? path.resolve(process.env.BANC_RACINE) : ICI;
const EXT = path.join(RACINE, 'vinted-sync-extension');
const lire = (f) => { try { return fs.readFileSync(path.join(EXT, f), 'utf8'); } catch (_) { return ''; } };
const UI = lire('vrm-ui.js'), MOTS = lire('vrm-mots.js'), BADGE = require('./_badge-source.cjs')(EXT, lire('vrm-badge.js')), ACTION = lire('vrm-action.js');
const VERSION = JSON.parse(lire('manifest.json')).version;
const SORTIE = process.env.BANC_CAPTURES ? path.resolve(process.env.BANC_CAPTURES) : path.join(__dirname, 'captures', 'favoris-pause-claire');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
const T0 = Date.now(), MIN = 60000;
const PHOTO = 'https://images1.vinted.net/t/banc/photo.webp';
const IMG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#9a9a9a"/><rect x="14" y="30" width="52" height="22" rx="8" fill="#3a3a3a"/></svg>');

// ── Les pages inventées ────────────────────────────────────────────────────────
const PAGE = {
  vinted: (nuit) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
    body{margin:0;font:15px/1.4 -apple-system,system-ui,sans-serif;background:${nuit ? '#121416' : '#fff'};color:${nuit ? '#e8e8e8' : '#171717'}}
    header{display:flex;align-items:center;gap:16px;height:64px;padding:0 24px;border-bottom:1px solid #8883}
    header b{font-size:26px;color:#007782;font-style:italic} header input{flex:1;max-width:520px;height:40px;border-radius:8px;border:0;background:${nuit ? '#24272a' : '#f2f2f2'};padding:0 12px}
    nav{display:flex;gap:28px;padding:12px 24px;color:${nuit ? '#bbb' : '#555'};border-bottom:1px solid #8882;overflow:hidden;white-space:nowrap}
    main{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:18px;padding:24px}
    .it{border-radius:6px}.it i{display:block;aspect-ratio:3/4;border-radius:6px;background:linear-gradient(160deg,#d9d4cc,#b7aea2)}.it p{margin:6px 0 0;font-size:13px}
    button.vinted{margin:24px;padding:10px 16px;border-radius:6px;border:0;background:#007782;color:#fff;font-size:15px}
  </style></head><body><header><b>Vinted</b><input placeholder="Rechercher des articles"></header><nav>Femmes Hommes Articles de créateurs Enfants Maison Électronique Livres</nav>
  <button class="vinted" id="cible" onclick="window.__clicPage=(window.__clicPage||0)+1">Bouton de la page</button>
  <main>${Array.from({ length: 12 }, (_, i) => `<div class="it"><i></i><p>Article inventé ${i + 1}<br><b>${20 + i},00 €</b></p></div>`).join('')}</main></body></html>`,
  leboncoin: (nuit) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;font:15px/1.4 system-ui,sans-serif;background:${nuit ? '#1a1a1a' : '#f4f6f7'};color:${nuit ? '#eee' : '#1a1a1a'}}header{height:64px;display:flex;align-items:center;padding:0 24px;background:${nuit ? '#222' : '#fff'}}header b{color:#ec5a13;font-size:24px}main{padding:24px}</style></head><body><header><b>leboncoin</b></header><main><h2>Mes annonces</h2><p>Page inventée pour le banc.</p></main></body></html>`,
  vestiaire: (nuit) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;font:15px/1.4 Georgia,serif;background:${nuit ? '#111' : '#fff'};color:${nuit ? '#eee' : '#111'}}header{height:64px;display:flex;align-items:center;justify-content:center;border-bottom:1px solid #8884;letter-spacing:.2em}main{padding:24px}</style></head><body><header>VESTIAIRE (banc)</header><main><h2>Mes articles</h2></main></body></html>`,
};

// ── Les états (inventés) ───────────────────────────────────────────────────────
const MAJ = { nouvelle: true, servie: '5.406.0', lien: 'https://vrm.center/VRM-Orion.xpi', moteur: 'firefox', origine: 'manuel' };
const baseVinted = (o = {}) => Object.assign({ ok: true, plateforme: 'vinted', capte: true, version: VERSION, code: VERSION, vrm: { ok: true, connecte: true, email: 'banc@exemple.fr', cloisonne: true },
  site: { id: '424242', nom: 'compte_banc', choix: 'oui', jauge: { h: 0, maxH: 50, j: 0, maxJ: 182, complet: true }, favoris: { file: null } },
  flux: { okAt: T0 - MIN }, liens: [], capteCoupe: false, secu: { niveau: 'ok', texte: 'Calme · 0 gestes de VRM aujourd’hui', arrete: false },
  capture: { k: 'ok', n: 0, phrase: 'Bordereaux : tous récupérés', geste: '' }, maj: MAJ }, o);
const ETATS = {
  favorisEnCours: () => { const e = baseVinted(); e.site.favoris.file = { actif: true, total: 15, file: { total: 15, envoyes: 3 }, prochain: T0 + 3 * MIN, quoi: 'ouverture', attente: null }; return e; },
  favorisPret: () => baseVinted({ maj: null }),
  leboncoin: () => ({ ok: true, plateforme: 'leboncoin', capte: true, version: VERSION, code: VERSION, vrm: { ok: true, connecte: true, email: 'banc@exemple.fr' }, site: { id: 'lbc-banc', nom: 'lbc_banc' }, flux: { okAt: T0 - 2 * MIN },
    lbc: { compte: { ok: true, texte: 'Compte Leboncoin : lbc_banc' }, annonces: { ok: true, texte: '24 annonces lues en entier {quand}', at: T0 - 3 * MIN }, ventes: { ok: null, texte: 'Ventes : ouvre « Mes transactions » une fois' } }, secu: { niveau: 'ok', texte: 'Calme', arrete: false } }),
  vestiaire: () => ({ ok: true, plateforme: 'vestiaire', capte: true, version: VERSION, code: VERSION, vrm: { ok: true, connecte: true, email: 'banc@exemple.fr' }, site: { id: '777', nom: 'vc_banc' }, flux: { okAt: T0 - 5 * MIN },
    vcCapte: { annonces: { n: 12, at: T0 - 5 * MIN }, ventes: { n: 3, at: T0 - 5 * MIN } }, secu: { niveau: 'ok', texte: 'Calme', arrete: false } }),
  aConnecter: () => ({ ok: true, plateforme: 'vinted', capte: true, version: VERSION, code: VERSION, vrm: { ok: true, connecte: false }, site: { id: '424242', nom: 'compte_banc', choix: 'oui' }, flux: {} }),
};
const LISTES = { ok: true, compte: { nom: 'compte_banc' }, annonces: { liste: [], total: 0 }, ventes: { liste: [], total: 0 }, autres: [] };

async function page(nav, { site = 'vinted', nuit = false, largeur = 1512, hauteur = 900, mobile = false, reduit = false }) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: nuit ? 'dark' : 'light', reducedMotion: reduit ? 'reduce' : 'no-preference', viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/vinted\.net|logo-vrm|\.svg|\.webp|\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: IMG });
    return r.fulfill({ status: 200, contentType: 'text/html', body: PAGE[site](nuit) });
  });
  await pg.goto(site === 'vinted' ? 'https://www.vinted.fr/catalog' : site === 'leboncoin' ? 'https://www.leboncoin.fr/mes-annonces' : 'https://www.vestiairecollective.com/profile');
  return { ctx, pg, erreurs };
}
// Le faux `chrome` (mêmes formes que le vrai : rappels), et les fichiers de l'extension.
async function monter(pg, { etat, apercu = null, action = null, fichiers = ['ui', 'mots', 'badge'], stock0 = null }) {
  await pg.evaluate(({ e, ap, act, L, st0 }) => {
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const ecoutes = []; let stock = Object.assign({ vrmActionEnCours: act || undefined }, st0 || {}); window.__stock = () => copie(stock);
    window.__envoyes = []; window.__etatAction = act;
    window.chrome = {
      runtime: { id: 'ext', lastError: null, getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e ? e.version : '5.406.0' }),
        sendMessage: (msg, cb) => {
          window.__envoyes.push(copie(msg));
          let rep = { ok: true };
          if (msg.action === 'etat' && msg.from === 'vrm-action') rep = { ok: true, action: window.__etatAction || null };
          else if (msg.action === 'arreter' && msg.from === 'vrm-action') { window.__arrete = (window.__arrete || 0) + 1; if (window.__etatAction) window.__etatAction = Object.assign({}, window.__etatAction, { actif: false, fin: { at: Date.now(), raison: 'arret' } }); rep = { ok: true }; }   // comme le fond (finirActionEnCours)
          else if (msg.action === 'etat') rep = e ? copie(e) : null;
          else if (msg.action === 'carteListes') rep = copie(L);
          else if (msg.action === 'favorisCarte' && msg.quoi === 'lancer') rep = { ok: true, etat: { actif: true } };
          else if (msg.action === 'favorisCarte' && msg.quoi === 'apercu') rep = ap ? { ok: true, uid: '424242', apercu: copie(ap) } : { ok: false, raison: 'pas su' };
          else if (msg.action === 'numeros') rep = { ok: true, items: { 9001: '124' } };
          setTimeout(() => cb && cb(rep), 0);
        } },
      i18n: { getUILanguage: () => 'fr', getMessage: () => '' },
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb(copie(stock)), 0); return Promise.resolve(copie(stock)); }, set: (o, cb) => { stock = Object.assign(stock, o); if (cb) setTimeout(cb, 0); return Promise.resolve(); } },
        onChanged: { addListener: (f) => ecoutes.push(f) } },
    };
    window.__poserAction = (a) => { window.__etatAction = a; for (const f of ecoutes) f({ vrmActionEnCours: { newValue: a } }, 'local'); };
  }, { e: etat || null, ap: apercu, act: action, L: LISTES, st0: stock0 || null });
  for (const f of fichiers) {
    const src = { ui: UI, mots: MOTS, badge: BADGE, action: ACTION }[f];
    if (!src) continue;
    await pg.evaluate((js) => { const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s); }, src);
  }
  await pg.waitForTimeout(350);
}
// Les shadow roots fermées : le banc les ouvre AVANT les fichiers (sinon rien ne se mesure).
const OUVRIR_OMBRES = () => { const o = Element.prototype.attachShadow; Element.prototype.attachShadow = function (x) { const r = o.call(this, Object.assign({}, x, { mode: 'open' })); this.__ombre = r; return r; }; };
async function ouvrirCarte(pg, mobile) {
  const b = await pg.evaluate(() => { const h = document.getElementById('vrm-badge'); const x = h.shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(450);
}
// Contraste : chaque bout de texte visible d'une racine, sa couleur et le fond OPAQUE sous lui
// (couleurs calculées, en remontant jusqu'à un fond opaque ; un dégradé compte par sa couleur unie).
const CONTRASTE = (hoteId) => {
  const h = document.getElementById(hoteId); const r = h && h.shadowRoot; if (!r) return { n: 0, mauvais: [] };
  const rgb = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const melange = (haut, bas) => ({ r: haut.r * haut.a + bas.r * (1 - haut.a), g: haut.g * haut.a + bas.g * (1 - haut.a), b: haut.b * haut.a + bas.b * (1 - haut.a), a: 1 });
  const fondDe = (el) => {
    const pile = [];
    for (let x = el; x; x = x.parentElement || (x.getRootNode && x.getRootNode().host) || null) {
      const cs = getComputedStyle(x); let c = rgb(cs.backgroundColor);
      if ((!c || c.a === 0) && cs.backgroundImage && cs.backgroundImage !== 'none') { const m = /rgba?\([^)]+\)/.exec(cs.backgroundImage); c = m ? rgb(m[0]) : null; }
      if (c && c.a > 0) { pile.push(c); if (c.a >= 0.999) break; }
      if (x === h) break;
    }
    let f = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = pile.length - 1; i >= 0; i--) f = melange(pile[i], f);
    return f;
  };
  const out = [], tw = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); let n;
  while ((n = tw.nextNode())) {
    const t = n.textContent.trim(); const el = n.parentElement; if (!t || !el) continue;
    if (!el.getClientRects().length) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || Number(cs.opacity) < 0.6 || el.closest('[inert]') || el.closest('summary') && !el.closest('details')) continue;
    if (el.closest('button:disabled')) continue;
    const c = rgb(cs.color); if (!c) continue;
    const f = fondDe(el), cc = melange(c, f);
    const L1 = lum(cc), L2 = lum(f), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const grand = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && Number(cs.fontWeight) >= 700);
    out.push({ t: t.slice(0, 40), ratio: Math.round(ratio * 100) / 100, seuil: grand ? 3 : 4.5 });
  }
  return { n: out.length, mauvais: out.filter((x) => x.ratio < x.seuil) };
};
const CIBLES = ({ hoteId, sel }) => {
  const r = document.getElementById(hoteId).shadowRoot;
  return Array.from(r.querySelectorAll(sel)).filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden' && !b.closest('[inert]') && !b.closest('details:not([open]) > :not(summary)'))
    .map((b) => { const x = b.getBoundingClientRect(); return { t: (b.innerText || b.getAttribute('aria-label') || b.className).trim().slice(0, 30), h: Math.round(x.height), w: Math.round(x.width) }; })
    .filter((x) => x.h < 44 || x.w < 24);
};



// ── Les états inventés de la fenêtre (mêmes formes que `poserActionEnCours`) ─────
const NIKE = 'Baskets montantes noires 37,5', ADI = 'Baskets toile noire 42,5';
const lignes = (etats) => etats.map(([id, titre, etat, offre], k) => ({ id, photo: PHOTO, titre, etat, ...(offre ? { offre: 1 } : {}) }));
const baseA = (o) => Object.assign({ v: 1, actif: true, sorte: 'favoris', uid: '424242', debut: T0 - 9 * MIN, fait: 3, total: 6, pas: 0, enCours: false, prochain: null, quoi: '', attente: '', verification: false, robot: false,
  item: { id: '7002', photo: PHOTO, titre: ADI }, suivants: [], maj: Date.now() }, o);
const L_ENVOI = lignes([['7001', NIKE, 'envoye', 1], ['7001', NIKE, 'envoye', 1], ['7001', NIKE, 'envoye', 1], ['7002', ADI, 'cours'], ['7002', ADI, 'attente'], ['7003', 'Mocassins daim 40', 'attente']]);
const L_PAUSE = lignes([['7001', NIKE, 'envoye', 1], ['7001', NIKE, 'envoye', 1], ['7001', NIKE, 'envoye', 1], ['7002', ADI, 'attente'], ['7002', ADI, 'attente'], ['7003', 'Mocassins daim 40', 'attente']]);
const ETATS_W = {
  envoi: () => baseA({ enCours: true, etapeFav: 'ecriture', lignes: L_ENVOI }),
  pause: () => baseA({ attente: 'pause', pauseVintedJusqua: T0 + 14 * MIN, pauseVintedCause: { statut: 429, quoi: 'api', niveau: 1, minutes: 15, depuis: T0 - MIN, req: { m: 'GET', h: 'api', c: '/messaging/main/conversations/:uuid' } }, lignes: L_PAUSE }),
  plafond: () => baseA({ prochain: T0 + 37 * MIN, quoi: 'sorte', lignes: L_PAUSE }),
  // 5.476 (`favorispage`) : le refus a été reçu PAR LA PAGE pendant un favori (VRM n'envoie plus de requête à lui).
  pausePage: () => baseA({ attente: 'pause', pauseVintedJusqua: T0 + 14 * MIN, pauseVintedCause: { statut: 403, quoi: 'favoripage', niveau: 1, minutes: 15, depuis: T0 - MIN, req: { m: 'POST', h: 'api', c: '/messaging/main/conversations/:uuid/replies' } }, lignes: L_PAUSE }),
  toi: () => baseA({ lignes: L_PAUSE }),
  fin: () => baseA({ actif: false, fait: 6, lignes: lignes([['7001', NIKE, 'envoye', 1], ['7001', NIKE, 'envoye', 1], ['7001', NIKE, 'envoye', 1], ['7002', ADI, 'envoye'], ['7002', ADI, 'envoye'], ['7003', 'Mocassins daim 40', 'envoye']]), fin: { at: Date.now(), raison: 'fini' } }),
};
const MESURE_W = () => {
  const h = document.getElementById('vrm-action'); const r = h && h.shadowRoot; if (!r) return null;
  const q = (s) => r.querySelector(s), qa = (s) => Array.from(r.querySelectorAll(s));
  const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const ch = q('.fav-chiffres');
  const p = q('[data-fav-pause]');
  const pills = qa('.fav-e').map((e) => ({ e: e.getAttribute('data-e'), bg: getComputedStyle(e).backgroundColor, c: getComputedStyle(e).color, t: e.textContent.trim() }));
  const cibles = qa('button, summary').filter(vis).map((b) => { const x = b.getBoundingClientRect(); return { t: b.textContent.trim().slice(0, 30), h: Math.round(x.height), w: Math.round(x.width) }; }).filter((x) => x.h < 44);
  return { chiffres: ch ? ch.textContent.replace(/\s+/g, ' ').trim() : null, zeros: ch ? /(^|\s)0\s/.test(ch.textContent) : null,
    groupes: qa('.fav-l').map((l) => Number(l.getAttribute('data-fav-n') || 1)), fois: qa('[data-fav-fois]').map((x) => x.textContent),
    pause: p ? { k: p.getAttribute('data-fav-pause'), titre: (p.querySelector('[data-fav-pause-titre]') || {}).textContent || '', sous: (p.querySelector('.fp-s') || {}).textContent || '', dans: !!p.querySelector('[data-action-reprise]'),
      pq: Array.from(p.querySelectorAll('.fp-pq p')).filter(vis).map((x) => x.textContent), info: p.getAttribute('title') || '', code: (p.querySelector('[data-fav-pause-code]') || { textContent: '' }).textContent } : null,
    boutonPause: qa('[data-pause-apres]').filter(vis).length, pleins: qa('.vu-plein').filter(vis).map((b) => b.textContent.trim()), reprendre: !!q('[data-fav-reprendre]'),
    pills, cibles };
};
const vif = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return false; const [r, g, b] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255, d = mx - mn, l = (mx + mn) / 2; if (d < 0.08) return false; const s = d / (1 - Math.abs(2 * l - 1)); let h = mx * 255 === r ? ((g - b) / 255 / d) % 6 : mx * 255 === g ? (b - r) / 255 / d + 2 : (r - g) / 255 / d + 4; h = (h * 60 + 360) % 360; return s >= 0.25 && h >= 20 && h <= 170; };

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const cap = async (pg, nom) => { try { await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); } catch (_) {} };
  try {
    for (const [largeur, hauteur, mobile] of [[1280, 860, false], [390, 844, true]]) for (const nuit of [true, false]) {
      const tag = `${largeur}-${nuit ? 'sombre' : 'clair'}`;
      for (const nom of Object.keys(ETATS_W)) {
        const { ctx, pg, erreurs } = await page(nav, { nuit, largeur, hauteur, mobile });
        await pg.evaluate(OUVRIR_OMBRES);
        await monter(pg, { etat: null, action: nom === 'fin' ? ETATS_W.envoi() : ETATS_W[nom](), fichiers: ['ui', 'action'], stock0: nom === 'toi' ? { vrmFile: { v: 1, pause: 'oui', entrees: [] } } : null });
        await pg.waitForTimeout(500);
        // La fin se montre après un envoi (comme chez lui) : l'état actif, puis l'état fini.
        if (nom === 'fin') { await pg.evaluate((a) => window.__poserAction(a), ETATS_W.fin()); await pg.waitForTimeout(700); }
        if (nom === 'pause' || nom === 'pausePage') { await pg.evaluate(() => { const d = document.getElementById('vrm-action').shadowRoot.querySelector('.fp-pq'); if (d) d.open = true; }); await pg.waitForTimeout(150); }
        await cap(pg, `fenetre-${nom}-${tag}`);
        const m = await pg.evaluate(MESURE_W);
        console.log(`\nFenêtre · ${nom} · ${tag}`);
        if (!m) { dit(false, 'la fenêtre est dessinée'); await ctx.close(); continue; }
        if (nom === 'envoi') {
          dit(/^3 sur 6 envoyés$/.test(m.chiffres || '') && !m.zeros, 'W1 · « 3 sur 6 envoyés », aucun « 0 … »', m.chiffres);
          dit(m.groupes[0] === 3 && m.fois[0] === '×3', 'W1 · trois messages du même article ⇒ UNE rangée « ×3 »', JSON.stringify(m.groupes));
          dit(m.pleins.length <= 1, 'W1 · un plein au plus', JSON.stringify(m.pleins));
        }
        if (nom === 'pause') {
          const mots = (m.pause && m.pause.titre || '').trim().split(/\s+/).length;
          dit(!!m.pause && m.pause.k === 'vinted' && mots <= 8, `W2 · une phrase de ${mots} mots : « ${m.pause && m.pause.titre} »`);
          // ⚠️ 5.554 (Julien, 5 déc. : « même pas de texte explicatif ») : la pause en DONNÉES — « Reprise HH:MM · dans … » et le code
          //    « 429 » visibles ; la cause, la requête refusée et le palier en infobulle ; plus aucun « Pourquoi ? » visible.
          dit(!!m.pause && /^Reprise \d{2}:\d{2}/.test(m.pause.sous) && m.pause.dans && m.pause.code === '429', 'W2 · « Reprise HH:MM · dans … » et le code « 429 »', JSON.stringify(m.pause && { s: m.pause.sous, c: m.pause.code }));
          dit(!!m.pause && /429/.test(m.pause.info) && /15 min/.test(m.pause.info) && /\/messaging\/main\/conversations/.test(m.pause.info) && !m.pause.pq.length, 'W2 · code, palier et requête refusée en infobulle ; aucun « Pourquoi ? » visible', JSON.stringify(m.pause && { i: m.pause.info, pq: m.pause.pq }));
          dit(m.boutonPause === 0, 'W2 · aucun bouton « Pause » pendant la pause de Vinted', m.boutonPause);
          dit(m.pills.some((p) => p.e === 'pause') && !m.pills.some((p) => p.e === 'attente'), 'W2 · ce qui attend porte « En pause »', JSON.stringify(m.pills.map((p) => p.e)));
        }
        // 5.476 (`favorispage`) : « Pourquoi ? » dit que VRM envoie PAR LA PAGE (toute pause), et qui a reçu le refus (la page).
        if (nom === 'pause' || nom === 'plafond' || nom === 'pausePage') dit(!!m.pause && !m.pause.pq.length && !/(Pourquoi|par la page de Vinted)/.test(m.pause.sous + m.pause.titre), 'W5 · 5.554 : aucune phrase explicative visible dans la pause (ni « Pourquoi ? » ni « par la page »)', JSON.stringify(m.pause));
        if (nom === 'pausePage') dit(!!m.pause && m.pause.k === 'vinted' && /La page de Vinted a reçu un refus \(.*403/.test(m.pause.info) && !/une lecture de ton compte/.test(m.pause.info) && m.pause.code === '403' && m.boutonPause === 0, 'W5 · refus reçu par la PAGE pendant un favori : dit comme tel (403), jamais « une lecture de ton compte »', JSON.stringify(m.pause && m.pause.pq));
        if (nom === 'plafond') dit(!!m.pause && m.pause.k === 'sorte' && /15\/h/.test(m.pause.titre) && m.boutonPause === 0, 'W2 · plafond de l’heure : « Plafond 15/h », pas de « Pause »', JSON.stringify(m.pause));
        if (nom === 'toi') dit(m.reprendre && m.pleins.length === 1 && /Reprendre/.test(m.pleins[0]) && !!m.pause && m.pause.k === 'toi', 'W3 · pause par lui : « Reprendre » est le seul plein', JSON.stringify({ p: m.pleins, k: m.pause && m.pause.k }));
        if (nom === 'fin' || nom === 'envoi') {
          const env = m.pills.filter((p) => p.e === 'envoye');
          dit(env.length > 0 && env.every((p) => /✓/.test(p.t)) && !m.pills.some((p) => vif(p.bg) || vif(p.c)), 'W4 · « ✓ Envoyé », aucune pastille verte ni orange', JSON.stringify(m.pills.slice(0, 3)));
        }
        dit(!m.cibles.length, 'G · cibles ≥ 44 px', JSON.stringify(m.cibles));
        const c = await pg.evaluate(CONTRASTE, 'vrm-action');
        dit(!c.mauvais.length, `G · contraste (${c.n} textes)`, JSON.stringify(c.mauvais.slice(0, 5)));
        dit(!erreurs.length, 'G · aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      }
      // ── Le panneau : la fin d'un envoi arrêté pendant la pause de Vinted ──
      {
        const { ctx, pg, erreurs } = await page(nav, { nuit, largeur, hauteur, mobile });
        await pg.evaluate(OUVRIR_OMBRES);
        const e = baseVinted({ maj: null });
        e.site.favoris.file = { uid: '424242', actif: false, items: [], jobs: [['n1', 'envoye'], ['n2', 'envoye'], ['n3', 'envoye'], ['n4', 'annule'], ['n5', 'annule'], ['n6', 'annule']],
          file: { total: 6, envoyes: 3, annules: 3, attente: 0 }, fin: { at: Date.now() - MIN, raison: 'arret', pendantPause: true } };
        await monter(pg, { etat: e, apercu: null });
        await ouvrirCarte(pg, mobile); await pg.waitForTimeout(500);
        await cap(pg, `panneau-fin-${tag}`);
        const f = await pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const s = r.querySelector('[data-fav="fini"]'); if (!s) return null; s.scrollIntoView({ block: 'center' });
          return { t: s.textContent.replace(/\s+/g, ' ').trim(), rel: (s.querySelector('[data-fav-relancer]') || {}).textContent || '' }; });
        console.log(`\nPanneau · fin d'envoi · ${tag}`);
        dit(!!f && /Envoyé à 3 personnes/.test(f.t) && !/personne\(s\)/.test(f.t), 'P1 · « Envoyé à 3 personnes » (vrai pluriel)', f && f.t);
        dit(!!f && /pendant la pause de Vinted/.test(f.t) && !/comme tu l’as demandé/.test(f.t), 'P1 · la vraie cause, jamais « comme tu l’as demandé »', f && f.t);
        dit(!!f && /Relancer les 3/.test(f.rel), 'P1 · « Relancer les 3 »', f && f.rel);
        await cap(pg, `panneau-fin-${tag}`);
        dit(!erreurs.length, 'G · aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      }
      // ── 5.479 (`travailtenu`) : la fin d'un envoi arrêté parce qu'IL a fermé l'onglet de travail (le cas de Julien, 1er déc. :
      //    0 sur 1, 1 annulé) — une ligne calme, UN « Reprendre », et la ligne RESTE tant qu'il y a à reprendre (au-delà de FIN7_MS).
      {
        const { ctx, pg, erreurs } = await page(nav, { nuit, largeur, hauteur, mobile });
        await pg.evaluate(OUVRIR_OMBRES);
        const e = baseVinted({ maj: null });
        e.site.favoris.file = { uid: '424242', actif: false, items: [], jobs: [['n1', 'annule']], file: { total: 1, envoyes: 0, annules: 1, attente: 0 }, fin: { at: Date.now() - MIN, raison: 'travail_ferme' } };
        await monter(pg, { etat: e, apercu: null });
        await ouvrirCarte(pg, mobile); await pg.waitForTimeout(500);
        const lire = () => pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const s = r.querySelector('[data-fav="fini"]'); if (!s) return null; s.scrollIntoView({ block: 'center' });
          return { t: s.textContent.replace(/\s+/g, ' ').trim(), rel: [...s.querySelectorAll('[data-fav-relancer]')].map((b) => b.textContent.trim()) }; });
        const f = await lire();
        await cap(pg, `panneau-fin-onglet-${tag}`);
        console.log(`\nPanneau · fin « onglet fermé » · ${tag}`);
        dit(!!f && /Tu as fermé l’onglet de travail/.test(f.t) && !/a été fermé/.test(f.t), 'P2 · une ligne calme : « Tu as fermé l’onglet de travail »', f && f.t);
        dit(!!f && f.rel.length === 1 && f.rel[0] === 'Reprendre', 'P2 · un seul bouton « Reprendre »', f && JSON.stringify(f.rel));
        await pg.waitForTimeout(16500);
        const f2 = await lire();
        dit(!!f2 && f2.rel.length === 1, 'P2 · la ligne reste tant qu’il y a à reprendre (au-delà des 15 s)', JSON.stringify(f2));
        dit(!erreurs.length, 'G · aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s) · captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
