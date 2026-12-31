// ════════════════════════════════════════════════════════════════════════════
//  BANC « AUCUN BOUTON REDÉMARRER » — LA FENÊTRE ET LE PANNEAU DES MESSAGES AUX FAVORIS (3 déc., ext. 5.520)
//
//  Julien (3 déc.) : « les messages aux favoris ont intérêt à marcher, tu ne me parles pas de bouton redémarrer de merde qui
//  ne marche pas ». Depuis la 5.520, plus AUCUN geste de reprise : SON « Envoyer » lève « Tout arrêter » (le fond), un
//  « Tout arrêter » pendant l'envoi FINIT l'envoi, et la vérification de Vinted passée reprend SEULE. La 5.517 montrait un
//  « Reprendre l'envoi » (fenêtre et panneau) qui ne marchait pas toujours. Le VRAI vrm-ui.js + vrm-action.js (+ vrm-badge.js
//  pour le panneau) sur une page inventée, faux `chrome`, aucune donnée réelle. On juge (data-* et messages envoyés) :
//   R1. la fenêtre, un ancien état « retenu par Tout arrêter » (laissé par la 5.517) : AUCUN bouton « Reprendre », aucune
//       consigne « touche … » ;
//   R2. la fenêtre, vérification de Vinted pas encore faite : la carte le dit (`data-action-robot="attente"`), AUCUN bouton
//       « Reprendre » ; rien n'est demandé au fond ;
//   R3. la vérification faite (Vinted a répondu normalement APRÈS l'arrêt) : la fenêtre demande la reprise au fond TOUTE
//       SEULE, une fois (`{ from:'vrm-action', action:'reprendre' }`), sans bouton, et redevient celle de l'envoi ;
//   P1. le panneau, ancien état « retenu » ou vérification : aucun bouton « Reprendre » ;
//   G.  cibles ≥ 44 px, aucune erreur de page.
//  Captures : BANC_CAPTURES (sinon scripts/bancs/captures/favoris-reprendre). `BANC_RACINE=<arbre d'avant>` : rouge attendu.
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
const SORTIE = process.env.BANC_CAPTURES ? path.resolve(process.env.BANC_CAPTURES) : path.join(__dirname, 'captures', 'favoris-reprendre');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
const T0 = Date.now(), MIN = 60000;
const PHOTO = 'https://images1.vinted.net/t/banc/photo.webp';
const IMG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#9a9a9a"/><rect x="14" y="30" width="52" height="22" rx="8" fill="#3a3a3a"/></svg>');
const PAGE = (nuit) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
  body{margin:0;font:15px/1.4 system-ui,sans-serif;background:${nuit ? '#121416' : '#fff'};color:${nuit ? '#e8e8e8' : '#171717'}}
  header{display:flex;align-items:center;height:64px;padding:0 24px;border-bottom:1px solid #8883}header b{font-size:26px;color:#007782;font-style:italic}
  main{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:18px;padding:24px}.it i{display:block;aspect-ratio:3/4;border-radius:6px;background:linear-gradient(160deg,#d9d4cc,#b7aea2)}
</style></head><body><header><b>Vinted</b></header><main>${Array.from({ length: 10 }, (_, i) => `<div class="it"><i></i><p>Article inventé ${i + 1}</p></div>`).join('')}</main></body></html>`;

async function page(nav, { nuit = true, largeur = 1512, hauteur = 900, mobile = false }) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: nuit ? 'dark' : 'light', viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => (/vinted\.net|logo-vrm|\.svg|\.webp|\.png/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'image/svg+xml', body: IMG }) : r.fulfill({ status: 200, contentType: 'text/html', body: PAGE(nuit) })));
  await pg.goto('https://www.vinted.fr/?vrm=panneau&page=automatisations');
  return { ctx, pg, erreurs };
}
// Le faux `chrome` (mêmes formes que le vrai). `reprendre` (vrm-action) ⇒ comme le fond quand la vérification est prouvée :
// la file repart (plus de `robot`, plus d'attente).
async function monter(pg, { etat = null, action = null, fichiers, flux = 0 }) {
  await pg.evaluate(({ e, act, flux }) => {
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const ecoutes = []; let stock = { vrmActionEnCours: act || undefined, vrmFlux: { vinted: { okAt: flux } } };
    window.__stock = (o) => { stock = Object.assign(stock, o); };
    window.__envoyes = []; window.__etatAction = act; window.__etat = e;
    window.chrome = {
      runtime: { id: 'ext', lastError: null, getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e ? e.version : '5.406.0' }),
        sendMessage: (msg, cb) => {
          window.__envoyes.push(copie(msg));
          let rep = { ok: true };
          if (msg.action === 'reprendre' && msg.from === 'vrm-action') {
            if (window.__etatAction && window.__etatAction.robot) window.__etatAction = Object.assign({}, window.__etatAction, { robot: false, robotAt: null, attente: '', verification: false, prochain: Date.now() + 40000 });
            rep = { ok: true };
          } else if (msg.action === 'etat' && msg.from === 'vrm-action') rep = { ok: true, action: window.__etatAction || null };
          else if (msg.action === 'etat') rep = window.__etat ? copie(window.__etat) : null;
          else if (msg.action === 'carteListes') rep = { ok: true, compte: { nom: 'compte_banc' }, annonces: { liste: [], total: 0 }, ventes: { liste: [], total: 0 }, autres: [] };
          else if (msg.action === 'numeros') rep = { ok: true, items: {} };
          setTimeout(() => cb && cb(rep), 0);
        } },
      i18n: { getUILanguage: () => 'fr', getMessage: () => '' },
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb(copie(stock)), 0); return Promise.resolve(copie(stock)); }, set: (o, cb) => { stock = Object.assign(stock, o); if (cb) setTimeout(cb, 0); return Promise.resolve(); } },
        onChanged: { addListener: (f) => ecoutes.push(f) } },
    };
  }, { e: etat, act: action, flux });
  for (const f of fichiers) {
    const src = { ui: UI, mots: MOTS, badge: BADGE, action: ACTION }[f];
    await pg.evaluate((js) => { const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s); }, src);
  }
  await pg.waitForTimeout(400);
}
const OUVRIR_OMBRES = () => { const o = Element.prototype.attachShadow; Element.prototype.attachShadow = function (x) { const r = o.call(this, Object.assign({}, x, { mode: 'open' })); this.__ombre = r; return r; }; };

const NIKE = 'Nike Air Max 90 noires 42', ADI = 'Adidas Samba blanches 41';
const ROBOT_AT = T0 - 2 * MIN;
const baseA = (o) => Object.assign({ v: 1, actif: true, sorte: 'favoris', uid: '424242', debut: T0 - 4 * MIN, fait: 0, total: 2, pas: 0, enCours: false, prochain: null, quoi: '', attente: '',
  verification: false, robot: false, item: {}, suivants: [], maj: Date.now(),
  lignes: [{ id: '7001', photo: PHOTO, titre: NIKE, etat: 'attente' }, { id: '7002', photo: PHOTO, titre: ADI, etat: 'attente' }] }, o);
const MESURE = () => {
  const h = document.getElementById('vrm-action'); const r = h && h.shadowRoot; if (!r) return null;
  const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const bt = Array.from(r.querySelectorAll('button')).filter(vis);
  const etape = r.querySelector('[data-fav-etape]');
  const verif = r.querySelector('[data-action-robot]');
  return {
    boutons: bt.map((b) => ({ t: b.textContent.trim(), reprendre: b.hasAttribute('data-fav-tout-reprendre') || b.hasAttribute('data-action-reprendre') || /Reprendre/i.test(b.textContent) })),
    etape: etape ? etape.textContent.replace(/\s+/g, ' ').trim() : null,
    robot: verif ? verif.getAttribute('data-action-robot') : null,
    repriseSeule: !!r.querySelector('[data-action-reprise-seule]'),
    texte: r.textContent.replace(/\s+/g, ' '),
    cibles: bt.map((b) => { const x = b.getBoundingClientRect(); return { t: b.textContent.trim().slice(0, 30), h: Math.round(x.height) }; }).filter((x) => x.h < 44),
  };
};

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const cap = async (pg, nom) => { try { await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); } catch (_) {} };
  try {
    for (const [largeur, hauteur, mobile, nuit] of [[1512, 900, false, true], [1512, 900, false, false], [390, 844, true, true]]) {
      const tag = `${largeur}-${nuit ? 'sombre' : 'clair'}`;
      // ── R1 : la fenêtre, un ancien état « retenu par Tout arrêter » ──
      {
        const { ctx, pg, erreurs } = await page(nav, { nuit, largeur, hauteur, mobile });
        await pg.evaluate(OUVRIR_OMBRES);
        await monter(pg, { action: baseA({ attente: 'tout_arrete' }), fichiers: ['ui', 'action'] });
        await pg.waitForTimeout(500);
        await cap(pg, `fenetre-ancien-arret-${tag}`);
        const m = await pg.evaluate(MESURE);
        console.log(`\nFenêtre · ancien état « retenu » · ${tag}`);
        dit(!!m && !m.boutons.some((b) => b.reprendre), 'R1 · aucun bouton « Reprendre » dans la fenêtre', m && JSON.stringify(m.boutons));
        dit(!!m && !/touche\s+«?\s*Reprendre/i.test(m.texte), 'R1 · aucune consigne « touche Reprendre »', m && m.etape);
        dit(!!m && !m.cibles.length, 'G · cibles ≥ 44 px', m && JSON.stringify(m.cibles));
        dit(!erreurs.length, 'G · aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      }
      // ── R2/R3 : la fenêtre, vérification de Vinted ──
      {
        const { ctx, pg, erreurs } = await page(nav, { nuit, largeur, hauteur, mobile });
        await pg.evaluate(OUVRIR_OMBRES);
        await monter(pg, { action: baseA({ attente: 'verification', verification: true, robot: true, robotAt: ROBOT_AT }), fichiers: ['ui', 'action'], flux: ROBOT_AT - MIN });
        await pg.waitForTimeout(2200);
        await cap(pg, `fenetre-verification-${tag}`);
        const m = await pg.evaluate(MESURE);
        console.log(`\nFenêtre · vérification · ${tag}`);
        dit(!!m && m.robot === 'attente', 'R2 · la carte dit la vérification (data-action-robot="attente")', m && m.robot);
        dit(!!m && !m.boutons.some((b) => b.reprendre), 'R2 · AUCUN bouton « Reprendre »', m && JSON.stringify(m.boutons));
        let env = await pg.evaluate(() => window.__envoyes.filter((x) => x.action === 'reprendre'));
        dit(env.length === 0, 'R2 · rien n’est demandé au fond tant que Vinted n’a pas répondu normalement', JSON.stringify(env));
        dit(!!m && !m.cibles.length, 'G · cibles ≥ 44 px', m && JSON.stringify(m.cibles));
        // Vinted répond normalement APRÈS l'arrêt (la page rangée par l'extension) : la reprise part SEULE.
        await pg.evaluate((t) => window.__stock({ vrmFlux: { vinted: { okAt: t } } }), Date.now());
        await pg.waitForTimeout(4500);
        env = await pg.evaluate(() => window.__envoyes.filter((x) => x.action === 'reprendre'));
        dit(env.length === 1 && env[0].from === 'vrm-action', 'R3 · la vérification faite : la reprise est demandée au fond SEULE, une fois, sans geste', JSON.stringify(env));
        const apres = await pg.evaluate(MESURE);
        await cap(pg, `fenetre-verification-apres-${tag}`);
        dit(!!apres && !apres.robot && !apres.boutons.some((b) => b.reprendre), 'R3 · ensuite la fenêtre redevient celle de l’envoi (aucun bouton « Reprendre »)', apres && JSON.stringify({ r: apres.robot, b: apres.boutons.map((b) => b.t) }));
        dit(!erreurs.length, 'G · aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      }
      // ── P1 : le panneau ──
      for (const [nom, file] of [['ancien-arret', { attente: 'tout_arrete' }], ['verification', { attente: 'verification', robot: { at: ROBOT_AT } }]]) {
        const { ctx, pg, erreurs } = await page(nav, { nuit, largeur, hauteur, mobile });
        await pg.evaluate(OUVRIR_OMBRES);
        const e = { ok: true, plateforme: 'vinted', capte: true, version: VERSION, code: VERSION, vrm: { ok: true, connecte: true, email: 'banc@exemple.fr', cloisonne: true },
          site: { id: '424242', nom: 'compte_banc', choix: 'oui', jauge: { h: 0, maxH: 50, j: 0, maxJ: 182, complet: true },
            favoris: { file: Object.assign({ uid: '424242', actif: true, total: 2, file: { total: 2, envoyes: 0, attente: 2 }, prochain: null, quoi: '' }, file) } },
          flux: { okAt: T0 - MIN }, liens: [], capteCoupe: false, secu: { niveau: 'ok', texte: 'Calme', arrete: false }, toutArrete: false,
          capture: { k: 'ok', n: 0, phrase: 'Bordereaux : tous récupérés', geste: '' }, maj: null };
        await monter(pg, { etat: e, fichiers: ['ui', 'mots', 'badge'] });
        const b = await pg.evaluate(() => { const h = document.getElementById('vrm-badge'); const x = h.shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
        if (mobile) await pg.touchscreen.tap(b.x, b.y); else await pg.mouse.click(b.x, b.y);
        await pg.waitForTimeout(600);
        const p = await pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const s = r.querySelector('[data-fav="encours"]'); if (!s) return null; s.scrollIntoView({ block: 'center' });
          return { t: s.textContent.replace(/\s+/g, ' ').trim(), boutons: Array.from(s.querySelectorAll('button')).map((x) => ({ t: x.textContent.trim(), reprendre: x.hasAttribute('data-fav-reprendre') || x.hasAttribute('data-fav-tout-reprendre') || /Reprendre/i.test(x.textContent) })) }; });
        await cap(pg, `panneau-${nom}-${tag}`);
        console.log(`\nPanneau · ${nom} · ${tag}`);
        dit(!!p, 'P1 · la carte de l’envoi est dessinée', JSON.stringify(p));
        dit(!!p && !p.boutons.some((x) => x.reprendre) && !/touche\s+«?\s*Reprendre/i.test(p.t), 'P1 · aucun bouton « Reprendre », aucune consigne « touche Reprendre »', JSON.stringify(p));
        dit(!erreurs.length, 'G · aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s) · captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
