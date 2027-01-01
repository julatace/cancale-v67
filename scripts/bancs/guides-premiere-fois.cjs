require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC — LES GUIDES « LA PREMIÈRE FOIS » (22 déc., décision de Julien)
//  Une vendeuse NEUVE (compte créé il y a 2 jours), la boutique INVENTÉE du banc
//  accueil-reste (aucune fixture, aucune donnée réelle — dépôt public), servie par
//  _minipgrest. Rendu à 390 tactile et 1512, clair et sombre.
//   A  le 1er bordereau (Ventes) : la bulle part sur le VRAI « Imprimer », mis en
//      lumière (l'anneau entoure SON rectangle), une phrase ≤ 8 mots, « Pourquoi ? »
//      déplie le reste ; rien ne bloque l'écran (un toucher hors de la bulle atteint
//      l'app) ; « J'ai compris » range `vrm_guides_vus` dans la ligne `main` ; un AUTRE
//      appareil (nouveau contexte, stockage vide) ne le revoit jamais ;
//   B  la 1re visite dans Argent (vendu ≠ reçu) : deux étapes, chacune sur son bloc ;
//   C  l'extension « connectée » + l'onglet vinted.fr ;
//   D  « Revoir les guides » (Paramètres) : la liste vidée, le guide revient UNE fois ;
//   E  un compte installé (créé il y a 200 jours) : aucun guide ;
//   F  les écrans VIDES : Annonces ⇒ « Publier un article », Ventes ⇒ « Voir mes annonces ».
//  Chaque fois : aucune erreur JS, rien ne déborde. `SHOTS=dossier` range les captures
//  (à REGARDER, §6.2) ; `LARGEURS`, `THEMES`, `SCENARIOS` restreignent ; `BANC_DIST` choisit
//  le build (origin/main ⇒ rouge : aucun guide n'existe).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const AR = require('./accueil-reste.cjs');
const { baseNeuve, serveur, ouvrir, ligneMain, SESSION, VUID } = AR;
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const SCENARIOS = liste('SCENARIOS', 'A,B,C,D,E,F');
let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); };
const attendre = async (pg, f, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await f()) return true; } catch (_) {} await pg.waitForTimeout(250); } return false; };
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
async function capture(pg, nom) { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.waitForTimeout(400); try { await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), timeout: 60000, animations: 'disabled' }); } catch (e) { console.log('    (capture ' + nom + ' manquée : ' + String(e.message).split('\n')[0] + ')'); } }
const vus = (base) => { const g = ligneMain(base).vrm_guides_vus; const o = typeof g === 'string' ? JSON.parse(g) : g; return (o && o.vus) || {}; };
const TOUS = ['publier', 'republier', 'favoris', 'bordereau', 'retrait', 'offre', 'argent', 'numero', 'extension'];
// Une base où tous les guides sont déjà vus SAUF `sauf` (on juge un guide à la fois).
function baseSauf(sauf, opts = {}) {
  const b = baseNeuve(opts);
  const m = b.lignes.find((l) => l.id === 'main');
  // (1er janv.) Ce banc juge « Imprimer » : la vente 51001 attend son 1er bordereau (ni imprimé, ni déjà chez le transporteur, encore dans les temps).
  delete m.data.vinted_bords_printed;
  b.lignes = b.lignes.filter((l) => l.id !== 'email_track_mondialrelay_31415926');
  const bord = b.lignes.find((l) => l.id === 'email_bord_51001'); if (bord) bord.data.dateLimite = new Date(Date.now() + 3 * 864e5).toISOString();
  m.data.vrm_numero_ecrit = { actif: false, depuis: new Date().toISOString(), choisi: new Date().toISOString() };   // la question des cartons répondue
  m.data.vrm_guides_vus = { v: 1, vus: Object.fromEntries(TOUS.filter((k) => !sauf.includes(k)).map((k) => [k, '2026-12-01T00:00:00Z'])) };
  return b;
}
// L'état de la bulle du guide : sa clé, son étape, l'anneau, la cible réelle, les mots visibles.
const etatGuide = (pg) => pg.evaluate(() => {
  const v = document.querySelector('.vrm-visite[data-visite-mode="guide"]');
  if (!v) return null;
  const sel = v.getAttribute('data-visite-cible');
  const trou = v.querySelector('[data-guide-lumiere]');
  const bulle = v.querySelector('.vrm-visite-bulle');
  const vis = [...document.querySelectorAll(sel)].find((e) => { const r = e.getBoundingClientRect(); return r.width > 3 && r.height > 3 && r.bottom > 0 && r.top < innerHeight; });
  const rt = trou ? trou.getBoundingClientRect() : null, rc = vis ? vis.getBoundingClientRect() : null, rb = bulle ? bulle.getBoundingClientRect() : null;
  const texte = (v.querySelector('[data-visite-texte]') || {}).textContent || '';
  return {
    guide: v.getAttribute('data-guide'), etape: v.getAttribute('data-visite'), rang: (v.querySelector('[data-visite-rang]') || { getAttribute: () => '' }).getAttribute('data-visite-rang'), total: (v.querySelector('[data-visite-total]') || { getAttribute: () => '' }).getAttribute('data-visite-total'),
    anneau: !!(rt && rc && Math.abs(rt.left - (rc.left - 4)) < 3 && Math.abs(rt.top - (rc.top - 4)) < 3 && Math.abs(rt.width - (rc.width + 8)) < 3),
    rt: rt && [Math.round(rt.left), Math.round(rt.top), Math.round(rt.width)], rc: rc && [Math.round(rc.left), Math.round(rc.top), Math.round(rc.width)],
    mots: texte.trim().split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length, texte,
    compris: !!v.querySelector('[data-guide-compris]'), pourquoi: !!v.querySelector('[data-guide-pourquoi]'),
    bulleDansEcran: !!(rb && rb.left >= 0 && rb.right <= innerWidth + 1 && rb.top >= 0 && rb.bottom <= innerHeight + 1),
    // Rien ne bloque : un point hors de la bulle et du bouton atteint l'app, pas la couche du guide.
    libre: (() => { const pts = [[8, innerHeight / 2], [innerWidth - 8, innerHeight / 2], [innerWidth / 2, 8]]; return pts.every(([x, y]) => { const e = document.elementFromPoint(x, y); return !e || (!e.closest('.vrm-visite') || e.closest('.vrm-visite-bulle')); }); })(),
    fond: rb ? getComputedStyle(bulle).backgroundColor : '', bouton: (() => { const b = v.querySelector('.vrm-visite-suivant'); return b ? [getComputedStyle(b).backgroundColor, getComputedStyle(b).color] : null; })(),
  };
});
const attendreGuide = (pg, cle, ms = 20000) => attendre(pg, async () => { const e = await etatGuide(pg); return e && (!cle || e.guide === cle); }, ms);

// Un guide, du début à « J'ai compris », puis un autre appareil : jamais remontré.
async function unGuide({ nav, W, sombre, suffixe, cle, tab, etapes, nom }) {
  const base = baseSauf([cle]);
  const o = await ouvrir(nav, { W, sombre, base, tab });
  const vu = await attendreGuide(o.pg, cle, 25000);
  dit(vu, `${nom}1 ${suffixe} le guide « ${cle} » part au moment du geste (${tab})`, await etatGuide(o.pg));
  if (vu) {
    await o.pg.waitForTimeout(500);
    let e = await etatGuide(o.pg);
    dit(e.anneau, `${nom}2 ${suffixe} le VRAI bouton est mis en lumière (l’anneau entoure son rectangle)`, { rt: e.rt, rc: e.rc, cible: e.etape });
    dit(e.mots >= 1 && e.mots <= 8, `${nom}3 ${suffixe} une phrase visible de 8 mots au plus`, e.texte);
    dit(e.libre, `${nom}4 ${suffixe} rien ne bloque l’écran (un toucher hors de la bulle atteint l’app)`);
    dit(e.bulleDansEcran, `${nom}5 ${suffixe} la bulle tient dans l’écran`);
    dit(Number(e.total) === etapes && Number(e.total) <= 3, `${nom}6 ${suffixe} ${etapes} étape(s), au plus 3`, e.total);
    if (e.pourquoi) {
      await o.pg.click('[data-guide-pourquoi]');
      await o.pg.waitForTimeout(200);
      dit(!!(await o.pg.$('[data-guide-pourquoi-texte]')), `${nom}7 ${suffixe} « Pourquoi ? » déplie le reste`);
    }
    await capture(o.pg, `${nom}-${cle}-1-${suffixe}`);
    for (let k = 1; k < etapes; k++) {
      await o.pg.click('[data-visite-suivant]');
      await o.pg.waitForTimeout(600);
      e = await etatGuide(o.pg);
      dit(e && e.anneau && Number(e.rang) === k + 1, `${nom}8 ${suffixe} étape ${k + 1} : son bloc en lumière`, e && { rang: e.rang, rt: e.rt, rc: e.rc, etape: e.etape });
      await capture(o.pg, `${nom}-${cle}-${k + 1}-${suffixe}`);
    }
    e = await etatGuide(o.pg);
    dit(e && e.compris, `${nom}9 ${suffixe} la dernière étape dit « J’ai compris »`);
    await o.pg.click('[data-guide-compris]');
    const range = await attendre(o.pg, () => !!vus(base)[cle], 8000);
    dit(range && !(await etatGuide(o.pg)), `${nom}10 ${suffixe} « J’ai compris » : la bulle part, \`vrm_guides_vus\` rangé dans la ligne main`, vus(base));
    await o.pg.reload({ waitUntil: 'domcontentloaded' });
    await o.pg.waitForTimeout(7000);
    const apres = await etatGuide(o.pg);
    dit(!apres || apres.guide !== cle, `${nom}11 ${suffixe} rechargé : jamais remontré`, apres);
  }
  dit(!o.journal.erreurs.length, `${nom}12 ${suffixe} aucune erreur JS`, o.journal.erreurs);
  dit(!(await deborde(o.pg)), `${nom}13 ${suffixe} rien ne déborde`);
  await o.ctx.close();
  if (vu) {
    // Un AUTRE appareil : stockage vide, la même ligne `main` (synchronisée).
    const o2 = await ouvrir(nav, { W, sombre, base, tab });
    await o2.pg.waitForTimeout(9000);
    const e2 = await etatGuide(o2.pg);
    dit(!e2 || e2.guide !== cle, `${nom}14 ${suffixe} un autre appareil ne le revoit pas (mémoire synchronisée)`, e2);
    await o2.ctx.close();
  }
  return base;
}

async function scenarioA(nav, W, sombre, suffixe) { await unGuide({ nav, W, sombre, suffixe, cle: 'bordereau', tab: 'ventes', etapes: 1, nom: 'A' }); }
async function scenarioB(nav, W, sombre, suffixe) { await unGuide({ nav, W, sombre, suffixe, cle: 'argent', tab: 'argent', etapes: 2, nom: 'B' }); }
async function scenarioC(nav, W, sombre, suffixe) { await unGuide({ nav, W, sombre, suffixe, cle: 'extension', tab: 'extension', etapes: 2, nom: 'C' }); }

async function scenarioD(nav, W, sombre, suffixe) {
  // « Revoir les guides » : tout vu ⇒ Paramètres ⇒ le guide du bordereau revient, une fois.
  const base = baseSauf([]);
  const o = await ouvrir(nav, { W, sombre, base, tab: 'settings', chemin: '/?tab=settings' });
  for (const s of ['[data-categorie-ouvrir="aide"]', '[data-sous-ouvrir="aide-revoir"]']) await o.pg.click(s, { timeout: 15000 }).catch(() => {});
  const r = await attendre(o.pg, () => o.pg.$('[data-reglage-guides-revoir]'), 20000);
  dit(r, `D1 ${suffixe} « Revoir les guides » est dans Paramètres → Aide`);
  if (r) {
    await o.pg.evaluate(() => document.querySelector('[data-reglage-guides-revoir]').scrollIntoView({ block: 'center' }));
    await capture(o.pg, `D-revoir-${suffixe}`);
    await o.pg.click('[data-reglage-guides-revoir]');
    const vide = await attendre(o.pg, () => { const g = ligneMain(base).vrm_guides_vus; return g && !Object.keys(g.vus || {}).length && g.revoir; }, 8000);
    dit(vide, `D2 ${suffixe} la liste des guides vus est vidée (ligne main)`, ligneMain(base).vrm_guides_vus);
  }
  await o.ctx.close();
  const o2 = await ouvrir(nav, { W, sombre, base, tab: 'ventes' });
  const vu = await attendreGuide(o2.pg, null, 25000);
  const e = await etatGuide(o2.pg);
  dit(vu && e && e.guide === 'bordereau', `D3 ${suffixe} après « Revoir », le guide revient au moment du geste`, e);
  dit(!o2.journal.erreurs.length, `D4 ${suffixe} aucune erreur JS`, o2.journal.erreurs);
  await o2.ctx.close();
}

async function scenarioE(nav, W, sombre, suffixe) {
  // Un compte installé (200 jours) : aucun guide, jamais interrompu.
  const avant = SESSION.user.created_at;
  SESSION.user.created_at = new Date(Date.now() - 200 * 86400000).toISOString();
  try {
    const base = baseSauf(TOUS);
    const o = await ouvrir(nav, { W, sombre, base, tab: 'ventes' });
    await o.pg.waitForTimeout(10000);
    dit(!(await etatGuide(o.pg)), `E1 ${suffixe} compte installé : aucun guide`, await etatGuide(o.pg));
    await o.ctx.close();
  } finally { SESSION.user.created_at = avant; }
}

async function scenarioF(nav, W, sombre, suffixe) {
  // Les écrans vides : une ligne + UN bouton.
  const base = baseSauf([]);
  for (const l of base.lignes) {
    if (l.id === `harvest_${VUID}_listings`) { l.data.nItems = 0; l.data.payload = { items: [], pagination: { total_entries: 0 } }; }
    if (l.id === `harvest_${VUID}_enligne`) { l.data.n = 0; l.data.ids = []; l.data.items = []; }
    if (l.id === `harvest_${VUID}_orders_sold`) { l.data.nItems = 0; l.data.payload = { my_orders: [] }; l.data.resume = { n: 0, at: Date.now() - 120e3, txns: [] }; }
  }
  base.lignes = base.lignes.filter((l) => !/^email_(bord|track)_/.test(l.id));
  for (const [tab, geste, nom] of [['annonces', 'publier', 'F1'], ['ventes', 'annonces', 'F2']]) {
    const o = await ouvrir(nav, { W, sombre, base, tab });
    const ok = await attendre(o.pg, () => o.pg.evaluate((g) => { const b = [...document.querySelectorAll(`[data-vide-geste="${g}"]`)].find((x) => x.getBoundingClientRect().height > 0);
      // À l'ordinateur, Annonces porte déjà « Créer une nouvelle annonce » dans sa barre : pas de doublon dans le vide.
      if (!b && g === 'publier' && innerWidth > 1180) { const c = [...document.querySelectorAll('.vrm-main button')].find((x) => x.getBoundingClientRect().height > 0 && x.textContent.trim() === 'Créer une nouvelle annonce'); return !!c && [...document.querySelectorAll('.n-vide-phrase')].some((x) => x.getBoundingClientRect().height > 0 && x.textContent.trim()); }
      if (!b) return false; const v = b.closest('.n-vide'); return !!(v && v.querySelector('.n-vide-phrase') && v.querySelector('.n-vide-phrase').textContent.trim()); }, geste), 25000);
    dit(ok, `${nom} ${suffixe} ${tab} vide : une ligne + un bouton (${geste})`);
    if (ok) { await o.pg.evaluate((g) => { const x = document.querySelector(`[data-vide-geste="${g}"]`); if (x) x.scrollIntoView({ block: 'center' }); }, geste); await capture(o.pg, `F-${tab}-vide-${suffixe}`); }
    const h = ok && W < 600 ? await o.pg.evaluate((g) => document.querySelector(`[data-vide-geste="${g}"]`).getBoundingClientRect().height, geste) : 0;
    if (ok && W < 600) dit(h >= 43.5, `${nom}b ${suffixe} le bouton fait 44 px au doigt`, h);
    dit(!o.journal.erreurs.length, `${nom}c ${suffixe} aucune erreur JS`, o.journal.erreurs);
    await o.ctx.close();
  }
}

(async () => {
  const srv = await serveur();
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const S = { A: scenarioA, B: scenarioB, C: scenarioC, D: scenarioD, E: scenarioE, F: scenarioF };
  try {
    for (const W of LARGEURS) for (const th of THEMES) for (const s of SCENARIOS) {
      if (!S[s]) continue;
      const suffixe = `${W}-${th}`;
      try { await S[s](nav, W, th === 'sombre', suffixe); } catch (e) { dit(false, `${s} ${suffixe} sans exception`, String(e && e.message || e).split('\n')[0]); }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ guides « la première fois » : tout est vert');
  process.exit(ko ? 1 : 0);
})();
