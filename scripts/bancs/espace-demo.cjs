// ════════════════════════════════════════════════════════════════════════════
//  BANC — L'ESPACE DÉMO (5 déc., audit-site-3 ; compte PROPRIÉTAIRE de l'installation seulement)
//  Demande : « une page Démo sous Réglages, visible seulement pour le propriétaire ; chaque animation et chaque pop-up de
//  l'app, un bouton Rejouer pour chacun ; données FICTIVES marquées démo ; AUCUNE écriture en base ni dans le localStorage ;
//  aucune commande vers l'extension ; jamais deux pop-ups à la fois ».
//  D1 le propriétaire ouvre Réglages → « Espace démo » : une ligne « Rejouer » par élément (le nombre relu dans
//     src/natif/EspaceDemo.jsx, `DEMOS`, pas recopié) ;
//  D2 chaque « Rejouer » montre SON pop-up (l'île, la feuille ou la confirmation), marqué démo quand c'est l'île ;
//  D3 jamais deux pop-ups à la fois : relevé toutes les 120 ms pendant toute la démo, y compris en enchaînant les lignes ;
//  D4 rien n'est écrit : aucune requête d'écriture vers la base (au-delà de la synchronisation que l'app fait sans la démo,
//     mesurée avant), aucun appel /api/ autre qu'une lecture, aucune clé du localStorage créée ou changée, aucun message
//     posté vers l'extension (window.postMessage) ; aucune erreur ;
//  D5 un vendeur ordinaire ne voit ni la ligne ni la page.
//  Contexte : scripts/bancs/design-passe.cjs (base INVENTÉE). Mode SOMBRE. `SHOTS=dossier` (captures à REGARDER), `LARGEURS`.
//  Rouge sur main : la ligne n'existe pas.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || '';
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };
const visible = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; }), sel);
const cliquerVisible = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 0; }); if (!e) return false; e.scrollIntoView({ block: 'center' }); (e.querySelector('button') || e).click(); return true; }, sel);
const attendre = async (pg, f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await pg.waitForTimeout(200); } return false; };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }); };

// La liste des démos, lue dans la source (l'ordre et le nombre ne sont pas recopiés ici).
function demosDeLaSource() {
  const s = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'natif', 'EspaceDemo.jsx'), 'utf8');
  const bloc = /export const DEMOS = \[([\s\S]*?)\];/.exec(s);
  return bloc ? [...bloc[1].matchAll(/id: '([a-z-]+)'/g)].map((m) => m[1]) : [];
}
// Ce qui compte comme UN pop-up ouvert : une île montrée, une feuille ouverte, une confirmation.
const POPS = () => {
  const vis = (e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && Number(s.opacity) > 0.05; };
  const iles = [...document.querySelectorAll('.n-ile')].filter(vis);
  const feuilles = [...document.querySelectorAll('[data-demo="quoi-de-neuf"], .vrm-confirmation, .n-pop')].filter(vis);
  return { n: iles.length + feuilles.length, iles: iles.map((e) => e.getAttribute('data-n-ile-cle') || ''), demo: iles.map((e) => e.getAttribute('data-demo') || ''), feuilles: feuilles.map((e) => e.className.split(' ')[0] || e.getAttribute('data-demo')) };
};
// Surveillance posée AVANT l'app : chaque écriture du localStorage, chaque postMessage (le chemin vers l'extension).
const ESPION = () => {
  window.__ecrituresLS = []; window.__posts = 0;
  try {
    const set = Storage.prototype.setItem, rem = Storage.prototype.removeItem, clr = Storage.prototype.clear;
    Storage.prototype.setItem = function (k, v) { if (this === window.localStorage) { let avant = null; try { avant = this.getItem(k); } catch (_) {} if (avant !== String(v)) window.__ecrituresLS.push(String(k)); } return set.call(this, k, v); };
    Storage.prototype.removeItem = function (k) { if (this === window.localStorage) { let avant = null; try { avant = this.getItem(k); } catch (_) {} if (avant != null) window.__ecrituresLS.push('-' + k); } return rem.call(this, k); };
    Storage.prototype.clear = function () { if (this === window.localStorage) window.__ecrituresLS.push('*clear'); return clr.call(this); };
    const pm = window.postMessage.bind(window);
    window.postMessage = function (m, ...r) { window.__posts += 1; return pm(m, ...r); };
  } catch (_) {}
};

async function ouvrirParametres(nav, W, b, proprio) {
  const o = await P.ouvrir(nav, { W, sombre: true, b, url: '/?tab=settings' });
  const ecrits = [];
  o.pg.on('request', (r) => {
    const u = r.url();
    if (/\/api\//.test(u) && r.method() !== 'GET' && !/\/rest\/v1\//.test(u)) ecrits.push('API ' + r.method() + ' ' + u.replace(/^https?:\/\/[^/]+/, '').slice(0, 80));
    if (!/\/rest\/v1\//.test(u) || !/POST|PATCH|PUT|DELETE/.test(r.method())) return;
    let ids = []; const m = /[?&]id=eq\.([^&]+)/.exec(decodeURIComponent(u)); if (m) ids.push(m[1]);
    try { const bd = JSON.parse(r.postData() || 'null'); for (const x of (Array.isArray(bd) ? bd : [bd])) if (x && x.id) ids.push(String(x.id)); } catch (_) {}
    for (const id of (ids.length ? ids : ['?'])) ecrits.push(r.method() + ' ' + id);
  });
  await o.pg.addInitScript(ESPION);
  if (!proprio) {
    await o.pg.route('**/api/**', (r) => (/mode=abonnement/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: false, acces: true }) }) : r.fallback()));
    await o.pg.addInitScript(() => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('vrm_proprio_vu_')) localStorage.removeItem(k); } catch (_) {} });
  }
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {});
  o.ecrits = ecrits; o.erreurs.length = 0;
  return o;
}
const ouvrirRangee = async (pg) => {
  const cat = '[data-categorie-contient*=" demo "]';
  await attendre(pg, async () => (await visible(pg, '[data-reglage-demo]')) || (await visible(pg, cat)), 15000);
  if (!(await visible(pg, '[data-reglage-demo]'))) { await cliquerVisible(pg, cat); await attendre(pg, async () => (await visible(pg, '[data-reglage-demo]')) || (await visible(pg, '[data-sous-ouvrir="aide-admin"]')), 8000); }
  // (10 déc., Paramètres v4 — maquette validée par Julien) l'Espace démo est rangé dans la sous-page « Administration » d'Aide
  // (src/parametres/categoriesV4.js `SOUS_PAGES_V4['aide-admin']`) : on l'ouvre quand elle est là, la même rangée y est jugée.
  if (!(await visible(pg, '[data-reglage-demo]')) && (await visible(pg, '[data-sous-ouvrir="aide-admin"]'))) { await cliquerVisible(pg, '[data-sous-ouvrir="aide-admin"]'); await attendre(pg, () => visible(pg, '[data-reglage-demo]'), 8000); }
};

async function proprietaire(nav, W, b, demos) {
  const T = `[propriétaire ${W}px sombre]`;
  const o = await ouvrirParametres(nav, W, b, true);
  const { pg } = o;
  await ouvrirRangee(pg);
  dit(await visible(pg, '[data-reglage-demo]'), `${T} D1 Réglages porte « Espace démo »`);
  await cliquerVisible(pg, '[data-reglage-demo]');
  const ouverte = await attendre(pg, () => visible(pg, '[data-espace-demo]'), 10000);
  dit(ouverte, `${T} D1 la page Démo s'ouvre`);
  if (!ouverte) { await o.ctx.close(); return; }
  const lignes = await pg.evaluate(() => [...document.querySelectorAll('[data-demo-rejouer]')].map((e) => e.getAttribute('data-demo-rejouer')));
  dit(JSON.stringify(lignes) === JSON.stringify(demos), `${T} D1 une ligne « Rejouer » par élément (${demos.length})`, JSON.stringify(lignes));
  await capture(pg, `demo-${W}-00-page`);
  // Le témoin : ce que l'app écrit d'elle-même, sans la démo, pendant une durée comparable.
  // (11 déc., chargement-rapide) Une lecture qu'un AUTRE écran montre attend l'écran ouvert, au plus 8 s + 1,5 s de repos
  // (src/lecturesEcran.js PLAFOND_MS, REPOS_MS) ; ce qu'elle écrit ensuite d'elle-même (le marqueur « vu » du journal capté,
  // `vrm_capte_vu`, sauvegarde différée) tombait APRÈS un témoin parti trop tôt sur la CI. Le témoin part donc une fois ce
  // plafond passé depuis l'ouverture de la page (12 s) : il voit ce que l'app écrit seule, la démo est jugée pareil.
  await pg.waitForFunction(() => performance.now() > 12000, null, { timeout: 30000 }).catch(() => {});
  await pg.evaluate(() => { window.__ecrituresLS = []; window.__posts = 0; });
  const t0 = o.ecrits.length; await pg.waitForTimeout(12000);
  const temoin = new Set(o.ecrits.slice(t0));
  const lsTemoin = new Set(await pg.evaluate(() => window.__ecrituresLS.slice()));
  const postsTemoin = await pg.evaluate(() => window.__posts);
  await pg.evaluate(() => { window.__ecrituresLS = []; window.__posts = 0; });
  const avant = o.ecrits.length;
  // Rejouer chacun, en enchaînant (la ligne suivante pendant que la précédente est encore à l'écran).
  let max = 0; const deux = []; const manques = [];
  const relever = async (id, ms) => {
    const fin = Date.now() + ms; let vu = null;
    while (Date.now() < fin) {
      const r = await pg.evaluate(POPS);
      if (r.n > max) max = r.n;
      if (r.n > 1) deux.push(`${id}:${JSON.stringify(r)}`);
      if (r.n === 1 && !vu) vu = r;
      await pg.waitForTimeout(120);
    }
    return vu;
  };
  for (const [k, id] of demos.entries()) {
    await cliquerVisible(pg, `[data-demo-rejouer="${id}"]`);
    const joue = await pg.getAttribute('[data-espace-demo]', 'data-demo-joue').catch(() => '');
    const vu = await relever(id, id === 'en-ligne' ? 3000 : 1900);
    const marque = !vu || !vu.iles.length || vu.demo.some((x) => x) || /^voyage:|^lien:/.test(vu.iles[0] || '');
    if (joue !== id || !vu || !marque) manques.push(`${id}: joue=${joue} vu=${JSON.stringify(vu)}`);
    await capture(pg, `demo-${W}-${String(k + 1).padStart(2, '0')}-${id}`);
    // La confirmation et la feuille attendent une réponse : on la donne (annuler / fermer), comme Julien.
    if (id === 'confirmation') { await pg.keyboard.press('Escape'); await pg.waitForTimeout(500); }
    if (id === 'quoi-de-neuf') { await cliquerVisible(pg, '[data-demo-fermer]'); await pg.waitForTimeout(500); }
  }
  dit(!manques.length, `${T} D2 chaque « Rejouer » montre son pop-up (${demos.length})`, manques.join(' ¦ '));
  dit(!deux.length && max === 1, `${T} D3 jamais deux pop-ups à la fois (au plus ${max})`, deux.slice(0, 3).join(' ¦ '));
  // Un second passage, sans attendre : chaque ligne touchée pendant que la précédente joue encore.
  for (const id of demos.filter((x) => x !== 'confirmation' && x !== 'quoi-de-neuf')) { await cliquerVisible(pg, `[data-demo-rejouer="${id}"]`); await relever(id, 400); }
  await relever('fin', 6000);
  dit(!deux.length, `${T} D3 en enchaînant vite non plus`, deux.slice(0, 3).join(' ¦ '));
  // Ambiant, nommé (jamais « tout ce que l'app fait ») : les points de restauration automatiques (`restore_N`) et le lot des
  // temps mesurés de l'app (src/mesuresCollecte.js : au plus une fois par minute, quel que soit l'écran — des comptes dans des
  // cases fermées, aucune donnée de la démo), que le témoin de 12 s ne peut pas toujours attraper.
  // (20 déc., train 4) + le compte rendu de fiabilité du jour (`vrm_fiabilite`, src/robot/Intelligence.jsx `useRapport`) : une fois par jour,
  // au premier geste après le calme (jamais en plein repos) — le premier « Rejouer » en est un. Des verdicts de l'app, aucune donnée de la démo.
  const AMBIANT = /^(POST|PATCH) restore_\d+$|^API POST \/api\/compte\?mode=mesures$|^(POST|PATCH) vrm_fiabilite$/;
  const pendant = o.ecrits.slice(avant).filter((x) => !temoin.has(x) && !AMBIANT.test(x));
  // (21 déc., accord du coordinateur) Le compte rendu de fiabilité n'est ambiant qu'à cette condition : il part après un geste (ici les
  // touchers qui ouvrent la page Démo, ou le premier « Rejouer ») et AU PLUS UNE FOIS sur toute la page — le second passage de « Rejouer »
  // (dix touchers de plus) ne le réécrit pas (mutation « à chaque geste » : 23 écritures, rouge).
  const fiab = o.ecrits.filter((x) => /^(POST|PATCH) vrm_fiabilite$/.test(x));
  dit(fiab.length <= 1, `${T} D4 le compte rendu de fiabilité : au plus une fois (Rejouer répétés compris ; ${fiab.length} écriture(s))`, `${fiab.length} écriture(s)`);
  dit(!pendant.length, `${T} D4 aucune écriture en base ni appel d'API (hors synchronisation sans la démo : ${[...temoin].join(', ') || 'rien'})`, pendant.join(' ¦ '));
  // (21 déc., train 4) Le laissez-passer de la porte (`vrm_porte_ok_{uid}`) n'est PAS exempté : il ne se réécrit qu'une fois
  // par heure ou s'il change (src/porteHorsLigne.js, audit-porte-ecriture) — un « Rejouer » ne doit plus l'écrire.
  // (30 déc.) + `vrm_copies_vu` (src/copieLignes.js `noterVu`) : l'HEURE de la dernière confirmation du serveur, réécrite à chaque
  // relecture de fond de l'app, avec ou sans démo (aucune donnée de la démo) — le témoin de 12 s ne l'attrape pas toujours.
  const ls = (await pg.evaluate(() => window.__ecrituresLS.slice())).filter((k) => !lsTemoin.has(k) && !/^-?vrm_mesures_(envoi_at|lot)$/.test(k) && k !== 'vrm_copies_vu');
  dit(!ls.length, `${T} D4 aucune clé du localStorage créée ou changée par la démo (hors témoin : ${[...lsTemoin].length})`, [...new Set(ls)].join(', '));
  const posts = await pg.evaluate(() => window.__posts);
  dit(posts <= postsTemoin, `${T} D4 aucun message vers l'extension (${posts} pendant la démo, ${postsTemoin} sans elle)`);
  const err = o.erreurs.filter((x) => !/Service Worker registration blocked|Failed to load resource/.test(x));
  dit(!err.length, `${T} D4 aucune erreur de page`, err.join(' ¦ '));
  dit(!(await pg.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)), `${T} rien ne déborde`);
  await o.ctx.close();
}
async function vendeur(nav, W, b) {
  const T = `[vendeur ${W}px]`;
  const o = await ouvrirParametres(nav, W, b, false);
  await o.pg.waitForSelector('[data-categorie-ouvrir], [data-reglages-disposition]', { timeout: 20000 }).catch(() => {});
  await o.pg.waitForTimeout(2500);
  const cats = await o.pg.evaluate(() => document.querySelectorAll('[data-categorie-ouvrir]').length);
  dit(cats > 0 && !(await o.pg.$('[data-reglage-demo]')) && !(await o.pg.$('[data-categorie-contient*=" demo "]')) && !(await o.pg.$('[data-espace-demo]')),
    `${T} D5 un vendeur ne voit pas l'espace démo (ni la ligne, ni une catégorie qui la contient, ni la page ; ${cats} catégories)`);
  await o.ctx.close();
}

(async () => {
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    const demos = demosDeLaSource(); const b = base();
    dit(demos.length >= 8, `la source déclare ses démos (${demos.length})`);
    for (const W of LARGEURS) { await proprietaire(nav, W, b, demos); await vendeur(nav, W, b); }
  } catch (e) { dit(false, 'le banc a pu aller au bout', String(e && e.stack || e).slice(0, 400)); }
  await nav.close(); srv.close();
  console.log(ko ? `\n❌ espace démo : ${ko} défaut(s)` : '\n✅ espace démo : rien à signaler');
  process.exit(ko ? 1 : 0);
})();
