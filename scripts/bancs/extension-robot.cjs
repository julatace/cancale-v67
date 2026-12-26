// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE ROBOT VRM ET LES BANDEAUX (10 déc., ext. 5.594, `captevol`)
//
//  Julien, 10 déc. : « un petit robot qui parle et qui dit “oh voilà, bravo, j'ai capté ça” […] des pop-up classe en noir
//  qui arrivent et qui repartent comme ceux d'iPhone ». Le VRAI vrm-capte.js sur une page du site, relié au VRAI fond
//  (background.js en vm, `_pont-panneau.cjs`), base inventée (dépôt public). On juge des FAITS (textes rendus, attributs,
//  stockage), jamais un délai fixe : chaque étape est attendue sur ce qu'elle montre.
//   R1  au repos : le petit visage (30 px) dans le coin, l'hôte ne prend aucun clic (le site reste touchable) ;
//   R2  première page d'un site : « Je suis allumé sur Vinted, compte shop_sophie. » ; page suivante : silence ;
//   R3  un lot du fond (écriture ACCEPTÉE) : « Vente lue » (5.619 ; « Vente lue · N° x » quand le N° est prouvé) + la fiche RANGÉE (titre, 60 €), le vol, puis
//       « C'est dans VRM. » avec la coche ; le lot est marqué vu (jamais redit) ;
//   R4  sans lot mais une lecture gardée dans la file : « Je la garde ici… », JAMAIS « C'est dans VRM » ;
//   R5  « Le robot parle : non » : un lot n'est pas dit ;
//   R6  un bandeau (action demandée par VRM faite) descend du haut, puis repart seul ;
//   R7  la petite île « VRM a capté » du logo ne double pas le robot.
//  Images : 390 (tactile) et 1512, page claire et sombre — repos, bonjour, bravo + fiche, vol, « C'est dans VRM », bandeau.
//  `BANC_EXT=<arbre>/vinted-sync-extension` : le code d'avant (sans vrm-capte.js ⇒ rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || path.join(__dirname, 'captures', 'extension-robot');
const TAILLES = (arg('tailles') || '390,1512').split(',');
const THEMES = (arg('themes') || 'clair,sombre').split(',');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };

// Dans la page : l'état du robot (sa racine est FERMÉE ; le pont ouvre les ombres pour les bancs).
const LIRE = () => {
  const h = document.querySelector('vrm-robot'); const r = h && h.shadowRoot;
  if (!r) return null;
  const q = (s) => r.querySelector(s);
  const bot = q('[data-bot]'), b = bot ? bot.getBoundingClientRect() : null;
  return { hote: getComputedStyle(h).pointerEvents, parle: q('[data-coin]').hasAttribute('data-parle'), dit: (q('[data-dit]') || {}).textContent || '', coche: !!q('[data-dit] .ok'),
    fiches: Array.from(r.querySelectorAll('[data-fiches] .fiche')).map((f) => f.textContent.replace(/\s+/g, ' ').trim()), bot: b ? Math.round(b.width) : 0,
    vol: r.querySelectorAll('.vol').length, bandeaux: Array.from(r.querySelectorAll('[data-bandeau]')).map((x) => x.textContent.replace(/\s+/g, ' ').trim()) };
};
async function attendre(pg, cond, max = 8000) {
  const fin = Date.now() + max; let e = null;
  while (Date.now() < fin) { e = await pg.evaluate(LIRE).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(60); }
  return e;
}
async function teinter(pg, theme) {
  if (theme !== 'sombre') return;
  await pg.evaluate(() => { document.body.style.background = '#121212'; document.body.style.color = '#ddd'; const h = document.querySelector('header'); if (h) { h.style.borderColor = '#333'; } });
}
// Une vignette INVENTÉE (une chaussure dessinée) pour les photos `banc/v*.jpg` de la base du banc.
const VIGNETTE = (teinte) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#EDEBE7"/><path d="M14 78c10-2 22-10 30-22 4-6 12-8 18-4l10 7c8 5 18 8 30 8 6 0 8 4 8 9v6H14z" fill="${teinte}"/><path d="M14 84h96v7H14z" fill="#FAFAFA"/><path d="M14 91h96v4H14z" fill="#CFCAC2"/><path d="M50 58l6 4M56 54l6 4M62 50l6 4" stroke="#FFF" stroke-width="2.4" stroke-linecap="round"/></svg>`;
const LOT = (n, ids) => ({ lot: 'banc' + Date.now().toString(36), p: 'vinted', compte: P.UID, relie: false, n, ids, at: Date.now(), maj: Date.now(), vu: false });

async function scene(nav, cfg, theme, photos) {
  const m = await P.monde({ store: { vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } } } });
  const sl = m.f.ctx.chrome.storage.local;
  const t = await P.ouvrir(nav, m, Object.assign({}, cfg, { robot: true, scheme: theme === 'sombre' ? 'dark' : 'light' }));
  const nom = `${cfg.largeur} ${theme}`;
  const photo = async (n) => { if (!photos) return; fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.screenshot({ path: path.join(SORTIE, `${cfg.largeur}-${theme}-${n}.png`) }); };
  try {
    await t.ctx.route(/vinted\.net\/banc\/v(\d)/, (r) => { const i = Number((/banc\/v(\d)/.exec(r.request().url()) || [])[1]) || 0; r.fulfill({ status: 200, contentType: 'image/svg+xml', body: VIGNETTE(['#3A3A40', '#B8423A', '#2D5A8A', '#5F7F4A'][i % 4]) }); });
    await teinter(t.pg, theme);
    const e0 = await t.pg.evaluate(LIRE);
    dit(!!e0 && e0.hote === 'none' && e0.bot === 30 && !e0.parle, `${nom} · R1 au repos : le petit visage de 30 px, l'hôte ne prend aucun clic`, JSON.stringify(e0));
    await photo('1-repos');
    const e1 = await attendre(t.pg, (e) => /Allumé sur Vinted · shop_sophie/.test(e.dit));
    dit(!!e1 && /^Allumé sur Vinted · shop_sophie$/.test(e1.dit), `${nom} · R2 bonjour à la première page`, e1 && e1.dit);
    await photo('2-bonjour');
    await attendre(t.pg, (e) => !e.parle, 12000);
    // R3 : un lot du fond (le fond ne le pose qu'après une écriture ACCEPTÉE) ; la fiche est relue dans la base.
    await sl.set({ vrmCapteLots: { [`vinted:${P.UID}`]: LOT({ ventes: 1 }, { ventes: ['11100000'] }) } });
    // 5.619 (`robotrelie`, Julien 11 déc. : « Vente lue · N° 234 ») : une vente se dit court ; ici sans N° prouvé (la base du
    //   banc ne relie pas cette transaction à une fiche numérotée) ⇒ « Vente lue », jamais un N° deviné.
    const e2 = await attendre(t.pg, (e) => /^Vente lue/.test(e.dit) && e.fiches.length > 0);
    dit(!!e2 && e2.dit === 'Vente lue' && /Nike Air Max 90 blanches 42/.test(e2.fiches[0] || '') && /60\s?€/.test(e2.fiches[0] || ''), `${nom} · R3 « Vente lue » + la fiche rangée`, e2 && JSON.stringify(e2));
    const cc = await attendre(t.pg, (e) => /^Vente lue/.test(e.dit) && e.coche, 2500);
    await photo('3-bravo');
    const e3 = await attendre(t.pg, (e) => e.vol > 0, 5000);
    dit(!!e3 && e3.vol > 0, `${nom} · R3 la fiche vole vers le robot`);
    await photo('4-vol');
    // 26 déc. (<robot-parle-vrai>) : UNE phrase — la coche dit « c'est rangé » (le lot n'existe qu'après une écriture acceptée).
    dit(!!cc, `${nom} · R3 la coche sur « Vente lue », sans deuxième phrase`, cc && JSON.stringify(cc));
    const suite = await ecouterDits(t.pg, 2500);
    dit(!suite.some((x) => /C’est dans VRM|Je l’envoie/.test(x)), `${nom} · R3 ni « Je l’envoie à VRM… » ni « C’est dans VRM. »`, JSON.stringify(suite));
    const lots = (await sl.get('vrmCapteLots')).vrmCapteLots || {};
    dit(lots[`vinted:${P.UID}`] && lots[`vinted:${P.UID}`].vu === true, `${nom} · R3 le lot est marqué vu (jamais redit)`);
    if (cfg.largeur === 390) {
      await attendre(t.pg, (e) => !e.parle, 8000);
      await sl.set({ vrmCapteLots: { [`vinted:${P.UID}`]: LOT({ ventes: 3, messages: 2 }, { ventes: ['11100000', '11100001', '11100002'] }) } });
      const ep = await attendre(t.pg, (e) => /ventes lues$/.test(e.dit) && e.fiches.length > 0);
      dit(!!ep && ep.dit === '3 ventes lues' && ep.fiches.length === 3, `${nom} · R3 plusieurs : une pile de 3 fiches et « 3 ventes lues »`, ep && JSON.stringify(ep));
      await photo('3b-pile');
      const sq = await ecouterDits(t.pg, 4000);
      dit(!sq.some((x) => /messages/.test(x)), `${nom} · R3 les messages du site où il est déjà : pas redits`, JSON.stringify(sq));
      await attendre(t.pg, (e) => !e.parle, 8000);
    }
    // R6 : un bandeau.
    await sl.set({ vrmBandeaux: [{ id: 'banc:' + Date.now(), at: Date.now(), ton: 'ok', ligne: '' }] });
    const e5 = await attendre(t.pg, (e) => e.bandeaux.length === 1, 3000);
    dit(!!e5 && /Fait/.test(e5.bandeaux[0] || '') && /Action de VRM faite\./.test(e5.bandeaux[0] || ''), `${nom} · R6 le bandeau descend`, e5 && JSON.stringify(e5.bandeaux));
    await t.pg.waitForTimeout(450); await photo('6-bandeau');
    const e6 = await attendre(t.pg, (e) => e.bandeaux.length === 0, 6000);
    dit(!!e6 && e6.bandeaux.length === 0, `${nom} · R6 le bandeau repart seul`);
    // R7 : l'île du logo ne double pas le robot.
    const ile = await t.pg.evaluate(() => { const h = document.getElementById('vrm-badge'); const r = h && h.shadowRoot; const el = r && r.querySelector('[data-capte-lot]'); return !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && el.classList.contains('on')); });
    dit(!ile, `${nom} · R7 l'île « VRM a capté » ne double pas le robot`);
    dit(t.erreurs.length === 0, `${nom} · aucune erreur de page`, t.erreurs.join(' | '));
  } finally { await t.fermer(); }
}

// Tout ce qu'il dit pendant `ms`.
async function ecouterDits(pg, ms) { const vus = new Set(), fin = Date.now() + ms; while (Date.now() < fin) { const e = await pg.evaluate(LIRE).catch(() => null); if (e && e.parle && e.dit) vus.add(e.dit); await pg.waitForTimeout(80); } return [...vus]; }
async function sceneOutil(nav) {
  // R8 (Julien : « tout ce qu'il capte sur Kops et VToolz ») : bonjour sur Kops, puis le bilan d'une lecture RANGÉE.
  const m = await P.monde({ url: 'https://kops.gg/purchases', store: { vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } } } });
  const t = await P.ouvrir(nav, m, { largeur: 390, hauteur: 844, mobile: true, robot: true, url: 'https://kops.gg/purchases' });
  try {
    const e1 = await attendre(t.pg, (e) => /Allumé sur Kops\.$/.test(e.dit));
    dit(!!e1 && e1.dit === 'Allumé sur Kops.', '390 · R8 Kops : « Allumé sur Kops. »', e1 && e1.dit);
    await photo390(t.pg, 'kops-1-bonjour');
    await attendre(t.pg, (e) => !e.parle, 9000);
    await t.pg.evaluate(() => { for (const f of window.__ecoutesMsg || []) { try { f({ from: 'vrm-bilan-fond', action: 'bilan', bilan: { source: 't3', compte: 'k1', nouveaux: { achats: 12 }, maj: 0, anomalies: [] } }, { id: 'ext-banc' }, () => {}); } catch (_) {} } });
    // 5.619 (`kopsbilan`) : le robot dit ce qui a été ÉCRIT, en mots précis (« 12 achats ajoutés »).
    const e2 = await attendre(t.pg, (e) => e.dit === '12 achats ajoutés');
    dit(!!e2 && e2.dit === '12 achats ajoutés', '390 · R8 Kops : « 12 achats ajoutés »', e2 && e2.dit);
    await photo390(t.pg, 'kops-2-achats');
    const ck = await attendre(t.pg, (e) => e.dit === '12 achats ajoutés' && e.coche, 2500);
    dit(!!ck, '390 · R8 Kops : la coche, une seule phrase', ck && JSON.stringify(ck));
    await attendre(t.pg, (e) => !e.parle, 9000);
    await t.pg.evaluate(() => { for (const f of window.__ecoutesMsg || []) { try { f({ from: 'vrm-bilan-fond', action: 'bilan', bilan: { source: 't3', compte: 'k1', nouveaux: { achats: 3 }, maj: 0, anomalies: [{ code: 'ecriture-ratee' }] } }, { id: 'ext-banc' }, () => {}); } catch (_) {} } });
    const e4 = await attendre(t.pg, (e) => /Je relirai\.$/.test(e.dit), 5000);
    dit(!!e4 && !/C’est dans VRM/.test(e4.dit), '390 · R8 Kops : écriture ratée ⇒ « rien n’est encore ajouté », jamais « C’est dans VRM »', e4 && e4.dit);
  } finally { await t.fermer(); }
}
async function sceneVestiaire(nav, cfg, theme) {
  // R9 (11 déc., Julien : « le robot doit dire sur quel compte Vestiaire il est connecté ») : la page a dit son compte
  // (`vrmVcOnglets`, posé par vcMoi) et son pseudo a été lu (`vrmPseudosSites`, par seller/stats) ⇒ « Allumé sur
  // Vestiaire Collective · pseudo ». Sans pseudo lu : le n° du compte (jamais un nom deviné).
  const url = 'https://fr.vestiairecollective.com/my-account/sales/';
  for (const [pseudo, attendu, n] of [['banc.vendeur', 'Allumé sur Vestiaire Collective · banc.vendeur', 'pseudo'], [null, 'Allumé sur Vestiaire Collective · n°\u00a070000001', 'numero']]) {
    const store = { vrmVcOnglets: { 7: { compte: '70000001', at: Date.now() } } };
    if (pseudo) store.vrmPseudosSites = { 'vestiaire:70000001': pseudo };   // la forme rangée par noterAvatarSite
    const m = await P.monde({ url, store });
    const t = await P.ouvrir(nav, m, Object.assign({}, cfg, { robot: true, url, scheme: theme === 'sombre' ? 'dark' : 'light' }));
    try {
      await teinter(t.pg, theme);
      const e = await attendre(t.pg, (x) => x.dit === attendu, 10000);
      dit(!!e && e.dit === attendu, `${cfg.largeur} ${theme} · R9 Vestiaire (${n}) : « ${attendu} »`, e && e.dit);
      fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.screenshot({ path: path.join(SORTIE, `${cfg.largeur}-${theme}-vestiaire-${n}.png`) });
    } finally { await t.fermer(); }
  }
}
const photo390 = async (pg, n) => { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, `390-clair-${n}.png`) }); };

async function sceneGarde(nav) {
  // R4 : rien d'accepté, une lecture gardée ⇒ « Je la garde ici… », jamais « C'est dans VRM ».
  const T0 = Date.now();
  const m = await P.monde({ store: { vrmCapteAllume: { vinted: T0 }, vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } } } });
  const sl = m.f.ctx.chrome.storage.local;
  const t = await P.ouvrir(nav, m, { largeur: 390, hauteur: 844, mobile: true, robot: true });
  try {
    const e0 = await t.pg.evaluate(LIRE); await t.pg.waitForTimeout(1500);
    const e1 = await t.pg.evaluate(LIRE);
    dit(!!e0 && !(e1 && e1.parle), '390 · R2 page suivante (déjà allumé depuis < 4 h) : silence', e1 && e1.dit);
    const owner = (await sl.get('vrmSession')).vrmSession;
    await sl.set({ vrmFileCaptures: [{ id: 'cbanc', owner: String((owner && owner.user_id) || P.OWNER), at: T0, exp: T0 + 3600000, essais: 0, rows: [{ id: `harvest_${P.UID}_orders_sold`, data: { capturedAt: new Date().toISOString() } }] }] });
    const g2 = await ecouterDits(t.pg, 4000);
    dit(!g2.length, '390 · R4 lecture gardée, renvoyée seule : rien à faire ⇒ rien de dit (26 déc.)', JSON.stringify(g2));
    const e3 = await t.pg.evaluate(LIRE);
    dit(!/C’est dans VRM/.test((e3 && e3.dit) || ''), '390 · R4 jamais « C’est dans VRM » sans écriture acceptée', e3 && e3.dit);
    // R5 : muet.
    await sl.set({ vrmRobot: 'non' });
    await sl.set({ vrmCapteLots: { [`vinted:${P.UID}`]: LOT({ ventes: 2 }, { ventes: ['11100000', '11100001'] }) } });
    await t.pg.waitForTimeout(1500);
    const e4 = await t.pg.evaluate(LIRE);
    dit(!/Bravo|Vente lue/.test((e4 && e4.dit) || '') && !(e4 && e4.parle && /vente/i.test(e4.dit)), '390 · R5 « Le robot parle : non » ⇒ rien de dit', e4 && e4.dit);
  } finally { await t.fermer(); }
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    const CFGS = [{ largeur: 390, hauteur: 844, mobile: true, orion: true }, { largeur: 1512, hauteur: 900 }].filter((c) => TAILLES.includes(String(c.largeur)));
    for (const cfg of CFGS) for (const theme of THEMES) await scene(nav, cfg, theme, true);
    for (const cfg of CFGS) for (const theme of THEMES) await sceneVestiaire(nav, cfg, theme);
    await sceneGarde(nav);
    await sceneOutil(nav);
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} extension-robot : ${ok} vert(s), ${ko} rouge(s) — images : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
