// ════════════════════════════════════════════════════════════════════════
//  BANC « ANNONCES DU PANNEAU DANS LE STYLE DE VINTEX, EN NOIR » (26 déc., ext. 5.806 — ses captures)
//  G1 la liste d'abord : recherche en tête, « Brouillons préparés » et l'export au repos SOUS la liste, jamais perdus ;
//  G2 la grille : photo carrée, vues et favoris LUS sur la photo (absents ⇒ rien, jamais 0), titre, prix, statut, N°, ⋯ ;
//  G3 la sélection : UNE barre flottante en bas, tous les gestes, visible sans défiler ; G4 cibles ≥ 44, rien ne déborde.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const DEPOT = fs.readFileSync(arg('--depot') || path.join(EXT, 'vrm-depot.js'), 'utf8');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(EXT, 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'annonces-vintex') : path.join(__dirname, 'captures', 'annonces-vintex');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; if (!process.env.SILENCE) console.log(`  ✅ ${quoi}`); } else { ko++; if (!process.env.SILENCE) console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };
const T0 = Date.now(), MIN = 60000, J = 864e5;
const img = (c) => `https://images1.vinted.net/banc/${c}.jpg`;
const MODELES = ['Nike Air Max 90 blanches', 'Adidas Samba OG noires', 'New Balance 550 crème', 'Puma Suede bleues'];
const TOUTES = MODELES.map((m, i) => ({ id: String(7000 + i), titre: `${m} ${40 + i}`, prix: 55 + i * 5, photo: img('a' + i), photos: [img('a' + i)], num: String(120 + i), jours: i * 4, favoris: i, depuis: T0 - (i * 4 + 2) * J, taille: String(40 + i), marque: require('./_marque-banc.cjs')(m), etat: 'Très bon état', vues: 30 + i, statut: 'en_vente' }));
const LISTES = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_sophie' }, offres: [],
  annonces: { lu: T0 - 20 * MIN, aConfirmer: false, total: TOUTES.length, liste: TOUTES, toutes: TOUTES, nTous: TOUTES.length, statuts: { en_vente: 4, brouillon: 0, masque: 0, reserve: 0, vendu: 0, a_confirmer: 0 } },
  ventes: { lu: T0, total: 0, liste: [] }, messages: { lu: T0, liste: [] }, autres: null, automatisations: null, notifications: { vu: T0, liste: [] } };
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.429.0', code: '5.429.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_sophie', choix: 'oui', jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: { apercu: null, file: null } },
  secu: { niveau: 'ok', texte: 'Tout va bien sur ce compte' }, toutArrete: false, flux: { okAt: T0 - 3 * MIN }, liens: [], capteCoupe: false };
const FICHES = [
  { id: 'f41', numero: '41', titre: 'Nike Air Max 90 blanches 42', prix: 65, nPhotos: 3, prepare: true, prepareeAt: new Date(T0 - J).toISOString(), manquePublier: [], manqueBrouillon: [], aFinir: [], variables: [], depose: '', draftId: '' },
  { id: 'f42', numero: '42', titre: 'Adidas Samba OG noires 41', prix: 70, nPhotos: 4, prepare: true, prepareeAt: new Date(T0 - J).toISOString(), manquePublier: ['colis'], manqueBrouillon: [], aFinir: ['colis'], variables: [], depose: '' },
  { id: 'f43', numero: '43', titre: 'New Balance 550 crème 43', prix: 80, nPhotos: 2, prepare: true, prepareeAt: new Date(T0 - 2 * J).toISOString(), manquePublier: [], manqueBrouillon: [], aFinir: [], variables: [], depose: 'brouillon', draftId: '88009' },
];
const BILAN = [['photos', '3', '3', 'ok'], ['titre', 'Nike Air Max 90 blanches 42', 'Nike Air Max 90 blanches 42', 'ok'], ['description', 'Très bon état…', '', 'ok'], ['categorie', 'Hommes > Chaussures > Baskets', '', 'ok'], ['marque', 'Nike', '', 'ok'], ['taille', '42', '', 'ok'], ['etat', 'Très bon état', '', 'ok'], ['couleurs', 'Blanc', '', 'ok'], ['colis', 'petit', '', 'ok'], ['prix', '65', '65', 'ok']].map(([k, avant, apres, etat]) => ({ k, avant, apres, etat }));
const LOT = { v: 1, uid: '111', ids: ['f41', 'f42'], i: 1, mode: 'publier', etat: 'cours', prochain: T0 + 90000, lanceLe: T0 - 5 * MIN, fiches: {
  f41: { etape: 'brouillon-arret', numero: '41', titre: 'Nike Air Max 90 blanches 42', ordre: 'faux', preuves: { photos: T0 - 4 * MIN, formulaire: T0 - 3 * MIN, brouillon: T0 - 2 * MIN }, raison: 'brouillon rangé sur Vinted, PAS publié : l’ordre des photos (la photo 1 n’est pas à sa place).', draftId: '88001', bilan: BILAN.map((b) => b.k === 'photos' ? { ...b, etat: 'ecart' } : b) },
  f42: { etape: 'cours', numero: '42', titre: 'Adidas Samba OG noires 41', preuves: { photos: T0 - 40000 } } } };
const DESSIN = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="#a9a9a4"/><path d="M90 520 L110 360 L210 330 Q300 440 500 470 L520 540 Z" fill="#24364f"/><rect x="80" y="530" width="450" height="34" fill="#7a4a22"/><text x="300" y="140" font-size="70" text-anchor="middle">HAUT</text></svg>';
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8sPfefwAHiQM0TP3mWgAAAABJRU5ErkJggg==', 'base64');

async function ouvrir(nav, { scheme = 'light', largeur = 1512, hauteur = 900, mobile = false, orion = false, url, lot = null }) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}, orion ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 Orion/1.0' } : {}));
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/vinted\.net\/banc\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: DESSIN });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff;font-family:sans-serif"><header style="height:64px;border-bottom:1px solid #ddd;padding:20px">Une page Vinted</header><main style="padding:20px;height:2000px">Annonces…</main></body></html>' });
  });
  await pg.goto(url);
  await pg.evaluate(({ e, js, ui, dep, L, F, lot }) => {
    window.__envoyes = []; window.open = () => null;
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.__lot = lot;
    window.chrome = {
      runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, cb) => {
          window.__envoyes.push(copie(msg));
          let rep = { ok: true };
          if (msg.action === 'etat') rep = copie(e);
          else if (msg.action === 'carteListes') rep = copie(L);
          else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
          else if (msg.action === 'depotFiches') rep = { ok: true, uid: '111', fiches: copie(F), aPreparer: 2, lot: window.__lot };
          else if (msg.action === 'depotLancer') rep = msg.confirme === true ? { ok: true, lot: { v: 1, uid: '111', ids: msg.ids, i: 0, mode: msg.mode, etat: 'cours', prochain: Date.now(), fiches: Object.fromEntries(msg.ids.map((id) => [id, { etape: 'attente', numero: id.slice(1), titre: (F.find((f) => f.id === id) || {}).titre, preuves: {} }])) } } : { ok: false, raison: 'non' };
          else if (msg.action === 'atelierVerifier') rep = { ok: true, paires: Object.fromEntries((msg.tous || msg.ids).map((id) => [id, { id, etat: 'ok', corrections: [], manque: [], prixCoffre: 60, champs: [{ k: 'categorie', etat: 'ok' }, { k: 'marque', etat: 'ok' }] }])), resume: { verifiees: 1, corrige: 0, aCorriger: 0, absente: 0, pasVerifie: 0 }, lancer: { ok: true } };
          else if (msg.action === 'atelierApercuPhoto') return;
          else if (msg.action === 'atelierLancer') rep = msg.confirme === true ? { ok: true } : { ok: false };
          setTimeout(() => cb && cb(rep), 0);
        } },
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} }, session: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } } },
      i18n: { getUILanguage: () => 'fr', getMessage: () => '' },
    };
    for (const src of [ui, dep, js]) { const s = document.createElement('script'); s.textContent = src; document.documentElement.appendChild(s); }
  }, { e: ETAT, js: BADGE, ui: UI, dep: DEPOT, L: LISTES, F: FICHES, lot });
  await pg.waitForTimeout(1400);
  return { ctx, pg, erreurs };
}
const R = (pg, fn, a) => pg.evaluate(fn, a);
const clic = async (pg, sel) => { await R(pg, (s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); return !!b; }, sel); await pg.waitForTimeout(300); };
const cocher = async (pg, sel) => { await R(pg, (s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) { b.checked = !b.checked; b.dispatchEvent(new Event('change', { bubbles: true })); } }, sel); await pg.waitForTimeout(250); };
const capture = async (pg, nom) => { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); };



(async () => {
  LISTES.annonces.toutes[1].vues = null; LISTES.annonces.toutes[1].favoris = null;
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    await Promise.all([['390', { largeur: 390, hauteur: 844, mobile: true, orion: false }], ['1512', {}]].map(async ([T, o]) => {
      const t = await ouvrir(nav, { ...o, url: 'https://www.vinted.fr/catalog?vrm=panneau&page=annonces' });
      const v = (js) => R(t.pg, (c) => (new Function('r', 'q', 'h', c))(document.getElementById('vrm-badge').shadowRoot, (s) => document.getElementById('vrm-badge').shadowRoot.querySelector(s), (e) => e.getBoundingClientRect()), js);
      const m = await v(`const l=q('[data-annonces]'); return { dep: !!q('.bas5 [data-depot]'), exp: !!q('.bas5 [data-q-export-etat]'), sous: h(q('.bas5')).top >= h(l).bottom, rech: h(q('[data-ann-cherche]')).top < h(l).top, y: h(l).top }`);
      dit(m.dep && m.exp && m.sous && m.rech && m.y < 340, `${T} G1 la liste d'abord ; brouillons et export dessous`, JSON.stringify(m));
      await capture(t.pg, T + '-liste');
      await clic(t.pg, '[data-ann-vue="grille"]');
      const g = await v(`const li=[...r.querySelectorAll('.grille5 li')]; const a=li[0], b=li[1]; const im=h(a.querySelector('img')); return { n:li.length, carre:Math.abs(im.width-im.height)<2, vues:a.querySelector('[data-g-vues]')&&a.querySelector('[data-g-vues]').innerText.trim(), fav:a.querySelector('[data-g-favoris]')&&a.querySelector('[data-g-favoris]').innerText.trim(), vide:!li.find(x=>x.innerText.includes('Samba')).querySelector('.vf5'), px:a.querySelector('.px5').innerText, num:!!a.querySelector('.num5'), plus:!!a.querySelector('.plus6'), petits:[...r.querySelectorAll('.grille5 button,.grille5 a,.grille5 .case5')].filter(e=>h(e).width<43.5||h(e).height<43.5).length, deb:li.some(x=>x.scrollWidth>x.clientWidth+1) }`);
      dit(g.n === 4 && g.carre && g.vues === '30' && g.fav === '0' && g.vide && /55/.test(g.px) && g.num && g.plus, `${T} G2 la carte : photo, vues, favoris (pas su ⇒ rien), prix, N°, ⋯`, JSON.stringify(g));
      dit(!g.petits && !g.deb, `${T} G4 cibles ≥ 44 px, rien ne déborde`, JSON.stringify(g));
      for (const k of ['7000', '7001']) await v(`const c=q('[data-ann-sel="${k}"]'); c.checked=true; c.dispatchEvent(new Event('change',{bubbles:true}))`); await t.pg.waitForTimeout(300);
      const b = await v(`const x=r.querySelectorAll('.ann6-bas'); const y=h(x[0]); const k=q('[data-ann-geste="republier"]'), z=h(k), e=r.elementFromPoint(z.left+z.width/2,z.top+z.height/2); return { n:x.length, vu:y.top>=0&&y.bottom<=innerHeight, bas:y.top>innerHeight*.45, touche:!!e&&k.contains(e), txt:q('[data-ann-sel-n]').innerText, gestes:[...r.querySelectorAll('.ann6-bas [data-ann-geste]')].length }`);
      dit(b.n === 1 && b.vu && b.bas && b.touche && /2/.test(b.txt) && b.gestes >= 6, `${T} G3 la barre de sélection flotte en bas, tous les gestes`, JSON.stringify(b));
      await capture(t.pg, T + '-grille');
      await clic(t.pg, '[data-ann-geste="republier"]'); dit(await v(`return !!q('[data-rq8]')`), `${T} G3 « Republier » ouvre la fenêtre`);
      dit(!t.erreurs.length, `${T} aucune erreur`, t.erreurs.join()); await t.ctx.close();
    }));
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc annonces-vintex : ${ok} verts, ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
