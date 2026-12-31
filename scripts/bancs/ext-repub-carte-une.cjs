// ════════════════════════════════════════════════════════════════════════
//  BANC « LA SÉRIE REPUBLIER : UN ARTICLE, UNE PLACE, UN ÉTAT » (30 déc., <serie-une-place>)
//  Julien, photo de 14:1x (série de 6, N° 202 et N° 269 republiés, Vinted vérifie le N° 269) : « c'est marqué ce qui a
//  été fait 2 fois, c'est des doublons ». La carte montrait le N° 269 TROIS fois — en héros « En pause : Vinted vérifie »,
//  coché ✓ dans la file, et « En ligne ✓ » dans « Faites » — et le N° 202 deux fois (coché + « Faites »).
//  Le VRAI vrm-badge.js + vrm-ui.js sur une fausse page vinted.fr ; le faux `chrome` rend la FORME de `carteListes.atelier`.
//  Données INVENTÉES (titres, N°, prix recopiés de la photo, rien de la base).
//   U1 · chaque article apparaît UNE fois à l'écran (son N° compté dans le texte visible de la carte), détail fermé ET ouvert ;
//   U2 · l'article que Vinted vérifie n'est JAMAIS « En ligne » : « En ligne » est dit autant de fois qu'il y a d'articles
//        visibles en ligne (1 ici), et l'article vérifié porte « Vinted vérifie » ;
//   U3 · chaque représentation d'un article (`[data-sr18-a]`) porte UN état, le même partout (vignette, ligne en cours, détail) ;
//   U4 · le détail s'ouvre : les rangées remplacent la file (jamais les deux), prix « 88,00 € → 79,00 € », « Voir » ;
//   U5 · « 2/6 », 6 segments, « Arrêter » présent ; cibles ≥ 44 px, aucun débordement, aucune erreur de page ;
//   U6 · en cours / entre deux / arrêtée : la même loi (un article, une place, un état) ; l'en-cours n'est jamais coché.
//   D1–D5 · (30 déc., 2e jet) la rangée héros (photo, pastille), une vignette touchée la remplit (re-touchée : retour), « Détail »
//        en rangée du bas, les vignettes en couleur, « Reprendre » dans la rangée héros (à droite / dessous au téléphone).
//  Captures à REGARDER : $BANC_CAPTURES/ext-repub-carte-une/ ; `BANC_CAPTURE_NOM=<préfixe>` écrit aussi
//  <préfixe>.png (1440 sombre), <préfixe>-clair.png (1440 clair), <préfixe>-390.png, <préfixe>-detail.png.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge attendu (U1, U2).
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.existsSync(path.join(EXT, 'vrm-ui.js')) ? fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8') : '';
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-repub-carte-une') : path.join(require('os').tmpdir(), 'banc-ext-repub-carte-une');
const NOM = process.env.BANC_CAPTURE_NOM || '';
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${String(e && e.message).slice(0, 300)}`); return null; } };
const MIN = 60000, T0 = Date.now();
const img = (c) => `https://images1.vinted.net/banc/${c}.svg`;
const ID = (k) => String(10925459603 + k * 7919);
const NOUV = (k) => String(11363188000 + k);
const ARTICLES = [['New balance 2002R protection pack rose taille 38', '202', 'd9a7b5'], ['Adidas Handball Spezial chulky Brown Taille 35,5', '269', 'a0703f'],
  ['Asics Gel-1130 crème argent 41', '276', 'e7d9b8'], ['Nike P-6000 blanc argent 42', '292', 'c7ccd3'], ['New Balance 9060 gris 43', '294', '9aa0a6'], ['Adidas Gazelle bleu vert 40', '295', '2f7d4f']];
const NOMS = Object.assign({}, ...ARTICLES.map(([t, n], k) => ({ [ID(k)]: { titre: t, num: n, photo: img('a' + k) } })));
const IDS = ARTICLES.map((_, k) => ID(k));
const fait = (k, extra) => ({ [ID(k)]: Object.assign({ etape: 'fait', at: T0 - (40 - k * 6) * MIN, nouvelId: NOUV(k), preuves: { coffre: T0 - (44 - k * 6) * MIN, brouillon: T0 - (43 - k * 6) * MIN, supprimee: T0 - (42 - k * 6) * MIN, enligne: T0 - (40 - k * 6) * MIN } }, extra || {}) });
const PRIX = [{ prixDe: 88, prixA: 79 }, { prixDe: 48, prixA: 43 }, { prixDe: 75, prixA: 68 }, { prixDe: 65, prixA: 59 }, {}, { prixDe: 90, prixA: 81 }];
const base = () => ({ v: 1, uid: '111', ids: IDS.slice(), i: 0, espacement: { mode: 'hasard', min: 3, max: 9 }, lanceLe: T0 - 50 * MIN, noms: JSON.parse(JSON.stringify(NOMS)), paires: {} });
const ETATS = {
  // LA PHOTO : 202 et 269 republiés, Vinted vérifie le 269 (relu masqué), la série attend ; 276 → 295 à venir.
  'photo-verif': () => { const a = base(); a.etat = 'cours'; a.i = 2; a.prochain = T0 + 5 * MIN; Object.assign(a.paires, fait(0, PRIX[0]), fait(1, PRIX[1]));
    a.dernier = { id: ID(1), nouvelId: NOUV(1), titre: ARTICLES[1][0] };
    a.verif = { id: ID(1), nouvelId: NOUV(1), titre: ARTICLES[1][0], aToi: false, depuis: T0 - 4 * MIN, n: 1, prochaine: T0 + 6 * MIN }; return { a }; },
  'en-cours': () => { const a = base(); a.etat = 'cours'; a.i = 2; a.prochain = T0; Object.assign(a.paires, fait(0, PRIX[0]), fait(1, PRIX[1])); a.paires[ID(2)] = { etape: 'cours', at: T0 - MIN };
    return { a, act: { v: 1, uid: '111', sorte: 'republier', actif: true, enCours: true, fait: 2, total: 6, maj: T0, item: { id: ID(2) }, modif: { id: ID(2), sorte: 'republier', debut: T0 - 2 * MIN, preuves: { coffre: T0 - 2 * MIN, brouillon: T0 - MIN } }, repub: { photos: { fait: 3, total: 8 } } } }; },
  'planifiee': () => { const a = base(); a.etat = 'cours'; a.i = 3; a.prochain = T0 + 2 * MIN; Object.assign(a.paires, fait(0, PRIX[0]), fait(1, PRIX[1])); a.paires[ID(2)] = { etape: 'planifiee', at: T0 - MIN, du: T0 + 2 * MIN, nouvelId: NOUV(2) }; return { a }; },
  // 30 déc. — LA 2e PHOTO : la série finie, cinq articles relus en ligne, le N°295 « Mise en ligne prévue » (le brouillon attend).
  'fin-prevue': () => { const a = base(); a.etat = 'finie'; a.i = 6; a.finLe = T0 - MIN; Object.assign(a.paires, fait(0, PRIX[0]), fait(1, PRIX[1]), fait(2, PRIX[2]), fait(3, PRIX[3]), fait(4, PRIX[4]));
    a.paires[ID(5)] = { etape: 'planifiee', at: T0 - MIN, du: T0 + 12 * MIN + 30000, nouvelId: NOUV(5), preuves: { coffre: T0 - 3 * MIN, brouillon: T0 - 2 * MIN, supprimee: T0 - 2 * MIN } }; return { a }; },
  // 30 déc. — rouverte après une fermeture : deux brouillons attendaient, VRM les reprend.
  'reprise': () => { const a = base(); a.etat = 'finie'; a.i = 6; a.finLe = T0 - 30 * MIN; Object.assign(a.paires, fait(0, PRIX[0]), fait(1, PRIX[1]), fait(2, PRIX[2]), fait(3, PRIX[3]));
    a.paires[ID(4)] = { etape: 'planifiee', at: T0 - 40 * MIN, du: T0 + 50000, nouvelId: NOUV(4), preuves: { coffre: T0 - 42 * MIN, brouillon: T0 - 41 * MIN, supprimee: T0 - 41 * MIN } };
    a.paires[ID(5)] = { etape: 'planifiee', at: T0 - 35 * MIN, du: T0 + 3 * MIN, nouvelId: NOUV(5), preuves: { coffre: T0 - 37 * MIN, brouillon: T0 - 36 * MIN, supprimee: T0 - 36 * MIN } };
    a.reprise = { at: T0 - 5000, n: 2 }; return { a }; },
  // 30 déc. — Vinted demande de ralentir sur la suppression du N°276 : son brouillon est gardé, la série attend et repart seule.
  'pause-seule': () => { const a = base(); a.etat = 'cours'; a.i = 2; Object.assign(a.paires, fait(0, PRIX[0]), fait(1, PRIX[1]));
    a.paires[ID(2)] = { etape: 'attente', at: T0 - MIN, du: T0 + 9 * MIN + 30000, reprise: true, draftId: '88001', cause: 'pause' }; a.prochain = T0 + 9 * MIN + 30000; a.pauseJusqua = T0 + 8 * MIN;
    a.attente = { code: 'vinted-pause', jusqua: a.prochain, id: ID(2), cause: 'pause', statut: 429, seul: true }; return { a }; },
  // 31 déc. (<garde-dite-regle>, Julien : « 8 minutes de délai … ça m'a mis 40 minutes ») : 0 sur 6, l'article suivant attend une
  //   GARDE (la même série vient de passer sur un autre compte, ~40 min) — la carte dit la garde et son heure, jamais « Prochaine · dans 39 min » muet.
  'garde-serie': () => { const a = base(); a.etat = 'cours'; a.i = 0; a.lanceLe = T0 - MIN; a.prochain = Date.now() + 39 * MIN + 39000; a.reports = 1;
    a.attente = { code: 'discretion', quoi: 'serie', raison: 'La même série vient de passer sur un autre compte : VRM attend 40 min.', jusqua: a.prochain }; return { a }; },
  'entre-deux': () => { const a = base(); a.etat = 'cours'; a.i = 2; a.prochain = Date.now() + 4 * MIN + 12500; Object.assign(a.paires, fait(0, PRIX[0]), fait(1, PRIX[1])); return { a }; },
  // 30 déc. (<reprendre-repond-regle>) : « compte introuvable » (lecture des comptes ratée) — la carte dit la cause de la MÊME règle
  //   que le pop-up ; « Reprendre » répond tout de suite, un seul envoi même à 15 touchers, puis l'issue (nouvel essai à HH:MM:SS).
  'reprendre': () => { const a = base(); a.etat = 'arretee'; a.finLe = T0 - MIN; Object.assign(a.paires, fait(0, PRIX[0]), fait(1, PRIX[1]));
    a.paires[ID(2)] = { etape: 'arret', at: T0 - MIN, code: 'compte-pas-lu', cause: 'compte_lu', derniere: 'coffre', preuves: { coffre: T0 - 2 * MIN }, raison: "VRM n'a pas pu relire tes comptes : rien n'est parti" };
    a.arret = { id: ID(2), code: 'compte-pas-lu' }; return { a }; },
  'arretee': () => { const a = base(); a.etat = 'arretee'; a.finLe = T0 - MIN; Object.assign(a.paires, fait(0, PRIX[0]), fait(1, PRIX[1]));
    a.paires[ID(2)] = { etape: 'arret', at: T0 - MIN, code: 'photo-sans-reponse', derniere: 'coffre', preuves: { coffre: T0 - 2 * MIN }, raison: "Vinted n'a pas répondu à l'envoi de la photo 12 (deux essais) — rien n'a été créé ni supprimé, ton annonce est intacte. Touche « Reprendre »." };
    a.arret = { id: ID(2), code: 'photo-sans-reponse' }; return { a }; },
};
const ANN = ARTICLES.map(([t, n], k) => ({ id: NOUV(k), titre: t, prix: 50 + k, photo: img('a' + k), num: n, statut: 'en_vente' }));
const listes = (a) => ({ ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_cancale' }, offres: [],
  annonces: { lu: T0 - 5 * MIN, aConfirmer: false, total: ANN.length, liste: ANN, toutes: ANN, nTous: ANN.length, statuts: { en_vente: 6, brouillon: 0, masque: 0, reserve: 0, vendu: 0, a_confirmer: 0 } },
  automatisations: { cadence: { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60 } }, notifications: { vu: T0, liste: [] }, ventes: { lu: T0 - 10 * MIN, total: 0, liste: [] }, messages: { lu: T0 - 5 * MIN, liste: [] }, autres: null,
  atelier: a, repubAFinir: [] });
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.464.0', code: '5.464.0', vrm: { ok: true, connecte: true, email: 'vendeur@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_cancale', choix: 'oui', jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: null }, secu: { niveau: 'ok', texte: '' }, toutArrete: false, flux: { okAt: T0 - 3 * MIN } };
const photoSvg = (c) => { const m = /a(\d)/.exec(c); const col = m ? ARTICLES[Number(m[1])][2] : 'cccccc';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f2"/><stop offset="1" stop-color="#dedfdc"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/><ellipse cx="100" cy="150" rx="72" ry="8" fill="#000" opacity=".12"/><path d="M30 140c0-14 6-22 18-26l38-10 22-30c6-6 14-6 18 0l8 20c4 10 14 16 26 20l12 4c8 3 10 10 10 22H30z" fill="#${col}"/><path d="M30 140h152v6H30z" fill="#fff" opacity=".9"/><path d="M92 92l10 6M100 84l10 6M108 76l10 6" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/></svg>`; };

async function ouvrir(nav, nomEtat, { scheme = 'dark', largeur = 1440, hauteur = 900, mobile = false }) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur }, reducedMotion: 'reduce' }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/vinted\.net\/banc\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: photoSvg(u) });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff"><main style="height:2000px">Annonce…</main></body></html>' });
  });
  await pg.goto('https://www.vinted.fr/member/111');
  const { a, act } = ETATS[nomEtat]();
  await pg.evaluate(({ e, js, ui, L, act, teinte }) => {
    window.__envoyes = []; window.__ecrit = { vrmApparence: teinte };   // la teinte choisie (sans choix, le panneau est sombre)
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = {
      runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, f) => { window.__envoyes.push(copie(msg)); let rep = { ok: true };
          if (msg.action === 'atelierReprendre') { window.__tenu = (r) => f && f(r); return; }   // la requête TENUE (règle de preuve 5)
          if (msg.action === 'etat') rep = copie(e); else if (msg.action === 'carteListes') rep = copie(L); else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
          setTimeout(() => f && f(rep), 0); } },
      storage: { local: { get: (k, f) => { const o = Object.assign({ vrmActionEnCours: act || null }, window.__ecrit); if (f) setTimeout(() => f(o), 0); return Promise.resolve(o); }, set: (o, f) => { Object.assign(window.__ecrit, o); if (f) setTimeout(f, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } },
    };
    if (ui) { const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u); }
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: ETAT, js: BADGE, ui: UI, L: listes(a), act: act || null, teinte: scheme === 'light' ? 'clair' : 'sombre' });
  await pg.waitForTimeout(250);
  return { ctx, pg, erreurs };
}
const montrer = async (pg, mobile) => {
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(500);
};
const clic = async (pg, sel) => { const ok2 = await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); return !!b; }, sel); await pg.waitForTimeout(300); return ok2; };
const lire = (pg) => pg.evaluate((nums) => {
  const r = document.getElementById('vrm-badge').shadowRoot, z = r.querySelector('[data-atelier-etat]');
  if (!z) return null;
  const vis = (el) => { if (!el || !el.getClientRects().length) return false; if (el.checkVisibility && !el.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true })) return false; const b = el.getBoundingClientRect(); if (!(b.width > 0 && b.height > 0)) return false; const c = getComputedStyle(el); return c.visibility !== 'hidden' && c.display !== 'none'; };
  const texte = z.innerText;   // innerText ne rend que ce qui est rendu (un <details> fermé, un display:none : rien)
  const parNum = Object.fromEntries(nums.map((n) => [n, (texte.match(new RegExp('N°\\s?' + n + '(?!\\d)', 'g')) || []).length]));
  const reps = [...z.querySelectorAll('[data-sr18-a]')].filter(vis).map((el) => ({ a: el.getAttribute('data-sr18-a'), k: el.getAttribute('data-sr18-k'), place: el.getAttribute('data-sr18-place') || '', t: el.innerText.replace(/\s+/g, ' ').trim() }));
  const petits = [];
  for (const el of z.querySelectorAll('button, a[href], summary')) { if (!vis(el)) continue; const b = el.getBoundingClientRect(); if (b.height < 43.5 || b.width < 43.5) petits.push(Math.round(b.width) + 'x' + Math.round(b.height) + ':' + el.innerText.slice(0, 20)); }
  const debords = [r.querySelector('.carte'), r.querySelector('.corps6'), z, ...z.querySelectorAll('.sr18-carte, .sr18-faites, details')].filter((x) => x && vis(x) && x.scrollWidth > x.clientWidth + 1).map((x) => x.className);
  // 2e jet : la composition (rangée héros, geste, file, détail) mesurée
  const H = z.querySelector('.sr30-hero'), carteE = z.querySelector('.sr18-carte'), bR = H && H.querySelector('.sr30-act .vu-plein'), sm = z.querySelector('.sr30-det > summary');
  const bx = (e) => (e ? e.getBoundingClientRect() : null), hb = bx(H), rb = bx(bR), cb = bx(carteE), ib = bx(H && H.querySelector('.sr30-ph img')), sb = bx(sm);
  const compo = { hero: H ? H.getAttribute('data-sr18-a') : null, heroK: H ? H.getAttribute('data-sr18-k') : null, pill: (H && H.querySelector('.sr30-pill') || {}).textContent || '', photo: ib ? Math.round(ib.width) : 0,
    btnRang: rb && hb ? (rb.top >= hb.top - 1 && rb.bottom <= hb.bottom + 1 && rb.left > hb.left + hb.width / 2 ? 'droite' : rb.width >= cb.width - 2 * 24 ? 'dessous' : 'ailleurs') : null,
    resumeDernier: !!(sm && carteE.lastElementChild === sm.parentElement) && sb && cb && sb.width >= cb.width - 2,
    pales: [...z.querySelectorAll('.sr30-v')].filter(vis).map((v) => { const m = v.querySelector('.sr18-mini'), c = m && getComputedStyle(m); return c ? (c.filter && c.filter !== 'none' ? 'filtre:' + c.filter : Number(c.opacity)) : 1; }) };
  return { compo, texte, parNum, reps, petits, debords, enLigne: (texte.match(/En ligne/g) || []).length, verifie: (texte.match(/Vinted vérifie/g) || []).length,
    sur: (z.querySelector('.rq9-sur') || {}).textContent || '', segs: [...z.querySelectorAll('.sr18-seg i')].map((i) => i.getAttribute('data-k')),
    arreter: !!z.querySelector('[data-atelier-arreter]'), coches: [...z.querySelectorAll('.sr30-v')].filter((v) => v.querySelector('[data-b="ok"]') || /✓/.test(v.innerText)).length,
    coche295: (() => { const v = [...z.querySelectorAll('.sr30-v, .sr18-fi')].find((x) => /N°\s?295/.test(x.innerText)); return !!(v && (v.querySelector('[data-b="ok"], .sr18-ok, svg path[d="M6 12.5l4 4L18 8"]'))); })(), detail: !!z.querySelector('details'), pleins: [...z.querySelectorAll('.vu-plein')].filter(vis).length };
}, ARTICLES.map((x) => x[1]));
const defilerA = (pg) => pg.evaluate(() => { const z = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-etat]'); if (z) z.scrollIntoView({ block: 'start' }); });
const ouvrirDetail = (pg) => pg.evaluate(() => { const z = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-etat]'); const d = z && z.querySelector('details'); if (d) d.open = true; return !!d; });

// la loi : un article, une place, un état
function loi(X, r, attendus) {
  const doubles = Object.entries(r.parNum).filter(([, c]) => c > 1);
  dit(!doubles.length, `${X} · U1 chaque article UNE fois à l’écran`, JSON.stringify(r.parNum));
  const par = {};
  for (const x of r.reps) (par[x.a] = par[x.a] || []).push(x);
  const contra = Object.entries(par).filter(([, l]) => new Set(l.map((x) => x.k)).size > 1);
  const deuxPlaces = Object.entries(par).filter(([, l]) => l.filter((x) => x.place !== 'ligne').length > 1);
  dit(r.reps.length > 0 && !contra.length && !deuxPlaces.length, `${X} · U3 chaque représentation d’un article porte UN état, une seule place dans la liste`, JSON.stringify({ n: r.reps.length, contra, deuxPlaces }).slice(0, 400));
  if (attendus) for (const [num, k] of Object.entries(attendus)) {
    const id = ID(ARTICLES.findIndex((x) => x[1] === num));
    const l = par[id] || [];
    dit(l.length && l.every((x) => x.k === k), `${X} · U3 N° ${num} est « ${k} »`, JSON.stringify(l));
  }
}

(async () => {
  // un navigateur par cas : la machine des bancs est partagée, un navigateur qui sert longtemps finit par tomber (« Target crashed »)
  const lancer = () => chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  let nav = null;
  fs.mkdirSync(SORTIE, { recursive: true });
  const cap = async (pg, nom) => { try { await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); } catch (_) {} };
  const capNom = async (pg, suffixe) => { if (!NOM) return; try { await pg.screenshot({ path: NOM + suffixe + '.png' }); } catch (_) {} };
  const jeux = [['1440', { largeur: 1440, hauteur: 900, scheme: 'dark' }, ''], ['1440-clair', { largeur: 1440, hauteur: 900, scheme: 'light' }, '-clair'], ['390', { largeur: 390, hauteur: 844, mobile: true, scheme: 'dark' }, '-390']];
  try {
    for (const [T, o, suf] of jeux) {
      for (const nomEtat of Object.keys(ETATS)) {
        if (T !== '1440' && nomEtat !== 'photo-verif') continue;
        if (process.env.BANC_ETATS && !process.env.BANC_ETATS.split(',').includes(nomEtat)) continue;   // ex. BANC_ETATS=photo-verif
        if (process.env.BANC_TAILLES && !process.env.BANC_TAILLES.split(',').includes(T)) continue;     // ex. BANC_TAILLES=1440
        const X = `${T} · ${nomEtat}`;
        if (nav) await nav.close().catch(() => {}); nav = await lancer();
        await essaie(X, async () => {
          const t = await ouvrir(nav, nomEtat, o);
          await montrer(t.pg, o.mobile);
          await clic(t.pg, '[data-onglet-b="annonces"]');
          await t.pg.waitForTimeout(500);
          const r = await lire(t.pg);
          if (!r) { dit(false, `${X} · la série est affichée`); await t.ctx.close(); return; }
          if (nomEtat === 'photo-verif') {
            loi(X, r, { 202: 'fait', 269: 'verif', 276: 'attente', 295: 'attente' });
            dit(r.enLigne === 1 && r.verifie >= 1, `${X} · U2 le N° 269 (Vinted vérifie) n’est jamais « En ligne » ; « En ligne » dit une fois (N° 202)`, JSON.stringify({ enLigne: r.enLigne, verifie: r.verifie }));
            dit(/^2 sur 6$/.test(r.sur) && r.segs.length === 6 && r.arreter, `${X} · U5 « 2 sur 6 », 6 segments, « Arrêter »`, JSON.stringify([r.sur, r.segs, r.arreter]));
            dit(/Prochaine vérification vers \d/.test(r.texte), `${X} · U5 l’heure de la prochaine vérification est dite`, r.texte.slice(0, 300));
          } else if (nomEtat === 'en-cours') {
            loi(X, r, { 202: 'fait', 269: 'fait', 276: 'cours', 292: 'attente' });
            dit(/Envoi de la photo 4\/8/.test(r.texte) && /^2 sur 6$/.test(r.sur), `${X} · U6 l’étape en cours (photo 4/8), « 2 sur 6 »`, r.texte.slice(0, 300));
            const c = r.compo;
            dit(c.hero === ID(2) && c.heroK === 'cours' && /En cours/.test(c.pill) && c.photo >= 56, `${X} · D1 la rangée héros : l’article en cours, sa photo (≥ 56 px), sa pastille « En cours »`, JSON.stringify(c));
            dit(c.resumeDernier, `${X} · D3 « Détail » est la rangée du bas de la carte, sur toute sa largeur`, JSON.stringify(c));
            dit(c.pales.length >= 4 && c.pales.every((o) => typeof o === 'number' && o >= 0.8), `${X} · D4 les vignettes en couleur : à venir estompées d’au plus 20 %, jamais grisées`, JSON.stringify(c.pales));
            const pos = await t.pg.evaluate((id) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(`[data-sr18-file="${id}"]`); if (!b) return null; b.scrollIntoView({ block: 'center' }); const x = b.getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; }, ID(0));
            if (pos) { if (o.mobile) await t.pg.touchscreen.tap(pos[0], pos[1]); else await t.pg.mouse.click(pos[0], pos[1]); await t.pg.waitForTimeout(300); }
            const r2 = await lire(t.pg);
            dit(!!pos && r2 && r2.compo.hero === ID(0) && r2.compo.heroK === 'fait' && /88,00 € → 79,00 €/.test(r2.texte) && /^2 sur 6$/.test(r2.sur), `${X} · D2 une vignette touchée (N° 202) montre SON article dans la rangée héros (En ligne, son prix) ; la série ne bouge pas`, JSON.stringify(r2 && [r2.compo, r2.sur]));
            if (r2) loi(X + ' · vignette touchée', r2, { 202: 'fait', 276: 'cours' });
            await cap(t.pg, `${T}-${nomEtat}-vignette`);
            const pos2 = await t.pg.evaluate((id) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(`[data-sr18-file="${id}"]`); if (!b) return null; const x = b.getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; }, ID(0));
            if (pos2) { if (o.mobile) await t.pg.touchscreen.tap(pos2[0], pos2[1]); else await t.pg.mouse.click(pos2[0], pos2[1]); await t.pg.waitForTimeout(300); }
            const r3 = await lire(t.pg);
            dit(r3 && r3.compo.hero === ID(2), `${X} · D2 re-touchée : la rangée héros revient à l’article en cours`, JSON.stringify(r3 && r3.compo));
          } else if (nomEtat === 'planifiee') {
            loi(X, r, { 202: 'fait', 276: 'cours' });
          } else if (nomEtat === 'fin-prevue') {
            loi(X, r, { 202: 'fait', 294: 'fait', 295: 'cours' });
            dit(r.coches === 5 && !r.coche295 && r.segs.filter((s) => s === 'fait').length === 5 && /^5 sur 6$/.test(r.sur), `${X} · U7 ✓ = en ligne relu : 5 ✓, le N° 295 (brouillon qui attend) sans ✓, « 5 sur 6 »`, JSON.stringify({ coches: r.coches, c295: r.coche295, segs: r.segs, sur: r.sur }));
            dit(/ne touche à rien : VRM s’en occupe/.test(r.texte) && /Adidas Gazelle bleu vert 40/.test(r.texte) && /En ligne à \d\d:\d\d · dans 12 min/.test(r.texte), `${X} · U7 « Attention, ne touche à rien : VRM s’en occupe », l’article nommé, l’heure et le compte à rebours`, r.texte.slice(0, 400));
          } else if (nomEtat === 'reprise') {
            dit(/Reprise : 2 brouillons à publier/.test(r.texte) && /ne touche à rien/.test(r.texte) && !r.coche295, `${X} · U8 « Reprise : 2 brouillons à publier », l’avertissement, aucun ✓ avant la mise en ligne`, r.texte.slice(0, 400));
          } else if (nomEtat === 'pause-seule') {
            loi(X, r, { 202: 'fait', 276: 'pause', 292: 'attente' });
            dit(/Asics Gel-1130 crème argent 41/.test(r.texte) && /Vinted demande de ralentir/.test(r.texte) && /Brouillon gardé/.test(r.texte) && /Reprend tout seul à \d\d:\d\d · dans 9 min/.test(r.texte) && r.arreter, `${X} · U9 l’article nommé, la vraie cause, « Reprend tout seul à HH:MM · dans 9 min », « Arrêter » gardé`, r.texte.slice(0, 400));
          } else if (nomEtat === 'garde-serie') {
            loi(X, r, { 202: 'prochaine', 269: 'attente' });
            const g = await t.pg.evaluate(() => { const z = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-etat]'); const e = z && z.querySelector('[data-sr30-garde-attente]'); return e ? e.getAttribute('data-sr30-garde-attente') : null; });
            dit(g === 'serie' && /Un autre compte vient de republier/.test(r.texte) && /Reprend tout seul à \d\d:\d\d · dans 39 min/.test(r.texte) && !/Prochaine · dans 39 min/.test(r.texte) && /^0 sur 6$/.test(r.sur), `${X} · G1 la garde DITE (sa raison, son heure), jamais « Prochaine · dans 39 min » muet`, JSON.stringify([g, r.sur, r.texte.slice(0, 300)]));
          } else if (nomEtat === 'entre-deux') {
            loi(X, r, { 202: 'fait', 276: 'prochaine', 292: 'attente' });
            dit(/dans 4 min/.test(r.texte), `${X} · U6 le compte à rebours de la prochaine`, r.texte.slice(0, 300));
          } else if (nomEtat === 'reprendre') {
            dit(r.compo.btnRang === (o.mobile ? 'dessous' : 'droite'), `${X} · D5 « Reprendre » dans la rangée héros : à droite à l’ordinateur, sur toute la largeur dessous au téléphone (aucun vide mort)`, JSON.stringify(r.compo));
            dit(/Je ne reconnais pas encore le compte de l’onglet/.test(r.texte) && !/introuvable/.test(r.texte) && !/a refusé/.test(r.texte), `${X} · R1 la carte dit la cause de la même règle que le pop-up, jamais « compte introuvable »`, r.texte.slice(0, 300));
            const pos = await t.pg.evaluate(() => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-reprendre]'); if (!b) return null; b.scrollIntoView({ block: 'center' }); const x = b.getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
            dit(!!pos, `${X} · R2 « Reprendre » est là`);
            if (pos) {
              await t.pg.mouse.click(pos[0], pos[1]);
              const t0 = Date.now(); let vu = null;
              while (Date.now() - t0 < 100) { vu = await t.pg.evaluate(() => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-reprendre]'); return b ? { dis: b.disabled, vol: b.hasAttribute('data-reprise-vol'), t: b.innerText } : null; }); if (vu && vu.vol) break; await t.pg.waitForTimeout(10); }
              dit(!!vu && vu.dis && vu.vol && /Reprise…/.test(vu.t), `${X} · R2 dans les 100 ms : enfoncé, éteint, « Reprise… » qui tourne`, JSON.stringify(vu));
              for (let k = 0; k < 14; k++) { await t.pg.mouse.click(pos[0], pos[1]); await t.pg.evaluate(() => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-reprendre]'); if (b) b.click(); }); }
              await t.pg.waitForTimeout(900);
              const nEnv = await t.pg.evaluate(() => window.__envoyes.filter((m) => m.action === 'atelierReprendre').length);
              dit(nEnv === 1, `${X} · R3 15 touchers pendant l’appel : UN seul envoi`, String(nEnv));
              const enCours = await t.pg.evaluate(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-sr30-reprise-retour]'); return e ? e.innerText : ''; });
              dit(/Reprise · N°276 · Asics Gel-1130/.test(enCours), `${X} · R3 pendant l’appel : « Reprise · N°276 … en cours »`, enCours);
              await t.pg.evaluate(() => window.__tenu && window.__tenu({ ok: false, attente: Date.now() + 75000, cause: 'compte', code: 'compte-pas-lu' }));
              await t.pg.waitForTimeout(500);
              const fin = await t.pg.evaluate(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-sr30-reprise-retour]'); return e ? { k: e.getAttribute('data-sr30-reprise-retour'), t: e.innerText } : null; });
              dit(!!fin && fin.k === 'attente' && /Nouvel essai à \d\d:\d\d:\d\d, tout seul/.test(fin.t), `${X} · R4 l’issue vraie : la cause et « Nouvel essai à HH:MM:SS, tout seul »`, JSON.stringify(fin));
              await defilerA(t.pg); await t.pg.waitForTimeout(150); await cap(t.pg, `${T}-${nomEtat}-issue`);
            }
          } else if (nomEtat === 'arretee') {
            loi(X, r, { 202: 'fait', 276: 'arret', 292: 'attente' });
            dit(/n'a pas répondu à l'envoi de la photo 12/.test(r.texte) && /Ton annonce est intacte/.test(r.texte) && r.pleins === 1, `${X} · U6 la raison, « Ton annonce est intacte », « Reprendre »`, r.texte.slice(0, 300));
          }
          dit(!r.petits.length && !r.debords.length && r.pleins <= 1, `${X} · U5 cibles ≥ 44 px, aucun débordement, ≤ 1 plein`, JSON.stringify([r.petits, r.debords, r.pleins]));
          await defilerA(t.pg); await t.pg.waitForTimeout(150); await cap(t.pg, `${T}-${nomEtat}`);
          if (nomEtat === 'photo-verif') {
            await capNom(t.pg, suf);
            if (T === '1440') {
              const d = await ouvrirDetail(t.pg); await t.pg.waitForTimeout(200);
              dit(d, `${X} · U4 un détail qui s’ouvre`);
              if (d) {
                const r2 = await lire(t.pg);
                loi(X + ' · détail ouvert', r2, { 202: 'fait', 269: 'verif', 276: 'attente' });
                dit(r2.enLigne === 1 && /88,00 € → 79,00 €/.test(r2.texte) && /48,00 € → 43,00 €/.test(r2.texte), `${X} · U4 détail : les prix posés, « En ligne » une fois`, r2.texte.slice(0, 500));
                await defilerA(t.pg); await t.pg.waitForTimeout(150); await cap(t.pg, `${T}-${nomEtat}-detail`); await capNom(t.pg, '-detail');
                dit(!r2.petits.length && !r2.debords.length, `${X} · U5 détail : cibles ≥ 44 px, aucun débordement`, JSON.stringify([r2.petits, r2.debords]));
              }
            }
          }
          dit(!t.erreurs.length, `${X} · aucune erreur de page`, t.erreurs.join(' | '));
          await t.ctx.close();
        });
      }
    }
  } finally { if (nav) await nav.close().catch(() => {}); }
  console.log(`\nCaptures : ${SORTIE}\n${ko ? '❌' : '✅'} banc ext-repub-carte-une : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
