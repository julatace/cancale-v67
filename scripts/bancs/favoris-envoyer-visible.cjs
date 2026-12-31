// ════════════════════════════════════════════════════════════════════════
//  BANC « ENVOYER AUX FAVORIS FAIT QUELQUE CHOSE » (10 déc., ext. 5.596.0)
//
//  Julien (10 déc.) : « je sélectionne un favori Vestiaire et j'appuie sur Envoyer et ça fait rien ». Le banc d'avant
//  (panneau-vestiaire-jaime) cliquait les boutons par `b.click()` sur 8 personnes : il ne voyait ni la LONGUEUR d'une vraie
//  liste (des dizaines de J'aime), ni OÙ s'affiche la suite. Ici : le VRAI vrm-badge.js + vrm-ui.js + vc-favoris-panneau.js sur
//  une fausse page fr.vestiairecollective.com, 60 personnes INVENTÉES, et des gestes de DOIGT/SOURIS aux coordonnées :
//   E1. la case de la 1re personne (en haut de la liste) se touche ⇒ la barre « Envoyer à 1 personne » apparaît, visible ;
//   E2. toucher « Envoyer » (le point touché EST le bouton) ⇒ la question « Confirmer l'envoi » est À L'ÉCRAN, et le point
//       au centre de « Confirmer l'envoi » EST ce bouton (rien ne le couvre) — un geste ne « fait jamais rien » ;
//   E3. toucher « Confirmer l'envoi » ⇒ `vcFavEnvoyer` part, avec CETTE personne et `confirme: true` ; rien avant.
//  1512 (souris) et 390 (doigt), clair. `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge attendu (E2 : la question
//  s'écrit sous les 60 rangées, hors de l'écran, et la barre disparaît). Tout est inventé.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const RACINE = process.env.BANC_RACINE ? path.resolve(process.env.BANC_RACINE) : path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const lire = (f) => (fs.existsSync(path.join(EXT, f)) ? fs.readFileSync(path.join(EXT, f), 'utf8') : '');
const BADGE = require('./_badge-source.cjs')(EXT, lire('vrm-badge.js')), UI = lire('vrm-ui.js'), VCF = lire('vc-favoris-panneau.js');
const LOGO = fs.readFileSync(path.join(__dirname, '..', '..', 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'favoris-envoyer-visible') : path.join(__dirname, 'captures', 'favoris-envoyer-visible');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 600) : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${String(e && e.message).slice(0, 220)}`); return null; } };
const T0 = Date.now(), H = 3600000;
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGO4eechAAUoApeWrujeAAAAAElFTkSuQmCC', 'base64');
const MODELES = ['Sac Le Pliage cuir noir', 'Mocassins Gucci Jordaan 40', 'Veste en jean Levi’s M', 'Baskets Veja V-10 blanches 39', 'Ceinture Hermès H réversible', 'Foulard soie imprimé'];
const N = 60;
const RANGEES = Array.from({ length: N }, (_, i) => ({ cle: `${30000000 + i}-${66660000 + (i % 6)}`, produit: String(66660000 + (i % 6)), acheteur: String(30000000 + i), pseudo: 'amateur_' + i, at: T0 - (i + 1) * H,
  titre: MODELES[i % 6], photo: `https://images.vestiairecollective.com/produit/${66660000 + (i % 6)}-1_2.jpg`, prix: 120 + i, etat: 'nouveau', raison: '', cochable: true, offreCents: null, le: null }));
const REGLAGES = { versions: ['Bonjour {pseudo}, merci d’avoir aimé {article} ! Il est toujours disponible.'], offrePct: 10, rythme: 'normal' };
const LISTE = { ok: true, compte: '11112222', rangees: RANGEES, total: RANGEES.length, sansArticle: 0, exclusPasSu: false, reglages: REGLAGES, envoi: null, enCours: false };
const ETAT = { ok: true, plateforme: 'vestiaire', capte: true, version: '5.596.0', code: '5.596.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: { id: '11112222', nom: 'boutique_sophie', choix: 'oui', jauge: { h: 3, maxH: 50, j: 9, maxJ: 200, complet: true } }, secu: { niveau: 'ok', texte: 'Tout va bien sur ce compte' }, toutArrete: false, flux: { okAt: T0 - 60000 }, liens: [], capteCoupe: false };
const LISTES = { ok: true, plateforme: 'vestiaire', compte: { id: '11112222', nom: 'boutique_sophie' }, annonces: { lu: T0 - 600000, aConfirmer: false, total: 0, liste: [], toutes: [], nTous: 0, statuts: {} }, ventes: { lu: null, total: 0, liste: [] }, messages: null, automatisations: null };

async function ouvrir(nav, { scheme = 'light', largeur = 1512, hauteur = 900, mobile = false } = {}) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/\/inter-vrm\.woff2$/.test(u)) return fs.existsSync(path.join(EXT, 'inter-vrm.woff2')) ? r.fulfill({ status: 200, contentType: 'font/woff2', body: fs.readFileSync(path.join(EXT, 'inter-vrm.woff2')) }) : r.fulfill({ status: 404, body: '' });
    if (/images\.vestiairecollective\.com/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff;font-family:sans-serif"><header style="height:64px;border-bottom:1px solid #ddd;padding:20px">Une page Vestiaire Collective</header><main style="padding:20px;height:2000px">Mes articles…</main></body></html>' });
  });
  await pg.goto('https://fr.vestiairecollective.com/chat/');
  await pg.evaluate(({ e, js, ui, vcf, L, LV }) => {
    window.__envoyes = [];
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.__liste = copie(LV);
    window.chrome = {
      runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, cb) => {
          window.__envoyes.push(copie(msg));
          let rep = { ok: true };
          if (msg.action === 'etat') rep = copie(e);
          else if (msg.action === 'carteListes') rep = copie(L);
          else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
          else if (msg.action === 'vcFavListe') rep = copie(window.__liste);
          else if (msg.action === 'vcFavEnvoyer') rep = msg.confirme === true ? { ok: true, n: msg.cles.length } : { ok: false };
          else if (msg.action === 'vcFavEtat') rep = { ok: true, envoi: null };
          setTimeout(() => cb && cb(rep), 0);
        } },
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} }, session: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } } },
    };
    for (const code of [ui, vcf, js]) { if (!code) continue; const s = document.createElement('script'); s.textContent = code; document.documentElement.appendChild(s); }
  }, { e: ETAT, js: BADGE, ui: UI, vcf: VCF, L: LISTES, LV: LISTE });
  await pg.waitForTimeout(300);
  return { ctx, pg, erreurs };
}
// Le centre d'un élément du panneau, et ce que le doigt toucherait VRAIMENT à ce point (elementFromPoint dans l'ombre).
const point = (pg, sel) => pg.evaluate((s) => {
  const r = document.getElementById('vrm-badge').shadowRoot, el = r.querySelector(s);
  if (!el) return null;
  const b = el.getBoundingClientRect();
  const x = b.left + b.width / 2, y = b.top + b.height / 2;
  const dedans = b.width > 0 && b.height > 0 && y >= 0 && y <= innerHeight && x >= 0 && x <= innerWidth;
  const touche = dedans ? r.elementFromPoint(x, y) : null;
  return { x, y, dedans, top: Math.round(b.top), h: innerHeight, lui: !!(touche && (touche === el || el.contains(touche) || (el.closest('label') && el.closest('label').contains(touche)))) };
}, sel);
const toucher = async (pg, p, mobile) => { if (mobile) await pg.touchscreen.tap(p.x, p.y); else { await pg.mouse.move(p.x, p.y); await pg.mouse.click(p.x, p.y); } await pg.waitForTimeout(350); };
const montrer = async (pg, mobile) => {
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  await toucher(pg, b, mobile); await pg.waitForTimeout(300);
};
const clic = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await pg.waitForTimeout(400); };
const envoyes = (pg) => pg.evaluate(() => window.__envoyes.filter((m) => /^vcFav/.test(m.action)).map((m) => m.action + (m.confirme ? ':confirme' : '') + (m.cles ? ':' + m.cles.join('+') : '')));
const cap = async (pg, nom) => { try { await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); } catch (_) {} };

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  const TAILLES = [{ T: '1512', largeur: 1512 }, { T: '390', largeur: 390, hauteur: 844, mobile: true }];
  for (const o of TAILLES) {
    const T = o.T;
    console.log('\n' + T + ' — Vestiaire · J’aime, ' + N + ' personnes');
    const t = await ouvrir(nav, o);
    await essaie(T, async () => {
      await montrer(t.pg, o.mobile);
      await clic(t.pg, '[data-onglet-b="favoris"]');
      await t.pg.waitForTimeout(500);
      const premiere = `input[data-vf-coche="${RANGEES[0].cle}"]`;
      const c = await point(t.pg, premiere);
      dit(c && c.dedans && c.lui, `${T} : E1 · la case de la 1re personne est à l’écran et se touche`, JSON.stringify(c));
      if (c && c.dedans) await toucher(t.pg, c, o.mobile);
      const env = await point(t.pg, '[data-vf-envoyer]');
      dit(env && env.dedans && env.lui, `${T} : E1 · la barre « Envoyer à 1 personne » est à l’écran, rien ne couvre le bouton`, JSON.stringify(env));
      await cap(t.pg, T + '-1-coche');
      if (env && env.dedans) await toucher(t.pg, env, o.mobile);
      const oui = await point(t.pg, '[data-vf-confirmer-oui]');
      dit(oui && oui.dedans && oui.lui, `${T} : E2 · après « Envoyer », « Confirmer l’envoi » est À L’ÉCRAN et touchable (le geste ne « fait jamais rien »)`, JSON.stringify(oui));
      const avant = await envoyes(t.pg);
      dit(!avant.some((x) => /^vcFavEnvoyer/.test(x)), `${T} : E3 · rien n’est parti avant « Confirmer l’envoi »`, JSON.stringify(avant));
      await cap(t.pg, T + '-2-confirmer');
      if (oui && oui.dedans) await toucher(t.pg, oui, o.mobile);
      await t.pg.waitForTimeout(300);
      const apres = await envoyes(t.pg);
      dit(apres.includes(`vcFavEnvoyer:confirme:${RANGEES[0].cle}`), `${T} : E3 · « Confirmer l’envoi » ⇒ \`vcFavEnvoyer\` avec CETTE personne, confirme`, JSON.stringify(apres));
      dit(!t.erreurs.length, `${T} : aucune erreur de page`, JSON.stringify(t.erreurs));
      await cap(t.pg, T + '-3-parti');
    });
    await t.ctx.close();
  }
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} favoris-envoyer-visible : ${ok} vert(s), ${ko} rouge(s) — captures dans ${path.relative(process.cwd(), SORTIE)}`);
  process.exit(ko ? 1 : 0);
})();
