// ════════════════════════════════════════════════════════════════════════
//  BANC « LES FAVORIS EN DIRECT, À CÔTÉ DU NOM DU COMPTE » (2 janv. 2027) — le VRAI panneau (vrm-badge + vrm-ui + vrm-fav-auto + vrm-pilule)
//  sur une fausse page vinted.fr ; le faux `chrome.storage` PUBLIE ses changements comme le vrai (`onChanged`). Données INVENTÉES.
//   V1 rien ne tourne : « Rien en cours », discret, à sa place · V2 chaque étape écrite par le fond se lit tout de suite, sans rendu du panneau :
//   conversation → offre → message → « Envoyé à @… » → « Prochain message dans N s » qui descend · V3 le titre et la puce du compte ne bougent pas
//   V4 republication ET favoris : deux pastilles, lisibles, dans l'écran · V5 le détail au toucher · V6 l'interrupteur : allumé en < 100 ms (le fond
//   répond en 1,5 s), sans question ; trois touchers rapides ⇒ le dernier gagne ; refusé ⇒ revient et dit pourquoi
//  Captures à REGARDER : $BANC_CAPTURES/ext-favoris-direct/. `BANC_EXT=<arbre d'avant>` : rouge attendu.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const lit = (f) => (fs.existsSync(path.join(EXT, f)) ? fs.readFileSync(path.join(EXT, f), 'utf8') : '');
// 31 déc. (audit #6) le panneau tel qu'il s'ouvre : ses feuilles (vrm-badge-css.js, `_badge-source`) et vrm-pages.js (la tête à 390), sinon la
//   tête mesurée n'est pas celle que Julien voit.
const BADGE = require('./_badge-source.cjs')(EXT), UI = lit('vrm-ui.js') + '\n' + lit('vrm-pages.js'), CLOUD = lit('vrm-cloud.js'), PIL = lit('vrm-fav-auto.js') + '\n' + lit('vrm-pilule.js');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-favoris-direct') : path.join(require('os').tmpdir(), 'banc-ext-favoris-direct');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };
const MIN = 60000, T0 = Date.now();
const hm = (t) => new Date(t).toLocaleTimeString('fr', { hour: '2-digit', minute: '2-digit' });
const IDS = ['10925459603', '10925459604', '10925459605', '10925459606', '10925459607', '10925459608'];
const NOMS = Object.fromEntries(IDS.map((id, k) => [id, { titre: ['Manteau en laine camel', 'Baskets blanches cuir', 'Jean brut droit', 'Pull col roulé', 'Veste en jean', 'Sac cabas toile'][k] + ' inventé', num: String(41 + k), photo: `https://images1.vinted.net/banc/a${k}.svg` }]));
const serie = (etat, paires, x) => Object.assign({ v: 1, uid: '111', ids: IDS, i: 1, etat, lanceLe: T0 - 20 * MIN, espacement: { mode: 'fixe', min: 8, max: 8 }, options: { delai: 2 }, noms: NOMS, paires }, x || {});
const ETA = { n: 5, aujourdhui: 5, demain: 0, resteMs: 52 * MIN, finLe: T0 + 52 * MIN, calculeLe: T0 };
const ETATS = {
  repos: () => null,
  cours: () => serie('cours', { [IDS[0]]: { etape: 'planifiee', at: T0 - 3 * MIN, du: T0 + MIN, nouvelId: '11363188001' }, [IDS[1]]: { etape: 'cours', at: T0 - 20000 } }, { eta: ETA }),
  pause: () => serie('cours', { [IDS[0]]: { etape: 'fait', at: T0 - 9 * MIN, nouvelId: '11363188001' }, [IDS[1]]: { etape: 'attente', at: T0 - MIN, du: T0 + 12 * MIN, cause: 'pause' } }, { pauseJusqua: T0 + 12 * MIN, prochain: T0 + 12 * MIN, eta: Object.assign({}, ETA, { resteMs: 64 * MIN, finLe: T0 + 64 * MIN }) }),
  arret: () => serie('arretee', { [IDS[0]]: { etape: 'fait', at: T0 - 9 * MIN, nouvelId: '11363188001' }, [IDS[1]]: { etape: 'arret', at: T0 - MIN, code: 'vinted-pause', cause: 'pause', derniere: 'coffre', raison: 'Vinted demande de ralentir' } }, { arret: { id: IDS[1], code: 'vinted-pause' }, finLe: T0 - MIN }),
};
const ANN = IDS.map((id, k) => ({ id, titre: NOMS[id].titre, prix: 30 + k * 5, photo: NOMS[id].photo, num: NOMS[id].num, statut: 'en_vente' }));
const listes = (a) => ({ ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_sophie' }, offres: [],
  annonces: { lu: T0 - 2 * MIN, aConfirmer: false, total: 6, liste: ANN, toutes: ANN, nTous: 6, statuts: { en_vente: 6, brouillon: 0, masque: 0, reserve: 0, vendu: 0, a_confirmer: 0 } },
  automatisations: { favoris: { regle: true, versions: 1, rythme: 'normal', textes: ['Bonjour {pseudo} !'], offre: { mode: 'pct', pct: 10 }, auto: { actif: false, parHeure: 15, parJour: 60 } }, cadence: { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60 } }, notifications: { vu: T0, liste: [] }, ventes: { lu: T0 - 10 * MIN, total: 0, liste: [] }, messages: { lu: T0 - 5 * MIN, liste: [] }, autres: null, atelier: a, repubAFinir: [] });
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.822.3', code: '5.822.3', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_sophie', choix: 'oui', jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: null }, secu: { niveau: 'ok', texte: '' }, toutArrete: false, flux: { okAt: T0 - 3 * MIN } };
const photoSvg = () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#e9e4da"/><path d="M70 40h60l18 30-14 8v90H66V78l-14-8z" fill="#b08a5a"/><path d="M100 40v128" stroke="#8a6a42" stroke-width="3"/></svg>';
async function ouvrir(nav, nom, { store = {}, theme = 'sombre', largeur = 1440, hauteur = 900, mobile = false }) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: theme === 'clair' ? 'light' : 'dark', viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage(); const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => { const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/vinted\.net\/banc\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: photoSvg() });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff"><main style="height:2000px">Annonce…</main></body></html>' }); });
  await pg.goto('https://www.vinted.fr/member/111');
  await pg.evaluate(({ e, js, ui, cl, pl, th, L, st }) => {
    window.__envoyes = []; window.__ecrit = Object.assign({ vrmApparence: th }, st);
    const copie = (x) => JSON.parse(JSON.stringify(x)); const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = { runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, f) => { window.__envoyes.push(copie(msg)); let rep = { ok: true }; if (msg.action === 'etat') rep = copie(e); else if (msg.action === 'carteListes') rep = copie(L); else if (msg.action === 'offresCompte' && msg.quoi === 'risques-lire') rep = { ok: true, accepte: !window.__sansAccord }; else if (msg.action === 'offresCompte' && msg.quoi === 'risques-accepter') rep = { ok: true, accepte: msg.coche === true }; else if (msg.action === 'favorisAuto') { setTimeout(() => f && f(copie(window.__repAuto ? window.__repAuto(msg) : { ok: true, actif: msg.actif, auto: Object.assign({}, L.automatisations.favoris.auto, { actif: msg.actif }) })), 1500); return; } setTimeout(() => f && f(rep), 0); } },
      storage: { local: { get: (k, f) => { const o = Object.assign({}, window.__ecrit); if (f) setTimeout(() => f(o), 0); return Promise.resolve(o); }, set: (o, f) => { window.__ranger(o); if (f) setTimeout(f, 0); return Promise.resolve(); } }, onChanged: { addListener(fn) { (window.__ecoute = window.__ecoute || []).push(fn); } } } };
    window.__ranger = (o) => { const ch = {}; for (const k of Object.keys(o)) ch[k] = { oldValue: window.__ecrit[k], newValue: o[k] }; Object.assign(window.__ecrit, o); for (const fn of window.__ecoute || []) fn(ch, 'local'); };
    for (const t of [ui, cl, pl, js]) if (t) { const s = document.createElement('script'); s.textContent = t; document.documentElement.appendChild(s); }
  }, { e: ETAT, js: BADGE, ui: UI, cl: CLOUD, pl: PIL, th: theme, L: listes(ETATS[nom]()), st: store });
  await pg.waitForTimeout(250);
  return { ctx, pg, erreurs };
}
const montrer = async (pg, mobile) => { const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); } await pg.waitForTimeout(500); };
const clic = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await pg.waitForTimeout(300); };
const R = (pg, f, a) => pg.evaluate(f, a);

const QUI = { pseudo: 'membre_1', titre: NOMS[IDS[0]].titre, photo: NOMS[IDS[0]].photo, itemId: IDS[0] };
const direct = (x) => ({ vrmFavorisDirect: { 111: Object.assign({ at: Date.now(), etat: 'marche', code: 'espacement', qui: QUI, enFile: 9, envoyesJour: 2, heure: { n: 2, max: 15 }, jusqua: Date.now() + 42000 }, x) } });
const etape = (nom, vus) => ({ vrmFavorisEtape: { uid: '111', nom, at: Date.now(), n: 'n1', vus: vus || [], item: { id: IDS[0], titre: QUI.titre, photo: QUI.photo }, pseudo: 'membre_1' } });
const ranger = (pg, o) => pg.evaluate((x) => window.__ranger(x), o);
const etat = (pg) => pg.evaluate(() => { const S = document.getElementById('vrm-badge').shadowRoot, b = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((x) => Math.round(x * 10) / 10); };
  const vis = (el) => !!el && el.getClientRects().length > 0;
  const T = S.querySelector('.tete6'), h = S.querySelector('[data-vx-titre]'), pc = S.querySelector('[data-pc9]'), fe = S.querySelector('.tete6 .fermer');
  return { pl: [...S.querySelectorAll('.pl')].map((p) => { const t = p.querySelector('[data-pl-t]'), B = p.querySelector('[data-pl-b]'); return { s: p.getAttribute('data-pl-sorte'), k: p.getAttribute('data-pl'), t: t ? t.textContent : '', vu: vis(t), coupe: vis(t) && t.scrollWidth > t.clientWidth + 1, c: [...p.querySelectorAll('.pl-c, .pl-eta-c')].filter(vis).map((x) => x.textContent).join(' '), b: b(B), dit: B.getAttribute('aria-label') }; }), titre: b(h), puce: b(pc), tete: b(T), fermer: b(fe), large: innerWidth, rendu: S.querySelector('.vx6') && (S.querySelector('.vx6').__marque || 0) }; });
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  try {
    for (const [T, o] of [['1512', { largeur: 1512, hauteur: 900 }], ['1512-clair', { largeur: 1512, hauteur: 900, theme: 'clair' }], ['900', { largeur: 900, hauteur: 800 }], ['390', { largeur: 390, hauteur: 844, mobile: true }]]) {
      const photo = (pg, n) => pg.screenshot({ path: path.join(SORTIE, `ext-favoris-direct-${T}-${n}.png`), clip: o.mobile ? undefined : undefined });
      try {
        const t = await ouvrir(nav, 'repos', o), pg = t.pg; await montrer(pg, o.mobile); await clic(pg, '[data-onglet-b="annonces"]'); await pg.waitForTimeout(400);
        const r0 = await etat(pg); dit(r0.pl.length === 1 && r0.pl[0].t === 'Rien en cours' && r0.pl[0].b[3] >= 44, `${T} · V1 « Rien en cours », 44 px`, JSON.stringify(r0.pl)); await photo(pg, '1-repos');
        await pg.evaluate(() => { document.getElementById('vrm-badge').shadowRoot.querySelector('.vx6').__marque = 7; });
        const vus = [], faire = async (nom, x, attendu) => { await ranger(pg, x); await pg.waitForTimeout(60); const r = await etat(pg); const p = r.pl.find((y) => y.s === 'favoris') || {}; vus.push(r);
          dit(attendu.test(p.t || '') && attendu.test(p.dit || ''), `${T} · V2 ${nom} : « ${p.t} »`, JSON.stringify(r.pl)); await photo(pg, nom); return p; };
        await ranger(pg, direct({ code: 'envoi', jusqua: 0 }));
        await faire('2-conversation', etape('conversation'), /Ouvre la conversation/); await faire('3-offre', etape('offre', ['conversation']), /Fait l’offre/);
        const pm = await faire('4-message', etape('envoi', ['conversation', 'offre']), /Envoie le message/);
        dit(pm.vu || /Envoie/.test(pm.c), `${T} · V2 l’étape se LIT sur la pastille (« ${pm.vu ? pm.t : pm.c} »)`, JSON.stringify(pm));
        await ranger(pg, direct({ envoyesJour: 3, enFile: 8, jusqua: Date.now() + 42000 }));
        await faire('5-envoye', etape('envoye', ['conversation', 'offre', 'envoi']), /Envoyé à @membre_1/); await pg.waitForTimeout(5600);
        const a = (await etat(pg)).pl.find((y) => y.s === 'favoris'); await photo(pg, '6-rebours'); await pg.waitForTimeout(2100); const b = (await etat(pg)).pl.find((y) => y.s === 'favoris'), n = (x) => Number((/dans (\d+) s/.exec((x && x.t) || '') || [])[1]);
        dit(n(a) > 30 && n(a) - n(b) >= 1 && n(a) - n(b) <= 3, `${T} · V2 le compte à rebours descend (${a && a.t} → ${b && b.t})`);
        dit(vus.every((r) => JSON.stringify([r.titre[0], r.titre[1], r.puce && r.puce[0], r.fermer]) === JSON.stringify([r0.titre[0], r0.titre[1], r0.puce && r0.puce[0], r0.fermer]) && r.tete[3] === r0.tete[3] && r.rendu === 7), `${T} · V3 rien ne bouge autour, le panneau n’est pas redessiné`, JSON.stringify(vus.map((r) => [r.titre, r.puce, r.fermer, r.tete[3], r.rendu])));
        await faire('7-vinted', direct({ etat: 'pause', code: 'pause', jusqua: Date.now() + 30 * MIN }), /Vinted ralentit · reprise \d\d:\d\d/);
        await ranger(pg, direct({ jusqua: Date.now() + 30000 })); await ranger(pg, etape('offre', ['conversation'])); await clic(pg, '.pl[data-pl-sorte="favoris"] [data-pl-b]');
        const q = await pg.evaluate(() => { const P = document.getElementById('vrm-badge').shadowRoot.querySelector('.pl[data-pl-sorte="favoris"] [data-pl-pop]:not([hidden])'); if (!P) return null; const b = P.getBoundingClientRect(); return { t: P.innerText, dehors: b.left < 0 || b.right > innerWidth + 1, q: [...P.querySelectorAll('li')].map((x) => x.getAttribute('data-q')) }; });
        dit(q && !q.dehors && /@membre_1/.test(q.t) && /2 envoyés aujourd’hui/.test(q.t) && /9 en file/.test(q.t) && q.q.join() === 'fait,cours,suite', `${T} · V5 le détail : la personne, les étapes, envoyés et en file`, JSON.stringify(q)); await photo(pg, '8-detail');
        dit(!t.erreurs.length, `${T} · aucune erreur de page`, JSON.stringify(t.erreurs)); await t.ctx.close();
        // V4 — les deux ensemble
        const d = await ouvrir(nav, 'cours', Object.assign({ store: Object.assign({}, direct({ jusqua: Date.now() + 42000 })) }, o)); await montrer(d.pg, o.mobile); await clic(d.pg, '[data-onglet-b="annonces"]'); await d.pg.waitForTimeout(400);
        const r = await etat(d.pg), dedans = r.pl.every((p) => p.b[0] >= 0 && p.b[0] + p.b[2] <= r.large + 1 && p.b[3] >= 44 && p.b[2] >= 30), sep = r.pl.length === 2 && (r.pl[0].b[0] + r.pl[0].b[2] <= r.pl[1].b[0] + 1 || r.pl[0].b[1] + r.pl[0].b[3] <= r.pl[1].b[1] + 1);
        dit(r.pl.length === 2 && r.pl[0].s === 'repub' && /Republie 2\/6/.test(r.pl[0].dit) && /Prochain message dans/.test(r.pl[1].dit) && dedans && sep && r.fermer[0] + r.fermer[2] <= r.large, `${T} · V4 republication ET favoris, côte à côte`, JSON.stringify(r)); await photo(d.pg, '9-deux');
        await ranger(d.pg, direct({ code: 'apres_repub', jusqua: 0 })); await d.pg.waitForTimeout(60); const r2 = await etat(d.pg); dit(/Prochain message après l’article en cours/.test(r2.pl[1] && r2.pl[1].dit), `${T} · V4 « Prochain message après l’article en cours »`, JSON.stringify(r2.pl)); await d.ctx.close();
        // V6 — l'interrupteur
        const s = await ouvrir(nav, 'repos', o), sp = s.pg; await montrer(sp, o.mobile); await clic(sp, '[data-onglet-b="favoris"]'); await sp.waitForTimeout(500);
        const SW = '[data-ag-switch], [data-rf-auto]', lire = () => sp.evaluate((S0) => { const S = document.getElementById('vrm-badge').shadowRoot, w = S.querySelector(S0); return w ? { on: w.getAttribute('data-ag-switch') === 'on' || w.getAttribute('aria-pressed') === 'true', ferme: w.disabled, bas: (() => { const d = S.querySelector('.au9-dit'), f = S.querySelector('.fa11 .fz'); return !!(w && d) && d.getBoundingClientRect().top >= w.getBoundingClientRect().bottom - 1 && (!f || f.getBoundingClientRect().top >= d.getBoundingClientRect().bottom - 1); })(), y: Math.round(w.getBoundingClientRect().top), mot: ((S.querySelector('.tb-l[data-tb-l="favoris"] [data-tb-fait]') || {}).textContent || '') /* 2 janv. : dit une fois, dans le tableau de bord */, conf: !!S.querySelector('[data-ag-confirme], [data-ra-confirme="favoris-auto"]'), dit: ((S.querySelector('.au9-dit') || {}).textContent || ''), env: window.__envoyes.filter((m) => m.action === 'favorisAuto').map((m) => [m.actif, m.confirme]) } : null; }, SW);
        const tap = () => sp.evaluate((S0) => document.getElementById('vrm-badge').shadowRoot.querySelector(S0).click(), SW);
        const s0 = await lire(); await photo(sp, '10-eteint'); await tap(); await sp.waitForTimeout(40); const s1 = await lire(); await photo(sp, '11-allume');
        dit(s0 && !s0.on && s1.on && !s1.ferme && !s1.conf && s1.env.length === 1 && s1.env[0][0] === true && s1.env[0][1] === true, `${T} · V6 allumé à l’instant (le fond répond en 1,5 s), sans question`, JSON.stringify([s0, s1]));
        dit(s0 && /Ton message.*−10 %.*favoris récents/.test(s0.dit), `${T} · V6 la phrase dessous dit ce qui part`, s0 && s0.dit);
        dit(s0 && s0.bas && s1.bas && s0.y === s1.y && s1.mot === 'Prépare le premier message', `${T} · V6 la phrase SOUS l’interrupteur, qui ne bouge pas ; « Prépare le premier message » dans le tableau de bord`, JSON.stringify([s0, s1]));
        await tap(); await sp.waitForTimeout(30); await tap(); await sp.waitForTimeout(30); await tap(); await sp.waitForTimeout(30); const s2 = await lire(); await sp.waitForTimeout(3600); const s3 = await lire();
        dit(s2 && !s2.on && !s3.on && s3.env.length === 2 && s3.env[1][0] === false, `${T} · V6 quatre touchers rapides : éteint, deux écritures, la dernière volonté`, JSON.stringify([s2, s3]));
        await sp.evaluate(() => { window.__repAuto = () => ({ ok: false, code: 'serveur', raison: 'VRM n’a pas répondu : rien n’a changé.' }); }); await tap(); await sp.waitForTimeout(40); const s4 = await lire(); await sp.waitForTimeout(1700); const s5 = await lire(); await photo(sp, '12-refus');
        dit(s4.on && !s5.on && /VRM n’a pas répondu/.test(s5.dit), `${T} · V6 refusé : il revient et dit pourquoi`, JSON.stringify([s4, s5]));
        dit(!s.erreurs.length, `${T} · V6 aucune erreur`, JSON.stringify(s.erreurs)); await s.ctx.close();
        // V7 — (2 janv. 2027) l'accord des risques pas encore donné : rien ne part avant SA case, puis c'est allumé sans second toucher
        const z = await ouvrir(nav, 'repos', o), zp = z.pg; await zp.evaluate(() => { window.__sansAccord = true; }); await montrer(zp, o.mobile); await clic(zp, '[data-onglet-b="favoris"]'); await zp.waitForTimeout(500);
        const R7 = () => zp.evaluate((S0) => { const S = document.getElementById('vrm-badge').shadowRoot, w = S.querySelector(S0); return { f: !!S.querySelector('[data-risques-feuille]'), on: w.getAttribute('data-ag-switch') === 'on' || w.getAttribute('aria-pressed') === 'true', n: window.__envoyes.filter((m) => m.action === 'favorisAuto').length }; }, SW);
        const t7 = (q) => zp.evaluate((x) => document.getElementById('vrm-badge').shadowRoot.querySelector(x).click(), q);
        await t7(SW); await zp.waitForTimeout(80); const z0 = await R7(); await photo(zp, '12-accord'); await t7('[data-ri-case]'); await t7('[data-ri-oui]'); await zp.waitForTimeout(150); const z1 = await R7();
        dit(z0.f && !z0.on && z0.n === 0, `${T} · V7 sans accord : la feuille d’abord, rien ne part`, JSON.stringify(z0)); dit(!z1.f && z1.on && z1.n === 1, `${T} · V7 accord donné : allumé, sans second toucher`, JSON.stringify(z1)); await z.ctx.close();
      } catch (e) { ko++; console.log(`  ❌ ${T} — a levé : ${String(e && e.stack).slice(0, 400)}`); }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ext-favoris-direct : ${ok} ✅ · ${ko} ❌ — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
