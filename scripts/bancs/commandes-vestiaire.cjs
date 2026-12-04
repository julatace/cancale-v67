// ════════════════════════════════════════════════════════════════════════
//  BANC « COMMANDES VESTIAIRE » (4 déc., ext. 5.545) — capture de Julien : une commande LIVRÉE disait
//  « À expédier », sans prix ni photo. Les commandes sont calculées par le VRAI background.js
//  (scripts/audit-statut-commandes.cjs --listes : fausse base à la vraie forme, données inventées), puis dessinées
//  par le VRAI vrm-badge.js + vrm-ui.js sur une fausse page vestiairecollective.com, onglet Ventes, 1512 px et
//  390 px, clair et sombre. Captures dans `captures/commandes-vestiaire`.
//  `BANC_RACINE=<arbre d'avant>` : le code d'avant (rouge attendu). Aucune donnée réelle.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const RACINE = process.env.BANC_RACINE || path.join(__dirname, '..', '..');
const EXT = path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.existsSync(path.join(EXT, 'vrm-ui.js')) ? fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8') : '';
const LOGO = fs.readFileSync(path.join(__dirname, '..', '..', 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'commandes-vestiaire') : path.join(__dirname, 'captures', 'commandes-vestiaire');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };
const T0 = Date.now();

const tmp = path.join(os.tmpdir(), 'listes-vc-' + process.pid + '.json');
const AUDIT = path.join(__dirname, '..', 'audit-statut-commandes.cjs');
cp.spawnSync(process.execPath, [AUDIT, '--racine', RACINE, '--listes', tmp], { stdio: 'ignore' });
const L = fs.existsSync(tmp) ? JSON.parse(fs.readFileSync(tmp, 'utf8')) : null;
if (!L || !L.ventes) { console.log('❌ les commandes n’ont pas pu être calculées par background.js'); process.exit(1); }
const ETAT = { ok: true, plateforme: 'vestiaire', capte: true, version: '5.545.0', code: '5.545.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr' }, site: { id: 'vcboutique7', nom: 'Boutique VC' }, vcCapte: { ventes: { n: 4, at: T0 - 3600000 } }, flux: { okAt: T0 - 180000 }, liens: [], capteCoupe: false };

const clic = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await pg.waitForTimeout(220); };
const montrer = async (pg, mobile) => {
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(400);
};
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  try {
    for (const [largeur, hauteur, mobile] of [[1512, 900, false], [390, 844, true]]) for (const scheme of ['light', 'dark']) {
      const T = `${largeur} ${scheme}`; console.log('\n' + T);
      const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
      const pg = await ctx.newPage();
      const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e && e.message)));
      await pg.route('**/*', (r) => (/logo-vrm-96\.png|images\.vestiairecollective\.com/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'image/png', body: LOGO }) : r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;height:2000px"></body></html>' })));
      await pg.goto('https://www.vestiairecollective.com/');
      await pg.evaluate(({ e, js, ui, L }) => {
        const copie = (x) => JSON.parse(JSON.stringify(x));
        const orig = Element.prototype.attachShadow;
        Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
        window.chrome = { runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
          sendMessage: (msg, cb) => { let rep = { ok: true }; if (msg.action === 'etat') rep = copie(e); else if (msg.action === 'carteListes') rep = copie(L); if (cb) setTimeout(() => cb(rep), 0); return Promise.resolve(rep); },
          onMessage: { addListener() {} }, connect: () => ({ onMessage: { addListener() {} }, onDisconnect: { addListener() {} }, postMessage() {} }) },
          storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
        if (ui) { const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u); }
        const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
      }, { e: ETAT, js: BADGE, ui: UI, L });
      await pg.waitForTimeout(250);
      await montrer(pg, mobile);
      await clic(pg, '[data-onglet-b="ventes"]');
      await pg.waitForTimeout(300);
      const a = await pg.evaluate(() => {
        const r = document.getElementById('vrm-badge').shadowRoot;
        const ligne = (id) => { const x = r.querySelector(`[data-vente="${id}"]`); const li = x && (x.closest('li') || x); return li ? { etat: x.getAttribute('data-vente-etat'), texte: li.innerText.replace(/\s+/g, ' '), img: !!li.querySelector('img.vig') } : null; };
        const nF = (k) => { const b = r.querySelector(`[data-ven-filtre="${k}"] b`); return b ? Number(b.getAttribute('data-n')) : null; };
        return { filtres: { sans_bord: nF('sans_bord'), terminees: nF('terminees') }, livree: ligne('71000001'), annulee: ligne('71000002'), verifier: ligne('71000004'), debord: document.documentElement.scrollWidth > window.innerWidth };
      });
      await pg.screenshot({ path: path.join(SORTIE, `ventes-${largeur}-${scheme}.png`) });
      dit(a.livree && a.livree.etat === 'livree' && /Livrée/.test(a.livree.texte) && !/expédier/i.test(a.livree.texte), `${T} : la commande livrée dit « Livrée », jamais « à expédier »`, JSON.stringify(a.livree));
      dit(a.annulee && a.annulee.etat === 'annulee', `${T} : l’autre commande reste « Annulée »`, JSON.stringify(a.annulee));
      dit(a.verifier && a.verifier.etat === 'a_verifier' && /vérifier/i.test(a.verifier.texte), `${T} : date limite passée sans preuve ⇒ « à vérifier »`, JSON.stringify(a.verifier));
      dit(a.livree && /239/.test(a.livree.texte), `${T} : le prix est affiché`, a.livree && a.livree.texte);
      dit(a.livree && a.livree.img, `${T} : la photo est affichée`);
      dit(a.filtres.sans_bord === 2 && a.filtres.terminees === 2, `${T} : « à vérifier » compte parmi les commandes à expédier, « livrée » parmi les terminées`, JSON.stringify(a.filtres));
      dit(!a.debord && !erreurs.length, `${T} : rien ne déborde, aucune erreur de page`, erreurs.join(' | '));
      await ctx.close();
    }
  } finally { await nav.close(); try { fs.unlinkSync(tmp); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} commandes-vestiaire : ${ok} vert(s), ${ko} rouge(s) — captures dans ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
