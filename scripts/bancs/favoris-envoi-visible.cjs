// ═══════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « L'ENVOI AUX FAVORIS, LISIBLE » (<fv30>, 30 déc. 2026)
//
//  Julien (30 déc., ses mots) : « montrez-moi toutes les animations, des favoris, etc. Parce qu'en fait, on comprend rien de ce
//  qui est fait, des messages pareil qui sont envoyés ».
//  Le VRAI vrm-ui.js + vrm-action.js (la fenêtre d'envoi de vinted.fr) sur une FAUSSE page, faux `chrome`, données INVENTÉES.
//  Une série de 3 favoris jouée pas à pas comme le fond la publie (`poserActionEnCours`) : camille.b (envoyé, offre 57 €), tom_92
//  (« Déjà contacté », sauté), nina.lu (envoyé) — puis la fin. Jugé à 1440 et 390 :
//   V1 l'article en cours : photo, N°, titre, « pour <pseudo> » avec son initiale ;
//   V2 l'offre FAITE (lue au registre, `px`) : « 60 € → 57 € (−5 %) » ; avant l'offre, aucun montant d'offre n'est montré ;
//   V3 « écriture » ⇒ trois points et « VRM écrit à camille.b… » ; aucune bulle de texte tant que rien n'est relu ;
//   V4 « confirmation » ⇒ la bulle porte LE texte relu (`msg`) et « Envoyé · relu dans la conversation » avec ✓ ;
//   V5 entre deux favoris : « Prochain envoi dans … », « délai au hasard », la barre qui se vide ;
//   V6 le favori sauté dit « Sauté · Déjà contacté » (carte et ligne), aucun message pour lui ;
//   V7 « Aujourd'hui · N envoyés · M sautés » = les nombres du fond ; V8 rien ne déborde ; aucune erreur de page.
//  BANC_VIDEO=<dossier> : enregistre la série (webm 1440×900 et 390×844) + images clés (PNG).
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge attendu (rien de tout ça n'existait).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const EXT = process.env.BANC_EXT || path.join(__dirname, '..', '..', 'vinted-sync-extension');
const VIDEO = process.env.BANC_VIDEO || '';
const lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };

const PH = 'https://images1.vinted.net/banc/';
const VIG = (u) => { const n = Number((u.match(/f(\d)\.jpg/) || [])[1] || 0); const c = ['#d9d6cf', '#3a3d42', '#c8ccd2'][n % 3]; const s = ['#f4f4f2', '#ececec', '#ffffff'][n % 3];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" fill="${c}"/><path d="M18 104q36-40 92-30l32 10v22H18z" fill="${s}"/><path d="M18 118h124v8H18z" fill="#bdbdbd"/></svg>`; };
const ITEMS = [
  { id: '7001', n: 'n-1', photo: PH + 'f0.jpg', titre: 'Nike Dunk Low Panda taille 42', pseudo: 'camille.b', num: '12', prix: 60 },
  { id: '7002', n: 'n-2', photo: PH + 'f1.jpg', titre: 'Adidas Samba OG noires taille 41', pseudo: 'tom_92', num: '27', prix: 75 },
  { id: '7003', n: 'n-3', photo: PH + 'f2.jpg', titre: 'New Balance 530 argent taille 39', pseudo: 'nina.lu', num: '31', prix: 48 },
];
const MSG1 = 'Bonjour camille.b, merci pour ton favori ! Je te fais une offre à 57 € sur les Dunk Panda.';
const MSG3 = 'Bonjour nina.lu, merci pour ton favori ! Je te fais une offre à 45,60 € sur les New Balance 530.';
// La série, pas à pas (ce que `poserActionEnCours` pose) : [durée du pas en ms, état]
function etapes(T0) {
  const ligne = (i, etat, plus = {}) => Object.assign({ id: ITEMS[i].id, n: ITEMS[i].n, photo: ITEMS[i].photo, titre: ITEMS[i].titre, pseudo: ITEMS[i].pseudo, num: ITEMS[i].num, prix: ITEMS[i].prix, etat }, plus);
  const it = (i) => { const x = ITEMS[i]; return { id: x.id, n: x.n, photo: x.photo, titre: x.titre, pseudo: x.pseudo, num: x.num, prix: x.prix }; };
  const base = (o) => Object.assign({ v: 1, actif: true, sorte: 'favoris', uid: '424242', debut: T0, total: 3, quoi: '', attente: '', suivants: [], maj: Date.now() }, o);
  const L = (a, b, c) => [a, b, c];
  return [
    [1400, base({ enCours: true, fait: 0, item: it(0), etapeFav: 'conversation', lignes: L(ligne(0, 'cours'), ligne(1, 'attente'), ligne(2, 'attente')), jour: { envoyes: 4, sautes: 1, deja: 0 } })],
    [1300, base({ enCours: true, fait: 0, item: it(0), etapeFav: 'offre', lignes: L(ligne(0, 'cours'), ligne(1, 'attente'), ligne(2, 'attente')), jour: { envoyes: 4, sautes: 1, deja: 0 } })],
    [2200, base({ enCours: true, fait: 0, item: it(0), etapeFav: 'ecriture', lignes: L(ligne(0, 'cours', { px: 57 }), ligne(1, 'attente'), ligne(2, 'attente')), jour: { envoyes: 4, sautes: 1, deja: 0 } })],
    [900, base({ enCours: true, fait: 0, item: it(0), etapeFav: 'envoi', lignes: L(ligne(0, 'cours', { px: 57 }), ligne(1, 'attente'), ligne(2, 'attente')), jour: { envoyes: 4, sautes: 1, deja: 0 } })],
    [2600, base({ enCours: true, fait: 1, item: it(0), etapeFav: 'confirmation', lignes: L(ligne(0, 'envoye', { px: 57, msg: MSG1, at: Date.now() }), ligne(1, 'attente'), ligne(2, 'attente')), jour: { envoyes: 5, sautes: 1, deja: 0 } })],
    [4200, base({ enCours: false, fait: 1, item: it(0), prochain: Date.now() + 14000, lignes: L(ligne(0, 'envoye', { px: 57, msg: MSG1, at: Date.now() }), ligne(1, 'attente'), ligne(2, 'attente')), jour: { envoyes: 5, sautes: 1, deja: 0 } }), 'attente'],
    [1500, base({ enCours: true, fait: 1, item: it(1), etapeFav: 'verification', lignes: L(ligne(0, 'envoye', { px: 57, msg: MSG1, at: Date.now() }), ligne(1, 'cours'), ligne(2, 'attente')), jour: { envoyes: 5, sautes: 1, deja: 0 } })],
    [2600, base({ enCours: false, fait: 1, item: it(1), prochain: Date.now() + 12000, lignes: L(ligne(0, 'envoye', { px: 57, msg: MSG1, at: Date.now() }), ligne(1, 'saute', { r: 'conversation_deja_contactee' }), ligne(2, 'attente')), jour: { envoyes: 5, sautes: 1, deja: 1 } }), 'saute'],
    [1200, base({ enCours: true, fait: 1, item: it(2), etapeFav: 'offre', lignes: L(ligne(0, 'envoye', { px: 57, msg: MSG1 }), ligne(1, 'saute', { r: 'conversation_deja_contactee' }), ligne(2, 'cours')), jour: { envoyes: 5, sautes: 1, deja: 1 } })],
    [2000, base({ enCours: true, fait: 1, item: it(2), etapeFav: 'ecriture', lignes: L(ligne(0, 'envoye', { px: 57, msg: MSG1 }), ligne(1, 'saute', { r: 'conversation_deja_contactee' }), ligne(2, 'cours', { px: 45.6 })), jour: { envoyes: 5, sautes: 1, deja: 1 } })],
    [2600, base({ enCours: true, fait: 2, item: it(2), etapeFav: 'confirmation', lignes: L(ligne(0, 'envoye', { px: 57, msg: MSG1 }), ligne(1, 'saute', { r: 'conversation_deja_contactee' }), ligne(2, 'envoye', { px: 45.6, msg: MSG3, at: Date.now() })), jour: { envoyes: 6, sautes: 1, deja: 1 } }), 'fin-presque'],
    [2600, base({ actif: false, enCours: false, fait: 2, item: it(2), etapeFav: 'confirmation', fin: { at: Date.now(), raison: 'fini' }, lignes: L(ligne(0, 'envoye', { px: 57, msg: MSG1 }), ligne(1, 'saute', { r: 'conversation_deja_contactee' }), ligne(2, 'envoye', { px: 45.6, msg: MSG3 })), jour: { envoyes: 6, sautes: 1, deja: 1 } }), 'fin'],
  ];
}
async function fenetre(nav, { largeur, hauteur, mobile, video }) {
  const ctx = await nav.newContext(Object.assign({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: mobile ? 2 : 1, hasTouch: !!mobile, isMobile: !!mobile, locale: 'fr-FR', timezoneId: 'Europe/Paris', colorScheme: 'dark' }, video ? { recordVideo: { dir: video, size: { width: largeur, height: hauteur } } } : {}));
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/vinted\.net/.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: VIG(u) });
    if (/\/inter-vrm\.woff2$/.test(u) && fs.existsSync(path.join(EXT, 'inter-vrm.woff2'))) return r.fulfill({ status: 200, contentType: 'font/woff2', body: fs.readFileSync(path.join(EXT, 'inter-vrm.woff2')) });
    return r.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;font:15px system-ui;background:#f4f4f4"><header style="height:60px;background:#fff;border-bottom:1px solid #ddd;display:flex;align-items:center;padding:0 24px"><b>Une page Vinted</b></header><main style="padding:24px;display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:16px">${Array.from({ length: 12 }, () => '<div style="height:220px;background:#e6e6e6;border-radius:8px"></div>').join('')}</main></body></html>` });
  });
  await pg.addInitScript(({ ui, act }) => {
    const o = Element.prototype.attachShadow; Element.prototype.attachShadow = function (x) { return o.call(this, Object.assign({}, x, { mode: 'open' })); };
    window.__store = { vrmActionEnCours: null, vrmFile: { v: 1, pause: '', entrees: [], faites: [] } };
    const ecoutes = [];
    window.__poser = (a) => { window.__store.vrmActionEnCours = a; for (const f of ecoutes) try { f({ vrmActionEnCours: { newValue: a } }, 'local'); } catch (_) {} };
    window.chrome = { runtime: { id: 'ext', lastError: null, getURL: (p) => location.origin + '/' + p, sendMessage: (msg, cb) => { setTimeout(() => { if (msg.action === 'etat') cb && cb({ ok: true, action: window.__store.vrmActionEnCours }); else cb && cb({ ok: true }); }, 5); } },
      i18n: { getUILanguage: () => 'fr' },
      storage: { local: { get: (k, cb) => { setTimeout(() => cb && cb(window.__store), 0); return Promise.resolve(window.__store); }, set: (x, cb) => { Object.assign(window.__store, x); cb && setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener: (f) => ecoutes.push(f) } } };
    const charger = () => setTimeout(() => { for (const js of [ui, act]) { const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s); } }, 50);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', charger); else charger();
  }, { ui: lire('vrm-ui.js'), act: lire('vrm-action.js') });
  await pg.goto('https://www.vinted.fr/catalog');
  await pg.waitForTimeout(900);
  return { ctx, pg, errs };
}
const lireW = (pg) => pg.evaluate(() => {
  const r = document.getElementById('vrm-action') && document.getElementById('vrm-action').shadowRoot; if (!r) return null;
  const net = (t) => String(t || '').replace(/\s+/g, ' ').trim(), q = (s) => r.querySelector(s);
  const boite = q('.boite'); const bb = boite ? boite.getBoundingClientRect() : null;
  const deborde = bb ? [...r.querySelectorAll('.boite *')].filter((e) => { const x = e.getBoundingClientRect(); return x.width && (x.right > bb.right + 1 || x.left < bb.left - 1); }).map((e) => e.className).slice(0, 5) : [];
  const j = q('[data-fv30-jour-envoyes]');
  const sa = q('[data-fv30-saute]');
  return { cours: net((q('.fv30') || {}).innerText), qui: (q('[data-fv30-qui]') || { getAttribute: () => null }).getAttribute('data-fv30-qui'), av: net((q('.fv30-av') || {}).textContent),
    offre: (q('[data-fv30-offre]') || { getAttribute: () => null }).getAttribute('data-fv30-offre'), prixTxt: net((q('.fv30-px') || {}).innerText), points: !!q('.fv30-points'), ecrit: net((q('.fv30-ecrit') || {}).textContent),
    bulle: net((q('[data-fv30-bulle]') || {}).textContent), ok: net((q('.fv30-ok') || {}).textContent), prochain: net((q('[data-fv30-prochain]') || {}).innerText), barre: !!q('[data-fv30-a] i'), num: net((q('.fv30 .etq') || {}).textContent),
    jour: j ? { e: j.getAttribute('data-fv30-jour-envoyes'), s: j.getAttribute('data-fv30-jour-sautes'), t: net(j.innerText) } : null,
    lignes: [...r.querySelectorAll('.fav-l')].map((l) => ({ e: l.getAttribute('data-e'), qui: (l.querySelector('[data-fv30-qui-l]') || { getAttribute: () => '' }).getAttribute('data-fv30-qui-l'), msg: net((l.querySelector('[data-fv30-msg-l]') || {}).textContent), lr: net((l.querySelector('.lr') || {}).textContent) })),
    fin: !!q('[data-action-fav-fin]'), saute: sa ? { k: sa.getAttribute('data-fv30-saute'), t: net(sa.textContent) } : null, deborde, dbg: process_dbg() };
  function process_dbg() { const a = window.__store.vrmActionEnCours || {}; return { reste: Number(a.prochain) - Date.now(), en: a.enCours, et: net((q('.fv30') || {}).innerText).slice(-120) }; }
});

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  for (const o of [{ T: '1440', largeur: 1440, hauteur: 900 }, { T: '390', largeur: 390, hauteur: 844, mobile: true }].filter((x) => !process.env.BANC_TAILLES || process.env.BANC_TAILLES.split(',').includes(x.T))) {
    console.log('\n' + o.T);
    const vdir = VIDEO ? path.join(VIDEO, 'video-' + o.T) : '';
    const { ctx, pg, errs } = await fenetre(nav, Object.assign({}, o, { video: vdir }));
    const vu = {};
    try {
      const E = etapes(Date.now());
      for (let i = 0; i < E.length; i++) {
        const [ms, a, nom] = E[i];
        if (a.prochain) a.prochain = Date.now() + (a.prochain - a.maj);   // le délai à partir de MAINTENANT
        a.maj = Date.now();
        await pg.evaluate((x) => window.__poser(x), a);
        await pg.waitForTimeout(Math.min(700, ms));
        const w = await lireW(pg);
        vu[i] = w;
        if (VIDEO && [1, 2, 4, 5, 7, 11].includes(i)) { try { fs.mkdirSync(VIDEO, { recursive: true }); await pg.screenshot({ path: path.join(VIDEO, `favoris-${o.T}-${String(i).padStart(2, '0')}-${nom || a.etapeFav || 'etape'}.png`) }); } catch (_) {} }
        await pg.waitForTimeout(Math.max(0, ms - 700));
      }
      const w0 = vu[0] || {}, w1 = vu[1] || {}, w2 = vu[2] || {}, w4 = vu[4] || {}, w5 = vu[5] || {}, w7 = vu[7] || {}, w11 = vu[11] || {};
      dit(w0.qui === 'camille.b' && w0.av === 'c' && /pour camille\.b/.test(w0.cours) && /Dunk Low Panda/.test(w0.cours) && /12/.test(w0.num), 'V1 l’article en cours : titre, N°, « pour camille.b » avec son initiale', JSON.stringify(w0));
      dit(!w1.offre && w2.offre === '57' && /60\s?€\s*→\s*57\s?€/.test(w2.prixTxt) && /−5 %/.test(w2.prixTxt), 'V2 l’offre FAITE (lue) : « 60 € → 57 € (−5 %) » ; avant, aucun montant d’offre', JSON.stringify({ w1: w1.prixTxt, w2: w2.prixTxt }));
      dit(w2.points && /VRM écrit à camille\.b/.test(w2.ecrit) && !w2.bulle, 'V3 « écriture » : trois points, « VRM écrit à camille.b… », aucune bulle de texte avant la relecture', JSON.stringify(w2));
      dit(w4.bulle === MSG1 && /Envoyé · relu dans la conversation/.test(w4.ok), 'V4 « confirmation » : la bulle porte LE texte relu, « Envoyé · relu dans la conversation » ✓', JSON.stringify({ b: w4.bulle, ok: w4.ok }));
      dit(/Prochain envoi dans/.test(w5.prochain) && /délai au hasard/.test(w5.prochain) && w5.barre, 'V5 entre deux favoris : « Prochain envoi dans … », « délai au hasard », la barre', JSON.stringify([w5.prochain, w5.dbg]));
      const l7 = (w7.lignes || [])[1] || {};
      dit(l7.e === 'deja' && !l7.msg && /Déjà contacté/.test(l7.lr) && w7.saute && w7.saute.k === 'deja' && /Sauté · Déjà contacté/.test(w7.saute.t) && !w7.bulle && (w7.lignes || [])[0].msg === MSG1, 'V6 tom_92 « Sauté · Déjà contacté » sur la carte et sur sa ligne, aucun message pour lui ; le message de camille.b sous sa ligne', JSON.stringify([w7.saute, w7.lignes]));
      dit(w11.fin && w11.jour && w11.jour.e === '6' && w11.jour.s === '1' && /Aujourd’hui/.test(w11.jour.t), 'V7 « Aujourd’hui · 6 envoyés · 1 sauté » = les nombres du fond', JSON.stringify(w11.jour));
      dit(Object.values(vu).every((w) => w && !w.deborde.length), 'V8 rien ne déborde, à chaque pas', JSON.stringify(Object.values(vu).map((w) => w && w.deborde)));
      dit(!errs.length, 'V8 aucune erreur de page', errs.join(' | '));
    } catch (e) { dit(false, 'banc planté : ' + String(e && e.stack || e).slice(0, 400)); }
    const v = pg.video();
    await ctx.close();
    if (v && VIDEO) { try { const p = await v.path(); fs.copyFileSync(p, path.join(VIDEO, `anim-favoris-${o.T}.webm`)); } catch (_) {} }
  }
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} favoris-envoi-visible : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
