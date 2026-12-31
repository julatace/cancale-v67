// ════════════════════════════════════════════════════════════════════════
//  BANC « LA FENÊTRE REPUBLICATION, COMME VINTEX » (26 déc., ext. 5.805 — captures de Vintex envoyées par Julien)
//  F1 UNE grande photo (jamais avant | après), les quatre onglets d'outils ; « À l'envers » est ÉCRIT (avant : une flèche ⇅ seule,
//     sa photo partait tête en bas) et se défait par « Réinitialiser » ; l'aperçu change SANS attendre le fond ;
//  F2 le prix : augmenter / diminuer / fixer, % ou euros, l'exemple chiffré ; ce qui PART est ce qui est montré ;
//  F3 titre, sauvegarde, délais, ordre, programmer toujours là ; cibles ≥ 44 px, rien ne déborde, le pied visible.
//  F4 le fond (VRAI background.js) : euros, fixe, arrondi, plancher jamais franchi ; vinted.com : la boîte n'est pas demandée.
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
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'repub-fenetre') : path.join(__dirname, 'captures', 'repub-fenetre');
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
  { const { faireFond } = require('../_fond-vm.cjs'); const f = faireFond({ src: path.join(EXT, 'background.js') }); const p = (...a) => { try { return f.ctx.prixAtelier(...a); } catch (e) { return 'absente'; } };
    const lu = [p(54, { pct: -10 }, 0), p(54, { eur: -1 }, 0), p(54, { eur: 5 }, 0), p(54, { fixe: 49.9 }, 0), p(54, { pct: -10, arrondi: 'euro' }, 0), p(54, { eur: -10 }, 50), p(54, { fixe: 20 }, 50), p(54, { pct: 10 }, 80), p(54, { eur: -40 }, 0), p(54, null, 0), p(54, { eur: 0 }, 0)];
    dit(JSON.stringify(lu) === JSON.stringify([48.6, 53, 59, 49.9, 49, 50, 50, 59.4, 27, null, null]), 'F4 le prix : %, euros, fixe, arrondi ; une baisse s’arrête au prix mini', JSON.stringify(lu));
    const o = f.ctx.optionsAtelier({ prix: { eur: -1, arrondi: 'euro' } }).prix; dit(o && o.eur === -1 && o.arrondi === 'euro', 'F4 le réglage en euros arrive jusqu’à la commande', JSON.stringify(o));
    const c = [await f.ctx.boiteRefusee('111', 'www.vinted.com', 'api', '/messaging/main/inbox'), await f.ctx.boiteRefusee('111', 'www.vinted.fr', 'api', '/messaging/main/inbox')];
    dit(c[0] === true && c[1] === false, 'F4 vinted.com : la boîte n’est jamais demandée (aucune pause) ; vinted.fr : lue', JSON.stringify(c)); }
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    await Promise.all([['390-clair', { largeur: 390, hauteur: 844, mobile: true, orion: true }], ['1512-clair', {}], ['1512-sombre', { scheme: 'dark' }]].map(async ([T, o]) => {
      const t = await ouvrir(nav, { ...o, url: 'https://www.vinted.fr/catalog?vrm=panneau&page=republier&action=republier-direct&ids=7000,7001,7002' });
      const v = (js) => R(t.pg, (c) => (new Function('r', 'q', c))(document.getElementById('vrm-badge').shadowRoot, (s) => document.getElementById('vrm-badge').shadowRoot.querySelector(s)), js);
      const saisir = async (sel, val) => { await v(`const c=q('${sel}'); if(!c) return; c.value='${val}'; c.dispatchEvent(new Event('input')); c.dispatchEvent(new Event('change'));`); await t.pg.waitForTimeout(150); };
      const mesures = () => v(`const c=q('[data-rq8]'); if(!c) return {absent:1}; const vis=(e)=>e.getClientRects().length; return { petits:[...c.querySelectorAll('button,input[type=text],input[type=number]')].filter(vis).filter(b=>b.getBoundingClientRect().height<43.5||b.getBoundingClientRect().width<43.5).map(b=>b.outerHTML.slice(0,60)), deb:[...c.querySelectorAll('.rqv-b,.rqv-scene,.rqv-s')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className), blocs:[...c.querySelectorAll('[data-rqv-bloc]')].map(x=>x.dataset.rqvBloc).join(), photos:[...c.querySelectorAll('.rqv-img')].filter(vis).length, avant:!!c.querySelector('[data-aa-photo-avant]'), onglets:c.querySelectorAll('[role=tab]').length, pied:(()=>{const b=c.querySelector('[data-atelier-lancer]').getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight})(), ordre:c.querySelectorAll('.rq9-ordre > [data-atelier-poignee][aria-haspopup=menu]').length, quand:!!c.querySelector('[data-atelier-quand]'), min:!!c.querySelector('[data-atelier-min]'), delai:!!c.querySelector('[data-atelier-delai]'), lancer:c.querySelector('[data-atelier-lancer]').disabled }`);
      const m = await mesures();
      dit(m.blocs === 'photos,titreOn,prixOn,cloud,publier' && m.photos === 1 && !m.avant && m.onglets === 4, `${T} F1 cinq blocs, UNE photo, quatre onglets`, JSON.stringify(m));
      dit(m.ordre === 3 && m.quand && m.min && m.delai && !m.lancer, `${T} F3 ordre, programmer, délais gardés ; le bouton est ouvert`, JSON.stringify(m));
      const fen = await v(`const f=q('[data-rq8]').getBoundingClientRect(), o=q('[role=tablist]').getBoundingClientRect(), x=q('[data-rqv-croix]').getBoundingClientRect(), h=r.elementFromPoint(x.left+22,x.top+22); return { plein: f.width >= innerWidth*.9 && f.height >= innerHeight*.9, outils: o.bottom <= innerHeight, croix: !!h && h.hasAttribute('data-rqv-croix') }`);
      dit(fen.plein && fen.outils && fen.croix, `${T} F1 une vraie fenêtre : les outils visibles SANS défiler, la croix se touche`, JSON.stringify(fen));
      await capture(t.pg, T + '-1');
      await clic(t.pg, '[data-atelier-flip="flipV"]');
      const e = await v(`const i=q('[data-rqv-direct]'), b=q('[data-atelier-flip="flipV"]'); return { s:i&&i.style.transform, t:b&&b.innerText, p:b&&b.getAttribute('aria-pressed') }`);
      dit(/-1\)/.test(e.s || '') && /envers/.test(e.t || '') && e.p === 'true', `${T} F1 « À l’envers » est écrit, l’aperçu suit tout de suite`, JSON.stringify(e));
      await clic(t.pg, '[data-rqv-reinit]');
      dit(await v(`const i=q('[data-rqv-direct]'); return !!i && !/-1/.test(i.style.transform) && q('[data-rqv-reinit]').disabled`), `${T} F1 « Réinitialiser » remet la photo d’origine`);
      await clic(t.pg, '[data-rqv-onglet="ajuster"]'); await saisir('[data-atelier-photo="bright"]', '1.2');
      dit(await v(`return /1\.2/.test(q('[data-rqv-direct]').style.filter)`), `${T} F1 la luminosité se voit sans attendre`);
      await clic(t.pg, '[data-rqv-voir="1"]');
      await v(`const c=q('[data-atelier-opt="prixOn"]'); c.checked=true; c.dispatchEvent(new Event('change'))`); await t.pg.waitForTimeout(150);
      await clic(t.pg, '[data-atelier-prix-type="eur"]'); await saisir('[data-atelier-prix-val]', '1');
      const ex = await v(`return q('[data-rqv-exemple]').innerText`);
      dit(/60.*59/.test(ex), `${T} F2 « Diminuer de 1 € » ⇒ l’exemple de l’article vu (60 → 59)`, ex);
      const m2 = await mesures();
      dit(!m2.petits.length && !m2.deb.length, `${T} F3 cibles ≥ 44 px, rien ne déborde`, JSON.stringify(m2));
      await v(`q('[data-rqv-bloc="prixOn"]').scrollIntoView({block:'start'})`); await t.pg.waitForTimeout(200);
      dit((await mesures()).pied, `${T} F3 « Republier » reste visible au milieu de la fenêtre`);
      await capture(t.pg, T + '-2');
      { const a0 = await v(`return q('[data-rq8]').scrollTop`); await clic(t.pg, '[data-atelier-prix-sens="plus"]'); await clic(t.pg, '[data-atelier-prix-sens="moins"]'); const b0 = await v(`return q('[data-rq8]').scrollTop`); dit(a0 > 50 && Math.abs(a0 - b0) < 3, `${T} F3 un réglage ne fait pas sauter la fenêtre`, a0 + ' → ' + b0); }
      await clic(t.pg, '[data-atelier-lancer]');
      const env = await R(t.pg, () => window.__envoyes.filter((x) => x.action === 'atelierLancer'));
      dit(env.length === 1 && env[0].ids.length === 3 && env[0].photo.bright === 1.2 && !env[0].photo.flipV && env[0].options.prix.eur === -1 && env[0].options.delai === 15 && env[0].espacement.mode === 'aleatoire', `${T} F2 ce qui part = ce qui est réglé`, JSON.stringify(env));
      dit(!t.erreurs.length, `${T} aucune erreur de page`, t.erreurs.join());
      await t.ctx.close();
      const t2 = await ouvrir(nav, { ...o, url: 'https://www.vinted.fr/catalog?vrm=panneau&page=republier&action=republier-direct&ids=7000' });
      await clic(t2.pg, '[data-rqv-croix]'); dit(await R(t2.pg, () => !document.getElementById('vrm-badge').shadowRoot.querySelector('[data-rq8]') && !window.__envoyes.some((x) => x.action === 'atelierLancer')), `${T} F1 la croix ferme, rien n’est parti`); await t2.ctx.close();
    }));
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc repub-fenetre : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
