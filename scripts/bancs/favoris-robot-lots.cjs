// ════════════════════════════════════════════════════════════════════════
//  BANC — L'AGENT DES FAVORIS : LE ROBOT QUI DIT TOUT, LE LOT, DANS LE PANNEAU (15 déc., ext. 5.651 `robotfavoris` `favorislot`)
//
//  Julien (15 déc.) : « le petit robot qui met, lorsque l'on se reconnecte, je vois que tu as des nouveaux favoris, je vais les
//  envoyer… Si l'envoi des favoris a été fait… tout clair, parfait, net, précis. » Le VRAI vrm-capte.js + vrm-ui.js + vrm-badge.js
//  dans Chromium, reliés au VRAI fond (background.js en vm, `_pont-panneau.cjs`) ; la série posée dans le stockage par la VRAIE
//  règle (src/robotFavoris.js). Données inventées (dépôt public). On juge des FAITS (textes rendus, attributs, messages) :
//   F1  à la première page de Vinted : après le bonjour, « Tu as 4 nouveaux favoris. J’envoie le premier maintenant, puis un toutes les 1 à 2 min. » (15 déc. : « Pk 25 mins fait direct », « Fait 1 a 2 mins »)
//   F2  un envoi relu : « 2/4 envoyés » (dit une fois) ;
//   F3  la fin : « Fait : 3 messages, dont 1 lot pour @camille_banc. » avec la coche ;
//   F4  un arrêt qui attend SON geste (« En pause (ton choix)… ») porte « Ouvrir », qui ouvre le panneau sur la bonne page ;
//   F5  « Le robot parle : seulement les ventes » ⇒ il ne dit pas les favoris ;
//   P1  le panneau (Automatisations → Messages aux favoris, agent allumé) : « Le robot » dit la même phrase que la page ;
//       « Proposer un lot » est UN interrupteur de 44 px, allumé ; le toucher envoie `favorisAuto` avec `reglages.lot = false`
//       et garde l'agent allumé ; « Pause » fait 44 px ; rien ne déborde ; aucune couleur interdite.
//  Images : 390 (tactile) et 1512, clair et sombre. `BANC_EXT=<arbre>/vinted-sync-extension` : le code d'avant (rouge).
// ════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const { pathToFileURL } = require('url');
const P = require('./_pont-panneau.cjs');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || (process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'favoris-robot-lots') : path.join(__dirname, 'captures', 'favoris-robot-lots'));
const TAILLES = (arg('tailles') || '390,1512').split(',');
const THEMES = (arg('themes') || 'clair,sombre').split(',');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail !== undefined ? ' — ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 500) : ''}`); } };
const INTERDITS = ['rgb(46, 51, 57)', 'rgb(34, 38, 43)', 'rgb(56, 62, 69)'];   // #2E3339 #22262B #383E45 (CLAUDE.md §7)

const LIRE = () => {
  const h = document.querySelector('vrm-robot'); const r = h && h.shadowRoot;
  if (!r) return null;
  const q = (s) => r.querySelector(s);
  return { parle: q('[data-coin]').hasAttribute('data-parle'), dit: ((q('[data-dit]') || {}).textContent || '').replace(/\u00a0/g, ' '), coche: !!q('[data-dit] .ok'), rf: q('[data-coin]').getAttribute('data-rf') || '',
    actes: Array.from(r.querySelectorAll('[data-acts] button')).map((b) => b.textContent.trim()), hActes: Array.from(r.querySelectorAll('[data-acts] button')).map((b) => Math.round(b.getBoundingClientRect().height)), humeur: q('[data-coin]').getAttribute('data-humeur') || '' };
};
async function attendre(pg, cond, max = 12000) {
  const fin = Date.now() + max; let e = null;
  while (Date.now() < fin) { e = await pg.evaluate(LIRE).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(60); }
  return e;
}
async function teinter(pg, theme) {
  if (theme !== 'sombre') return;
  await pg.evaluate(() => { document.body.style.background = '#121212'; document.body.style.color = '#ddd'; });
}

async function series() {
  const R = await import(pathToFileURL(path.join(P.RACINE, 'src', 'robotFavoris.js')).href);
  const t = Date.now();
  const annonce = R.rfSuivante(null, { quoi: 'tour', aVenir: 4, premierA: t + 40000 }, t - 3 * P.MIN);   // le premier part tout de suite (20 à 60 s)
  let cours = R.rfSuivante(annonce, { quoi: 'envoye', couverts: 1 }, t - 2 * P.MIN); cours = R.rfSuivante(cours, { quoi: 'envoye', couverts: 1 }, t - P.MIN);
  let fini = R.rfSuivante(cours, { quoi: 'envoye', couverts: 2, lot: { pseudo: 'camille_banc' } }, t - 30000); fini = R.rfSuivante(fini, { quoi: 'tour', aVenir: 0 }, t - 20000);
  const pause = R.rfSuivante(cours, { quoi: 'arret', code: 'pause' }, t - 10000);
  return { annonce, cours, fini, pause };
}

async function sceneRobot(nav, cfg, theme, S) {
  const m = await P.monde({ store: { vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } }, vrmRobotFavoris: { [P.UID]: S.annonce } } });
  const sl = m.f.ctx.chrome.storage.local;
  const t = await P.ouvrir(nav, m, Object.assign({}, cfg, { robot: true, scheme: theme === 'sombre' ? 'dark' : 'light' }));
  const nom = `${cfg.largeur} ${theme}`;
  const photo = async (n) => { fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.screenshot({ path: path.join(SORTIE, `${cfg.largeur}-${theme}-${n}.png`) }); };
  try {
    await teinter(t.pg, theme);
    const e1 = await attendre(t.pg, (e) => /nouveaux favoris/.test(e.dit) && !/…$/.test(e.dit) && e.dit.endsWith('min.'), 30000);
    dit(!!e1 && e1.dit === 'Tu as 4 nouveaux favoris. J’envoie le premier maintenant, puis un toutes les 1 à 2 min.', `${nom} · F1 au retour sur Vinted : « Tu as 4 nouveaux favoris. J’envoie le premier maintenant, puis un toutes les 1 à 2 min. »`, e1);
    await t.pg.waitForTimeout(150); await photo('1-annonce');
    await attendre(t.pg, (e) => !e.parle, 12000);
    await sl.set({ vrmRobotFavoris: { [P.UID]: S.cours } });
    const e2 = await attendre(t.pg, (e) => e.dit === '2/4 envoyés');
    dit(!!e2 && e2.dit === '2/4 envoyés', `${nom} · F2 « 2/4 envoyés »`, e2);
    await t.pg.waitForTimeout(150); await photo('2-cours');
    await attendre(t.pg, (e) => !e.parle, 12000);
    await sl.set({ vrmRobotFavoris: { [P.UID]: S.fini } });
    const e3 = await attendre(t.pg, (e) => e.dit === 'Fait : 3 messages, dont 1 lot pour @camille_banc.' && e.coche);
    dit(!!e3 && e3.coche, `${nom} · F3 la fin : « Fait : 3 messages, dont 1 lot pour @camille_banc. » avec la coche`, e3);
    await t.pg.waitForTimeout(150); await photo('3-fini');
    await attendre(t.pg, (e) => !e.parle, 12000);
    await sl.set({ vrmRobotFavoris: { [P.UID]: S.pause } });
    const e4 = await attendre(t.pg, (e) => /^En pause \(ton choix\)/.test(e.dit) && e.dit.endsWith('VRM.') && e.actes.length === 1);
    dit(!!e4 && e4.dit === 'En pause (ton choix). Touche « Reprendre » dans le panneau VRM.' && e4.actes[0] === 'Ouvrir' && e4.hActes[0] >= 44, `${nom} · F4 un arrêt dit la raison, le geste, et porte « Ouvrir » (44 px)`, e4);
    await t.pg.waitForTimeout(150); await photo('4-pause');
    if (cfg.largeur === 390) {
      // « Ouvrir » : le panneau s'ouvre sur Automatisations (le lien de l'app, `?vrm=panneau&page=automatisations`).
      await t.pg.evaluate(() => { const b = document.querySelector('vrm-robot').shadowRoot.querySelector('[data-acts] button'); b.click(); });
      await t.pg.waitForTimeout(500);
      const u = t.pg.url();
      dit(/[?&]vrm=panneau/.test(u) || /page=automatisations/.test(u) || (await t.pg.evaluate(() => !!document.getElementById('vrm-badge'))), `${nom} · F4 « Ouvrir » mène au panneau, page Automatisations`, u);
    }
    dit(t.erreurs.length === 0, `${nom} · aucune erreur de page`, t.erreurs.join(' | '));
  } finally { await t.fermer(); }
}
async function sceneMuet(nav, S) {
  const m = await P.monde({ store: { vrmRobot: 'ventes', vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } }, vrmRobotFavoris: { [P.UID]: S.annonce } } });
  const t = await P.ouvrir(nav, m, { largeur: 390, hauteur: 844, mobile: true, robot: true });
  try {
    await t.pg.waitForTimeout(7000);
    const vus = [];
    for (let i = 0; i < 20; i++) { const e = await t.pg.evaluate(LIRE); if (e && e.dit) vus.push(e.dit); await t.pg.waitForTimeout(150); }
    dit(!vus.some((x) => /favoris/.test(x)), '390 · F5 « seulement les ventes » ⇒ il ne dit pas les favoris', vus.slice(-3));
  } finally { await t.fermer(); }
}

const LIRE_P = () => {
  const r = document.getElementById('vrm-badge') && document.getElementById('vrm-badge').shadowRoot; if (!r) return null;
  const q = (s) => r.querySelector(s);
  const sec = q('[data-ag7]'), sw = q('[data-rf-lot]'), bt = q('[data-ag7-geste]');
  const h = (el) => (el ? Math.round(el.getBoundingClientRect().height) : 0);
  const panneau = q('.carte');
  const couleurs = new Set();
  for (const el of [sec, q('[data-au7-lot]')].filter(Boolean)) for (const x of [el, ...el.querySelectorAll('*')]) { const c = getComputedStyle(x); couleurs.add(c.backgroundColor); couleurs.add(c.color); }
  return { sec: !!sec, titre: sec ? (sec.querySelector('h3') || {}).textContent : '', robot: sec ? (sec.querySelector('[data-ag-robot]') || {}).textContent : '', etat: sec ? (sec.querySelector('[data-ag-robot]') || { getAttribute: () => '' }).getAttribute('data-ag-robot') : '',
    lot: q('[data-au7-lot]') ? q('[data-au7-lot]').getAttribute('data-au7-lot') : null, lotTexte: q('[data-au7-lot]') ? q('[data-au7-lot]').textContent : '', sw: sw ? { h: h(sw), w: Math.round(sw.getBoundingClientRect().width), on: sw.getAttribute('aria-checked') } : null,
    bouton: bt ? { h: h(bt), texte: bt.textContent.trim() } : null,
    bilan: !!q('[data-fav-auto-bilan]'),
    premier: q('[data-au7-premier]') ? q('[data-au7-premier]').textContent.replace(/\u00a0/g, ' ').trim() : null,
    autoRythme: q('[data-au7-auto-rythme]') ? [...q('[data-au7-auto-rythme]').querySelectorAll('b,.v6')].map((x) => x.textContent.replace(/\u00a0/g, ' ').trim()).join(' · ') : null,
    rythmeToi: q('[data-au7-rythme] b') ? q('[data-au7-rythme] b').textContent.trim() : null,
    retours: [...r.querySelectorAll('[data-par-retour],[data-auto-retour],button[data-tu17-fermer]')].filter((x) => x.getBoundingClientRect().height > 0).map((x) => x.textContent.trim()),
    titres: [...r.querySelectorAll('h1,h2')].filter((x) => x.getBoundingClientRect().height > 0).map((x) => x.textContent.trim()), debord: document.documentElement.scrollWidth > window.innerWidth || (panneau && panneau.scrollWidth > panneau.clientWidth + 1), couleurs: [...couleurs] };
};
async function scenePanneau(nav, cfg, theme, S) {
  const store = { vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } }, vrmRobotFavoris: { [P.UID]: S.cours },
    vrmPiloteFavoris: { relu: { [P.UID]: { actif: true, pause: false, lot: true, at: Date.now() } }, bilan: {}, journal: {} } };
  const m = await P.monde({ store });
  // L'agent ALLUMÉ chez VRM (le banc n'a pas de file serveur à ce nom) : la lecture de ses réglages, telle que le fond la rend.
  const orig = m.f.ctx.automatisationsCarte;
  m.f.ctx.automatisationsCarte = async (...a) => { const r = await orig(...a); r.favoris = Object.assign({}, r.favoris || {}, { auto: { actif: true, attenteMin: 10, attenteMax: 60, parJour: 30, parHeure: 12, heureDebut: 0, heureFin: 24, lot: true } }); return r; };
  const t = await P.ouvrir(nav, m, Object.assign({}, cfg, { scheme: theme === 'sombre' ? 'dark' : 'light', url: 'https://www.vinted.fr/catalog?vrm=panneau&page=automatisations' }));
  t.forcer.favorisAuto = { ok: true, actif: true, lot: false };
  const nom = `${cfg.largeur} ${theme}`;
  try {
    let e = null; const fin = Date.now() + 15000;
    while (Date.now() < fin) { e = await t.pg.evaluate(LIRE_P).catch(() => null); if (e && e.sec && e.sw && e.sw.h > 0 && e.bouton && e.bouton.h > 0) break; await t.pg.waitForTimeout(150); }
    // La liste d'abord (30 déc. : les tuiles, à l'ordinateur aussi) : toucher « Messages aux favoris » ouvre sa feuille.
    if (!(e && e.sec && e.sw && e.sw.h > 0)) {
      await t.pg.evaluate(() => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-tu17-ouvrir="favoris"], [data-auto-choix="favoris"]'); if (b) b.click(); });   // (30 déc.) Automatisations en tuiles : la tuile ouvre la feuille
      const fin2 = Date.now() + 8000;
      while (Date.now() < fin2) { e = await t.pg.evaluate(LIRE_P).catch(() => null); if (e && e.sw && e.sw.h > 0 && e.bouton && e.bouton.h > 0) break; await t.pg.waitForTimeout(150); }
    }
    dit(!!e && e.sec && e.titre === 'Le robot' && e.robot === '2/4 envoyés' && e.etat === 'cours', `${nom} · P1 « Le robot » dit la même phrase que la page (« 2/4 envoyés »)`, e);
    dit(!!e && e.lot === 'on' && e.sw && e.sw.on === 'true' && e.sw.h >= 44 && /Regrouper en un lot/.test(e.lotTexte), `${nom} · P1 « Regrouper en un lot » : un interrupteur allumé, ${e && e.sw ? e.sw.h : '?'} px`, e && { lot: e.lot, sw: e.sw, t: e.lotTexte });
    dit(!!e && e.bouton && e.bouton.texte === 'Pause' && e.bouton.h >= 44, `${nom} · P1 « Pause » de l’agent : ${e && e.bouton ? e.bouton.h : '?'} px`, e && e.bouton);
    dit(!!e && !e.debord, `${nom} · P1 rien ne déborde`);
    dit(!!e && !e.bilan, `${nom} · P1 une seule source : la série du robot dit les envois, aucun « Rien d’envoyé aujourd’hui » à côté`, e && e.bilan);
    dit(!!e && e.autoRythme === 'Envoi automatique · 1 à 2 min, au hasard' && e.rythmeToi === 'Quand tu lances toi-même', `${nom} · P1 un rythme vrai pour chaque envoi : « Envoi automatique · 1 à 2 min » et « Quand tu lances toi-même »`, e && { a: e.autoRythme, t: e.rythmeToi });
    dit(!!e && /^Premier message : 20 à 60 s après le favori/.test(String(e.premier || '')), `${nom} · P1 « Pourquoi ? » dit l’attente vraie du premier message : « 20 à 60 s après le favori » (plus « 10 à 60 min »)`, e && e.premier);
    // (28 déc.) À l'ordinateur, depuis la refonte du 27 déc. (e528cd2702), les groupes en tête et la barre latérale remplacent « ‹ Paramètres » :
    // aucun retour y est juste ; au téléphone, exactement un. Deux, jamais.
    const tel = cfg.largeur < 761;
    dit(!!e && (tel ? e.retours.length === 1 : e.retours.length <= 1) && new Set(e.titres).size === e.titres.length, `${nom} · P1 ${tel ? 'un seul retour' : 'au plus un retour'}, aucun titre en double`, e && { r: e.retours, t: e.titres });
    dit(!!e && !e.couleurs.some((c) => INTERDITS.includes(c) || /rgb\(2[0-5]\d, 1[0-6]\d, [0-6]?\d\)/.test(c)), `${nom} · P1 aucune couleur interdite (ni #2E3339/#22262B/#383E45, ni orange)`, e && e.couleurs);
    await t.pg.evaluate(() => { const s = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ag7]'); if (s) s.scrollIntoView({ block: 'center' }); });
    await t.pg.waitForTimeout(300);
    fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.screenshot({ path: path.join(SORTIE, `${cfg.largeur}-${theme}-5-panneau.png`) });
    if (cfg.largeur === 1512 && theme === 'clair') {
      await t.pg.evaluate(() => document.getElementById('vrm-badge').shadowRoot.querySelector('[data-rf-lot]').click());
      await t.pg.waitForTimeout(500);
      const env = t.messages.filter((x) => x.msg && x.msg.action === 'favorisAuto').map((x) => x.msg);
      dit(env.length === 1 && env[0].actif === true && env[0].reglages && env[0].reglages.lot === false && env[0].confirme !== true, `${nom} · P1 toucher « Proposer un lot » ⇒ favorisAuto { actif: true, reglages: { lot: false } }, l’agent reste allumé`, env);
    }
    dit(t.erreurs.length === 0, `${nom} · aucune erreur de page`, t.erreurs.join(' | '));
  } finally { await t.fermer(); }
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    const S = await series();
    const CFGS = [{ largeur: 390, hauteur: 844, mobile: true, orion: true }, { largeur: 1512, hauteur: 900 }].filter((c) => TAILLES.includes(String(c.largeur)));
    for (const cfg of CFGS) for (const theme of THEMES) await sceneRobot(nav, cfg, theme, S);
    for (const cfg of CFGS) for (const theme of THEMES) await scenePanneau(nav, cfg, theme, S);
    await sceneMuet(nav, S);
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} favoris-robot-lots : ${ok} vert(s), ${ko} rouge(s) — images : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
