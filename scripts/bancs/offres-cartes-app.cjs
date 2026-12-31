// ════════════════════════════════════════════════════════════════════════════
//  BANC — LES CARTES D'OFFRES DE L'APP (26 déc. 2026) : /tarifs et accueil (liens), Paramètres sans offre et abonné, avec un sujet
// ════════════════════════════════════════════════════════════════════════════
//  Les VRAIS composants (OffresV3, ChoixForfait, OffresSoloPro, SujetOffre), réponses du serveur inventées ; esbuild, hors build de l'app.
//   C1 trois cartes, prix sur une ligne, un bouton chacune ; C2 dès 1100 px : même hauteur, chaque ligne au même niveau (± 1 px) ;
//   C3 aucune ligne de la liste ne passe sur deux ; rien ne sort de sa carte ; le rond est rond ; C4 au départ aucune carte allumée, un toucher
//   en allume UNE ; C5 au téléphone : quatre lignes par carte, « Tout voir » ouvre les autres, moins de 2 100 px pour les trois cartes ;
//   C6 abonné Pro mené vers « pro » : Elite allumée, la sienne dite par du texte ; C7 sujet « stock » : la ligne du haut, l'hôte vide sans place.
//    node scripts/bancs/offres-cartes-app.cjs [dossier]    LANGUES=fr,de  LARGEURS=1440,1100,390
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..'), NM = path.join(RACINE, 'node_modules'); const { chromium } = require(path.join(NM, 'playwright')); const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const SHOTS = process.argv[2] || path.join(os.tmpdir(), 'banc-offres-cartes'); fs.mkdirSync(SHOTS, { recursive: true });
const LANGUES = (process.env.LANGUES || 'fr,en,es,it,de').split(','), LARGEURS = (process.env.LARGEURS || '1440,1100,390').split(',').map(Number);
let ok = 0, ko = 0; const dit = (c, t, d) => { c ? ok++ : ko++; console.log(`${c ? '✅' : '❌'} ${t}${!c && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 500) : ''}`); };
const entree = `import React from 'react'; import { createRoot } from 'react-dom/client';
import { ajouterSourceApp, ajouterTextes, tr } from './src/i18n/index.js';
import fr from './src/i18n/langues/fr.js'; import en from './src/i18n/langues/en.js'; import es from './src/i18n/langues/es.js'; import it from './src/i18n/langues/it.js'; import de from './src/i18n/langues/de.js';
import './src/natif/index.js'; import './src/tarifs/tarifs.css'; import './src/design/studio-reste-public.css';
import OffresV3 from './src/abonnement/OffresV3.jsx'; import { ChoixForfait } from './src/abonnement/ChoixForfait.jsx'; import { OffresSoloPro } from './src/abonnement/OffresVitrine.jsx'; import SujetOffre from './src/abonnement/SujetOffre.jsx';
const q = new URLSearchParams(location.search), lg = q.get('lg') || 'fr', vue = q.get('vue'); ajouterSourceApp({ fr, en, es, it, de }[lg]);
const o = (t) => ({ ouvert: true, texte: t, annuel: { ouvert: true, texte: t } }), X = { ok: true, mentionTva: 'franchise', essaiDispo: true, offres: { extension: o(''), pro: o(''), illimite: o('') } };
const ABO = { ...X, plan: 'pro', essaiDispo: false, prixAbonnement: { montant: 19.99, devise: 'eur', intervalle: 'month' } };
function Page() { const [c, setC] = React.useState(vue === 'stock' ? 'pro' : ''), [s, setS] = React.useState('vinted');
  if (vue === 'tarifs') return <div className="vt"><main className="vt-in"><section className="vt-offres" data-offres-vitrine="" data-offres-v3-page=""><OffresV3 niveau={1} parrain="/r" lien={(k) => '#' + k} bientot={() => false}/></section></main></div>;
  if (vue === 'abonne') return <div className="vrm-main" style={{ maxWidth: 904, margin: '0 auto', padding: 16 }}><OffresSoloPro x={ABO} voulue="pro" onChanger={() => {}}/></div>;
  return <div className="vrm-main" style={{ maxWidth: 904, margin: '0 auto', padding: 16 }}><SujetOffre sujet={vue === 'stock' ? 'stock' : ''}><ChoixForfait x={X} choix={c} onChoix={setC} site={s} onSite={setS} actuelle="gratuit" geste={(k, choisie) => <button type="button" className="co-btn" disabled={k === 'gratuit'}>{choisie ? tr('co.continuer', { nom: tr('offres.nom.' + k) }) : tr('plans20.choisirOffre', { nom: tr('offres.nom.' + k) })}</button>}/></SujetOffre></div>; }
createRoot(document.getElementById('r')).render(<Page/>);`;
const MESURE = () => { const R = (e) => { const x = e.getBoundingClientRect(); return { t: x.top, b: x.bottom, l: x.left, r: x.right, w: x.width, h: x.height }; }, cs = [...document.querySelectorAll('.co-carte')];
  return { cartes: cs.map((c) => { const b = R(c); return { k: c.dataset.offre, ...b, allumee: 'allumee' in c.dataset, lui: !!c.querySelector('[data-ton-offre]'), prix: R(c.querySelector('.co-prix')).h, boutons: c.querySelectorAll('.co-pied :is(a,button)').length, rond: R(c.querySelector('.co-rond')), bouton: (() => { const x = c.querySelector('.co-pied :is(a,button)'), y = getComputedStyle(x); return [y.borderRadius, y.backgroundColor, x.disabled]; })(), graisse: getComputedStyle(c.querySelector('.co-prix b')).fontWeight,
      lignes: [...c.querySelectorAll('.co-lignes li')].filter((l) => l.offsetHeight).map((l) => ({ t: R(l.querySelector('svg')).t, deux: R(l.querySelector('span')).h > 27, x: l.innerText.trim() })), dehors: [...c.querySelectorAll('*')].filter((e) => { const x = R(e); return x.w && !e.classList.contains('co-sr') && !e.closest('.co-sr') && (x.r > b.r + 1 || x.l < b.l - 1); }).map((e) => e.className).slice(0, 3) }; }),
    deborde: document.documentElement.scrollWidth - innerWidth, haut: cs.length ? R(cs[2]).b - R(cs[0]).t : 0, sujet: (document.querySelector('[data-offres-sujet]') || {}).innerText || '', sujetClair: (() => { const e = document.querySelector('[data-offres-sujet]'); return e ? (getComputedStyle(e).color.match(/[\d.]+/g) || []).slice(0, 3).every((v) => Number(v) > 200) : null; })(), hote: document.querySelector('[data-tuto]') ? R(document.querySelector('[data-tuto]')).h : null, notes: document.querySelectorAll('[data-co-note]').length }; };
(async () => {
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'oc-')); let nav, srv;
  try {
    await esbuild.build({ stdin: { contents: entree, resolveDir: RACINE, loader: 'jsx' }, bundle: true, outfile: path.join(D, 'a.js'), loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file', '.png': 'file', '.svg': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"', __BUILD__: '"banc"' }, nodePaths: [NM], logLevel: 'error' });
    srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'), f = path.join(D, u.pathname.slice(1)); if (u.pathname === '/api/compte') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify({ ok: true, iaEnLigne: srv.ia === true })); } if (u.pathname !== '/' && fs.existsSync(f)) { r.writeHead(200, { 'content-type': /css$/.test(f) ? 'text/css' : /js$/.test(f) ? 'text/javascript' : 'font/woff2' }); return r.end(fs.readFileSync(f)); } if (u.pathname !== '/') { r.writeHead(404); return r.end(); }
      const lg = u.searchParams.get('lg'), th = u.searchParams.get('theme'); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(`<!doctype html><html lang="${lg}" data-theme="${th}"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="a.css"><style>html,body,button{font-family:-apple-system,Inter,"Segoe UI",Roboto,sans-serif}html,body{margin:0;background:${th === 'dark' ? '#0B0B0D' : '#FAFAFB'}}</style><div id="r" class="vrm-app-shell"></div><script src="a.js"></script></html>`); });
    await new Promise((f) => srv.listen(0, f)); const port = srv.address().port;
    nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
    const voir = async (vue, w, th, lg, ia = false) => { srv.ia = ia; const c = await nav.newContext({ viewport: { width: w, height: w < 600 ? 844 : 900 }, hasTouch: w < 600, deviceScaleFactor: w < 600 ? 2 : 1 }), p = await c.newPage(); p.err = []; p.on('pageerror', (e) => p.err.push(e.message)); await p.goto(`http://localhost:${port}/?vue=${vue}&theme=${th}&lg=${lg}`); await p.waitForSelector('.co-carte', { timeout: 20000 }); await p.waitForTimeout(500); return p; };
    const cap = (p, n) => p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: true });
    for (const lg of LANGUES) for (const w of LARGEURS) for (const vue of lg === 'fr' ? ['tarifs', 'gratuit', 'abonne', 'stock'] : ['tarifs']) for (const ia of vue === 'tarifs' ? [false, true] : [false]) {
      const p = await voir(vue, w, 'dark', lg, ia), m = await p.evaluate(MESURE), n = `${vue}-${w}-${lg}${ia ? '-ia' : ''}`; if (lg === 'fr' || lg === 'de') await cap(p, n);
      dit(!p.err.length && m.cartes.length === 3 && m.cartes.every((c) => c.boutons === 1 && c.prix < 70 && Number(c.graisse) === 700 && Math.abs(c.rond.w - c.rond.h) < 1), `C1 ${n} · trois cartes, prix sur une ligne, un bouton, un rond rond`, [p.err, m.cartes.map((c) => [c.k, c.boutons, c.prix, c.graisse, c.rond.w, c.rond.h])]);
      if (w >= 1100) dit(m.cartes.every((c) => Math.abs(c.t - m.cartes[0].t) <= 1 && Math.abs(c.h - m.cartes[0].h) <= 1 && c.lignes.length === 8 && c.lignes.every((l, i) => Math.abs(l.t - m.cartes[0].lignes[i].t) <= 1)), `C2 ${n} · cartes et lignes au même niveau`, m.cartes.map((c) => [c.t, c.h, c.lignes.length]));
      dit(m.deborde <= 0 && m.cartes.every((c) => !c.dehors.length && !c.lignes.some((l) => l.deux)), `C3 ${n} · chaque ligne tient sur une ligne, rien ne sort`, [m.deborde, m.cartes.map((c) => [c.dehors, c.lignes.filter((l) => l.deux).map((l) => l.x)])]);
      if (w < 600) dit(m.cartes.every((c) => c.lignes.length === 4) && m.cartes[1].lignes.map((l) => l.x).join() !== m.cartes[2].lignes.map((l) => l.x).join() && m.haut < 2100, `C5 ${n} · quatre lignes par carte, Elite dit ce qu’elle ajoute, court`, [m.haut, m.cartes.map((c) => c.lignes.length)]);
      if (vue === 'abonne') dit(m.cartes.filter((c) => c.allumee).map((c) => c.k).join() === 'illimite' && m.cartes.filter((c) => c.lui).map((c) => c.k).join() === 'pro', `C6 ${n} · abonné Pro : Elite allumée, la sienne dite`, m.cartes.map((c) => [c.k, c.allumee, c.lui]));
      dit(m.cartes.every((c) => c.bouton[0] === '8px' && (/^rgb\(94, 200, 207\)$/.test(c.bouton[1]) === (c.allumee && !c.bouton[2]))), `C8 ${n} · boutons carrés, plein bleu-vert seulement sur la carte allumée`, m.cartes.map((c) => [c.k, c.allumee, c.bouton]));
      if (vue === 'stock') dit(m.sujet.length > 10 && m.sujetClair && m.hote === 0 && m.cartes.filter((c) => c.allumee).map((c) => c.k).join() === 'pro', `C7 ${n} · la ligne du sujet, Pro choisi, l’hôte vide ne prend pas de place`, [m.sujet, m.sujetClair, m.hote]);
      if (vue === 'gratuit' || vue === 'tarifs') { dit(!m.cartes.some((c) => c.allumee), `C4 ${n} · au départ, aucune carte allumée`); if (vue === 'gratuit') { await p.click('.co-carte[data-offre="pro"] .co-pour'); await p.mouse.move(2, 2); await p.waitForTimeout(250); const a = await p.evaluate(MESURE); dit(a.cartes.filter((c) => c.allumee).map((c) => c.k).join() === 'pro', `C4 ${n} · toucher Pro n’allume que Pro`); await cap(p, n + '-pro'); }
        if (w < 600 && lg === 'fr' && !ia && vue === 'tarifs') { await p.click('[data-co-tout="pro"]'); await p.waitForTimeout(150); const a = await p.evaluate(MESURE); dit(a.cartes[1].lignes.length === 8, 'C5 « Tout voir » ouvre les huit lignes'); } }
      await p.context().close();
    }
    for (const w of LARGEURS) { const p = await voir('gratuit', w, 'light', 'fr'); await cap(p, `gratuit-${w}-fr-clair`); await p.context().close(); }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.message || e)); }
  if (nav) await nav.close().catch(() => {}); if (srv) srv.close(); fs.rmSync(D, { recursive: true, force: true });
  console.log(`${ko ? '❌' : '✅'} offres-cartes-app : ${ok} verts, ${ko} rouge(s) · ${SHOTS}`); process.exit(ko ? 1 : 0);
})();
