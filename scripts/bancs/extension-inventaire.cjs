// ════════════════════════════════════════════════════════════════════════════
//  INVENTAIRE EN IMAGES DE L'EXTENSION (10 déc., lot « Extension magnifique »)
//
//  Julien, 10 déc. : « Je veux une extension magnifique, vraiment hyper sobre, simple, comme l'application iPhone ».
//  Avant de redessiner, on REGARDE : chaque écran de l'extension photographié tel qu'il est, au téléphone (390,
//  Orion) et à l'ordinateur (1512), sombre et clair. Le VRAI panneau (vrm-badge.js) et la VRAIE fenêtre (popup.html)
//  parlent au VRAI fond (background.js en vm, `_pont-panneau.cjs`) ; tout est inventé (dépôt public).
//  Usage : node scripts/bancs/extension-inventaire.cjs [--sortie=dossier] [--seules=accueil,fenetre-reliee]
//          [--tailles=390,1512] [--themes=sombre,clair]
//  `BANC_EXT=<arbre>/vinted-sync-extension` : les images du code d'avant (§6.1).
//  Ce banc ne juge rien : il photographie et dit ce qu'il n'a pas pu ouvrir (un banc ne meurt pas, il rapporte).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || path.join(__dirname, 'captures', 'extension-inventaire');
const SEULES = (arg('seules') || '').split(',').filter(Boolean);
const TAILLES = (arg('tailles') || '390,1512').split(',');
const THEMES = (arg('themes') || 'sombre,clair').split(',');

const PAGES = ['accueil', 'annonces', 'ventes', 'messages', 'favoris', 'automatisations', 'file', 'sante', 'parametres', 'auto-favoris', 'auto-offres', 'auto-apresvente'];
// (23 déc., ext-design) Les automatisations vivent dans Paramètres (12 déc.) : `auto-<groupe>` ouvre Paramètres puis CE groupe (ses cartes).
const ETATS = {
  'panneau-deconnecte': { store: { __sansSession: true } },
  'panneau-choix-compte': { store: { vrmChoixComptes: {} } },
  'panneau-sans-compte': { connecte: null },
  'panneau-leboncoin': { url: 'https://www.leboncoin.fr/mes-annonces' },
  'panneau-vestiaire': { url: 'https://fr.vestiairecollective.com/' },
  'fenetre-reliee': { fenetre: '' },
  'fenetre-pas-reliee': { fenetre: '', store: { __sansSession: true } },
  'fenetre-onglet-etat': { fenetre: '?mode=onglet&depuis=7&vue=etat' },
  'fenetre-reparer': { fenetre: '?mode=reparer' },
};

async function calme(pg, max = 3000) {
  let avant = ''; const fin = Date.now() + max;
  while (Date.now() < fin) {
    await pg.waitForTimeout(220);
    const e = await pg.evaluate(() => { const h = document.getElementById('vrm-badge'); const r = (h && h.shadowRoot) || document; return (r.innerHTML || r.body && r.body.innerHTML || '').length + ':' + (r.querySelectorAll ? r.querySelectorAll('*').length : 0); }).catch(() => '');
    if (e === avant) return; avant = e;
  }
}

async function photographier(nav, cfg, theme, nom) {
  const E = ETATS[nom] || {};
  const store = Object.assign({ vrmApparence: theme, vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } } }, E.store || {});
  const m = await P.monde({ url: E.url, ...(E.connecte !== undefined ? { connecte: E.connecte } : {}), store });
  const o = Object.assign({}, cfg, { scheme: theme === 'sombre' ? 'dark' : 'light' }, E.url ? { url: E.url } : {});
  const t = E.fenetre !== undefined ? await P.ouvrirFenetre(nav, m, Object.assign({}, o, { query: E.fenetre })) : await P.ouvrir(nav, m, o);
  try {
    if (E.fenetre === undefined) {
      await t.montrer();
      if (!ETATS[nom]) {
        const ok = await t.pg.evaluate((p) => {
          const r = document.getElementById('vrm-badge').shadowRoot;
          let b = Array.from(r.querySelectorAll(`[data-onglet-b="${p}"]`)).find((x) => x.getClientRects().length);
          if (!b) { const plus = r.querySelector('[data-vx-plus]'); if (plus) plus.click(); b = Array.from(r.querySelectorAll(`[data-onglet-b="${p}"]`)).find((x) => x.getClientRects().length); }
          if (!b) return false; b.click(); return true;
        }, nom).catch(() => false);
        if (!ok && /^auto-/.test(nom)) {
          const g = nom.slice(5);
          const ok2 = await t.pg.evaluate(async (g) => {
            const r = document.getElementById('vrm-badge').shadowRoot;
            const vis = (x) => x && x.getClientRects().length;
            let b = Array.from(r.querySelectorAll('[data-onglet-b="parametres"]')).find(vis);
            if (!b) { const plus = r.querySelector('[data-vx-plus]'); if (plus) plus.click(); b = Array.from(r.querySelectorAll('[data-onglet-b="parametres"]')).find(vis); }
            if (!b) return false; b.click();
            for (let i = 0; i < 30; i++) { const a = Array.from(r.querySelectorAll(`[data-auto-groupe="${g}"]`)).find(vis); if (a) { a.click(); return true; } await new Promise((f) => setTimeout(f, 100)); }
            return false;
          }, g).catch(() => false);
          if (!ok2) return `${nom} : groupe introuvable`;
        } else if (!ok && nom !== 'accueil') return `${nom} : onglet introuvable`;
      }
    }
    await calme(t.pg);
    fs.mkdirSync(SORTIE, { recursive: true });
    await t.pg.screenshot({ path: path.join(SORTIE, `${cfg.taille || cfg.largeur}-${theme}-${nom}.png`), fullPage: E.fenetre !== undefined });
    return t.erreurs.length ? `${nom} : ${t.erreurs[0]}` : null;
  } finally { await t.fermer(); }
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const CFGS = [
    { largeur: 390, hauteur: 844, mobile: true, orion: true },
    { largeur: 1512, hauteur: 900 },
  ].filter((c) => TAILLES.includes(String(c.largeur)));
  const rapports = [];
  let n = 0;
  try {
    for (const cfg of CFGS) for (const theme of THEMES) for (const nom of [...PAGES, ...Object.keys(ETATS)].filter((p) => !SEULES.length || SEULES.includes(p))) {
      const cfgF = ETATS[nom] && ETATS[nom].fenetre !== undefined && cfg.largeur > 500 ? Object.assign({}, cfg, { largeur: 380, hauteur: 640, mobile: false, orion: false }) : cfg;
      const r = await photographier(nav, Object.assign({}, cfgF, { taille: cfg.largeur }), theme, nom).catch((e) => `${nom} : ${String(e && e.message).slice(0, 200)}`);
      n++;
      if (r) rapports.push(`${cfg.largeur} ${theme} · ${r}`);
    }
  } finally { await nav.close(); }
  console.log(`${n} image(s) dans ${SORTIE}`);
  for (const r of rapports) console.log('  · ' + r);
})().catch((e) => { console.error(e); process.exit(1); });
