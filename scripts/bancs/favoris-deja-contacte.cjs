// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « DÉJÀ CONTACTÉ » ET LA RANGÉE ENVOYÉE (ext. 5.554, 5 déc. 2026)
//
//  Julien, 5 déc. (ses mots) :
//   1. « Envoi terminé · 7 sur 8 envoyés · 1 sauté » : le favori sauté parce que l'acheteur était déjà contacté porte
//      « ! Sauté ». ⇒ « Déjà contacté », pastille neutre et calme (pas une alerte), compté « déjà contacté », pas « sauté ».
//   2. Dans la liste Favoris du panneau, un favori dont la conversation est déjà commencée ne propose PAS « Envoyer » :
//      « Déjà contacté » / « Conversation déjà commencée », et il n'est pas compté parmi ceux à envoyer. Par IDENTITÉ
//      (registre « jamais deux fois », article + acheteur ; saut noté sur CE favori), jamais par le titre.
//   3. « Message envoyé · Offre faite 26,60 € · 09:56 · Message envoyé · 09:57 · version 2 » ⇒ l'offre À CÔTÉ DU PRIX
//      (« 49 € → 26,60 € » et la réduction), puis UNE ligne propre (« ✓ Message envoyé » puis « 09:57 · version 2 »).
//
//  Le VRAI vrm-badge.js + vrm-ui.js (panneau) et le VRAI vrm-action.js (fenêtre d'envoi) sur une FAUSSE page vinted.fr,
//  faux `chrome`, données INVENTÉES. Jugé à 390 (doigt) et 1512 (grand panneau), clair et sombre :
//   W1  fenêtre : la ligne sautée « conversation déjà commencée » porte data-e="deja", « Déjà contacté », sans « ! » ni fond
//       d'alerte ; les chiffres : data-fav-deja=1, data-fav-sautes=0, « 1 déjà contacté », jamais « sauté » ;
//   W2  fenêtre : rien ne déborde, cibles ≥ 44 px ;
//   P1  panneau : les rangées déjà contactées (serveur « conversation », registre `deja`, saut noté `faits.deja`) : état
//       « deja », « Déjà contacté » + « Conversation déjà commencée », AUCUN « Envoyer », aucune case ;
//   P2  panneau : « Pas encore contactés » = 2, « Tout cocher » coche 2 (les déjà contactés ne comptent pas) ;
//   P3  panneau : l'offre faite à côté du prix — 49 € barré → 26,60 €, « −46 % », sur une ligne ;
//   P4  panneau : UNE ligne d'envoi (« hh:mm · version 2 »), « Message envoyé » une seule fois, plus de « Offre faite … » ;
//   P5  panneau : rien ne déborde (rangée, prix, étiquette, ligne) ;  P6 cibles ≥ 44 px.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : la 5.551 (rouge attendu). `--prouve` : chaque mutation ⇒ rouge.
//  Captures : $BANC_CAPTURES/favoris-deja-contacte (sinon scripts/bancs/captures/…).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const EXT0 = process.env.BANC_EXT || path.join(__dirname, '..', '..', 'vinted-sync-extension');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
// Chaque mutation réaffaiblit UNE règle de la 5.554 ⇒ le banc doit passer au rouge.
const MUTATIONS = {
  'fenetre-saute': ['vrm-action.js', "  const dejaFav = (x) => !!x && (x.etat === 'saute' || x.etat === 'pas') && RAISONS_DEJA_FAV.includes(String(x.r || ''));", '  const dejaFav = () => false;'],
  'panneau-registre': ['vrm-badge.js', "  const cochable6 = (x) => !!x && x.cochable === true && !dejaMarque6(x);", '  const cochable6 = (x) => !!x && x.cochable === true;'],
  'panneau-envoye': ['vrm-badge.js', "    if (R6_DEJA.has(r)) return { k: 'deja', t: TU('f6_e_deja'), raison: TU('f6_r_deja_conv') };", "    if (R6_DEJA.has(r)) return { k: 'envoye', t: TU('f6_e_envoye'), raison: TU('f6_r_deja_avant') };"],
  'prix-sans-offre': ['vrm-badge.js', '      if (po) return po;\n', ''],
  'pied-phrase': ['vrm-action.js', "      + `</div></div>`;   // 5.554", "      + `<div class=\"dit\">${esc(T('fa_verrou'))}</div></div></div>`;   // 5.554"],
  'pause-pourquoi': ['vrm-action.js', "      + (code ? `<span class=\"fp-c\"", "      + `<details class=\"fp-pq\" open><summary>${esc(T('f6_pourquoi'))}</summary><p>${esc(info)}</p></details>` + (code ? `<span class=\"fp-c\""],
  'pause-sans-donnee': ['vrm-action.js', "${p.req ? ` data-fav-pause-req=\"${esc(p.req)}\"` : ''}", ''],
  'deja-phrase': ['vrm-badge.js', "<span aria-hidden=\"true\">${esc(et.t)}</span></span>${det}`;", "<span aria-hidden=\"true\">${esc(et.t)}</span></span><small class=\"ev6l\">${esc(TU('f6_r_deja_conv'))} : VRM n’écrira pas à cette personne</small>${det}`;"],
  'deux-lignes': ['vrm-badge.js', "    if (Number(f.o) > 0 && !(Number(f.px) > 0)) l.push(TU('f6_d_offre_sans', { h: heure6(f.o) }));", "    if (Number(f.o) > 0) l.push(TU('f6_d_offre', { p: eurosFav(Number(f.px)), h: heure6(f.o) })); if (Number(f.m) > 0) l.push(TU('f6_d_message', { h: heure6(f.m) }));"],
};
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation', m], { encoding: 'utf8', env: Object.assign({}, process.env, { BANC_SANS_CAPTURE: '1' }) });
    const rouge = r.status === 1 && /❌/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
let EXT = EXT0;
if (arg('--mutation')) {
  const M = MUTATIONS[arg('--mutation')]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fav-deja-mut-'));
  for (const f of ['vrm-ui.js', 'vrm-badge.js', 'vrm-badge-css.js', 'vrm-action.js', 'inter-vrm.woff2', 'logo-vrm-96.png']) if (fs.existsSync(path.join(EXT0, f))) fs.copyFileSync(path.join(EXT0, f), path.join(dir, f));
  const s = fs.readFileSync(path.join(dir, M[0]), 'utf8');
  if (!s.includes(M[1])) { console.log('mutation introuvable : ' + arg('--mutation')); process.exit(2); }
  fs.writeFileSync(path.join(dir, M[0]), s.split(M[1]).join(M[2]));
  EXT = dir;
  process.on('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} });
}
const lire = (f) => (fs.existsSync(path.join(EXT, f)) ? fs.readFileSync(path.join(EXT, f), 'utf8') : '');
const SORTIE = process.env.BANC_SANS_CAPTURE ? '' : (process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'favoris-deja-contacte') : path.join(__dirname, 'captures', 'favoris-deja-contacte'));
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const cap = async (pg, nom) => { if (!SORTIE) return; try { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); } catch (_) {} };

// ── Données inventées ─────────────────────────────────────────────────────────────────────────────────────────
const MIN = 60000, T0 = Date.now();
const tO = T0 - 50 * MIN, tM = tO + MIN;
const img = (c) => `https://images1.vinted.net/banc/${c}.jpg`;
const base = (k, titre, prix, x) => Object.assign({ id: 'd' + k, itemId: String(800 + k), pseudo: 'acheteuse_' + k, titre, prix, date: new Date(T0 - (k * 23 + 4) * MIN).toISOString(), photo: img('d' + k) }, x);
const FAVS = [
  base(0, 'Nike Air Force 1 blanches taille 42', 49, { envoi: 'a_envoyer', cochable: true, offre: 44.1, texte: 'Bonjour acheteuse_0 !' }),
  base(1, 'Adidas Campus 00s grises taille 40', 49, { envoi: 'envoye', offreFaite: true, cochable: false }),
  base(2, 'New Balance 530 argent taille 41', 65, { envoi: 'pas_envoye', raisonEnvoi: 'conversation', cochable: false }),
  // Le serveur ne sait pas (nouvelle notification du MÊME acheteur pour le MÊME article) ; le fond l'a marqué par le registre.
  base(3, 'Asics Gel-1130 blanc argent taille 39', 72, { envoi: 'a_envoyer', cochable: true, deja: 'registre', offre: 64.8, texte: 'Bonjour acheteuse_3 !' }),
  // Le serveur ne sait pas ; l'envoi l'a SAUTÉ (conversation déjà commencée) et le fond l'a noté sur CE favori (`faits.deja`).
  base(4, 'Salomon XT-6 noires taille 44', 120, { envoi: 'a_envoyer', cochable: true, offre: 108, texte: 'Bonjour acheteuse_4 !' }),
  base(5, 'Puma Speedcat rouges taille 38', 55, { envoi: 'a_envoyer', cochable: true, offre: 49.5, texte: 'Bonjour acheteuse_5 !' }),
  base(6, 'Nike Dunk Low Panda taille 43', 89, { envoi: 'envoye', cochable: false }),
];
const FAITS = { d1: { o: tO, px: 26.6, m: tM, v: 2 }, d4: { deja: tO }, d6: { m: tM + MIN, v: 3 } };
const APERCU = { etat: 'pret', total: 4, nonProuves: 0, ecartes: 0, selection: [], liste: FAVS.filter((x) => x.cochable), tous: FAVS, totalTous: FAVS.length, retires: 0, max: 15,
  message: { versions: 3, offre: { mode: 'pct', valeur: 10, arrondi: false }, intervalleMinutes: 1, intervalleMaxMinutes: 2, rythme: 'normal' }, reglages: { version: 1, message: 'Bonjour {pseudo}', pourcentage: 10, offreMode: 'pct' } };
const LISTES = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_banc' }, offres: [], annonces: { lu: T0 - 20 * MIN, total: 0, liste: [], toutes: [], nTous: 0, statuts: {} },
  automatisations: { favoris: { regle: true, versions: 3, rythme: 'normal', textes: ['Bonjour {pseudo}'], auto: { actif: false } } }, notifications: { vu: T0, liste: [] }, ventes: { lu: T0, total: 0, liste: [] }, messages: { lu: T0, liste: [] }, autres: null };
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.558.0', code: '5.558.0', vrm: { ok: true, connecte: true, email: 'banc@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_banc', choix: 'oui', jauge: { h: 3, maxH: 50, j: 10, maxJ: 200, complet: true }, favoris: { apercu: { at: T0 - MIN, etat: 'pret', total: 4 }, file: null, faits: FAITS } },
  secu: { niveau: 'ok', texte: 'Tout va bien' }, toutArrete: false, flux: { okAt: T0 - 3 * MIN }, liens: [], capteCoupe: false };
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGO4eechAAUoApeWrujeAAAAAElFTkSuQmCC', 'base64');
const VIG = (u) => { const n = (u.match(/d(\d)\.jpg/) || [])[1] || '0'; const c = ['#d8d4cc', '#8a8f96', '#c9ced6', '#eceae4', '#2b2b2e', '#c4463a', '#f2f2f2'][Number(n) % 7]; return `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="${c}"/><path d="M10 64q24-22 76-8v12H10z" fill="#fff" opacity=".75"/></svg>`; };

// ── Le panneau ────────────────────────────────────────────────────────────────────────────────────────────────
async function panneau(nav, { largeur, hauteur = 900, mobile = false, theme }) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: theme === 'clair' ? 'light' : 'dark', viewport: { width: largeur, height: hauteur }, locale: 'fr-FR', timezoneId: 'Europe/Paris' }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return fs.existsSync(path.join(EXT, 'logo-vrm-96.png')) ? r.fulfill({ status: 200, contentType: 'image/png', body: fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')) }) : r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL });
    if (/\/inter-vrm\.woff2$/.test(u)) return fs.existsSync(path.join(EXT, 'inter-vrm.woff2')) ? r.fulfill({ status: 200, contentType: 'font/woff2', body: fs.readFileSync(path.join(EXT, 'inter-vrm.woff2')) }) : r.fulfill({ status: 404, body: '' });
    if (/vinted\.net\/banc\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: VIG(u) });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff;font-family:sans-serif"><header style="height:64px;border-bottom:1px solid #ddd;padding:20px">Une page Vinted</header><main style="padding:20px;height:2000px">Annonces…</main></body></html>' });
  });
  await pg.goto('https://www.vinted.fr/catalog');
  await pg.evaluate(({ e, js, ui, ap, L, theme }) => {
    window.__envoyes = []; window.open = () => null;
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = {
      runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, cb) => {
          window.__envoyes.push(copie(msg));
          let rep = { ok: true };
          if (msg.action === 'etat') rep = copie(e);
          else if (msg.action === 'carteListes') rep = copie(L);
          else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
          else if (msg.action === 'favorisCarte' && msg.quoi === 'apercu') rep = { ok: true, uid: '111', apercu: copie(ap) };
          else if (msg.action === 'favorisCarte' && msg.quoi === 'lancer') rep = { ok: false };
          setTimeout(() => cb && cb(rep), 0);
        } },
      i18n: { getUILanguage: () => 'fr-FR' },
      storage: { local: { get: (k, cb) => { const v = { vrmApparence: theme }; if (cb) setTimeout(() => cb(v), 0); return Promise.resolve(v); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } },
    };
    const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u);
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: ETAT, js: require('./_badge-source.cjs')(EXT, lire('vrm-badge.js')), ui: lire('vrm-ui.js'), ap: APERCU, L: LISTES, theme });
  await pg.waitForTimeout(400);
  await pg.evaluate(async () => { for (let i = 0; i < 30; i++) { if ([...document.fonts].some((f) => /Inter VRM/.test(f.family) && f.status === 'loaded')) return; await new Promise((r) => setTimeout(r, 100)); } });
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(450);
  await pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; for (const q of ['.side6 [data-onglet-b="messages"]', '.om17 [data-onglet-b="favoris"]']) { const x = r.querySelector(q); if (x) x.click(); } });
  await pg.waitForTimeout(700);
  return { ctx, pg, erreurs };
}
const lireP = (pg) => pg.evaluate(() => {
  const r = document.getElementById('vrm-badge').shadowRoot, q = (s) => r.querySelector(s);
  const vis = (el) => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  const rangs = Array.from(r.querySelectorAll('.fav6-table .rangs > li[data-fav-qui]'));
  const net = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const R = {};
  for (const li of rangs) {
    const id = li.getAttribute('data-fav-qui'), etat = li.querySelector('.cel6[data-col="etat"]'), prix = li.querySelector('.cel6[data-col="prix"]');
    const po = li.querySelector('[data-fav6-prix-offre]'), pol = po && po.querySelector('.po6-l');
    const lignes = Array.from(li.querySelectorAll('[data-fav6-envoi-ligne]')).filter(vis);
    // Ce qui est coupé : un élément de texte dont le contenu dépasse sa boîte (ellipsis compris), ou qui sort de la rangée.
    const lr = li.getBoundingClientRect();
    const coupes = Array.from(li.querySelectorAll('.po6-l, .po6-p, .et6, .ev6l, .art6 .ti, .cel6')).filter(vis).filter((el) => { const x = el.getBoundingClientRect(); return el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible' && !el.matches('.art6 .ti') || x.right > lr.right + 1 || x.left < lr.left - 1; }).map((el) => el.className + ':' + net(el.textContent).slice(0, 24));
    R[id] = { k: li.getAttribute('data-fav-etat6'), etiquette: net((etat && etat.querySelector('.et6') || {}).textContent) || net(((etat && etat.querySelector('.et6.et6-coche')) || { getAttribute: () => '' }).getAttribute('title')) /* 5.583 : la coche grise porte le mot en titre */, etatTxt: net(etat && etat.innerText), rowTxt: net(li.innerText),
      envoyer: li.querySelectorAll('[data-fav6-un], [data-fav6-reprendre]').length, coche: !!li.querySelector('input[data-fav-coche]'),
      raisonDeja: (((li.querySelector('[data-fav-raison6="deja"]') || { getAttribute: () => '' }).getAttribute('aria-label') || '').split(' · ').slice(1).join(' · ')) /* 5.583 : la raison au lecteur d'écran */,
      // 5.554 (« même pas de texte explicatif ») : les textes VISIBLES de la rangée, hors le titre de l'article (une donnée).
      phrases: Array.from(li.querySelectorAll('*')).filter((el) => !el.closest('.art6 .ti') && vis(el)).map((el) => net([...el.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join(' '))).filter((t) => t.split(' ').filter((w) => /[\p{L}\p{N}]/u.test(w)).length > 4),
      version: (li.querySelector('[data-fav6-version]') || { getAttribute: () => null }).getAttribute('data-fav6-version'),
      po: po ? { prix: po.getAttribute('data-prix'), offre: po.getAttribute('data-offre'), pct: po.getAttribute('data-pct'), txt: net(po.innerText), barre: !!po.querySelector('s'), fleche: !!po.querySelector('.po6-f svg'), h: pol ? Math.round(pol.getBoundingClientRect().height) : 0 } : null,
      prixTxt: net(prix && prix.innerText), lignes: lignes.map((l) => net(l.innerText)), coupes };
  }
  const ctl = Array.from(r.querySelectorAll('.fav6 button, .fav6 input:not([type="checkbox"]), .fav6 label.case5')).filter(vis);
  const seg = (k) => { const b = q(`[data-fav6-filtre="${k}"] b`); return b ? b.textContent : null; };
  const carte = q('.carte'), zone = q('.fav6');
  return { rangs: R, nouveaux: seg('nouveaux'), envoyes: seg('envoyes'), petits: ctl.filter((b) => b.getBoundingClientRect().height < 43.5).map((b) => (b.className || b.tagName) + ':' + Math.round(b.getBoundingClientRect().height)),
    debord: document.documentElement.scrollWidth > window.innerWidth || !!(carte && carte.scrollWidth > carte.clientWidth + 1) || !!(zone && zone.scrollWidth > zone.clientWidth + 1) };
});

// ── La fenêtre d'envoi (vrm-action.js) ────────────────────────────────────────────────────────────────────────
const PH = 'https://images1.vinted.net/banc/';
const TITRES = ['New Balance 9060 gris taille 38,5', 'Adidas Samba OG noires taille 41', 'Nike P-6000 noir taille 39', 'Nike Air Max 1 bleu taille 43', 'Salomon XT-6 blanc taille 39,5', 'Asics Gel-Kayano 14 argent taille 42', 'Puma Suede bleues taille 40', 'Vans Old Skool noires taille 44'];
const LIGNES = TITRES.map((t, i) => ({ id: String(9001 + i), photo: PH + 'd' + (i % 7) + '.jpg', titre: t, etat: 'envoye', ...(i % 3 === 0 ? { offre: 1 } : {}) }));
LIGNES[4] = Object.assign({}, LIGNES[4], { etat: 'saute', r: 'conversation_deja_contactee' });   // ce que le fond pose (ignore ⇒ saute, `lignesFavoris`)
delete LIGNES[4].offre;
const FIN = { v: 1, actif: false, sorte: 'favoris', uid: '424242', debut: 1, fait: 7, total: 8, enCours: false, prochain: null, quoi: '', attente: '', item: { id: '9008', photo: PH + 'd0.jpg', titre: TITRES[7] }, suivants: [], lignes: LIGNES, etapeFav: 'confirmation', fin: { at: T0, raison: 'fini' }, maj: T0 };
const PAUSE = () => ({ v: 1, actif: true, sorte: 'favoris', uid: '424242', debut: T0 - 9 * MIN, fait: 3, total: 6, enCours: false, prochain: null, quoi: '', attente: 'pause', pauseVintedJusqua: Date.now() + 14 * MIN,
  pauseVintedCause: { statut: 429, quoi: 'api', niveau: 1, minutes: 15, depuis: Date.now() - MIN, req: { m: 'GET', h: 'api', c: '/messaging/main/conversations/:uuid' } },
  item: { id: '9004', photo: PH + 'd3.jpg', titre: TITRES[3] }, suivants: [], lignes: LIGNES.slice(0, 6).map((x, i) => Object.assign({}, x, { etat: i < 3 ? 'envoye' : 'attente', r: undefined })), maj: Date.now() });
async function fenetre(nav, { largeur, mobile, theme }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 900 }, deviceScaleFactor: mobile ? 2 : 1, hasTouch: !!mobile, isMobile: !!mobile, locale: 'fr-FR', colorScheme: theme === 'clair' ? 'light' : 'dark' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/vinted\.net/.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: VIG(u) });
    return r.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;font:15px system-ui;background:#f4f4f4"><header style="height:60px;background:#fff;border-bottom:1px solid #ddd;display:flex;align-items:center;padding:0 24px"><b style="color:#09b1ba;font-size:24px">Vinted</b></header>${Array.from({ length: 20 }, (_, i) => `<p style="margin:0;padding:18px 24px;border-bottom:1px solid #e5e5e5">Annonce ${i + 1}</p>`).join('')}</body></html>` });
  });
  await pg.addInitScript(({ ui, act, etat }) => {
    const o = Element.prototype.attachShadow; Element.prototype.attachShadow = function (x) { return o.call(this, Object.assign({}, x, { mode: 'open' })); };
    // Comme la vraie vie (et le banc favoris-auto F5) : l'envoi EN COURS d'abord, puis la fin posée par le fond.
    window.__store = { vrmActionEnCours: Object.assign({}, etat, { actif: true, enCours: true, fin: null, lignes: etat.lignes.map((x, i) => (i === etat.lignes.length - 1 ? Object.assign({}, x, { etat: 'cours' }) : x)) }), vrmFile: { v: 1, pause: '', entrees: [], faites: [] } };
    const ecoutes = [];
    window.__poser = (a) => { window.__store.vrmActionEnCours = a; for (const f of ecoutes) try { f({ vrmActionEnCours: { newValue: a } }, 'local'); } catch (_) {} };
    window.__fin = etat;
    window.chrome = { runtime: { id: 'ext', lastError: null, sendMessage: (msg, cb) => { setTimeout(() => { if (msg.action === 'etat') cb && cb({ ok: true, action: window.__store.vrmActionEnCours }); else cb && cb({ ok: true }); }, 5); } },
      i18n: { getUILanguage: () => 'fr' },
      storage: { local: { get: (k, cb) => { setTimeout(() => cb && cb(window.__store), 0); return Promise.resolve(window.__store); }, set: (x, cb) => { Object.assign(window.__store, x); cb && setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener: (f) => ecoutes.push(f) } } };
    const charger = () => setTimeout(() => { for (const js of [ui, act]) { const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s); } }, 50);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', charger); else charger();
  }, { ui: lire('vrm-ui.js'), act: lire('vrm-action.js'), etat: FIN });
  await pg.goto('https://www.vinted.fr/catalog');
  await pg.waitForTimeout(1300);
  await pg.evaluate(() => window.__poser(window.__fin));
  await pg.waitForTimeout(700);
  return { ctx, pg, errs };
}
const lireW = (pg) => pg.evaluate(() => {
  const h = document.getElementById('vrm-action'), r = h && h.shadowRoot; if (!r) return null;
  const v = r.querySelector('[data-action-fav-fin]'); if (!v) return { fin: false };
  const net = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const lignes = [...r.querySelectorAll('.fav-l')].map((l) => { const e = l.querySelector('.fav-e'); const cs = e ? getComputedStyle(e) : null, av = e ? getComputedStyle(e, '::before').content : '';
    return { e: l.getAttribute('data-e'), chip: net(e && e.textContent), avant: av, fond: cs ? cs.backgroundColor : '', raison: net((l.querySelector('[data-fav-raison]') || {}).textContent) }; });
  const ch = r.querySelector('.fav-chiffres');
  const boite = r.querySelector('.boite').getBoundingClientRect();
  const deborde = [...r.querySelectorAll('.boite *')].filter((e) => { const x = e.getBoundingClientRect(); return x.width && (x.right > boite.right + 1 || x.left < boite.left - 1); }).length;
  const petits = [...r.querySelectorAll('button')].filter((b) => b.getClientRects().length && b.getBoundingClientRect().height < 43.5).map((b) => net(b.textContent));
  const phrases = [...r.querySelectorAll('.boite *')].filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && !el.closest('.ltt, .fav-ti, .vu-lu-seul, details:not([open]) > :not(summary)')).map((el) => net([...el.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join(' '))).filter((t) => t.split(' ').filter((w) => /[\p{L}\p{N}]/u.test(w)).length > 4);
  return { fin: true, phrases, lignes, deja: ch && ch.getAttribute('data-fav-deja'), sautes: ch && ch.getAttribute('data-fav-sautes'), envoyes: ch && ch.getAttribute('data-fav-envoyes'), chiffres: net(ch && ch.innerText), titre: net((r.querySelector('.fav-fin-t') || {}).textContent), deborde, petits };
});

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const TAILLES = [{ T: '1512-clair', largeur: 1512, theme: 'clair' }, { T: '1512-sombre', largeur: 1512, theme: 'sombre' }, { T: '390-clair', largeur: 390, hauteur: 844, mobile: true, theme: 'clair' }, { T: '390-sombre', largeur: 390, hauteur: 844, mobile: true, theme: 'sombre' }];
  for (const o of TAILLES) {
    console.log('\n' + o.T);
    // ── W : la fenêtre ──
    try {
      const w = await fenetre(nav, o);
      const m = await lireW(w.pg);
      const L = (m && m.lignes) || [], d = L[4] || {};
      if (!m || !m.fin) { dit(false, `W ${o.T} : la fenêtre « Envoi terminé » est montée`, JSON.stringify(m)); await cap(w.pg, `fenetre-${o.T}`); await w.ctx.close(); throw new Error('pas de fenêtre'); }
      dit(m && m.fin && d.e === 'deja' && d.chip === 'Déjà contacté' && !/!/.test(d.avant) && !/Sauté/.test(L.map((x) => x.chip).join('|')), `W1 ${o.T} : la ligne sautée « conversation déjà commencée » ⇒ « Déjà contacté », sans « ! »`, JSON.stringify(d));
      const ref = L.find((x) => x.e === 'envoye') || {};
      // 5.583 (Julien, 8 déc. : « sobre, pas de texte ») : « Déjà contacté » = la coche GRISE discrète — fond nul ou à peine teinté
      //   (alpha ≤ 0,1), jamais le fond plein de « envoyé » ni un fond d'alerte.
      const al = /rgba?\([^)]*?,\s*([\d.]+)\)/.exec(d.fond || ''), transparent = /transparent/.test(d.fond || '') || (al && /^rgba/.test(d.fond) && Number(al[1]) <= 0.1);
      dit(transparent && d.fond !== ref.fond, `W1 ${o.T} : pastille neutre et calme (coche grise, ni fond d'alerte ni fond « envoyé »)`, JSON.stringify({ deja: d.fond, envoye: ref.fond }));
      dit(m && m.deja === '1' && m.sautes === '0' && m.envoyes === '7' && /1\s*déjà contacté/.test(m.chiffres) && !/saut/i.test(m.chiffres), `W1 ${o.T} : compté « 1 déjà contacté », jamais « sauté » (${m && m.chiffres})`, JSON.stringify({ deja: m && m.deja, sautes: m && m.sautes, t: m && m.chiffres }));
      dit(m && !m.phrases.length, `W3 ${o.T} : aucune phrase explicative dans la fenêtre (aucun texte visible de plus de 4 mots hors le titre d'un article)`, JSON.stringify(m && m.phrases));
      dit(m && !m.deborde && !m.petits.length && !w.errs.length, `W2 ${o.T} : rien ne déborde, cibles ≥ 44 px, aucune erreur`, JSON.stringify({ d: m && m.deborde, p: m && m.petits, e: w.errs }));
      await cap(w.pg, `fenetre-${o.T}`);
      // ── W4 : la pause de Vinted (429, requête refusée connue) — des données seulement, la cause en infobulle ──
      await w.pg.evaluate((a) => window.__poser(a), PAUSE()); await w.pg.waitForTimeout(800);
      // 5.583 (<pause-note-regle>) : une pause de Vinted rend la page — d'abord la petite note (code, reprise), « Afficher » rouvre le bloc.
      const note = await w.pg.evaluate(() => { const h = document.getElementById('vrm-action'), r = h && h.shadowRoot, g = r && r.querySelector('[data-agrandir]'); return h && h.hasAttribute('data-pause-note') ? { code: h.getAttribute('data-pause-note'), texte: String((r && r.textContent) || '').replace(/\s+/g, ' ').trim(), agrandir: !!g } : null; });
      dit(note && note.code === '429' && /Pause Vinted/.test(note.texte) && /Reprise \d\d:\d\d/.test(note.texte) && note.agrandir, `W4 ${o.T} : la pause de Vinted ⇒ la petite note « Pause Vinted · 429 · Reprise hh:mm », « Afficher » à côté`, JSON.stringify(note));
      await cap(w.pg, `pause-note-${o.T}`);
      await w.pg.evaluate(() => { const g = document.getElementById('vrm-action').shadowRoot.querySelector('[data-agrandir]'); if (g) g.click(); }); await w.pg.waitForTimeout(600);
      const pz = await w.pg.evaluate(() => {
        const r = document.getElementById('vrm-action').shadowRoot, p = r.querySelector('[data-fav-pause]'), net = (t) => String(t || '').replace(/\s+/g, ' ').trim();
        const vis = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && !el.closest('.ltt, .fav-ti, .vu-lu-seul, details:not([open]) > :not(summary)');
        const phrases = [...r.querySelectorAll('.boite *')].filter(vis).map((el) => net([...el.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join(' '))).filter((t) => t.split(' ').filter((w) => /[\p{L}\p{N}]/u.test(w)).length > 4);
        return p ? { k: p.getAttribute('data-fav-pause'), titre: net((p.querySelector('[data-fav-pause-titre]') || {}).textContent), heure: net((p.querySelector('.fp-h') || {}).textContent), dans: !!p.querySelector('[data-action-reprise]'), code: (p.querySelector('[data-fav-pause-code]') || { textContent: '' }).textContent,
          info: p.getAttribute('title') || '', req: p.getAttribute('data-fav-pause-req') || '', pourquoi: !!r.querySelector('.fp-pq'), phrases, pied: !!r.querySelector('.boite > .dit') } : null;
      });
      dit(pz && pz.k === 'vinted' && pz.titre === 'Pause Vinted' && pz.code === '429' && /^Reprise \d\d:\d\d$/.test(pz.heure) && pz.dans, `W4 ${o.T} : « ⏸ Pause Vinted · 429 », « Reprise hh:mm · dans … »`, JSON.stringify(pz));
      dit(pz && /429/.test(pz.info) && /15 min/.test(pz.info) && /\/messaging\/main\/conversations\/:uuid/.test(pz.info) && pz.req, `W4 ${o.T} : la cause, la requête refusée et le palier restent là — en infobulle`, JSON.stringify(pz && pz.info));
      dit(pz && !pz.pourquoi && !pz.pied && !pz.phrases.length, `W4 ${o.T} : ni « Pourquoi ? », ni phrase de pied, aucune phrase explicative`, JSON.stringify(pz && { p: pz.pourquoi, d: pz.pied, ph: pz.phrases }));
      await cap(w.pg, `pause-${o.T}`);
      await w.ctx.close();
    } catch (x) { dit(false, `W ${o.T} — a levé`, x && x.message); }
    // ── P : le panneau ──
    try {
      const t = await panneau(nav, o);
      const a = await lireP(t.pg);
      const R = a.rangs, deja = ['d2', 'd3', 'd4'];
      dit(deja.every((id) => R[id] && R[id].k === 'deja' && R[id].etiquette === 'Déjà contacté' && R[id].raisonDeja === 'Conversation déjà commencée'), `P1 ${o.T} : serveur, registre et saut noté ⇒ « Déjà contacté » (« Conversation déjà commencée » dite au lecteur d'écran)`, JSON.stringify(deja.map((id) => R[id] && [R[id].k, R[id].etiquette, R[id].raisonDeja])));
      dit(deja.every((id) => R[id] && R[id].envoyer === 0 && !R[id].coche) && ['d0', 'd5'].every((id) => R[id] && R[id].envoyer === 1 && R[id].coche), `P1 ${o.T} : aucun « Envoyer » ni case sur un déjà contacté (les deux nouveaux les gardent)`, JSON.stringify(Object.fromEntries(Object.entries(R).map(([k, v]) => [k, [v.envoyer, v.coche]]))));
      dit(a.nouveaux === '2', `P2 ${o.T} : « Pas encore contactés » = 2 (les déjà contactés n'y sont pas)`, a.nouveaux);
      await t.pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.fav6 [data-fav-tout="tous"]'); if (x) x.click(); }); await t.pg.waitForTimeout(300);
      const n = await t.pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-fav-coches]'); return x ? x.getAttribute('data-fav-coches') : null; });
      dit(n === '2', `P2 ${o.T} : « Tout cocher » ⇒ 2 à envoyer`, n);
      await t.pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.fav6 [data-fav-tout="aucun"]'); if (x) x.click(); }); await t.pg.waitForTimeout(300);
      const p1 = R.d1 && R.d1.po;
      dit(p1 && p1.prix === '49' && p1.offre === '26.6' && p1.pct === '46' && p1.barre && p1.fleche && /^49 €\s?26,60 €\s?−46 %$/.test(p1.txt.replace(/\u00a0/g, ' ')) && p1.h > 0 && p1.h <= 24, `P3 ${o.T} : « 49 € → 26,60 € » (prix barré, flèche) et « −46 % », sur une ligne`, JSON.stringify(p1));
      const s1 = R.d1 || {}, s6 = R.d6 || {};
      const une = (s, v) => /^Envoyé · \d\d:\d\d$/.test(s.etiquette) && s.version === String(v) && (s.rowTxt.match(/Envoyé/g) || []).length === 1 && !/Offre faite|Message envoyé/.test(s.rowTxt);
      dit(une(s1, 2) && une(s6, 3), `P4 ${o.T} : « ✓ Envoyé · hh:mm » et la plaque « version N », rien d'autre (plus de « Offre faite … · Message envoyé … »)`, JSON.stringify({ d1: [s1.etiquette, s1.version, s1.etatTxt], d6: [s6.etiquette, s6.version, s6.etatTxt] }));
      const phr = Object.entries(R).filter(([, v]) => v.phrases.length).map(([k, v]) => k + ':' + v.phrases.join(' | '));
      dit(!phr.length, `P7 ${o.T} : aucune phrase explicative dans les rangées (aucun texte visible de plus de 4 mots hors le titre de l'article)`, JSON.stringify(phr));
      const coupes = Object.entries(R).filter(([, v]) => v.coupes.length).map(([k, v]) => k + ':' + v.coupes.join(','));
      dit(!a.debord && !coupes.length, `P5 ${o.T} : rien ne déborde ni n'est coupé (prix, étiquette, ligne)`, JSON.stringify({ d: a.debord, c: coupes }));
      dit(!a.petits.length && !t.erreurs.length, `P6 ${o.T} : cibles ≥ 44 px, aucune erreur de page`, JSON.stringify({ p: a.petits.slice(0, 6), e: t.erreurs }));
      await cap(t.pg, `panneau-${o.T}`);
      await t.pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('li[data-fav-qui="d1"]'); if (x) x.scrollIntoView({ block: 'start' }); }); await t.pg.waitForTimeout(200);
      await cap(t.pg, `panneau-${o.T}-rangees`);
      await t.ctx.close();
    } catch (x) { dit(false, `P ${o.T} — a levé`, x && x.message); }
  }
  await nav.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
