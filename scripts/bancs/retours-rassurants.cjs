// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE POP-UP QUI RASSURE APRÈS UNE ACTION (11 déc., ext. 5.599 `retourrassurant`)
//
//  Julien : « quand une action ne réussit pas sur l'extension, on a un pop-up […] que ça rassure bien la personne en disant
//  que l'annonce est toujours bien en ligne », « et quand ça réussit, on reçoit une info », « mets le petit robot ».
//  Le VRAI vrm-capte.js sur une page de vinted.fr, relié au VRAI fond (background.js en vm, `_pont-panneau.cjs`), base
//  inventée (dépôt public). L'action part de la page comme du panneau (`from: 'vrm-badge'`) et passe par le vrai écouteur ;
//  seules les FONCTIONS du geste sont imposées (le geste échoue à telle étape), la relecture répond comme Vinted.
//   P1  republier arrêtée au coffre, annonce RELUE en ligne ⇒ « Ton annonce est toujours en ligne. Rien n'a changé. » · Réessayer ;
//   P2  ancienne supprimée (étape datée) ⇒ « touche Reprendre » · « Reprendre » relance la reprise du fond (SON toucher) ;
//   P3  brouillon créé, relecture 500 ⇒ « Je n'ai pas pu vérifier » — JAMAIS « toujours en ligne » ;
//   P4  réussi prouvé (masquer) ⇒ une ligne + le robot content, qui repart seule ;
//   P5  un retour AUTOMATIQUE (une règle) n'est jamais un pop-up ;
//   P6  favoris arrêtés au plafond ⇒ « 10 envoyés, 3 restent cochés » + l'heure de reprise.
//  Images : 390 (tactile) et 1512, page claire et sombre. `--sortie=<dossier>`.
//  `BANC_EXT=<arbre>/vinted-sync-extension` : le code d'avant (aucun pop-up ⇒ rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || path.join(__dirname, 'captures', 'retours-rassurants');
const TAILLES = (arg('tailles') || '390,1512').split(',');
const THEMES = (arg('themes') || 'clair,sombre').split(',');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };
const ID = '5550001';

const LIRE = () => {
  const h = document.querySelector('vrm-retour'); const r = h && h.shadowRoot;
  if (!r) return { cartes: [] };
  return { cartes: Array.from(r.querySelectorAll('.carte')).map((c) => ({ issue: c.getAttribute('data-retour'), etat: c.getAttribute('data-retour-etat'), phrase: c.getAttribute('data-retour-phrase'),
    quoi: (c.querySelector('[data-retour-quoi]') || {}).textContent || '', rassure: (c.querySelector('[data-retour-rassure]') || {}).textContent || '',
    geste: (c.querySelector('[data-retour-geste]') || {}).textContent || '', cleGeste: (c.querySelector('[data-retour-geste]') || { getAttribute: () => '' }).getAttribute('data-retour-geste') || '',
    fermer: !!c.querySelector('[data-retour-fermer]'), robot: !!c.querySelector('[data-humeur] svg, [data-humeur] g, [data-humeur] circle'), humeur: (c.querySelector('[data-humeur]') || { getAttribute: () => '' }).getAttribute('data-humeur'),
    h: Math.round(c.getBoundingClientRect().height), boutons: Array.from(c.querySelectorAll('button')).map((b) => Math.round(b.getBoundingClientRect().height)) })) };
};
async function attendre(pg, cond, max = 6000) {
  const fin = Date.now() + max; let e = null;
  while (Date.now() < fin) { e = await pg.evaluate(LIRE).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(60); }
  return e;
}
async function teinter(pg, theme) {
  if (theme !== 'sombre') return;
  await pg.evaluate(() => { document.body.style.background = '#121212'; document.body.style.color = '#ddd'; });
}
// Le geste imposé (l'étape où il s'arrête) et la relecture de Vinted.
function regler(m, s) {
  const c = m.f.ctx;
  c.chrome.runtime.id = 'x';   // l'identifiant que le pont donne aux messages de la page
  c.getStoredAccounts = async () => [{ vinted_user_id: P.UID, name: 'shop_sophie' }];
  c.gardeLecture = async () => null;
  c.notifierApp = async () => {};
  c.etatRepubDeBase = async () => (s.etape ? { derniere: s.etape, enVol: false } : null);
  c.vintedPage = async () => (s.relu === 'enligne' ? { ok: true, status: 200, json: { item: { id: Number(ID), is_draft: false, is_closed: false, is_hidden: false, price: { amount: '60.0' } } } } : { ok: false, status: 500, json: null });
  c.repubReprendrePanneau = async () => { s.reprises = (s.reprises || 0) + 1; return s.reponse; };
  c.masquerCarte = async () => s.reponse;
}
const agir = (pg, msg) => pg.evaluate((m) => new Promise((ok) => window.chrome.runtime.sendMessage(m, ok)), msg);

async function scene(nav, cfg, theme) {
  const m = await P.monde({ url: 'https://www.vinted.fr/member/' + P.UID, store: { vrmRobot: 'oui', vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } } } });
  const s = {}; regler(m, s);
  const t = await P.ouvrir(nav, m, Object.assign({}, cfg, { robot: true, scheme: theme === 'sombre' ? 'dark' : 'light', url: 'https://www.vinted.fr/member/' + P.UID }));
  const nom = `${cfg.largeur} ${theme}`;
  const photo = async (n) => { fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.screenshot({ path: path.join(SORTIE, `${cfg.largeur}-${theme}-${n}.png`) }); };
  const fermerTout = async () => { await t.pg.evaluate(() => { const r = document.querySelector('vrm-retour'); for (const b of (r && r.shadowRoot ? r.shadowRoot.querySelectorAll('[data-retour-fermer]') : [])) b.click(); }); await attendre(t.pg, (e) => e.cartes.length === 0, 3000); };
  try {
    await teinter(t.pg, theme);
    await t.pg.waitForTimeout(800);
    // P1
    Object.assign(s, { etape: 'coffre', relu: 'enligne', reponse: { ok: false, code: 'reseau' } });
    const r1 = await agir(t.pg, { from: 'vrm-badge', action: 'repubReprendre', id: ID, confirme: true });
    const e1 = await attendre(t.pg, (e) => e.cartes.length === 1);
    const c1 = e1 && e1.cartes[0];
    dit(r1 && r1.retour && r1.retour.phrase === 'intact_enligne', `${nom} · P1 la réponse du panneau porte le retour (intact_enligne)`, JSON.stringify(r1));
    dit(c1 && c1.issue === 'echec' && /^La republication n’a pas abouti\. Le site n’a pas répondu\.$/.test(c1.quoi) && c1.rassure === 'Ton annonce est toujours en ligne. Rien n’a changé.' && c1.geste === 'Réessayer' && c1.fermer && c1.robot && c1.humeur === 'souci',
      `${nom} · P1 pop-up : « La republication n'a pas abouti. » · « Ton annonce est toujours en ligne. Rien n'a changé. » · Réessayer + Fermer, le robot`, JSON.stringify(c1));
    dit(c1 && c1.boutons.every((h) => h >= 44), `${nom} · P1 boutons de 44 px au moins`, c1 && c1.boutons.join(','));
    await t.pg.waitForTimeout(500); await photo('1-intact-en-ligne');
    await fermerTout();
    // P2
    Object.assign(s, { etape: 'supprimee', relu: 'enligne', reponse: { ok: false, code: 'reseau' }, reprises: 0 });
    await agir(t.pg, { from: 'vrm-badge', action: 'repubReprendre', id: ID, confirme: true });
    const e2 = await attendre(t.pg, (e) => e.cartes.length === 1);
    const c2 = e2 && e2.cartes[0];
    dit(c2 && c2.etat === 'change' && /touche Reprendre/.test(c2.rassure) && c2.cleGeste === 'reprendre', `${nom} · P2 ancienne supprimée ⇒ « …touche Reprendre… » · Reprendre`, JSON.stringify(c2));
    await t.pg.waitForTimeout(500); await photo('2-change-reprendre');
    const avant = s.reprises;
    await t.pg.evaluate(() => { const r = document.querySelector('vrm-retour').shadowRoot; r.querySelector('[data-retour-geste]').click(); });
    const e2b = await attendre(t.pg, (e) => e.cartes.length === 0, 4000);
    dit(s.reprises === avant + 1 && e2b && e2b.cartes.length === 0, `${nom} · P2 « Reprendre » passe par la reprise du fond (une fois), le pop-up part`, `${avant} → ${s.reprises}`);
    await fermerTout();
    // P3
    Object.assign(s, { etape: 'brouillon', relu: '500', reponse: { ok: false, code: 'reseau' } });
    await agir(t.pg, { from: 'vrm-badge', action: 'repubReprendre', id: ID, confirme: true });
    const e3 = await attendre(t.pg, (e) => e.cartes.length >= 1);
    const c3 = e3 && e3.cartes[e3.cartes.length - 1];
    dit(c3 && c3.etat === 'inconnu' && /^Je n’ai pas pu vérifier\./.test(c3.rassure) && !/toujours en ligne/.test(c3.rassure) && c3.humeur === 'doute', `${nom} · P3 relecture ratée ⇒ « Je n'ai pas pu vérifier… », jamais « toujours en ligne »`, JSON.stringify(c3));
    await t.pg.waitForTimeout(500); await photo('3-inconnu');
    await fermerTout();
    // P4
    s.reponse = { ok: true, faits: [{ id: ID, ok: true }] };
    await agir(t.pg, { from: 'vrm-badge', action: 'masquerCarte', ids: [ID], voulu: true, confirme: true });
    const e4 = await attendre(t.pg, (e) => e.cartes.length === 1);
    const c4 = e4 && e4.cartes[0];
    dit(c4 && c4.issue === 'ok' && c4.quoi === 'Annonce masquée' && !c4.fermer && c4.humeur === 'content', `${nom} · P4 réussi : « Annonce masquée », le robot content, sans bouton`, JSON.stringify(c4));
    await t.pg.waitForTimeout(450); await photo('4-reussi');
    const e4b = await attendre(t.pg, (e) => e.cartes.length === 0, 6000);
    dit(e4b && e4b.cartes.length === 0, `${nom} · P4 la ligne repart seule`);
    // P5
    await m.f.ctx.publierRetour(m.f.ctx.echecRassurant('prix', { code: 'reseau', prixAvant: 60, lu: { prix: 60 } }), { origine: 'auto' });
    await t.pg.waitForTimeout(1200);
    const e5 = await t.pg.evaluate(LIRE);
    dit(e5 && e5.cartes.length === 0, `${nom} · P5 un retour automatique (règle) n'est jamais un pop-up`, JSON.stringify(e5));
    // P6
    if (cfg.largeur === 390) {
      await m.f.ctx.retourFinFavoris('plafond', { uid: P.UID, total: 15, prochain: Date.now() + 3600e3, file: { envoyes: 10, refuses: 1, ignores: 1, incertains: 0, total: 15 } });
      const e6 = await attendre(t.pg, (e) => e.cartes.length === 1);
      const c6 = e6 && e6.cartes[0];
      dit(c6 && c6.issue === 'ok' && /^10 envoyés · 3 restent pour \d\d:\d\d$/.test(c6.quoi), `${nom} · P6 favoris au plafond : une info « 10 envoyés · 3 restent pour HH:MM »`, JSON.stringify(c6));
      await t.pg.waitForTimeout(450); await photo('6-favoris-reprise');
      await attendre(t.pg, (e) => e.cartes.length === 0, 6000);
      await m.f.ctx.retourFinFavoris('captcha', { uid: P.UID, total: 15, file: { envoyes: 12, refuses: 0, ignores: 0, incertains: 0, total: 15 } });
      const e7 = await attendre(t.pg, (e) => e.cartes.length === 1);
      const c7 = e7 && e7.cartes[0];
      dit(c7 && c7.issue === 'echec' && /^L’envoi aux favoris s’est arrêté\./.test(c7.quoi) && /^12 envoyés, 3 restent en file\. Rien n’est perdu\.$/.test(c7.rassure) && c7.cleGeste === 'ouvrir', `${nom} · P6 favoris, vérification du site : « 12 envoyés, 3 restent en file. Rien n'est perdu. » · Ouvrir Vinted`, JSON.stringify(c7));
      await t.pg.waitForTimeout(500); await photo('7-favoris-verification');
      await fermerTout();
    }
    dit(t.erreurs.length === 0, `${nom} · aucune erreur de page`, t.erreurs.join(' | '));
  } finally { await t.fermer(); }
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    const CFGS = [{ largeur: 390, hauteur: 844, mobile: true }, { largeur: 1512, hauteur: 900 }].filter((c) => TAILLES.includes(String(c.largeur)));
    for (const cfg of CFGS) for (const theme of THEMES) await scene(nav, cfg, theme);
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} retours-rassurants : ${ok} vert(s), ${ko} rouge(s) — images : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
