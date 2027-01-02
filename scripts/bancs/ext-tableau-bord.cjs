// ════════════════════════════════════════════════════════════════════════
//  BANC « LE PETIT TABLEAU DE BORD » (2 janv. 2027, <tableau-bord-regle>) — le VRAI panneau (vrm-badge + vrm-ui + vrm-fav-auto + vrm-pilule) sur
//  une fausse page vinted.fr ; le faux `chrome.storage` publie ses changements comme le vrai, le faux fond range la suite. Données INVENTÉES.
//  Julien : « il faut quand même avoir le petit tableau de bord qui explique ce que VRM est en train de faire, c'est important » ; « quand les
//  republications ont coupé, il était plus là et on pouvait plus reprendre ».
//   B1 chaque état, sur Annonces ET Favoris : ce que VRM fait, l'avancée, la suite, la raison, les boutons attendus et pas un de plus
//   B2 la pastille dit la même chose · B3 même hauteur d'un état à l'autre, rien ne déborde, cibles 44 px, pas de double de la série dans la liste
//   B4 UNE SÉRIE COUPÉE RESTE : listes pas relues (`atelier: null`), page rechargée, panneau fermé puis rouvert, vieille de 7 h ou de 3 jours, un
//      autre article encore planifié, sans cause rangée, « en cours » sans signe depuis 3 h ; une autre boutique n'y est jamais
//   B5 chaque bouton : UNE commande, la ligne répond tout de suite, puis l'écran montre la suite ; refusé ⇒ la raison
//   B6 « Fermer » : elle ne revient pas ; une annonce restée hors ligne ne se ferme pas
//  Captures à REGARDER : $BANC_CAPTURES/ext-tableau-bord/. `BANC_EXT=<arbre d'avant>` : rouge attendu. `SEUL=<regex>` : un seul groupe.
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
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-tableau-bord') : path.join(require('os').tmpdir(), 'banc-ext-tableau-bord');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };
const MIN = 60000, T0 = Date.now();
const hm = (t) => new Date(t).toLocaleTimeString('fr', { hour: '2-digit', minute: '2-digit' });
const IDS = ['10925459603', '10925459604', '10925459605', '10925459606', '10925459607', '10925459608'];
const NOMS = Object.fromEntries(IDS.map((id, k) => [id, { titre: ['Manteau en laine camel', 'Baskets blanches cuir', 'Jean brut droit', 'Pull col roulé', 'Veste en jean', 'Sac cabas toile'][k] + ' inventé', num: String(41 + k), photo: `https://images1.vinted.net/banc/a${k}.svg` }]));
const serie = (etat, paires, x) => Object.assign({ v: 1, uid: '111', ids: IDS, i: 1, etat, lanceLe: T0 - 20 * MIN, espacement: { mode: 'fixe', min: 8, max: 8 }, options: { delai: 2 }, noms: NOMS, paires }, x || {});
const ETA = { n: 5, aujourdhui: 5, demain: 0, resteMs: 52 * MIN, finLe: T0 + 52 * MIN, calculeLe: T0 };
const ANN = IDS.map((id, k) => ({ id, titre: NOMS[id].titre, prix: 30 + k * 5, photo: NOMS[id].photo, num: NOMS[id].num, statut: 'en_vente' }));
const listes = (a) => ({ ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_sophie' }, offres: [],
  annonces: { lu: T0 - 2 * MIN, aConfirmer: false, total: 6, liste: ANN, toutes: ANN, nTous: 6, statuts: { en_vente: 6, brouillon: 0, masque: 0, reserve: 0, vendu: 0, a_confirmer: 0 } },
  automatisations: { favoris: { regle: true, versions: 1, rythme: 'normal', textes: ['Bonjour {pseudo} !'], offre: { mode: 'pct', pct: 10 }, auto: { actif: false, parHeure: 15, parJour: 60 } }, cadence: { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60 } }, notifications: { vu: T0, liste: [] }, ventes: { lu: T0 - 10 * MIN, total: 0, liste: [] }, messages: { lu: T0 - 5 * MIN, liste: [] }, autres: null, atelier: a, repubAFinir: [] });
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.822.3', code: '5.822.3', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_sophie', choix: 'oui', jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: null }, secu: { niveau: 'ok', texte: '' }, toutArrete: false, flux: { okAt: T0 - 3 * MIN } };
const photoSvg = () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#e9e4da"/><path d="M70 40h60l18 30-14 8v90H66V78l-14-8z" fill="#b08a5a"/><path d="M100 40v128" stroke="#8a6a42" stroke-width="3"/></svg>';
async function ouvrir(nav, A, { store = {}, theme = 'sombre', largeur = 1440, hauteur = 900, mobile = false }) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: theme === 'clair' ? 'light' : 'dark', viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage(); const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => { const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/vinted\.net\/banc\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: photoSvg() });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff"><main style="height:2000px">Annonce…</main></body></html>' }); });
  await pg.goto('https://www.vinted.fr/member/111');
  await pg.evaluate(({ e, js, ui, cl, pl, th, L, st }) => {
    window.__envoyes = []; window.__L = L; window.__ecrit = Object.assign({ vrmApparence: th }, st);
    const copie = (x) => JSON.parse(JSON.stringify(x)); const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = { runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, f) => { window.__envoyes.push(copie(msg)); let rep = { ok: true }; if (window.__fond) { const x = window.__fond(msg); if (x) { setTimeout(() => f && f(copie(x)), 300); return; } } if (msg.action === 'etat') rep = Object.assign(copie(e), window.__E || {}); else if (msg.action === 'carteListes') rep = copie(L); else if (msg.action === 'favorisAuto') { setTimeout(() => f && f(copie(window.__repAuto ? window.__repAuto(msg) : { ok: true, actif: msg.actif, auto: Object.assign({}, L.automatisations.favoris.auto, { actif: msg.actif }) })), 1500); return; } setTimeout(() => f && f(rep), 0); } },
      storage: { local: { get: (k, f) => { const o = Object.assign({}, window.__ecrit); if (f) setTimeout(() => f(o), 0); return Promise.resolve(o); }, set: (o, f) => { window.__ranger(o); if (f) setTimeout(f, 0); return Promise.resolve(); } }, onChanged: { addListener(fn) { (window.__ecoute = window.__ecoute || []).push(fn); } } } };
    window.__ranger = (o) => { const ch = {}; for (const k of Object.keys(o)) ch[k] = { oldValue: window.__ecrit[k], newValue: o[k] }; Object.assign(window.__ecrit, o); for (const fn of window.__ecoute || []) fn(ch, 'local'); };
    for (const t of [ui, cl, pl, js]) if (t) { const s = document.createElement('script'); s.textContent = t; document.documentElement.appendChild(s); }
  }, { e: ETAT, js: BADGE, ui: UI, cl: CLOUD, pl: PIL, th: theme, L: listes(A), st: store });
  await pg.waitForTimeout(250);
  return { ctx, pg, erreurs };
}
const montrer = async (pg, mobile) => { const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); } await pg.waitForTimeout(500); };
const clic = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await pg.waitForTimeout(300); };
const R = (pg, f, a) => pg.evaluate(f, a);

const QUI = { pseudo: 'membre_1', titre: NOMS[IDS[0]].titre, photo: NOMS[IDS[0]].photo, itemId: IDS[0] };
const direct = (x) => ({ vrmFavorisDirect: { 111: Object.assign({ at: Date.now(), etat: 'marche', code: 'espacement', qui: QUI, enFile: 9, envoyesJour: 2, heure: { n: 2, max: 15 }, jusqua: Date.now() + 42000 }, x) } });
const etape = (nom, vus, at) => ({ vrmFavorisEtape: { uid: '111', nom, at: at || Date.now(), n: 'n1', vus: vus || [], item: { id: IDS[0], titre: QUI.titre, photo: QUI.photo }, pseudo: 'membre_1' } });

const ranger = (pg, o) => pg.evaluate((x) => window.__ranger(x), o);
const fait = (k, t) => ({ etape: 'fait', at: T0 - t * MIN, nouvelId: '1136318800' + k }), [A, B, C] = IDS;
const arr = (x) => Object.assign({ etape: 'arret', at: T0 - 5 * MIN, code: 'vinted-pause', cause: 'pause', derniere: 'coffre', raison: 'Vinted demande de ralentir' }, x);
const H = 60;
// [nom, série, favoris, autre, attendu : { s: ligne de la série, f: ligne des favoris, r: ligne calme }] — [état, ce qui se lit, boutons]
const ETATS = [
  ['repos', null, null, {}, { r: [/Rien en cours/, /^$/] }],
  ['repos-fini', null, null, etape('envoye', [], T0 - 60 * MIN), { r: [/Rien en cours/, /Dernier message : @membre_1 · /] }],
  ['serie-cours', serie('cours', { [A]: fait(1, 9), [B]: { etape: 'cours', at: T0 - 20000, preuves: { coffre: T0 - 15000 } } }, { eta: ETA, prochain: T0 + 5 * MIN }), null, {}, { s: ['cours', /article 2 sur 6.*Prépare la nouvelle annonce.*N° 42 · Baskets.*fini vers \d\d:\d\d/i, 'Arrêter'] }],
  ['serie-entre', serie('cours', { [A]: fait(1, 9), [B]: fait(2, 2) }, { i: 2, prochain: T0 + 5 * MIN }), null, {}, { s: ['attend', /Republication · .*6.*Jean brut/, 'Arrêter'] }],
  ['serie-pause', serie('cours', { [A]: fait(1, 9), [B]: { etape: 'attente', at: T0 - MIN, du: T0 + 12 * MIN, cause: 'pause' } }, { pauseJusqua: T0 + 12 * MIN, prochain: T0 + 12 * MIN }), null, {}, { s: ['pause', /Baskets.*Reprend/, 'Arrêter'] }],
  ['serie-arretee', serie('arretee', { [A]: fait(1, 9), [B]: arr() }, { arret: { id: B, code: 'vinted-pause' }, finLe: T0 - MIN }), null, {}, { s: ['arret', /demande de ralentir.*Baskets.*(intacte|attendent)/, 'Reprendre|Fermer'] }],
  ['serie-hors-ligne', serie('arretee', { [A]: fait(1, 9), [B]: arr({ cachee: true, derniere: 'supprimee' }) }, { arret: { id: B }, finLe: T0 - MIN }), null, {}, { s: ['arret', /Baskets/, 'Reprendre'] }],
  ['serie-captcha', serie('arretee', { [A]: fait(1, 9), [B]: arr({ code: 'verification', cause: 'captcha', raison: 'Vinted demande une vérification' }) }, { arret: { id: B }, finLe: T0 - MIN }), null, {}, { s: ['arret', /vérification.*Baskets/, 'Reprendre|Ouvrir Vinted|Fermer'] }],
  ['serie-par-lui', serie('arretee', { [A]: fait(1, 9) }, { arretPar: 'lui', finLe: T0 - MIN }), null, {}, { s: ['arret', /Série arrêtée.*5 articles attendent.*Ensuite : N° 42/, 'Reprendre|Fermer'] }],
  ['serie-session', serie('cours', { [A]: fait(1, 9), [B]: { etape: 'attente', at: T0 - MIN, du: T0 + 2 * MIN, cause: 'session', session: true, sessionToi: true } }, { prochain: T0 + 2 * MIN }), null, {}, { s: ['pause', /Connecte-toi à Vinted/, 'Ouvrir Vinted|Arrêter'] }],
  ['serie-finie', serie('finie', Object.fromEntries(IDS.map((id, k) => [id, fait(k, 9)])), { i: 6, finLe: T0 - 2 * MIN }), null, {}, { s: ['fin', /6 en ligne sur 6.*Finie à \d\d:\d\d/, 'Fermer'] }],
  ['serie-finie-hier', serie('finie', Object.fromEntries(IDS.map((id, k) => [id, fait(k, 1500)])), { i: 6, lanceLe: T0 - 27 * H * MIN, finLe: T0 - 26 * H * MIN }), null, {}, { r: [/Rien en cours/, /Dernière série : 6 articles en ligne · /] }],
  ['fav-cours', null, { code: 'envoi', jusqua: 0 }, etape('envoi', ['conversation', 'offre']), { f: ['cours', /Favoris · 2 envoyés aujourd’hui.*Envoie le message.*@membre_1 · Manteau.*9 en file/, 'Pause'] }],
  ['fav-prochain', null, {}, {}, { f: ['attend', /Prochain message dans \d+ s.*@membre_1/, 'Pause'] }],
  ['fav-limite', null, { etat: 'pause', code: 'quota_heure', jusqua: T0 + 30 * MIN }, {}, { f: ['pause|attend', /30 min.*Limite de messages de l’heure/, 'Pause'] }],
  ['fav-pause-lui', null, { etat: 'pause', code: 'pause_agent', jusqua: 0 }, {}, { f: ['pause', /pause/i, 'Reprendre'] }],
  ['fav-muet', null, { at: T0 - 3 * H * MIN, jusqua: T0 - 179 * MIN }, {}, { f: ['pause', /./, 'Relancer'] }],
  ['fav-captcha', null, { etat: 'arret', code: 'verification', jusqua: 0 }, {}, { f: ['arret', /vérification/i, 'Ouvrir Vinted'] }],
  ['fav-eteint', null, { etat: 'eteint' }, {}, { r: [/Rien en cours/, /^$/] }],
  ['deux', serie('cours', { [A]: fait(1, 9), [B]: { etape: 'cours', at: T0 - 20000 } }, { prochain: T0 + 5 * MIN }), { code: 'apres_repub', jusqua: 0 }, {}, { s: ['cours', /Garde une copie.*Baskets/, 'Arrêter'], f: ['attend|cours', /après l’article en cours/, 'Pause'] }],
];
// B4 — une série coupée reste, avec sa cause et « Reprendre ».
const COUPEES = [
  ['7 h plus tard', serie('arretee', { [A]: fait(1, 430), [B]: arr({ at: T0 - 7 * H * MIN }) }, { lanceLe: T0 - 8 * H * MIN, arret: { id: B }, finLe: T0 - 7 * H * MIN }), /demande de ralentir/, 'Reprendre'],
  ['3 jours plus tard', serie('arretee', { [A]: fait(1, 4400), [B]: arr({ at: T0 - 72 * H * MIN }) }, { lanceLe: T0 - 73 * H * MIN, arret: { id: B }, finLe: T0 - 72 * H * MIN }), /demande de ralentir/, 'Reprendre'],
  ['un autre encore planifié', serie('arretee', { [A]: { etape: 'planifiee', at: T0 - 9 * MIN, du: T0 + 6 * MIN, nouvelId: '11363188001' }, [B]: arr() }, { arret: { id: B }, finLe: T0 - MIN }), /demande de ralentir.*En ligne à/, 'Reprendre'],
  ['sans cause rangée', serie('arretee', { [A]: fait(1, 9) }, { finLe: T0 - MIN }), /coupée en route/, 'Reprendre'],
  ['la cause sans article', serie('arretee', { [A]: fait(1, 9) }, { arret: { code: 'precieux', raison: 'Un article précieux attend ton accord' }, finLe: T0 - MIN }), /précieux/, 'Reprendre'],
  ['« en cours » sans signe depuis 3 h', serie('cours', { [A]: fait(1, 200), [B]: { etape: 'cours', at: T0 - 3 * H * MIN } }, { lanceLe: T0 - 4 * H * MIN, prochain: T0 - 3 * H * MIN }), /n’avance plus depuis \d\d:\d\d/, 'Relancer'],
];
const VIDE = { vrmAtelierRepub: null, vrmFavorisDirect: null, vrmFavorisEtape: null, vrmActionEnCours: null };
const lire = (pg) => pg.evaluate(() => { const S = document.getElementById('vrm-badge').shadowRoot, t = S.querySelector('.tb'), v = (x) => String((x && x.innerText) || '').replace(/\s+/g, ' ').trim(), b = (x) => { const r = x.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, h: r.height, w: r.width }; };
  const nom = (x) => x.innerText.trim() || x.getAttribute('aria-label');
  const P = [...S.querySelectorAll('.pl')].map((p) => ({ s: p.getAttribute('data-pl-sorte'), k: p.getAttribute('data-pl'), t: p.querySelector('[data-pl-b]').getAttribute('aria-label') }));
  if (!t) return { la: false, l: [], pl: P };
  return { la: true, page: t.getAttribute('data-tb'), b: b(t), vw: innerWidth, pl: P, dans: !!S.querySelector('.corps6 [data-atelier-etat]'), l: [...t.querySelectorAll('.tb-l')].map((l) => ({ s: l.getAttribute('data-tb-l'), k: l.getAttribute('data-tb-k'), t: v(l), fait: v(l.querySelector('[data-tb-fait]')), quoi: v(l.querySelector('[data-tb-quoi]')), g: [...l.querySelectorAll('button')].map(nom).join('|'), petits: [...l.querySelectorAll('button')].filter((x) => { const r = x.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).map(nom), sort: [...l.querySelectorAll('button, p, img')].filter((x) => { const r = x.getBoundingClientRect(), q = l.getBoundingClientRect(); return r.right > q.right + 1 || r.bottom > q.bottom + 1; }).length, coupe: [...l.querySelectorAll('.tb-f span, .tb-s')].filter((x) => x.scrollWidth > x.clientWidth + 1).map(v), h: b(l).h })) }; });
const page = async (pg, p) => { await clic(pg, `[data-onglet-b="${p}"]`); await pg.waitForTimeout(150); };
const poser = async (pg, E) => { const [, s, f, x] = E; await ranger(pg, Object.assign({}, VIDE, { vrmAtelierRepub: s }, f ? direct(f) : {}, x)); await pg.evaluate((a) => { window.__L.atelier = a; }, s); await pg.waitForTimeout(120); };
const SEUL = process.env.SEUL ? new RegExp(process.env.SEUL) : null;
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  const cas = async (X, f) => { if (SEUL && !SEUL.test(X)) return; try { await f(); } catch (e) { ko++; console.log(`  ❌ ${X} — a levé : ${String(e && e.stack).slice(0, 400)}`); } };
  const photo = (pg, n, r) => pg.screenshot({ path: path.join(SORTIE, `ext-tableau-bord-${n}.png`), clip: r && r.b && r.b.h ? { x: 0, y: 0, width: r.vw, height: Math.min(r.b.t + r.b.h + 220, 800) } : undefined });
  try {
    for (const [T, o] of [['1440', { largeur: 1440 }], ['1440-clair', { largeur: 1440, theme: 'clair' }], ['1280', { largeur: 1280, hauteur: 800 }], ['390', { largeur: 390, hauteur: 844, mobile: true }]]) await cas(`etats ${T}`, async () => {
      const t = await ouvrir(nav, null, o), pg = t.pg; await montrer(pg, o.mobile); const H1 = { annonces: new Set(), favoris: new Set() };
      for (const p of ['annonces', 'favoris']) { await page(pg, p); await pg.waitForTimeout(350);
        for (const E of ETATS) { const [nom, , , , att] = E; await poser(pg, E); const r = await lire(pg), X = `${T} · ${p} · ${nom}`, n = (att.s ? 1 : 0) + (att.f ? 1 : 0) || 1;
          const ls = r.l.find((l) => l.s === 'repub'), lf = r.l.find((l) => l.s === 'favoris'), lr = r.l.find((l) => l.s === 'rien'), va = (l, a) => l && new RegExp(`^(${a[0]})$`).test(l.k) && a[1].test(l.t) && l.g === a[2];
          dit(r.la && r.page === p && r.l.length === n && (!att.s || va(ls, att.s)) && (!att.f || va(lf, att.f)) && (!att.r || (lr && att.r[0].test(lr.fait) && att.r[1].test(lr.quoi) && !lr.g)), `${X} · B1 « ${r.l.map((l) => l.t).join(' // ')} »`, JSON.stringify(r.l));
          if (nom === 'serie-cours' && !o.mobile) dit(/Ensuite : N° 43 · Jean/.test(ls && ls.t), `${X} · B1 ce qui vient ensuite (à 390, l’heure de fin passe devant)`, ls && ls.t);
          const q = (s) => r.pl.find((x) => x.s === s);
          dit(r.la && (!att.s || ['serie-finie', 'serie-entre'].includes(nom) /* entre deux articles la pastille dit « Republie 2/6 · Prochaine » : la série vit */ || (q('repub') && (q('repub').k === 'cours') === (ls && ls.k === 'cours'))) && (!att.f || (q('favoris') && lf && q('favoris').k === lf.k)), `${X} · B2 la pastille et le tableau disent le même état`, JSON.stringify([r.pl, r.l.map((l) => l.k)]));
          dit(r.la && !r.dans && r.b.l >= 0 && r.b.r <= r.vw + 1 && r.l.every((l) => !l.petits.length && !l.sort), `${X} · B3 dans l’écran, 44 px, une seule fois`, JSON.stringify(r));
          const cs = r.l.flatMap((l) => l.coupe); if (cs.length && !o.mobile) dit(false, `${X} · B3 une phrase coupée`, cs.join(' | ')); else if (cs.length) console.log(`     (390, coupé : ${cs.join(' | ')})`);
          for (const l of r.l) if (l.s !== 'rien') H1[p].add(Math.round(l.h)); if (['1440', '390'].includes(T) || /deux|arretee/.test(nom)) await photo(pg, `${T}-${p}-${nom}`, r); }
        dit(H1[p].size === 1, `${T} · ${p} · B3 la même hauteur dans tous les états`, [...H1[p]].join(', ')); }
      dit(!t.erreurs.length, `${T} · aucune erreur de page`, JSON.stringify(t.erreurs)); await t.ctx.close(); });
    // B4
    for (const [nom, s, mot, bouton] of COUPEES) await cas(`coupee ${nom}`, async () => {
      const t = await ouvrir(nav, null, { store: { vrmAtelierRepub: s }, largeur: 1440 }), pg = t.pg, X = `coupée · ${nom}`, ok1 = (r) => !!r.l[0] && r.l[0].k === 'arret' && mot.test(r.l[0].t) && r.l[0].g.split('|')[0] === bouton;
      await montrer(pg); await page(pg, 'annonces'); await pg.waitForTimeout(300); let r = await lire(pg); dit(ok1(r), `${X} · B4 page rechargée, listes SANS la série : « ${(r.l[0] || {}).t} »`, JSON.stringify(r.l)); await photo(pg, 'coupee-' + nom.replace(/[^a-z0-9]+/gi, '-'), r);
      dit(r.pl[0] && r.pl[0].k !== 'cours' && r.pl[0].k !== 'rien', `${X} · B4 la pastille ne dit pas « en cours »`, JSON.stringify(r.pl));
      await page(pg, 'favoris'); r = await lire(pg); dit(ok1(r), `${X} · B4 sur Favoris aussi`, JSON.stringify(r.l));
      await clic(pg, '.fermer'); await montrer(pg); await page(pg, 'annonces'); r = await lire(pg); dit(ok1(r), `${X} · B4 panneau fermé puis rouvert`, JSON.stringify(r.l)); await t.ctx.close(); });
    await cas('coupee autre', async () => { const s = COUPEES[0][1], t = await ouvrir(nav, null, { store: { vrmAtelierRepub: Object.assign({}, s, { uid: '222' }) } }); await montrer(t.pg); await page(t.pg, 'annonces'); const r = await lire(t.pg); dit(r.l.length === 1 && r.l[0].s === 'rien', 'B4 la série d’une AUTRE boutique n’est jamais montrée', JSON.stringify(r.l)); await t.ctx.close(); });
    // B5 — chaque bouton, et la suite que le fond range.
    const E = Object.fromEntries(ETATS.map((x) => [x[0], x])), R1 = (x) => (r) => x.test((r.l[0] || {}).t || '');
    const enCours = serie('cours', { [A]: fait(1, 9), [B]: { etape: 'cours', at: T0 + 1 } }, { prochain: T0 + 5 * MIN }), stop = serie('arretee', { [A]: fait(1, 9) }, { arretPar: 'lui', finLe: T0 });
    for (const [nom, e, bouton, msg, apres, suite] of [
      ['Arrêter la série', E['serie-cours'], 'Arrêter', { action: 'atelierArreter' }, { vrmAtelierRepub: stop }, R1(/Série arrêtée.*Reprendre/)],
      ['Arrêter pendant la pause', E['serie-pause'], 'Arrêter', { action: 'atelierArreter' }, { vrmAtelierRepub: stop }, R1(/Série arrêtée.*Reprendre/)],
      ['Reprendre l’article arrêté', E['serie-arretee'], 'Reprendre', { action: 'atelierReprendre', id: B, confirme: true }, { vrmAtelierRepub: enCours }, R1(/article 2 sur 6.*Arrêter/)],
      ['Reprendre après son arrêt', E['serie-par-lui'], 'Reprendre', { action: 'serieRepartir', confirme: true }, { vrmAtelierRepub: enCours }, R1(/article 2 sur 6.*Arrêter/)],
      ['Reprendre une série coupée', ['', COUPEES[3][1], null, {}], 'Reprendre', { action: 'serieRepartir', confirme: true }, { vrmAtelierRepub: enCours }, R1(/article 2 sur 6.*Arrêter/)],
      ['Relancer la série muette', ['', COUPEES[5][1], null, {}], 'Relancer', { action: 'serieRepartir', confirme: true }, { vrmAtelierRepub: enCours }, R1(/article 2 sur 6.*Arrêter/)],
      ['Pause des favoris', E['fav-prochain'], 'Pause', { action: 'agentFavoris', quoi: 'pause' }, null, R1(/pause.*Reprendre/i)],
      ['Reprendre les favoris', E['fav-pause-lui'], 'Reprendre', { action: 'agentFavoris', quoi: 'reprendre' }, null, (r) => /Pause$/.test(r.l[0].g) && !/ta pause|en pause/i.test(r.l[0].t)],
      ['Relancer les favoris', E['fav-muet'], 'Relancer', { action: 'agentFavoris', quoi: 'reprendre' }, direct({ at: T0 + 200000 }), R1(/Prochain message.*Pause/)],
      ['Ouvrir Vinted', E['fav-captcha'], 'Ouvrir Vinted', { action: 'montrerVinted' }, null, 'ferme'],
    ]) await cas(`geste ${nom}`, async () => {
      const t = await ouvrir(nav, null, {}), pg = t.pg, X = `B5 ${nom}`; await montrer(pg); await page(pg, 'annonces'); await poser(pg, e);
      await pg.evaluate(([a, s]) => { window.__envoyes.length = 0; window.__fond = (m) => { if (m.action !== a) return null; if (s) setTimeout(() => { window.__L.atelier = s.vrmAtelierRepub || window.__L.atelier; window.__ranger(s); }, 150); return { ok: true }; }; }, [msg.action, apres]);
      const la = await pg.evaluate((b) => { const x = [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('.tb button')].find((y) => y.innerText.trim() === b); if (x) { x.click(); x.click(); } return !!x; }, bouton);
      await pg.waitForTimeout(40); const occupe = await pg.evaluate(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('.tb [aria-busy]')); await pg.waitForTimeout(700);
      const env = await pg.evaluate((a) => window.__envoyes.filter((m) => m.action === a), msg.action), r = await lire(pg);
      dit(la && env.length === 1 && Object.keys(msg).every((k) => env[0][k] === msg[k]), `${X} : UNE commande ${msg.action} (deux touchers)`, JSON.stringify([la, env])); dit(occupe, `${X} : la ligne répond tout de suite`);
      dit(suite === 'ferme' ? await pg.evaluate(() => !document.getElementById('vrm-badge').shadowRoot.querySelector('.carte').classList.contains('on')) : r.la && !!r.l[0] && suite(r), `${X} : l’écran le montre « ${suite === 'ferme' ? 'le panneau laisse Vinted' : (r.l[0] || {}).t} »`, JSON.stringify(r.l)); await t.ctx.close(); });
    await cas('geste refus', async () => { const t = await ouvrir(nav, null, {}), pg = t.pg; await montrer(pg); await page(pg, 'annonces'); await poser(pg, E['serie-arretee']); await pg.evaluate(() => { window.__fond = (m) => (m.action === 'atelierReprendre' ? { ok: false, raison: 'Aucun onglet vinted.fr n’est ouvert' } : null); }); await clic(pg, '.tb [data-tb-g^="reprendre"]'); await pg.waitForTimeout(500); const r = await lire(pg); dit(!!r.l[0] && /Aucun onglet/.test(r.l[0].t) && /^Reprendre/.test(r.l[0].g), 'B5 refusé : la raison, et « Reprendre » reste', JSON.stringify(r.l)); await photo(pg, 'refus', r); await t.ctx.close(); });
    await cas('geste toutarret', async () => { const t = await ouvrir(nav, null, {}), pg = t.pg; await pg.evaluate(() => { window.__E = { toutArrete: true, arretTout: { at: Date.now() } }; window.__fond = (m) => { if (m.action === 'toutArreter') { window.__E = { toutArrete: false }; return { ok: true, on: false }; } return null; }; }); await montrer(pg); await page(pg, 'favoris'); await poser(pg, E['fav-prochain']); await pg.waitForTimeout(700); let r = await lire(pg);
      dit(!!r.l[0] && r.l[0].k === 'arret' && r.l[0].g === 'Reprendre', `B1 « Tout arrêter » : « ${(r.l[0] || {}).t} »`, JSON.stringify(r.l)); await photo(pg, 'tout-arrete', r); await clic(pg, '.tb [data-tb-g="tout"]'); await pg.waitForTimeout(600); r = await lire(pg); const env = await pg.evaluate(() => window.__envoyes.filter((m) => m.action === 'toutArreter')); dit(env.length === 1 && env[0].on === false && !!r.l[0] && r.l[0].g === 'Pause', 'B5 « Reprendre » lève l’arrêt, les favoris repartent', JSON.stringify([env, r.l])); await t.ctx.close(); });
    // B6
    await cas('fermer', async () => { const t = await ouvrir(nav, null, {}), pg = t.pg; await montrer(pg); await page(pg, 'annonces'); await poser(pg, E['serie-arretee']); await clic(pg, '.tb-x'); const calme = (r) => !!r.l[0] && r.l[0].s === 'rien'; let r = await lire(pg); dit(calme(r) && r.pl.every((x) => x.s !== 'repub'), 'B6 « Fermer » : la ligne et la pastille partent', JSON.stringify(r)); await pg.waitForTimeout(1200); r = await lire(pg); dit(calme(r), 'B6 elle ne revient pas'); await ranger(pg, { vrmAtelierRepub: serie('arretee', { [A]: fait(1, 9), [B]: arr() }, { arret: { id: B }, finLe: T0 + 60000 }) }); await pg.waitForTimeout(200); r = await lire(pg); dit(!!r.l[0] && r.l[0].s === 'repub' && /^Reprendre/.test(r.l[0].g), 'B6 un NOUVEL arrêt se montre de nouveau', JSON.stringify(r.l)); await t.ctx.close(); });
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ext-tableau-bord : ${ok} ✅ · ${ko} ❌ — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
