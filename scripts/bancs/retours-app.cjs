// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE RETOUR D'UNE ACTION DANS VRM (11 déc., ext. 5.599 `retourrassurant`)
//
//  Julien : « quand j'appuie depuis VRM pour republier quelque chose, je veux que quand une action réussit, on reçoit le
//  pop-up ou une info […] et même quand ça réussit pas, dire un peu où ça en est », avec le petit robot.
//  Les VRAIS composants (src/retourAction/RetoursAction.jsx, V4Dialogue, le robot partagé src/robot/Robot.jsx) et la VRAIE
//  règle de l'app (src/retourAction/aMontrer.js) assemblés par esbuild ; l'état est celui que l'extension PUBLIE
//  (`etatPourApp().retours`, fabriqué ici par le VRAI background.js en vm — jamais écrit à la main).
//   A1  échec intact (republication, annonce relue en ligne) : le dialogue v4, le robot, « Ton annonce est toujours en ligne » ;
//   A2  échec changé (ancienne supprimée) : « Reprendre » ; A3  pas su : « Je n'ai pas pu vérifier » ;
//   A4  réussi prouvé : une ligne noire en haut avec le robot content, qui part seule ;
//   A5  « en cours » et un geste AUTOMATIQUE ne sont jamais un pop-up ;
//   A6  app fermée pendant l'action ⇒ rouverte, l'info l'attend ; dite une fois (rechargée ⇒ plus rien) ;
//   A7  une commande de VRM : la phrase rassurante sous son état (la MÊME que le pop-up), et RIEN sans retour de l'extension.
//  Images : 390 et 1512, clair et sombre. `--sortie=<dossier>`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { build } = require('esbuild');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), http = require('http');
const { faireFond } = require('../_fond-vm.cjs');
const R = path.join(__dirname, '..', '..');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || path.join(__dirname, 'captures', 'retours-app');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };

// Les retours tels que l'extension les publie (le vrai fond).
async function retoursPublies() {
  const f = faireFond({ connecte: '4242' });
  const c = f.ctx; c.notifierApp = async () => {};
  const E = (a, x) => c.echecRassurant(a, x);
  await c.publierRetour(E('republier', { code: 'reseau', etape: 'coffre', lu: { enLigne: true } }), { origine: 'app', cible: '5550001' });
  const a = (await c.retoursPourApp()).slice(-1)[0];
  await c.publierRetour(E('republier', { code: 'reseau', etape: 'supprimee' }), { origine: 'app', cible: '5550002' });
  const b = (await c.retoursPourApp()).slice(-1)[0];
  await c.publierRetour(E('republier', { code: 'reseau', etape: 'brouillon', lu: null }), { origine: 'app', cible: '5550003' });
  const d = (await c.retoursPourApp()).slice(-1)[0];
  await c.publierRetour(c.reussiteRetour('prix', { prix: 49 }), { origine: 'app' });
  const e = (await c.retoursPourApp()).slice(-1)[0];
  await c.publierRetour(c.coursRetour('republier', { etape: 'brouillon' }), { origine: 'app' });
  const g = (await c.retoursPourApp()).slice(-1)[0];
  await c.publierRetour(E('prix', { code: 'reseau', prixAvant: 60, lu: { prix: 60 } }), { origine: 'auto' });
  const h = (await c.retoursPourApp()).slice(-1)[0];
  const plat = c.retourAPlat(E('prix', { code: 'refus', prixAvant: 60, prixVoulu: 49, lu: { prix: 60 } }));
  return { intact: a, change: b, inconnu: d, ok: e, cours: g, auto: h, plat };
}

const ENTREE = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import './src/natif/index.js';
import { retoursAMontrer, lireRetoursVus } from './src/retourAction/aMontrer.js';
import { retourDeCommande } from './src/aDistance.js';
import RetoursAction, { PhraseRetour } from './src/retourAction/RetoursAction.jsx';
function Banc() {
  const liste = JSON.parse(localStorage.getItem('banc_retours') || '[]');
  const montrer = retoursAMontrer(liste, lireRetoursVus());
  const cmd = JSON.parse(localStorage.getItem('banc_commande') || 'null');
  const r = cmd ? retourDeCommande(cmd) : null;
  return <main className="n-page" style={{ padding: 20, minHeight: '100vh', background: 'var(--n-fond)', color: 'var(--n-encre)' }}>
    <h1 style={{ fontSize: 28, margin: '8px 0 16px' }}>Aujourd’hui</h1>
    {cmd ? <p className="vrm-agir-issue vrm-mb-etat" data-banc-commande="" data-a-retour={r ? '1' : '0'}><span data-mb-mot="">Refusé par Vinted</span>{r ? <React.Suspense fallback={null}><PhraseRetour retour={r}/></React.Suspense> : null}</p> : null}
    <output data-montres="">{montrer.map((x) => x.id).join(',')}</output>
    {montrer.length ? <RetoursAction retours={montrer}/> : null}
  </main>;
}
createRoot(document.getElementById('root')).render(<Banc/>);
`;

const LIRE = () => {
  const d = document.querySelector('[data-retour="echec"]');
  const o = document.querySelector('.n-retour-ok');
  const ph = document.querySelector('[data-banc-commande] [data-retour-rassure]');
  return { dialogue: d ? { etat: d.getAttribute('data-retour-etat'), titre: (d.querySelector('[data-v4d-titre]') || {}).textContent || '', texte: (d.querySelector('[data-v4d-texte]') || {}).textContent || '',
    geste: (d.querySelector('[data-retour-geste]') || {}).textContent || '', cleGeste: (d.querySelector('[data-retour-geste]') || { getAttribute: () => '' }).getAttribute('data-retour-geste'),
    robot: (d.querySelector('[data-robot-attitude]') || { getAttribute: () => '' }).getAttribute('data-robot-attitude'), secondaire: (d.querySelector('[data-v4d-secondaire]') || {}).textContent || '' } : null,
    ok: o ? { texte: o.textContent.replace(/\s/g, ' '), robot: (o.querySelector('[data-robot-attitude]') || { getAttribute: () => '' }).getAttribute('data-robot-attitude') } : null,
    montres: (document.querySelector('[data-montres]') || {}).textContent || '', commande: ph ? ph.textContent.replace(/\s/g, ' ') : null, aRetour: (document.querySelector('[data-banc-commande]') || { getAttribute: () => '' }).getAttribute('data-a-retour') };
};
async function attendre(pg, cond, max = 6000) {
  const fin = Date.now() + max; let e = null;
  while (Date.now() < fin) { e = await pg.evaluate(LIRE).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(60); }
  return e;
}

(async () => {
  const R0 = await retoursPublies();
  const res = await build({ stdin: { contents: ENTREE, loader: 'jsx', resolveDir: R }, bundle: true, write: false, format: 'iife', outdir: '/tmp/vrm-retours-banc', entryNames: 'banc', external: ['/brands/*', '/fonts/*', '/*.svg', '/*.png'], loader: { '.png': 'dataurl', '.svg': 'dataurl', '.woff2': 'dataurl' }, define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'import.meta.env.MODE': '"production"' }, logLevel: 'error' });
  const js = res.outputFiles.find((f) => f.path.endsWith('.js')).text;
  const css = (res.outputFiles.find((f) => f.path.endsWith('.css')) || { text: '' }).text;
  const html = (theme) => `<!doctype html><html lang="fr" ${theme === 'sombre' ? 'data-theme="dark"' : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>@layer vrm-natif, vrm-v3;${css}</style></head><body><div id="root"></div><script>${js.replace(/<\/script/g, '<\\/script')}</script></body></html>`;
  const serveur = http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(html(/sombre/.test(q.url) ? 'sombre' : 'clair')); });
  await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok));
  const base = 'http://127.0.0.1:' + serveur.address().port;
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  try {
    for (const largeur of [390, 1512]) for (const theme of ['clair', 'sombre']) {
      const nom = `${largeur} ${theme}`;
      const ctx = await nav.newContext(Object.assign({ viewport: { width: largeur, height: largeur === 390 ? 844 : 900 }, colorScheme: theme === 'sombre' ? 'dark' : 'light', locale: 'fr-FR' }, largeur === 390 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
      const pg = await ctx.newPage(); const erreurs = [];
      pg.on('pageerror', (e) => erreurs.push(String(e && e.message)));
      const url = base + '/?' + theme;
      const poser = async (liste, cmd = null) => { await pg.goto(url); await pg.evaluate(([l, c]) => { localStorage.setItem('vrm_langue', 'fr'); localStorage.setItem('banc_retours', JSON.stringify(l)); if (c) localStorage.setItem('banc_commande', JSON.stringify(c)); else localStorage.removeItem('banc_commande'); localStorage.removeItem('vrm_retours_vus'); }, [liste, cmd]); await pg.reload(); };
      const photo = (n) => pg.screenshot({ path: path.join(SORTIE, `app-${largeur}-${theme}-${n}.png`) });
      // A1
      await poser([R0.intact]);
      const a1 = await attendre(pg, (e) => e.dialogue);
      dit(a1 && a1.dialogue && a1.dialogue.etat === 'intact' && /^La republication n’a pas abouti\./.test(a1.dialogue.titre) && a1.dialogue.texte === 'Ton annonce est toujours en ligne. Rien n’a changé.' && a1.dialogue.robot === 'souci' && a1.dialogue.cleGeste === 'reessayer' && a1.dialogue.secondaire === 'Fermer',
        `${nom} · A1 échec intact : dialogue v4, le robot (souci), « Ton annonce est toujours en ligne. Rien n'a changé. » · Réessayer / Fermer`, JSON.stringify(a1));
      await pg.waitForTimeout(450); await photo('1-intact');
      // A2
      await poser([R0.change]);
      const a2 = await attendre(pg, (e) => e.dialogue);
      dit(a2 && a2.dialogue && a2.dialogue.etat === 'change' && /touche Reprendre/.test(a2.dialogue.texte) && a2.dialogue.cleGeste === 'reprendre', `${nom} · A2 échec changé : « …touche Reprendre… » · Reprendre`, JSON.stringify(a2));
      await pg.waitForTimeout(450); await photo('2-change');
      // A3
      await poser([R0.inconnu]);
      const a3 = await attendre(pg, (e) => e.dialogue);
      dit(a3 && a3.dialogue && a3.dialogue.etat === 'inconnu' && /^Je n’ai pas pu vérifier\./.test(a3.dialogue.texte) && !/toujours en ligne/.test(a3.dialogue.texte) && a3.dialogue.robot === 'passu', `${nom} · A3 pas su : « Je n'ai pas pu vérifier… », le robot éteint, jamais « toujours en ligne »`, JSON.stringify(a3));
      if (largeur === 390 || theme === 'clair') { await pg.waitForTimeout(450); await photo('3-inconnu'); }
      // A4
      await poser([R0.ok]);
      const a4 = await attendre(pg, (e) => e.ok);
      dit(a4 && a4.ok && a4.ok.texte === 'Prix passé à 49 €' && a4.ok.robot === 'bien' && !a4.dialogue, `${nom} · A4 réussi : « Prix passé à 49 € », le robot content, aucun dialogue`, JSON.stringify(a4));
      await pg.waitForTimeout(300); await photo('4-reussi');
      const a4b = await attendre(pg, (e) => !e.ok, 6000);
      dit(a4b && !a4b.ok, `${nom} · A4 la ligne part seule`);
      // A5
      await poser([R0.cours, R0.auto]);
      await pg.waitForTimeout(800);
      const a5 = await pg.evaluate(LIRE);
      dit(a5 && !a5.dialogue && !a5.ok && a5.montres === '', `${nom} · A5 « en cours » et un geste automatique : aucun pop-up`, JSON.stringify(a5));
      // A6 : app fermée pendant l'action, rouverte : l'info l'attend, puis une fois seulement.
      await poser([R0.intact]);
      await attendre(pg, (e) => e.dialogue);
      await pg.click('[data-v4d-secondaire]');
      await attendre(pg, (e) => !e.dialogue, 3000);
      await pg.reload(); await pg.waitForTimeout(800);
      const a6 = await pg.evaluate(LIRE);
      dit(a6 && !a6.dialogue && a6.montres === '', `${nom} · A6 dit une fois : fermé puis app rouverte ⇒ plus rien`, JSON.stringify(a6));
      // A7
      await poser([], Object.assign({ id: 'cmd_dist_banc0001', etat: 'refuse' }, R0.plat));
      const a7 = await attendre(pg, (e) => e.commande !== null);
      dit(a7 && a7.commande === 'Ton prix n’a pas changé : 60 €.', `${nom} · A7 la commande de VRM dit l'état relu : « Ton prix n'a pas changé : 60 €. »`, JSON.stringify(a7));
      if (theme === 'clair') { await pg.waitForTimeout(200); await photo('7-commande'); }
      await poser([], { id: 'cmd_dist_banc0002', etat: 'fait' });
      await pg.waitForTimeout(600);
      const a7b = await pg.evaluate(LIRE);
      dit(a7b && a7b.aRetour === '0' && a7b.commande === null, `${nom} · A7 une commande sans retour de l'extension ⇒ aucune phrase devinée`, JSON.stringify(a7b));
      dit(erreurs.length === 0, `${nom} · aucune erreur de page`, erreurs.join(' | '));
      await ctx.close();
    }
  } finally { await nav.close(); serveur.close(); }
  console.log(`\n${ko ? '❌' : '✅'} retours-app : ${ok} vert(s), ${ko} rouge(s) — images : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
