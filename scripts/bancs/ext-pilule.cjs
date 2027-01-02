// ════════════════════════════════════════════════════════════════════════
//  BANC « LA PASTILLE D'ACTIVITÉ » (31 déc., <pilule-regle>) — le VRAI vrm-badge.js + vrm-ui.js + vrm-cloud.js + vrm-pilule.js sur une
//  fausse page vinted.fr ; le faux `chrome` rend la FORME de `carteListes` (l'atelier, son `eta`). Données INVENTÉES.
//  Julien, 31 déc. : « un pop-up à côté de DF35, à côté du nom du compte, plutôt qu'en bas une file … voir les actions menées en
//  temps réel là-haut ». À 1440 sombre et clair, 390 sombre :
//   P1 rien ne tourne ⇒ « Rien en cours », discret (2 janv. 2027, Julien : sa place ne disparaît pas) · P2 la série : « Republie 2/6 · … » + « ≈ 50 min », À CÔTÉ de la puce du compte (même ligne)
//   P3 en pause : « Pause · reprend HH:MM » · P4 arrêtée : « Arrêté · 1/6 », « Reprendre » dans le pop-up
//   P5 (2 janv. 2027, Julien : « il faut quand même avoir le petit tableau de bord ») le tableau de bord est en haut, UNE ligne par travail ; la
//      grande carte et sa file de vignettes restent hors de la liste (refusées le 31 déc.) ; la pastille l'ouvre (pop-up : temps, intervalle, la carte, Voir le détail)
//   P6 l'intervalle « + » ⇒ UNE demande `atelierIntervalle` (min + 1) ; Échap et un toucher dehors ferment ; cibles ≥ 44 px
//  Captures à REGARDER : $BANC_CAPTURES/ext-pilule/ (ext-pilule-*.png). `BANC_EXT=<arbre d'avant>` : rouge attendu.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const lit = (f) => (fs.existsSync(path.join(EXT, f)) ? fs.readFileSync(path.join(EXT, f), 'utf8') : '');
// 31 déc. (audit #6) le panneau tel qu'il s'ouvre : ses feuilles (vrm-badge-css.js, `_badge-source`) et vrm-pages.js (la tête à 390), sinon la
//   tête mesurée n'est pas celle que Julien voit.
const BADGE = require('./_badge-source.cjs')(EXT), UI = lit('vrm-ui.js') + '\n' + lit('vrm-pages.js'), CLOUD = lit('vrm-cloud.js'), PIL = lit('vrm-pilule.js');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-pilule') : path.join(require('os').tmpdir(), 'banc-ext-pilule');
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
  automatisations: { cadence: { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60 } }, notifications: { vu: T0, liste: [] }, ventes: { lu: T0 - 10 * MIN, total: 0, liste: [] }, messages: { lu: T0 - 5 * MIN, liste: [] }, autres: null, atelier: a, repubAFinir: [] });
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.822.3', code: '5.822.3', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_sophie', choix: 'oui', jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: null }, secu: { niveau: 'ok', texte: '' }, toutArrete: false, flux: { okAt: T0 - 3 * MIN } };
const photoSvg = () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#e9e4da"/><path d="M70 40h60l18 30-14 8v90H66V78l-14-8z" fill="#b08a5a"/><path d="M100 40v128" stroke="#8a6a42" stroke-width="3"/></svg>';
async function ouvrir(nav, nom, { theme = 'sombre', largeur = 1440, hauteur = 900, mobile = false }) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: theme === 'clair' ? 'light' : 'dark', viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage(); const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => { const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/vinted\.net\/banc\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: photoSvg() });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff"><main style="height:2000px">Annonce…</main></body></html>' }); });
  await pg.goto('https://www.vinted.fr/member/111');
  await pg.evaluate(({ e, js, ui, cl, pl, th, L }) => {
    window.__envoyes = []; window.__ecrit = { vrmApparence: th };
    const copie = (x) => JSON.parse(JSON.stringify(x)); const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = { runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, f) => { window.__envoyes.push(copie(msg)); let rep = { ok: true }; if (msg.action === 'etat') rep = copie(e); else if (msg.action === 'carteListes') rep = copie(L); setTimeout(() => f && f(rep), 0); } },
      storage: { local: { get: (k, f) => { const o = Object.assign({}, window.__ecrit); if (f) setTimeout(() => f(o), 0); return Promise.resolve(o); }, set: (o, f) => { Object.assign(window.__ecrit, o); if (f) setTimeout(f, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
    for (const t of [ui, cl, pl, js]) if (t) { const s = document.createElement('script'); s.textContent = t; document.documentElement.appendChild(s); }
  }, { e: ETAT, js: BADGE, ui: UI, cl: CLOUD, pl: PIL, th: theme, L: listes(ETATS[nom]()) });
  await pg.waitForTimeout(250);
  return { ctx, pg, erreurs };
}
const montrer = async (pg, mobile) => { const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); } await pg.waitForTimeout(500); };
const clic = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await pg.waitForTimeout(300); };
const R = (pg, f, a) => pg.evaluate(f, a);
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  try {
    for (const [T, o] of [['1440-sombre', { largeur: 1440, hauteur: 900, theme: 'sombre' }], ['1440-clair', { largeur: 1440, hauteur: 900, theme: 'clair' }], ['390-sombre', { largeur: 390, hauteur: 844, mobile: true, theme: 'sombre' }]]) for (const nom of ['repos', 'cours', 'pause', 'arret']) {
      const X = `${T} · ${nom}`;
      try {
        const t = await ouvrir(nav, nom, o); await montrer(t.pg, o.mobile); await clic(t.pg, '[data-onglet-b="annonces"]'); await t.pg.waitForTimeout(400);
        const r = await R(t.pg, () => { const S = document.getElementById('vrm-badge').shadowRoot; const p = S.querySelector('[data-pl]'), c = S.querySelector('[data-pc9]');
          const b = (el) => { if (!el) return null; const x = el.getBoundingClientRect(); return { l: x.left, r: x.right, t: x.top, h: x.height, w: x.width }; };
          const liste = S.querySelector('.corps6 [data-atelier-etat]');
          return { k: p ? p.getAttribute('data-pl') : '', txt: p ? (p.querySelector('[data-pl-t]') || {}).innerText || '' : '', eta: p && p.querySelector('[data-pl-eta-c]') ? p.querySelector('[data-pl-eta-c]').innerText : '', pb: b(p && p.querySelector('[data-pl-b]')), cb: b(c), dansListe: !!liste, tb: S.querySelectorAll('.tb [data-tb-l="repub"]').length }; });
        if (nom === 'repos') dit(r.k === 'rien' && r.pb && r.pb.h >= 44 && !r.dansListe, `${X} · P1 rien ne tourne : « Rien en cours », à sa place`, JSON.stringify(r));
        else {
          dit(r.k === (nom === 'cours' ? 'cours' : nom), `${X} · la pastille dit l’état « ${nom} »`, JSON.stringify(r));
          dit(r.pb && r.cb && r.pb.l >= r.cb.r - 1 && Math.abs((r.pb.t + r.pb.h / 2) - (r.cb.t + r.cb.h / 2)) < 8 && r.pb.h >= 44, `${X} · P2 à côté de la puce du compte, même ligne, 44 px`, JSON.stringify([r.pb, r.cb]));
          dit(!r.dansListe && r.tb === 1, `${X} · P5 UNE ligne au tableau de bord, la grande carte n’est pas dans la liste`, r.tb);
          if (nom === 'cours') { dit(/^Republie 2\/6/.test(r.txt), `${X} · P2 « Republie 2/6 · … »`, r.txt); if (!o.mobile) dit(r.eta === '≈ 50 min', `${X} · P2 « ≈ 50 min » (arrondi à 5 min)`, r.eta); }
          if (nom === 'pause') dit(new RegExp('^Pause · reprend ' + hm(T0 + 12 * MIN)).test(r.txt), `${X} · P3 « Pause · reprend ${hm(T0 + 12 * MIN)} »`, r.txt);
          if (nom === 'arret') { dit(/^Arrêté · 1\/6/.test(r.txt), `${X} · P4 « Arrêté · 1/6 »`, r.txt);
            // (2 janv., Julien : « pas de bouton pour relancer, aucune information sur le panneau ») la raison et « Reprendre » SANS rien ouvrir.
            const d = await R(t.pg, () => { const S = document.getElementById('vrm-badge').shadowRoot, b = S.querySelector('[data-pl-reprendre]'), q = S.querySelector('[data-pl-pourquoi]'); const x = b && b.getBoundingClientRect(); return { b: b && b.innerText, h: x && x.height, dedans: x && x.right <= innerWidth + 1, pq: q ? q.innerText : '', vu: !!(q && q.getClientRects().length) }; });
            if (!o.mobile) dit(d.b === 'Reprendre' && d.h >= 44 && d.dedans, `${X} · P7 « Reprendre » à côté de la pastille, 44 px, dans l’écran`, JSON.stringify(d));
            if (!o.mobile) dit(d.vu && d.pq.length > 8, `${X} · P7 la raison est écrite sans rien ouvrir`, JSON.stringify(d)); }
        }
        await t.pg.screenshot({ path: path.join(SORTIE, `ext-pilule-${T}-${nom}.png`) });
        if (nom !== 'repos') {
          await clic(t.pg, '[data-pl-b]'); await t.pg.waitForTimeout(350);
          const q = await R(t.pg, () => { const S = document.getElementById('vrm-badge').shadowRoot, P = S.querySelector('[data-pl-pop]:not([hidden])'); if (!P) return null;
            const vis = (el) => !!el && el.getClientRects().length > 0 && el.getBoundingClientRect().width > 0;
            const petits = [...P.querySelectorAll('button')].filter(vis).filter((el) => { const b = el.getBoundingClientRect(); return b.height < 39.5 || b.width < 39.5; }).map((el) => el.innerText.slice(0, 20) + ':' + Math.round(el.getBoundingClientRect().height));
            const pb = P.getBoundingClientRect();
            return { carte: !!P.querySelector('[data-atelier-etat]'), iv: P.querySelector('[data-pl-intervalle]') ? P.querySelector('[data-pl-intervalle]').getAttribute('data-pl-intervalle') : '', eta: (P.querySelector('[data-pl-eta]') || {}).innerText || '', det: !!P.querySelector('[data-pl-detail]'), boutons: [...P.querySelectorAll('button')].filter(vis).map((b) => b.innerText.trim()), petits, deborde: pb.right > innerWidth + 1 || pb.left < -1 }; });
          dit(q && q.carte && q.det && !q.deborde, `${X} · P5 le pop-up : la carte de la série, « Voir le détail », dans l’écran`, JSON.stringify(q));
          if (nom === 'cours') { dit(q && q.iv === 'fixe:8:8', `${X} · P5 l’intervalle (fixe, 8 min)`, q && q.iv); dit(q && new RegExp('^≈ 50 min · fini vers ').test(q.eta), `${X} · P5 « ≈ 50 min · fini vers HH:MM »`, q && q.eta); }
          if (nom === 'arret') dit(q && q.boutons.includes('Reprendre') && !q.iv, `${X} · P4 « Reprendre » dans le pop-up, pas d’intervalle (rien ne tourne)`, JSON.stringify(q && q.boutons));
          dit(q && !q.petits.length, `${X} · P6 cibles ≥ 44 px (40 au moins dans les segments)`, JSON.stringify(q && q.petits));
          await t.pg.screenshot({ path: path.join(SORTIE, `ext-pilule-${T}-${nom}-ouvert.png`) });
          if (nom === 'arret' && !o.mobile) { await clic(t.pg, '[data-pl-b]'); await t.pg.waitForTimeout(200); await clic(t.pg, '[data-pl-reprendre]'); await t.pg.waitForTimeout(400);
            const env = await R(t.pg, () => window.__envoyes.filter((m) => m.action === 'atelierReprendre')); dit(env.length === 1 && env[0].confirme === true, `${X} · P7 « Reprendre » ⇒ UNE demande de reprise`, JSON.stringify(env)); }
          if (nom === 'cours') {
            await clic(t.pg, '[data-pl-iv="min:1"]'); await t.pg.waitForTimeout(800);
            const env = await R(t.pg, () => window.__envoyes.filter((m) => m.action === 'atelierIntervalle'));
            dit(env.length === 1 && env[0].espacement.min === 9 && env[0].espacement.mode === 'fixe', `${X} · P6 « + » ⇒ UNE demande, 9 min pour les suivants`, JSON.stringify(env));
            await t.pg.keyboard.press('Escape'); await t.pg.waitForTimeout(250);
            const ferme = await R(t.pg, () => !document.getElementById('vrm-badge').shadowRoot.querySelector('[data-pl-pop]:not([hidden])'));
            dit(ferme, `${X} · P6 Échap ferme le pop-up`);
            await clic(t.pg, '[data-pl-b]'); await t.pg.waitForTimeout(250);
            await R(t.pg, () => { const S = document.getElementById('vrm-badge').shadowRoot; const h = S.querySelector('[data-vx-titre]'); if (h) h.click(); }); await t.pg.waitForTimeout(250);
            const ferme2 = await R(t.pg, () => !document.getElementById('vrm-badge').shadowRoot.querySelector('[data-pl-pop]:not([hidden])'));
            dit(ferme2, `${X} · P6 un toucher dehors ferme le pop-up`);
          }
        }
        dit(!t.erreurs.length, `${X} · aucune erreur de page`, JSON.stringify(t.erreurs));
        await t.ctx.close();
      } catch (e) { ko++; console.log(`  ❌ ${X} — a levé : ${String(e && e.message).slice(0, 300)}`); }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ext-pilule : ${ok} ✅ · ${ko} ❌ — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
