// ════════════════════════════════════════════════════════════════════════
//  BANC « L'ÉCRAN PLEIN : BROUILLON QUI ATTEND SA MISE EN LIGNE, ET J'AIME VESTIAIRE » (12 déc., ext. 5.642)
//
//  Julien (12 déc.) : « il faut informer que VRM publiera ensuite le brouillon », « il faut pas laisser le vendeur aller sur
//  Vinted en attendant » ; « envoie fav marche pas sur Vestiaire, je veux que l'affichage et l'animation soient comme Vinted ».
//  Le VRAI vrm-action.js + vrm-ui.js dans une FAUSSE page (faux `chrome`, tout inventé). L'ombre est ouverte pour le banc
//  seulement (lire le texte rendu). On juge :
//   A1  republier, brouillon rangé, mise en ligne dans 12 min, le fond ENDORMI (l'état relu dans le stockage, pouls vieux
//       de 10 min) ⇒ l'écran couvre la page, retient le défilement, dit « Brouillon prêt · VRM le met en ligne à HH:MM »
//   A2  l'heure prévue passée de plus de 5 min sans fin ⇒ l'écran s'en va seul (jamais retenu sans fin)
//   V1  vestiairecollective.com, l'envoi aux j'aime (`vrmActionVc`) ⇒ la MÊME fenêtre que Vinted : « Messages aux
//       favoris », une ligne par personne (photos Vestiaire), « Tout arrêter », la page couverte
//   V2  sur Vestiaire, une action VINTED (`vrmActionEnCours`) n'est jamais montrée
//  Captures 1512 px dans `captures/ecran-attente-vc`. `BANC_EXT=<arbre d'avant>/vinted-sync-extension` ⇒ rouge attendu.
// ════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
let pw; try { require('./_porte-banc.cjs'); pw = require('playwright'); } catch (_) { pw = require(path.join(process.env.PW_RACINE || '/home/user/cancale-v67', 'node_modules', 'playwright')); }
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const ACTION = fs.readFileSync(path.join(EXT, 'vrm-action.js'), 'utf8');
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ecran-attente-vc') : path.join(__dirname, 'captures', 'ecran-attente-vc');
fs.mkdirSync(SORTIE, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 400) : '')); } };
const PAGE = (site) => `<!doctype html><html><head><meta charset="utf-8"><title>${site} (banc)</title></head><body style="margin:0;font:16px system-ui;background:#fff"><main style="padding:24px;height:3000px"><h1>Page ${site} (banc)</h1></main></body></html>`;
// Le fond : `vivant` ⇒ il répond l'état de SA clé ; sinon il se tait (l'écran relit le stockage).
const FAUX_CHROME = (store, vivant, cle) => `(() => {
  const o0 = Element.prototype.attachShadow; Element.prototype.attachShadow = function (o) { return o0.call(this, Object.assign({}, o, { mode: 'open' })); };
  const store = ${JSON.stringify(store)};
  window.chrome = { runtime: { id: 'banc', lastError: null, getURL: (p) => 'chrome-extension://banc/' + p,
      sendMessage: (m, cb) => { if (typeof cb !== 'function') return; if (${vivant} && m && m.action === 'etat') { setTimeout(() => cb({ ok: true, action: store[${JSON.stringify(cle)}] ? JSON.parse(JSON.stringify(store[${JSON.stringify(cle)}])) : null }), 5); return; }
        window.chrome.runtime.lastError = { message: 'endormi' }; setTimeout(() => { cb(undefined); window.chrome.runtime.lastError = null; }, 5); } },
    storage: { local: { get: (k, cb) => { const o = {}; for (const x of [].concat(k)) if (x in store) o[x] = JSON.parse(JSON.stringify(store[x])); setTimeout(() => cb(o), 1); }, set: (o, cb) => { Object.assign(store, o); if (cb) cb(); } },
      onChanged: { addListener: () => {} } } };
})();`;
async function ouvrir(nav, url, store, vivant, cle, theme) {
  const ctx = await nav.newContext({ viewport: { width: 1512, height: 900 }, colorScheme: theme });
  const pg = await ctx.newPage();
  await pg.route(/^https:\/\/(www\.vinted\.fr|fr\.vestiairecollective\.com)\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: PAGE(new URL(r.request().url()).hostname) }));
  await pg.route(/^https:\/\/(images\d*\.vinted\.net|images\.vestiairecollective\.com)\//, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#8a7f72"/></svg>' }));
  await pg.addInitScript(FAUX_CHROME(store, vivant, cle));
  await pg.goto(url);
  await pg.addScriptTag({ content: UI });
  await pg.addScriptTag({ content: ACTION });
  await pg.waitForTimeout(1400);
  return { ctx, pg };
}
const couvre = (pg) => pg.evaluate(() => { const pts = [[756, 450], [100, 100], [1400, 800]]; return pts.some(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && e.id === 'vrm-action'; }); });
const retenu = (pg) => pg.evaluate(() => getComputedStyle(document.documentElement).overflow === 'hidden' || getComputedStyle(document.body).overflow === 'hidden');
const texte = (pg) => pg.evaluate(() => { const h = document.getElementById('vrm-action'); if (!h || !h.shadowRoot) return ''; return Array.from(h.shadowRoot.querySelectorAll('*')).filter((e) => e.tagName !== 'STYLE' && !e.closest('style') && e.children.length === 0).map((e) => e.textContent).join(' ').replace(/\s+/g, ' '); });
// `actionVivante` lue dans le VRAI background.js (fonction pure), avec ses constantes.
const VIVANTE = (() => { const src = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8'); const i = src.indexOf('function actionVivante('); if (i < 0) return () => null;
  const j = src.indexOf('\n}\n', i); const cst = (n, d) => { const m = new RegExp(n + ' = ([^,;]+)').exec(src); return m ? m[1] : d; };
  return new Function(`const ACTION_MUET_MS = ${cst('ACTION_MUET_MS', '60000')}, ACTION_FRAIS_MS = 3 * 60000, ATTENTE_PUB_MARGE_MS = ${cst('ATTENTE_PUB_MARGE_MS', '0')}; ${src.slice(i, j + 2)}; return actionVivante;`)(); })();
(async () => {
  const nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const theme of ['dark', 'light']) {
      console.log(`— ${theme}`);
      const T0 = Date.now(), du = T0 + 12 * 60000;
      const attente = { v: 1, actif: true, enCours: false, sorte: 'republier', uid: '111', fait: 0, total: 1, nFini: 1, debut: T0 - 11 * 60000, maj: T0 - 10 * 60000,
        attente: 'publication', prochain: du, pubDe: '7001', item: { id: '7001', num: '12', titre: 'Veste en jean brut taille M', photo: 'https://images1.vinted.net/banc/a.jpg' },
        modif: { id: '7001', sorte: 'republier', debut: T0 - 11 * 60000, preuves: { coffre: T0 - 11 * 60000, brouillon: T0 - 10 * 60000, supprimee: T0 - 10 * 60000 } }, repub: { id: '7001', fait: 3, du } };
      // La règle du fond (`actionVivante`, le VRAI background.js) : pouls vieux de 10 min, mise en ligne dans 12 min ⇒ vivante.
      dit(VIVANTE(attente, T0) === true && VIVANTE(Object.assign({}, attente, { prochain: T0 - 6 * 60000 }), T0) === false && VIVANTE(Object.assign({}, attente, { attente: '' }), T0) === false,
        'A0 le fond tient l’attente de mise en ligne pour vivante jusqu’à l’heure prévue + 5 min (pas sur un pouls)');
      { const { ctx, pg } = await ouvrir(nav, 'https://www.vinted.fr/member/items', { vrmActionEnCours: Object.assign({}, attente, { actif: VIVANTE(attente, T0) }) }, true, 'vrmActionEnCours', theme);
        const c = await couvre(pg), r = await retenu(pg), t = await texte(pg);
        await pg.screenshot({ path: path.join(SORTIE, `1-attente-publication-${theme}.png`) });
        if (process.env.BANC_CAPTURE_NOM) await pg.screenshot({ path: process.env.BANC_CAPTURE_NOM + (theme === 'light' ? '-clair' : '') + '.png' });
        dit(/ne touche à rien,? :? ?VRM s’en occupe/i.test(t) && t.includes('Veste en jean brut taille M'), 'A1 (30 déc.) l’écran nomme l’article et dit « Attention, ne touche à rien : VRM s’en occupe »', t.slice(0, 300));
        dit(c && r && t.includes('Brouillon prêt') && t.includes(await pg.evaluate((x) => new Date(x).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), du)), 'A1 brouillon qui attend sa mise en ligne ⇒ la page reste couverte, « Brouillon prêt · VRM le met en ligne à HH:MM »', JSON.stringify({ c, r, t: t.slice(0, 300) }));
        await ctx.close(); }
      { const vieux = Object.assign({}, attente, { prochain: T0 - 6 * 60000, repub: { id: '7001', fait: 3, du: T0 - 6 * 60000 } });
        const { ctx, pg } = await ouvrir(nav, 'https://www.vinted.fr/member/items', { vrmActionEnCours: vieux }, false, 'vrmActionEnCours', theme);
        const c = await couvre(pg), r = await retenu(pg);
        dit(!c && !r, 'A2 l’heure prévue passée de plus de 5 min sans fin ⇒ rien ne retient la page', JSON.stringify({ c, r }));
        await ctx.close(); }
      const ph = (k) => `https://images.vestiairecollective.com/banc/${k}.jpg`;
      const vc = { v: 1, site: 'vestiaire', sorte: 'favoris', uid: '4242', actif: true, enCours: true, debut: T0 - 60000, maj: T0, fait: 1, total: 3, pas: 0, reste: 2,
        item: { id: '11-501', titre: 'Celine Besace en cuir', photo: ph('b') },
        lignes: [{ id: '10-500', titre: 'Miista Escarpins en cuir Taissa', photo: ph('a'), etat: 'envoye', at: T0 - 50000 }, { id: '11-501', titre: 'Celine Besace en cuir', photo: ph('b'), etat: 'cours' }, { id: '12-502', titre: 'Sézane Santiags', photo: ph('c'), etat: 'attente' }],
        suivants: [{ id: '12-502', titre: 'Sézane Santiags', photo: ph('c') }] };
      { const { ctx, pg } = await ouvrir(nav, 'https://fr.vestiairecollective.com/profile/1/', { vrmActionVc: vc, vrmActionEnCours: Object.assign({}, attente, { maj: Date.now() }) }, true, 'vrmActionVc', theme);
        const c = await couvre(pg), r = await retenu(pg), t = await texte(pg);
        const lignes = await pg.evaluate(() => { const h = document.getElementById('vrm-action'); return h && h.shadowRoot ? h.shadowRoot.querySelectorAll('.fav-l[data-fav-ligne]').length : 0; });
        const imgs = await pg.evaluate(() => { const h = document.getElementById('vrm-action'); return h && h.shadowRoot ? [...h.shadowRoot.querySelectorAll('img')].filter((i) => /vestiairecollective/.test(i.src)).length : 0; });
        await pg.screenshot({ path: path.join(SORTIE, `2-vestiaire-jaime-${theme}.png`) });
        dit(c && r && /Messages aux favoris/.test(t) && lignes === 3 && imgs >= 3 && /Tout arrêter/.test(t), 'V1 Vestiaire : la fenêtre des favoris de Vinted (titre, 3 lignes, photos Vestiaire, Tout arrêter), page couverte', JSON.stringify({ c, r, lignes, imgs, t: t.slice(0, 200) }));
        dit(!t.includes('Brouillon prêt') && !t.includes('Veste en jean'), 'V2 sur Vestiaire, une action Vinted n’est jamais montrée', t.slice(0, 200));
        await ctx.close(); }
    }
  } catch (e) { dit(false, 'le banc a tourné', e && e.stack); }
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} écran attente / Vestiaire : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
