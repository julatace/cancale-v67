// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « CE QU'IL RESTE POUR L'HEURE » DANS LE PANNEAU SUR VINTED.FR (23 déc., ext. 5.775 `resteheure`)
//
//  Demande du 23 déc. : « Encore N actions cette heure · M en file, prochaine vers HH:MM » dans le panneau, là où le client
//  regarde, à la place de l'ancienne jauge ; « — » quand on ne sait pas. Le VRAI vrm-ui.js + vrm-badge.js dans une page qui
//  imite vinted.fr (faux `chrome` : il rend l'état que rendrait le service worker — `site.heure` est posé par le VRAI
//  `etatSite`, prouvé par audit-ext-pratique H5). 390 px au doigt et 1512 px ; captures `captures/panneau-reste-heure`.
//  Mutation : BADGE_SRC=<copie de vrm-badge.js> (ex. sans `phraseReste`) ⇒ rouge.
//  Tout est inventé (dépôt public).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');

const RACINE = path.join(__dirname, '..', '..');
const EXT = path.join(RACINE, 'vinted-sync-extension');
const BADGE = require('./_badge-source.cjs')(EXT, fs.readFileSync(process.env.BADGE_SRC ? path.resolve(process.env.BADGE_SRC) : path.join(EXT, 'vrm-badge.js'), 'utf8'));
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(EXT, 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'panneau-reste-heure') : path.join(__dirname, 'captures', 'panneau-reste-heure');

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 260) : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${String(e && e.message).slice(0, 200)}`); } };

const MIN = 60000;
const PROCHAINE = new Date(2026, 11, 23, 14, 5).getTime();
const JAUGE = { h: 23, maxH: 50, j: 112, maxJ: 200, complet: true, prudence: 0 };
const base = (heure) => ({ ok: true, plateforme: 'vinted', capte: true, version: '5.775.0', code: '5.775.0',
  vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: Object.assign({ id: '111', nom: 'shop_x', choix: 'oui', jauge: JAUGE }, heure === undefined ? {} : { heure }), flux: { okAt: Date.now() - 3 * MIN }, bascule: null,
  maj: { installee: '5.775.0', servie: '5.775.0', nouvelle: false, origine: 'main', lien: 'https://vrm.center/VRM-extension.zip', moteur: 'chromium' },
  aReparer: [], enAttenteReseau: 0, toutArrete: false });
const ETATS = {
  reste: base({ reste: 27, max: 50, reserve: 5, file: 2, prochaine: PROCHAINE, libre: null, jour: false }),
  passu: base({ reste: null, max: null, reserve: 5, file: null, prochaine: null, jour: false }),
  faux: base({ reste: -4, file: 'x' }),
  plein: base({ reste: 0, max: 50, file: 1, prochaine: null, libre: PROCHAINE, jour: false }),
  jour: base({ reste: 0, max: 50, file: 0, prochaine: null, jour: true }),
};
const PAGE = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff;font-family:sans-serif"><main style="padding:80px 20px;height:2400px">Mes annonces…</main></body></html>';

async function ouvrir(nav, etat, { largeur = 1512, hauteur = 900, mobile = false } = {}) {
  const ctx = await nav.newContext(Object.assign({ viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => (/logo-vrm-96\.png/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'image/png', body: LOGO }) : r.fulfill({ status: 200, contentType: 'text/html', body: PAGE })));
  await pg.goto('https://www.vinted.fr/');
  await pg.evaluate(({ e, js, ui }) => {
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = {
      runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: '5.775.0' }), lastError: null,
        sendMessage: (msg, cb) => { setTimeout(() => cb && cb(msg && msg.action === 'etat' ? e : { ok: true }), 0); } },
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } },
    };
    const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u);
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: etat, js: BADGE, ui: UI });
  await pg.waitForTimeout(700);
  // Ouvrir le panneau : un toucher (ou un survol) du logo.
  const btn = await pg.evaluate(() => { const h = document.getElementById('vrm-badge'); const b = h && h.shadowRoot && h.shadowRoot.querySelector('.btn'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  if (btn) { if (mobile) await pg.touchscreen.tap(btn.x, btn.y); else { await pg.mouse.move(btn.x, btn.y); await pg.mouse.click(btn.x, btn.y); } }
  await pg.waitForTimeout(600);
  return { ctx, pg, erreurs };
}
const lire = (pg) => pg.evaluate(() => {
  const h = document.getElementById('vrm-badge'); const r = h && h.shadowRoot; if (!r) return null;
  const vu = (x) => !!x && x.getClientRects().length > 0;
  const j = [...r.querySelectorAll('[data-q4="jauge"]')].find(vu) || null;
  return j ? { t: j.innerText.replace(/\s+/g, ' ').trim(), reste: j.getAttribute('data-q4-reste'), file: j.getAttribute('data-q4-file'),
    uneLigne: j.scrollWidth <= j.clientWidth + 1 || getComputedStyle(j).textOverflow === 'ellipsis', debord: j.getBoundingClientRect().right > window.innerWidth + 1 } : null;
});

(async () => {
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  try {
    for (const v of [{ nom: '1512', largeur: 1512, hauteur: 900, mobile: false }, { nom: '390', largeur: 390, hauteur: 844, mobile: true }]) {
      await essaie(`reste ${v.nom}`, async () => {
        const { ctx, pg, erreurs } = await ouvrir(nav, ETATS.reste, v);
        const l = await lire(pg);
        await pg.screenshot({ path: path.join(SORTIE, `reste-${v.nom}.png`) });
        dit(l && l.t === 'Encore 27 actions cette heure · 2 en file, prochaine vers 14:05' && l.reste === '27' && l.file === '2', `${v.nom} : « Encore 27 actions cette heure · 2 en file, prochaine vers 14:05 » à la place de la jauge`, JSON.stringify(l));
        dit(l && !l.debord, `${v.nom} : dans l’écran`, JSON.stringify(l));
        dit(!erreurs.length, `${v.nom} : aucune erreur de page`, erreurs.join(' | '));
        await ctx.close();
      });
    }
    const CAS = [
      ['passu', 'Encore — actions cette heure · — en file', 'pas su ⇒ « — »'],
      ['faux', 'Encore — actions cette heure · — en file', 'un nombre faux ⇒ « — », jamais inventé'],
      ['plein', 'Encore 0 actions cette heure · 1 en file, prochaine vers 14:05', 'heure pleine ⇒ quand une place se libère'],
      ['jour', 'Plafond du jour atteint · VRM reprend demain', 'plafond du jour'],
    ];
    for (const [k, attendu, quoi] of CAS) {
      await essaie(k, async () => {
        const { ctx, pg } = await ouvrir(nav, ETATS[k], { largeur: 390, hauteur: 844, mobile: true });
        const l = await lire(pg);
        dit(l && l.t === attendu, `${quoi} : « ${l && l.t} »`, JSON.stringify(l));
        await ctx.close();
      });
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} panneau-reste-heure : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
