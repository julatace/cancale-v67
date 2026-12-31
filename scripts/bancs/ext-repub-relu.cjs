// ════════════════════════════════════════════════════════════════════════
//  BANC « CE QUI ATTEND EST RELU CHEZ VINTED » (31 déc., <repub-relu-regle>) — le VRAI vrm-badge.js + vrm-ui.js + vrm-cloud.js
//  (fichier du panneau, à la demande) sur une fausse page vinted.fr ; le faux `chrome` rend la FORME de `carteListes.atelier` que le
//  fond écrit après la relecture. Données INVENTÉES. Julien, 31 déc. : « ça met encore mon manteau en brouillon alors que je l'ai
//  publié à la main ». Pour chaque état, à 390 (tactile) et 1512 :
//   L1 · publiée à la main : la carte dit « Publiée sur Vinted, à la main · Vérifié sur Vinted à HH:MM », jamais « brouillon »
//   L2 · pendant la relecture : « Je relis Vinted… » (calme : une ligne, un rond qui tourne)
//   L3 · brouillon supprimé : la phrase « Brouillon supprimé sur Vinted », UN bouton « Relancer »
//   L4 · budget plein : « Relu plus tard, vers HH:MM » · L5 · lecture ratée : « Pas su : Vinted n’a pas répondu »
//   L6 · cibles ≥ 44 px, aucun débordement, aucune erreur de page
//  Captures à REGARDER : $BANC_CAPTURES/ext-repub-relu/ (sinon le dossier temporaire). `BANC_EXT=<arbre d'avant>` : rouge attendu.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const lit = (f) => (fs.existsSync(path.join(EXT, f)) ? fs.readFileSync(path.join(EXT, f), 'utf8') : '');
const BADGE = lit('vrm-badge.js'), UI = lit('vrm-ui.js'), CLOUD = lit('vrm-cloud.js');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-repub-relu') : path.join(require('os').tmpdir(), 'banc-ext-repub-relu');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };
const MIN = 60000, T0 = Date.now(), ID = '10925459603', NOUV = '11363188001';
const hm = (t) => new Date(t).toLocaleTimeString('fr', { hour: '2-digit', minute: '2-digit' });
const base = (etat, p, relu) => ({ v: 1, uid: '111', ids: [ID], i: etat === 'finie' ? 1 : 0, etat, finLe: T0 - 2 * MIN, lanceLe: T0 - 50 * MIN, espacement: { mode: 'fixe', min: 8, max: 8 },
  noms: { [ID]: { titre: 'Manteau en laine camel inventé', num: '41', photo: 'https://images1.vinted.net/banc/a0.svg' } }, paires: { [ID]: p }, relu, ...(etat === 'arretee' ? { arret: { id: ID, code: p.code } } : {}) });
const ETATS = {
  'publiee-main': { a: () => base('finie', { etape: 'fait', at: T0 - MIN, nouvelId: NOUV, parLui: true, raison: '' }, { at: T0 - MIN, paires: { [ID]: { at: T0 - MIN, etat: 'en-ligne', draftId: NOUV } } }), voit: [/Publiée sur Vinted, à la main/, new RegExp('Vérifié sur Vinted à ' + hm(T0 - MIN))], pas: /brouillon/i },
  'relis': { a: () => base('arretee', { etape: 'arret', at: T0 - 9 * MIN, code: 'vinted-pause', cause: 'pause', derniere: 'brouillon', raison: 'Vinted demande de ralentir' }, { enVol: T0 - 2000 }), voit: [/Je relis Vinted…/] },
  'parti': { a: () => base('arretee', { etape: 'arret', at: T0 - MIN, code: 'brouillon-supprime', cause: 'brouillon-supprime', brouillonParti: true, derniere: 'brouillon', raison: 'Brouillon supprimé sur Vinted' }, { at: T0 - MIN, paires: { [ID]: { at: T0 - MIN, etat: 'parti', draftId: NOUV } } }), voit: [/Brouillon supprimé sur Vinted/, /Vérifié sur Vinted à/], bouton: 'Relancer' },
  'plus-tard': { a: () => base('arretee', { etape: 'arret', at: T0 - 9 * MIN, code: 'vinted-pause', cause: 'pause', derniere: 'brouillon', raison: 'Vinted demande de ralentir' }, { at: T0 - 30 * MIN, code: 'lectures-reservees', jusqua: T0 + 25 * MIN }), voit: [new RegExp('Relu plus tard, vers ' + hm(T0 + 25 * MIN))] },
  'pas-su': { a: () => base('arretee', { etape: 'arret', at: T0 - 9 * MIN, code: 'vinted-pause', cause: 'pause', derniere: 'brouillon', raison: 'Vinted demande de ralentir' }, { at: T0 - MIN, paires: { [ID]: { at: T0 - MIN, etat: null, draftId: NOUV } } }), voit: [/Pas su : Vinted n’a pas répondu/] },
};
const ANN = [{ id: NOUV, titre: 'Manteau en laine camel inventé', prix: 60, photo: 'https://images1.vinted.net/banc/a0.svg', num: '41', statut: 'en_vente' }];
const listes = (a) => ({ ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_sophie' }, offres: [],
  annonces: { lu: T0 - 2 * MIN, aConfirmer: false, total: 1, liste: ANN, toutes: ANN, nTous: 1, statuts: { en_vente: 1, brouillon: 0, masque: 0, reserve: 0, vendu: 0, a_confirmer: 0 } },
  automatisations: { cadence: { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60 } }, notifications: { vu: T0, liste: [] }, ventes: { lu: T0 - 10 * MIN, total: 0, liste: [] }, messages: { lu: T0 - 5 * MIN, liste: [] }, autres: null, atelier: a, repubAFinir: [] });
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.822.3', code: '5.822.3', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_sophie', choix: 'oui', jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: null }, secu: { niveau: 'ok', texte: '' }, toutArrete: false, flux: { okAt: T0 - 3 * MIN } };
const photoSvg = () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#e9e4da"/><path d="M70 40h60l18 30-14 8v90H66V78l-14-8z" fill="#b08a5a"/><path d="M100 40v128" stroke="#8a6a42" stroke-width="3"/></svg>';
async function ouvrir(nav, nom, { scheme = 'light', largeur = 1512, hauteur = 900, mobile = false }) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage(); const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => { const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/vinted\.net\/banc\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: photoSvg() });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff"><main style="height:2000px">Annonce…</main></body></html>' }); });
  await pg.goto('https://www.vinted.fr/member/111');
  await pg.evaluate(({ e, js, ui, cl, L }) => {
    window.__envoyes = []; window.__ecrit = {};
    const copie = (x) => JSON.parse(JSON.stringify(x)); const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = { runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, f) => { window.__envoyes.push(copie(msg)); let rep = { ok: true }; if (msg.action === 'etat') rep = copie(e); else if (msg.action === 'carteListes') rep = copie(L); setTimeout(() => f && f(rep), 0); } },
      storage: { local: { get: (k, f) => { const o = Object.assign({}, window.__ecrit); if (f) setTimeout(() => f(o), 0); return Promise.resolve(o); }, set: (o, f) => { Object.assign(window.__ecrit, o); if (f) setTimeout(f, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
    for (const t of [ui, cl, js]) if (t) { const s = document.createElement('script'); s.textContent = t; document.documentElement.appendChild(s); }
  }, { e: ETAT, js: BADGE, ui: UI, cl: CLOUD, L: listes(ETATS[nom].a()) });
  await pg.waitForTimeout(250);
  return { ctx, pg, erreurs };
}
const montrer = async (pg, mobile) => { const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); } await pg.waitForTimeout(500); };
const clic = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await pg.waitForTimeout(300); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  try {
    for (const [T, o] of [['390', { largeur: 390, hauteur: 844, mobile: true }], ['1512', { largeur: 1512, hauteur: 900 }]]) for (const nom of Object.keys(ETATS)) {
      const X = `${T} · ${nom}`, E = ETATS[nom];
      try {
        const t = await ouvrir(nav, nom, o); await montrer(t.pg, o.mobile); await clic(t.pg, '[data-onglet-b="annonces"]'); await t.pg.waitForTimeout(500);
        const r = await t.pg.evaluate(() => { const z = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-etat]'); if (!z) return null;
          const vis = (el) => !!el && el.getClientRects().length > 0 && el.getBoundingClientRect().width > 0;
          const l = z.querySelector('[data-sr30-relu]');
          const petits = [...z.querySelectorAll('button, a[href]')].filter(vis).filter((el) => { const b = el.getBoundingClientRect(); return b.height < 43.5 || b.width < 43.5; }).map((el) => el.innerText.slice(0, 20));
          const debords = [z, ...z.querySelectorAll('.sr18-carte')].filter((x) => vis(x) && x.scrollWidth > x.clientWidth + 1).map((x) => x.className);
          return { relu: l ? l.innerText : '', reluK: l ? l.getAttribute('data-sr30-relu') : '', tourne: !!(l && l.querySelector('.sr30-tourne')), carte: (z.querySelector('.sr30-hero') || z).innerText, boutons: [...z.querySelectorAll('button:not([data-sr18-file])')].filter(vis).map((b) => b.innerText.trim()), petits, debords }; });
        if (!r) { dit(false, `${X} · la série est affichée`); await t.ctx.close(); continue; }
        for (const re of E.voit) dit(re.test(r.relu + ' ' + r.carte), `${X} · dit ${re}`, JSON.stringify({ relu: r.relu, carte: r.carte.slice(0, 200) }));
        if (E.pas) dit(!E.pas.test(r.relu + ' ' + r.carte), `${X} · jamais « brouillon »`, r.carte.slice(0, 200));
        if (nom === 'relis') dit(r.reluK === 'vol' && r.tourne, `${X} · une ligne calme, un rond qui tourne`, JSON.stringify(r));
        if (E.bouton) dit(r.boutons.length === 1 && r.boutons[0] === E.bouton, `${X} · UN bouton « ${E.bouton} »`, JSON.stringify(r.boutons));
        dit(!r.petits.length && !r.debords.length && !t.erreurs.length, `${X} · cibles ≥ 44 px, aucun débordement, aucune erreur`, JSON.stringify([r.petits, r.debords, t.erreurs]));
        await t.pg.evaluate(() => { const z = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-etat]'); if (z) z.scrollIntoView({ block: 'start' }); });
        await t.pg.waitForTimeout(200); await t.pg.screenshot({ path: path.join(SORTIE, `ext-repub-relu-${T}-${nom}.png`) });
        await t.ctx.close();
      } catch (e) { ko++; console.log(`  ❌ ${X} — a levé : ${String(e && e.message).slice(0, 300)}`); }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ext-repub-relu : ${ok} ✅ · ${ko} ❌ — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
