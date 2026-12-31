#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE SUIVI DE CONNEXION D'UN OUTIL D'ACHAT (Kops, Souk ; 30 déc. : l'ancien 2e outil remplacé par Souk) ET LE REÇU « VIA L'OUTIL » (7 déc., ext. 5.578)
//  Julien (7 déc.) : « je veux une animation quand on connecte Kops à VRM, un vrai suivi comme avec les extensions Vinted ».
//  Le VRAI composant (src/kops/SuiviOutil.jsx + suivi-outil.css + jetons VRM natif) et la VRAIE règle (src/outilSuivi.js),
//  nourris PAS À PAS par des lignes `harvest_{compte}_tiers_suivi_{appareil}` INVENTÉES (dépôt public), de la forme que le
//  fond range (background.js `tiersSuiviRanger`) : autorisation → page lue → comptes → achats (N/total) → e-mails → fini.
//  390 px tactile et 1512 px, sombre (défaut de l'app) et clair. Il juge, sur les data-* RENDUS :
//    S1 rien lu ⇒ aucune carte ; autorisé seul ⇒ la carte, « Autorisation accordée » fait, « Page lue » EN COURS ;
//    S2–S5 chaque étape se coche sur SON événement, jamais avant (l'étape suivante bat) ; « 3/7 commandes ouvertes » ;
//       la coche qui vient d'apparaître joue son animation (data-os-neuf) ; état persistant « relié · lu … · N comptes · N achats » ;
//    S6 une erreur dit SON geste ; S7 « pas su » ⇒ toutes les étapes « Pas su », jamais « Fait » ;
//    V  1512 : six étapes sur UNE ligne ; 390 : une frise verticale ; aucune page plus large que l'écran ; rangées ≥ 44 px ;
//       aucun orange ni violet ; mouvement réduit ⇒ aucune animation ;
//    R  le reçu PDF d'un achat Souk (la vraie `generateAchatJustificatif`, passé par capte → e-mails → commande) dit
//       « ce n'est pas la facture de Vinted », le n° de transaction, les e-mails reliés ; un montant incertain ⇒ « — ».
//  Captures : SHOTS=dossier (défaut : tmp/banc-suivi-outil). `--mutations` : la règle réaffaiblie ⇒ ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), cp = require('child_process');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const CHROME = process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-suivi-outil');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number), THEMES = liste('THEMES', 'sombre,clair');
const OUT = path.join(RACINE, 'outils', 'suivi-outil');
let verts = 0, rouges = 0, muet = false;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!muet) console.log('  ✅ ' + quoi); } else { rouges++; if (!muet) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 700) : '')); } };

const MUTATIONS = {
  'page-avant-lecture': ['src/outilSuivi.js', '    page: !!lu,', '    page: autorise,'],
  'emails-toujours': ['src/outilSuivi.js', '    emails: emailsN > 0,', '    emails: autorise,'],
  'achats-pendant-lecture': ['src/outilSuivi.js', "    achats: achats > 0 && !(lisant && p.id === 'achats'),", '    achats: achats > 0,'],
  'passu-fait': ['src/outilSuivi.js', "  if (suivi === null) return { etat: 'passu', etapes: ETAPES.map((cle) => ({ cle, vue: 'passu' })) };", "  if (suivi === null) return { etat: 'passu', etapes: ETAPES.map((cle) => ({ cle, vue: 'fait' })) };"],
  'recu-sans-mention': ['src/App.jsx', "    viaNom ? tr('outil.recu.note', { o: viaNom }) : ", '    viaNom ? "" : '],
  'recu-montant-incertain': ['src/App.jsx', "  if (viaNom && o._montantIncertain) line('Montant payé (TTC)', '—', { big:true });", '  if (false) {}'],
};

function construire(dossier, mutation) {
  fs.mkdirSync(dossier, { recursive: true });
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(dossier, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const plugins = [{ name: 'raw', setup(b) {
    // Vite : `?raw` (le texte du fichier) et `?url` (son adresse) — le reçu importe l'app entière.
    b.onResolve({ filter: /\?(raw|url)$/ }, (a) => ({ path: path.resolve(a.resolveDir, a.path.replace(/\?(raw|url)$/, '')), namespace: 'raw', pluginData: a.path.endsWith('?url') }));
    b.onLoad({ filter: /.*/, namespace: 'raw' }, (a) => ({ contents: 'export default ' + JSON.stringify(a.pluginData ? a.path : fs.readFileSync(a.path, 'utf8')), loader: 'js' }));
  } }];
  if (mutation) {
    const [f, x, y] = MUTATIONS[mutation];
    const cible = path.join(RACINE, f);
    plugins.push({ name: 'muter', setup(b) { b.onLoad({ filter: new RegExp(path.basename(f).replace('.', '\\.') + '$') }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8');
      if (a.path === cible) { if (!s.includes(x)) throw new Error('ancre introuvable : ' + mutation); s = s.replace(x, y); }
      return { contents: s, loader: 'jsx' };
    }); } });
  }
  return esbuild.build({ entryPoints: { banc: path.join(OUT, 'banc.jsx'), recu: path.join(OUT, 'recu.jsx') }, bundle: true, outdir: dossier,
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file', '.png': 'file', '.svg': 'file', '.jpg': 'file' }, jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' }, alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'silent', plugins })
    .then(() => { fs.copyFileSync(path.join(OUT, 'index.html'), path.join(dossier, 'index.html'));
      fs.writeFileSync(path.join(dossier, 'recu.html'), '<!doctype html><html><head><meta charset="utf-8"></head><body><script src="recu.js"></script></body></html>'); });
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = (dossier) => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (/^\/(rest|auth|functions)\//.test(u)) { res.writeHead(200, { 'content-type': 'application/json' }); res.end('[]'); return; }
  const f = path.join(dossier, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(dossier) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(0, '127.0.0.1', () => ok(s)); });

// ── Les lignes de suivi, pas à pas (INVENTÉES, forme de `tiersSuiviRanger`) ─────────────────────────────────────────────
const T = Date.now();
const ligne = (outils, autorise = T - 120000, eteint = 0) => [{ autorise, eteint, outils: { t4: { nom: 'souk', ...outils } }, maj: new Date().toISOString() }];
const PAS = [
  { nom: 's1-autorise', lignes: ligne({}), attendu: { etat: 'autorise', vues: 'fait,ici,attente,attente,attente,attente' } },
  { nom: 's2-page', lignes: ligne({ pageLue: T - 60000, parcours: { etat: 'marche', etape: 0, nEtapes: 1, id: 'decouvrir', lus: 0, vus: 0, debut: T - 70000 } }), attendu: { etat: 'marche', vues: 'fait,fait,ici,attente,attente,attente' } },
  { nom: 's3-comptes', lignes: ligne({ pageLue: T - 30000, range: T - 30000, comptes: 2, parcours: { etat: 'marche', etape: 1, nEtapes: 3, id: 'comptes', lus: 0, vus: 0, debut: T - 70000 } }), attendu: { etat: 'marche', vues: 'fait,fait,fait,ici,attente,attente', comptes: '2' } },
  { nom: 's4-achats', lignes: ligne({ pageLue: T - 10000, range: T - 10000, comptes: 2, achats: 3, parcours: { etat: 'marche', etape: 2, nEtapes: 3, id: 'achats', lus: 3, vus: 7, debut: T - 70000 } }), attendu: { etat: 'marche', vues: 'fait,fait,fait,ici,attente,attente', achats: '3', total: '7', texte: /3\/7 commandes ouvertes/ } },
  { nom: 's5-fini', lignes: ligne({ pageLue: T - 5000, range: T - 5000, comptes: 2, achats: 7, parcours: { etat: 'fini', etape: 3, nEtapes: 3, id: 'achats', lus: 7, vus: 7, debut: T - 70000, fin: T - 4000 } }), liens: { relies: 4, liens: 5, ambigus: [{ id: 'email_track_x', raison: 'identite-deux-achats' }], passu: false },
    attendu: { etat: 'fini', vues: 'fait,fait,fait,fait,fait,fait', neuf: ['achats', 'emails', 'fini'], aVerifier: '1', sous: /lu .*2 comptes · 7 achats/ } },
  { nom: 's6-erreur', lignes: ligne({ pageLue: T - 5000, comptes: 2, achats: 7, erreur: 'session' }), attendu: { erreur: 'session', geste: 'session' } },
  { nom: 's7-passu', lignes: null, resume: { lignes: 1, comptes: 2, achats: 7 }, attendu: { etat: 'passu', vues: 'passu,passu,passu,passu,passu,passu' } },
];

const lire = (page) => page.evaluate(() => {
  const g = document.querySelector('[data-outil-suivi]');
  if (!g) return null;
  const items = [...g.querySelectorAll('[data-os-etape]')];
  const rect = (x) => { const q = x.getBoundingClientRect(); return { x: Math.round(q.left), y: Math.round(q.top), w: Math.round(q.width), h: Math.round(q.height) }; };
  return { etat: g.getAttribute('data-outil-etat'), erreur: g.getAttribute('data-outil-erreur'), faits: g.getAttribute('data-outil-faits'),
    vues: items.map((x) => x.getAttribute('data-os-vue')).join(','), neuf: items.filter((x) => x.getAttribute('data-os-neuf') === '1').map((x) => x.getAttribute('data-os-etape')),
    comptes: (g.querySelector('[data-os-etape="comptes"]') || { getAttribute: () => null }).getAttribute('data-os-n'),
    achats: (g.querySelector('[data-os-etape="achats"]') || { getAttribute: () => null }).getAttribute('data-os-n'),
    total: (g.querySelector('[data-os-etape="achats"]') || { getAttribute: () => null }).getAttribute('data-os-total'),
    geste: (g.querySelector('[data-outil-geste]') || { getAttribute: () => null }).getAttribute('data-outil-geste'),
    aVerifier: (g.querySelector('[data-outil-averifier]') || { getAttribute: () => null }).getAttribute('data-outil-averifier'),
    sous: (g.querySelector('[data-outil-sous]') || {}).textContent || '', texte: g.textContent,
    // Le CENTRE de chaque rond (une coche qui apparaît est mise à l'échelle pendant son animation : ses bords bougent, pas son centre).
    rects: items.map((x) => { const r = rect(x.querySelector('.n-os-rond')); return { x: Math.round(r.x + r.w / 2), y: Math.round(r.y + r.h / 2) }; }),
    rangees: [...g.querySelectorAll('[data-outil-ouvrir], [data-outil-geste]')].map((x) => rect(x)).filter((r) => r.h > 0 && r.h < 44),
    deborde: document.documentElement.scrollWidth > window.innerWidth + 1,
    couleurs: items.map((x) => getComputedStyle(x.querySelector('.n-os-rond')).backgroundColor).concat(items.map((x) => getComputedStyle(x.querySelector('.n-os-libelle')).color)),
    anim: getComputedStyle((g.querySelector('[data-os-vue="ici"] .n-os-rond') || g.querySelector('.n-os-rond'))).animationName };
});
// Teinte d'une couleur rgb() : orange (15–45°) ou violet (255–300°) saturés ⇒ refusés.
const teinteInterdite = (c) => { const m = String(c).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/); if (!m) return false; const [r, g, b] = m.slice(1, 4).map((x) => x / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.15) return false; const l = (mx + mn) / 2; const s = d / (1 - Math.abs(2 * l - 1)); if (s < 0.35) return false;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return (h >= 15 && h <= 45) || (h >= 255 && h <= 300); };

async function scenario(nav, port, larg, theme, { captures }) {
  const tel = larg < 700;
  const ctx = await nav.newContext(Object.assign({ viewport: { width: larg, height: tel ? 844 : 1000 }, locale: 'fr-FR' }, tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e && e.message)));
  await page.goto(`http://127.0.0.1:${port}/?theme=${theme === 'clair' ? 'light' : 'dark'}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__pret === true, null, { timeout: 15000 }).catch(() => {});
  const nom = `${larg}-${theme}`;
  dit((await lire(page)) === null, `${nom} S1 · rien lu ⇒ aucune carte (jamais une carte vide)`);
  for (const p of PAS) {
    await page.evaluate((x) => window.__poser({ lignes: x.lignes, resume: x.resume, liens: x.liens }), { lignes: p.lignes, resume: p.resume || { lignes: 1, comptes: 0, achats: 0 }, liens: p.liens });
    await page.waitForTimeout(120);
    const v = await lire(page);
    const a = p.attendu;
    const bon = !!v && (!a.etat || v.etat === a.etat) && (!a.vues || v.vues === a.vues) && (!a.comptes || v.comptes === a.comptes) && (!a.achats || v.achats === a.achats) && (!a.total || v.total === a.total)
      && (!a.texte || a.texte.test(v.texte)) && (!a.erreur || v.erreur === a.erreur) && (!a.geste || v.geste === a.geste) && (!a.aVerifier || v.aVerifier === a.aVerifier) && (!a.sous || a.sous.test(v.sous))
      && (!a.neuf || a.neuf.every((k) => v.neuf.includes(k)));
    dit(bon, `${nom} ${p.nom} · ${a.vues || a.erreur || ''}`, v && { etat: v.etat, vues: v.vues, neuf: v.neuf, comptes: v.comptes, achats: v.achats, total: v.total, erreur: v.erreur, geste: v.geste, aVerifier: v.aVerifier, sous: v.sous });
    if (p.nom === 's5-fini' && v) {
      const tops = v.rects.map((r) => r.y), lefts = v.rects.map((r) => r.x);
      if (tel) dit(tops.every((y, i) => i === 0 || y > tops[i - 1]) && Math.max(...lefts) - Math.min(...lefts) <= 2, `${nom} V · téléphone : une frise verticale`, v.rects);
      else dit(Math.max(...tops) - Math.min(...tops) <= 2 && lefts.every((x, i) => i === 0 || x > lefts[i - 1]), `${nom} V · ordinateur : six étapes sur une ligne`, v.rects);
      dit(!v.deborde && v.rangees.length === 0, `${nom} V · aucune page plus large que l’écran, rangées ≥ 44 px`, { deborde: v.deborde, petites: v.rangees });
      dit(!v.couleurs.some(teinteInterdite), `${nom} V · ni orange ni violet`, v.couleurs);
    }
    if (p.nom === 's4-achats' && v) dit(v.anim && v.anim !== 'none', `${nom} V · l’étape en cours bat`, v.anim);
    if (captures) { await page.waitForTimeout(500); await page.screenshot({ path: path.join(SHOTS, `${nom}-${p.nom}.png`), fullPage: true }); }
  }
  dit(!erreurs.length, `${nom} · aucune erreur de page`, erreurs);
  await ctx.close();
  // Mouvement réduit : rien ne bat ni ne tourne.
  const ctx2 = await nav.newContext({ viewport: { width: larg, height: 900 }, reducedMotion: 'reduce' });
  const p2 = await ctx2.newPage();
  await p2.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' });
  await p2.waitForFunction(() => window.__pret === true, null, { timeout: 15000 }).catch(() => {});
  await p2.evaluate((x) => window.__poser({ lignes: x, resume: { lignes: 1 } }), PAS[3].lignes);
  await p2.waitForTimeout(120);
  const v2 = await lire(p2);
  dit(!!v2 && v2.anim === 'none', `${nom} V · mouvement réduit ⇒ aucune animation`, v2 && v2.anim);
  await ctx2.close();
}

// ── Le reçu ─────────────────────────────────────────────────────────────────────
const RECU = {
  cle: 'tx:9200000001',
  achats: {
    'tx:9200000001': { cle: 'tx:9200000001', tx: '9200000001', items: ['8200000001'], titre: 'Paire banc Souk 42', prixC: 2563, devise: 'EUR', statut: 'Colis en route', compte: 'acheteur_banc_vt', compteId: '42000001', suivi: 'MR00000091', vuLe: '2026-12-05T10:00:00Z' },
    'tx:9200000002': { cle: 'tx:9200000002', tx: '9200000002', items: ['8200000002'], titre: 'Paire banc incertaine', prixC: 2600, montantIncertain: true, devise: 'EUR', statut: 'Paiement validé', compte: 'acheteur_banc_vt', compteId: '42000001' },
  },
  emails: { achats: [{ id: 'email_achat_banc1', tx: '9200000001', at: '2026-12-01T09:00:00Z' }], rembs: [],
    tracks: [{ id: 'email_track_banc1', suivi: 'MR00000091', code: 'AB12CD', limite: '2026-12-12', status: 'available', lieu: 'RELAIS BANC, 1 RUE DU BANC', carrier: 'mondialrelay', at: '2026-12-06T08:00:00Z' }] },
};
async function recu(nav, port, { captures }) {
  const ctx = await nav.newContext({ viewport: { width: 800, height: 600 } });
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e && e.message)));
  await page.goto(`http://127.0.0.1:${port}/recu.html`, { waitUntil: 'load' });
  const pret = await page.waitForFunction(() => window.__pretRecu === true, null, { timeout: 30000 }).then(() => true, () => false);
  if (!pret) { dit(false, 'R · la page du reçu ne se charge pas', erreurs); await ctx.close(); return; }
  const texteDe = async (cle, nom) => {
    const r = await page.evaluate((c) => window.__recu(c), { ...RECU, cle });
    const pdf = path.join(SHOTS, `recu-${nom}.pdf`);
    fs.writeFileSync(pdf, Buffer.from(r.b64, 'base64'));
    const txt = cp.spawnSync('pdftotext', ['-layout', pdf, '-'], { encoding: 'utf8' }).stdout || '';
    if (captures) cp.spawnSync('pdftoppm', ['-png', '-r', '110', '-singlefile', pdf, path.join(SHOTS, `recu-${nom}`)]);
    return { txt: txt.replace(/\s+/g, ' '), o: r.o, relies: r.relies };
  };
  const a = await texteDe('tx:9200000001', 'souk');
  dit(/ce n.est pas la facture de Vinted/.test(a.txt) && /lues sur Souk/.test(a.txt), 'R · le reçu dit « établi par VRM d’après tes données lues sur Souk — ce n’est pas la facture de Vinted »', a.txt.slice(-400));
  dit(/N° de transaction Vinted 9200000001/.test(a.txt) && /Article Vinted 8200000001/.test(a.txt) && /25,63 €/.test(a.txt), 'R · n° de transaction, article, montant sûr', a.txt.slice(0, 600));
  dit(/E-mails Vinted reliés : 2/.test(a.txt) && a.relies === 1, 'R · « E-mails Vinted reliés : 2 » (reçu + colis du MÊME achat, par n° de transaction et de suivi)', [a.relies, a.txt.slice(-300)]);
  dit(/Compte acheteur acheteur_banc_vt/.test(a.txt), 'R · le compte d’achat Souk', a.txt.slice(0, 600));
  const b = await texteDe('tx:9200000002', 'incertain');
  dit(/Montant payé \(TTC\) —/.test(b.txt) && !/26,00/.test(b.txt), 'R · montant incertain ⇒ « — », jamais un montant deviné', b.txt.slice(0, 600));
  dit(!erreurs.length, 'R · aucune erreur de page', erreurs);
  await ctx.close();
}

// ── Le panneau de l'extension (le VRAI vrm-badge.js + vrm-ui.js sur une fausse page vinted.fr ; `tiers` répond comme `tiersCarte`) ──
const EXT = path.join(RACINE, 'vinted-sync-extension');
async function panneau(nav, larg, { captures }) {
  const tel = larg < 700, nom = `panneau-${larg}`;
  const ctx = await nav.newContext(Object.assign({ locale: 'fr-FR', viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 900 } }, tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (x) => erreurs.push(String(x).slice(0, 200)));
  const LOGO = fs.readFileSync(path.join(EXT, 'logo-vrm-96.png'));
  await pg.route('**/*', (r) => /logo-vrm-96\.png/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'image/png', body: LOGO }) : r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff"><main style="height:2000px">Vinted</main></body></html>' }));
  await pg.goto('https://www.vinted.fr/catalog');
  const T0 = Date.now();
  const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.578.0', code: '5.578.0', vrm: { ok: true, connecte: true, email: 'banc@exemple.test', cloisonne: true },
    site: { id: '111', nom: 'shop_banc', choix: 'oui', jauge: { h: 4, maxH: 50, j: 20, maxJ: 200, complet: true }, favoris: null }, secu: { niveau: 'ok', texte: '' }, toutArrete: false, flux: { okAt: T0 - 60000 }, liens: [], capteCoupe: false };
  const LISTES = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_banc' }, offres: [], annonces: { lu: T0, aConfirmer: false, total: 0, liste: [], toutes: [], nTous: 0, statuts: {} }, automatisations: null, notifications: { vu: T0, liste: [] }, ventes: { lu: T0, total: 0, liste: [] }, messages: { lu: T0, liste: [] }, autres: null };
  const TIERS = { ok: true, sait: true, on: true, pages: 3, vu: T0 - 60000, import: 'oui', achats: 3, comptes: 2, parcours: { etat: 'marche', etape: 2, nEtapes: 3, lus: 3, vus: 7, code: 't4' },
    suivi: { autorise: T0 - 600000, outils: { t3: { pageLue: T0 - 86400000, comptes: 4, achats: 12, parcours: { etat: 'fini', fin: T0 - 86000000 } }, t4: { pageLue: T0 - 20000, comptes: 2, achats: 3, parcours: { etat: 'marche', etape: 2, nEtapes: 3, id: 'achats', lus: 3, vus: 7, debut: T0 - 70000 } } } } };
  await pg.evaluate(({ e, js, ui, L, TI }) => {
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow; Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = { runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
      sendMessage: (msg, cb) => { let rep = { ok: true };
        if (msg.action === 'etat') rep = copie(e); else if (msg.action === 'carteListes') rep = copie(L); else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
        else if (msg.action === 'tiers') rep = copie(TI);
        setTimeout(() => cb && cb(rep), 0); } },
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
    const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u);
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: ETAT, js: fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8'), ui: fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8'), L: LISTES, TI: TIERS });
  await pg.waitForTimeout(300);
  const clic = async (sel) => { await pg.evaluate((x) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(x); if (b) b.click(); }, sel); await pg.waitForTimeout(350); };
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (tel) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(500);
  if (tel) await clic('[data-vx-plus]');
  await clic('[data-onglet-b="parametres"]');
  await pg.waitForTimeout(700);
  const v = await pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const z = r.querySelector('[data-tiers-panneau]'); if (!z) return null; z.scrollIntoView({ block: 'center' });
    const s = [...z.querySelectorAll('[data-tt-suivi]')];
    return { suivis: s.map((x) => x.getAttribute('data-tt-suivi')), etats: s[0] ? [...s[0].querySelectorAll('[data-tt-su]')].map((x) => x.getAttribute('data-tt-su-etat')).join(',') : '', texte: z.innerText.replace(/\s+/g, ' '),
      lancer: z.querySelectorAll('[data-tt-pc="lancer"]').length, deborde: z.scrollWidth > z.clientWidth + 1 }; });
  dit(!!v && v.suivis.join() === 't4' && v.etats === 'fait,fait,fait,ici,attente' && /3\/7/.test(v.texte), `${nom} · panneau : UN suivi (l’outil qui lit), étapes sur les vrais événements, « 3/7 »`, v);
  dit(!!v && !/kops|v-?tools/i.test(v.texte) && !v.deborde && !erreurs.length, `${nom} · panneau : aucun nom d’outil, rien ne déborde, aucune erreur`, [v && v.texte, erreurs]);
  if (captures) { await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(SHOTS, `${nom}.png`) }); }
  await ctx.close();
}

async function tout({ mutation = null, captures = true } = {}) {
  const dossier = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'banc-suivi-outil-'));
  try {
    try { await construire(dossier, mutation); } catch (e) { dit(false, 'construction (le composant ou la règle manque ?)', String(e && e.message).slice(0, 300)); return; }
    const srv = await servir(dossier); const port = srv.address().port;
    const nav = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--no-sandbox'] });
    try {
      for (const larg of (mutation ? [1512] : LARGEURS)) for (const theme of (mutation ? ['sombre'] : THEMES)) await scenario(nav, port, larg, theme, { captures });
      await recu(nav, port, { captures });
      if (!mutation) for (const larg of LARGEURS) await panneau(nav, larg, { captures });
    } finally { await nav.close(); srv.close(); }
  } finally { fs.rmSync(dossier, { recursive: true, force: true }); }
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  await tout();
  console.log(rouges ? `✗ banc suivi-outil : ${rouges} rouge(s), ${verts} vert(s)` : `✓ banc suivi-outil : ${verts} vérifications, captures dans ${SHOTS}`);
  if (rouges) process.exit(1);
  if (!process.argv.includes('--mutations')) return;
  let r = 0; const noms = Object.keys(MUTATIONS);
  for (const m of noms) {
    const avant = rouges; muet = true;
    await tout({ mutation: m, captures: false });
    muet = false;
    if (rouges > avant) { r++; console.log(`  ✓ mutation « ${m} » ⇒ rouge`); } else console.log(`  ✗ mutation « ${m} » ⇒ VERT`);
  }
  console.log(r === noms.length ? `✓ ${r}/${noms.length} mutations rouges` : `✗ ${r}/${noms.length} mutations rouges`);
  if (r !== noms.length) process.exit(1);
})().catch((e) => { console.log('✗ banc suivi-outil : ' + (e && e.stack || e)); process.exit(1); });
