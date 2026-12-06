'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LIEN POUR TON AIDE » (1er déc., Julien : « quand j'ouvre le lien, je retrouve des bordereaux et des
//  codes, je ne comprends rien ») — 390 px tactile ET 1512 px, clair ET sombre, données INVENTÉES.
//  La page de l'aide reçoit ce que la VRAIE route du serveur rend (api/_lib/lien-aide.js `routeLienAide`,
//  EXÉCUTÉE ici dans Node sur une photo de Ma journée qui porte TOUT ce qui ne doit pas sortir : montants, même
//  glissés dans un titre, messages, comptes, acheteur, adresse, photo d'un hôte étranger) — CLAUDE.md §4.10.
//   aide        : « Bonjour ! », deux missions comptées (7 · 3), une carte par colis (photo PUBLIQUE seulement,
//                 N° en plaque, titre, « Imprimer le bordereau » par la route du lien), UN « Imprimer tous les
//                 bordereaux » (les 5 lus et assemblés en un PDF), une carte PAR POINT (3 colis, 2 points),
//                 code en grand, QR seulement s'il est hébergé ; AUCUN montant, message, compte ni adresse
//                 d'acheteur, ni dans le texte ni dans le HTML ; aucun champ de saisie ;
//   aide-rien   : « Tout est fait, merci ! » ;  aide-fin (404) : « Ce lien n'est plus actif » ;
//   aide-panne  : « — » et la raison, « Réessayer » ;
//   reglage     : une phrase, LE bouton « Créer un lien », puis le lien COURT (« …1zs »), Copier · Partager · QR
//                 (QR dessiné ici), « Actif jusqu'à … · ouvert 0 fois », « Couper le lien » SANS confirmation
//                 (un toucher = révoqué), « Voir ce que voit ton aide » (la même page, sans impression) ;
//   reglage-actif : le lien actif retrouvé par la liste du serveur (son jeton), sans rien recréer.
//  Partout : rien ne déborde, cibles ≥ 44 px au doigt, aucun NaN / undefined, ≤ 1 bouton plein, aucune erreur.
//  SHOTS=<dossier> : les captures (à REGARDER, §6.2).
//  MUTATION=aide-montant | aide-photo-libre | aide-message : la liste blanche réaffaiblie ⇒ le banc ROUGIT.
// ════════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = process.env.RACINE_BANC || path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
const { chromium } = require(path.join(NM, 'playwright'));
const PORT = Number(process.env.BANC_PORT) || (4700 + Math.floor(Math.random() * 800));
const SHOTS = process.env.SHOTS || '';
const MUTATION = process.env.MUTATION || '';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? '  → ' + JSON.stringify(d).slice(0, 600) : ''}`); };

// La liste blanche réaffaiblie (une seule règle à la fois) — appliquée à la COPIE du serveur ET au harnais.
const MUTATIONS = {
  'aide-montant': ['src/lienAideProjection.js', ".replace(SANS_MONTANT, '')", ''],
  'aide-photo-libre': ['src/lienAideProjection.js', 'return PHOTO_OK.test(t) ? t : \'\';', "return /^https:/.test(t) ? t : '';"],
  'aide-message': ['src/lienAideProjection.js', 'photo: photoPublique(e && e.photo),\n  }));', 'photo: photoPublique(e && e.photo), message: e && e.message,\n  }));'],
};
const lireMute = (rel) => { let s = fs.readFileSync(path.join(RACINE, rel), 'utf8'); const m = MUTATIONS[MUTATION]; if (m && m[0] === rel) { if (!s.includes(m[1])) { console.error('mutation introuvable'); process.exit(2); } s = s.replace(m[1], m[2]); } return s; };

// ── Données INVENTÉES : tout ce qui ne doit jamais sortir est là ──
const UID = 'u-vendeur-invente';
const now = Date.now();
const jour = (d) => { const x = new Date(now + d * 86400000); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const MOD = ['Nike Air Max 90 blanche', 'Adidas Samba OG noire', 'New Balance 550 crème', 'Asics Gel-1130 argent', 'Salomon XT-6 grise', 'Nike Dunk Low panda', 'Asics Gel-Kayano 14 crème avec un titre vraiment très long pour voir la coupe'];
const TEINTES = ['d9d4cb', '2b2b2e', 'efe6d2', 'c9ced4', '8d9198', 'f2f2f2', 'e8dcc8'];
const PHOTO = { v: 2, uid: UID, at: now - 4 * 60000, nEnvoyer: 7, nRetirer: 3, nAVerifier: 0, nePasPoster: 0,
  envoyer: Array.from({ length: 7 }, (_, i) => ({
    titre: `${MOD[i]} taille ${39 + i}${i === 1 ? ' — 120 €' : i === 2 ? ' €85' : ''}`, numero: i === 6 ? 'B230' : String(118 + i * 7),
    compte: 'boutique_au_nom_vraiment_tres_long', plateforme: i === 5 ? 'ebay' : 'vinted', tx: String(62000 + i), prix: 60 + i, montant: 99, benefice: 41,
    pdf: i < 5 ? [`email_bord_${62000 + i}`] : [], jour: jour(i === 0 ? 0 : 1 + (i % 3)), heure: i % 2 ? '12:00' : '', trNom: ['Mondial Relay', 'Vinted Go', 'Chronopost', 'Colissimo'][i % 4],
    acheteur: 'pseudo_acheteur_invente', adresse: '12 rue Inventée', message: 'Coucou, merci pour ta commande secrète', dernierMessage: 'Message privé inventé',
    photo: i === 4 ? `https://pirate.exemple.test/p${i}.png?prix=120` : i === 6 ? 'data:image/png;base64,AAAA' : `https://images1.vinted.net/t/banc_${i}/f800/170000000${i}.jpeg?s=inventee`,
  })),
  retirer: [
    { titre: 'Asics Gel-Kayano 14 crème', lieu: 'Relais Pressing du Marché, 4 place Inventée, 75011 Paris', code: 'AB12CD', qr: 'https://qr.exemple.test/code-AB12CD.svg', transporteur: 'Mondial Relay', limite: jour(1), compte: 'acheteur_x', prix: 70, message: 'Message privé inventé' },
    { titre: 'New Balance 2002R grise', lieu: 'Relais Pressing du Marché, 4 place Inventée, 75011 Paris', code: '583921', transporteur: 'Mondial Relay', limite: jour(3) },
    { titre: 'Nike Cortez blanche', lieu: 'Locker Vinted Go — Gare Inventée', code: '7741', transporteur: 'Vinted Go', limite: jour(5) },
  ], aVerifier: [{ titre: 'à vérifier', code: '9999' }] };
const INTERDIT = /€|\$|£|\beuros?\b|boutique_au_nom|pseudo_acheteur|12 rue Inventée|Coucou|Message privé|pirate\.exemple|acheteur_x|benefice|montant|"prix"|data:image\/png;base64,AAAA/i;

async function serveur() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-lien-aide-'));
  fs.mkdirSync(path.join(dir, 'api', '_lib'), { recursive: true }); fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  fs.writeFileSync(path.join(dir, 'api', '_lib', 'lien-aide.js'), lireMute('api/_lib/lien-aide.js'));
  fs.writeFileSync(path.join(dir, 'src', 'lienAideProjection.js'), lireMute('src/lienAideProjection.js'));
  const L = await import(pathToFileURL(path.join(dir, 'api', '_lib', 'lien-aide.js')).href);
  const rows = new Map();
  const depot = {
    async lire(id) { const r = rows.get(id); return r ? JSON.parse(JSON.stringify(r)) : null; },
    async listerDe(owner) { return [...rows.values()].filter((r) => r.owner === owner).map((r) => JSON.parse(JSON.stringify(r))); },
    async inserer(row) { rows.set(row.id, JSON.parse(JSON.stringify(row))); return true; },
    async modifier(id, owner, data) { const r = rows.get(id); if (r && r.owner === owner) r.data = JSON.parse(JSON.stringify(data)); return true; },
    async pdf() { return null; },
  };
  const auth = { async utilisateur(j) { return j === 'jeton-vendeur' ? { id: UID } : null; } };
  const R = (o) => L.routeLienAide({ cle: 'cle-de-banc-inventee-' + 'z'.repeat(40), depot, auth, maintenant: now, ...o });
  const servir = async (photo) => { const c = await R({ methode: 'POST', jeton: 'jeton-vendeur', corps: { action: 'creer', projection: photo } }); const g = await R({ methode: 'GET', query: { t: c.body.jeton } }); return g.body; };
  return { plein: await servir(PHOTO), rien: await servir({ v: 2, uid: UID, at: now, envoyer: [], retirer: [], nEnvoyer: 0, nRetirer: 0 }), dir };
}

function batir(dirMute) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-lien-aide-b-'));
  const plug = path.join(out, 'plug.cjs');
  fs.writeFileSync(plug, `const fs = require('fs'); module.exports = { name: 'mutation', setup(b) { b.onLoad({ filter: /src[\\\\/]lienAideProjection\\.js$/ }, () => ({ contents: fs.readFileSync(${JSON.stringify(path.join(dirMute, 'src', 'lienAideProjection.js'))}, 'utf8'), loader: 'js' })); } };`);
  const script = path.join(out, 'b.cjs');
  fs.writeFileSync(script, `require(${JSON.stringify(path.join(NM, 'esbuild'))}).build({ entryPoints: [${JSON.stringify(path.join(RACINE, 'scripts/bancs/lien-aide/harnais.jsx'))}], bundle: true, outdir: ${JSON.stringify(out)}, entryNames: 'h', jsx: 'automatic', loader: { '.js': 'jsx', '.woff2': 'empty', '.woff': 'empty', '.svg': 'dataurl', '.png': 'dataurl' }, nodePaths: [${JSON.stringify(NM)}], define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env.DEV': 'false' }, plugins: [require(${JSON.stringify(plug)})], external: ['/brands/*', '/fonts/*'], logLevel: 'error' }).catch((e) => { console.error(e); process.exit(1); });`);
  execFileSync(process.execPath, [script], { stdio: 'inherit' });
  return out;
}

const MESURE = (tel) => {
  const vis = (e) => { if (!e.getClientRects().length) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none'; };
  const texte = document.body.innerText || '';
  const petits = tel ? [...document.querySelectorAll('button, a[href], input, select, textarea, summary')].filter(vis).filter((b) => b.getBoundingClientRect().height < 43.5 && b.getBoundingClientRect().width > 0).map((b) => (b.textContent || b.getAttribute('aria-label') || b.tagName).trim().slice(0, 24)) : [];
  const deborde = document.documentElement.scrollWidth > innerWidth + 1;
  const cartes = [...document.querySelectorAll('.vrm-lav-colis, .vrm-lav-point, .vrm-lav-mission, .vrm-lar-carte, .vrm-lav-billet-code')].filter(vis);
  const sortent = cartes.filter((c) => { const r = c.getBoundingClientRect(); return [...c.querySelectorAll('*')].filter(vis).some((x) => { const q = x.getBoundingClientRect(); return q.width > 0 && (q.right > r.right + 1.5 || q.left < r.left - 1.5); }); }).map((c) => c.className).slice(0, 3);
  const pleins = [...document.querySelectorAll('[data-n-variante="plein"]')].filter(vis).length;
  const mauvais = /\bNaN\b|\bundefined\b|Invalid Date|\[object Object\]/.exec(texte);
  return { petits, deborde, sortent, pleins, mauvais: mauvais ? mauvais[0] : '' };
};

const SVG_PAIRE = (teinte) => `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" fill="#${teinte}"/><path d="M28 150c30-6 52-30 72-52 10 14 30 22 52 24 26 2 48 10 58 30v14H28z" fill="#fff" stroke="#1d1d1f" stroke-width="5" stroke-linejoin="round"/><path d="M28 164h182" stroke="#1d1d1f" stroke-width="5"/></svg>`;

(async () => {
  const S = await serveur();
  const dist = batir(S.dir);
  const qrcode = require(path.join(NM, 'qrcode-generator'));
  const qr = (() => { const q = qrcode(0, 'M'); q.addData('CODE-INVENTE-AB12CD'); q.make(); return q.createSvgTag(4, 0); })();
  const { PDFDocument } = require(path.join(NM, 'pdf-lib'));
  const pdf = await (async () => { const d = await PDFDocument.create(); d.addPage([283, 425]); return Buffer.from(await d.save()); })();
  const page0 = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="/h.css"></head><body><script src="/h.js"></script></body></html>';
  const srv = http.createServer((q, r) => {
    const u = q.url.split('#')[0];
    if (u === '/h.js' || u === '/h.css') { const f = path.join(dist, u.slice(1)); r.writeHead(200, { 'content-type': u.endsWith('.js') ? 'text/javascript' : 'text/css' }); r.end(fs.existsSync(f) ? fs.readFileSync(f) : ''); return; }
    if (u.startsWith('/__projection')) { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(/rien=1/.test(u) ? S.rien : S.plein)); return; }
    if (u === '/__photo') { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(PHOTO)); return; }
    if (u === '/__bordereau') { r.writeHead(200, { 'content-type': 'application/pdf' }); r.end(pdf); return; }
    r.writeHead(200, { 'content-type': 'text/html' }); r.end(page0);
  }).listen(PORT, '127.0.0.1');
  dit(S.plein && S.plein.ok && !INTERDIT.test(JSON.stringify(S.plein.projection)), 'la VRAIE route du serveur (exécutée ici) ne rend aucun montant, message, compte, acheteur, adresse ni photo étrangère', JSON.stringify(S.plein.projection).match(INTERDIT));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const themes = (process.env.THEMES || 'clair,sombre').split(',');
  try {
    for (const [w, hh, tel] of [[390, 844, true], [1512, 900, false]]) for (const theme of themes) {
      const tag = `${w}/${theme}`;
      const ctx = await nav.newContext({ viewport: { width: w, height: hh }, hasTouch: tel, isMobile: tel, deviceScaleFactor: tel ? 2 : 1, locale: 'fr-FR', timezoneId: 'Europe/Paris' });
      await ctx.route(/^https:\/\/images1\.vinted\.net\//, (rt) => { const i = Number((/banc_(\d)/.exec(rt.request().url()) || [0, 0])[1]); rt.fulfill({ status: 200, contentType: 'image/svg+xml', body: SVG_PAIRE(TEINTES[i % TEINTES.length]) }); });
      await ctx.route(/^https:\/\/qr\.exemple\.test\//, (rt) => rt.fulfill({ status: 200, contentType: 'image/svg+xml', body: qr }));
      await ctx.route(/^https:\/\/pirate\.exemple\.test\//, (rt) => { window_pirate++; rt.fulfill({ status: 200, contentType: 'image/svg+xml', body: SVG_PAIRE('ff0000') }); });
      let window_pirate = 0;
      const erreurs = [];
      const ouvrir = async (scene) => {
        const p = await ctx.newPage();
        p.on('pageerror', (e) => erreurs.push(scene + ': ' + String(e).slice(0, 200)));
        await p.goto(`http://127.0.0.1:${PORT}/#${scene}${theme === 'sombre' ? '-sombre' : ''}`);
        await p.waitForFunction(() => window.__pret, null, { timeout: 15000 });
        await p.waitForTimeout(300);
        return p;
      };
      const capture = async (p, nom, pleine = false) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, `${nom}-${w}-${theme}.png`), fullPage: pleine }); } };
      const forme = async (p, quoi) => { const m = await p.evaluate(MESURE, tel); dit(!m.deborde && !m.sortent.length && !m.petits.length && !m.mauvais && m.pleins <= 1, `${tag} ${quoi} : rien ne déborde, rien ne sort d'une carte, cibles ≥ 44 px, ≤ 1 bouton plein, aucun NaN`, m); };

      // ── la page de l'aide ──
      { const p = await ouvrir('aide');
        await p.waitForSelector('[data-vue-lien-aide="ok"]', { timeout: 5000 }).catch(() => {});
        await p.waitForTimeout(300);
        const v = await p.evaluate(() => ({
          t: document.body.innerText, html: document.body.innerHTML, h1: (document.querySelector('.vrm-lav-tete h1') || {}).textContent,
          missions: [...document.querySelectorAll('[data-aide-mission]')].map((m) => m.getAttribute('data-aide-mission') + ':' + m.getAttribute('data-aide-n')),
          tuiles: [...document.querySelectorAll('[data-aide-mission]')].map((m) => m.innerText.replace(/\s+/g, ' ').trim()),
          env: [...document.querySelectorAll('[data-aide-envoyer]')].map((e) => e.getAttribute('data-aide-envoyer')),
          plaques: [...document.querySelectorAll('[data-aide-envoyer] .n-plaque')].map((e) => e.textContent),
          photos: [...document.querySelectorAll('.vrm-lav-photo img')].map((i) => i.getAttribute('src')),
          bord: [...document.querySelectorAll('a[data-aide-bordereau]')].map((a) => a.getAttribute('href')), sansBord: document.querySelectorAll('[data-aide-sans-bordereau]').length,
          tout: (document.querySelector('[data-aide-tout-imprimer]') || {}).getAttribute ? document.querySelector('[data-aide-tout-imprimer]').getAttribute('data-aide-tout-imprimer') : null,
          points: [...document.querySelectorAll('[data-aide-point]')].map((x) => x.getAttribute('data-aide-point') + ':' + x.querySelector('.vrm-lav-point-txt b').textContent),
          adresse: (document.querySelector('.vrm-lav-point-txt span') || {}).textContent,
          codes: [...document.querySelectorAll('[data-aide-retirer]')].map((x) => x.getAttribute('data-aide-code')),
          qrs: document.querySelectorAll('img[data-aide-qr]').length, champs: document.querySelectorAll('input, textarea, select').length,
          codeTaille: (() => { const c = document.querySelector('[data-aide-code-grand]'); return c ? parseFloat(getComputedStyle(c).fontSize) : 0; })(),
        }));
        dit(v.h1 === 'Bonjour !' && /Voici ce qu'il y a à faire aujourd'hui/.test(v.t), `${tag} l'aide est accueillie : « Bonjour ! Voici ce qu'il y a à faire aujourd'hui »`, v.h1);
        dit(v.missions.join() === 'envoyer:7,retirer:3' && v.tuiles.join('|') === '7 colis à préparer et envoyer|3 colis à retirer au relais' && !/Préparer et envoyer 7|Retirer 3/.test(v.t), `${tag} deux missions comptées (7 · 3), chaque nombre écrit UNE fois`, { m: v.missions, t: v.tuiles });
        dit(!INTERDIT.test(v.t) && !INTERDIT.test(v.html) && v.champs === 0, `${tag} AUCUN montant, message, compte, acheteur ni adresse d'acheteur — ni dans le texte, ni dans le HTML ; aucun champ`, (v.t.match(INTERDIT) || v.html.match(INTERDIT) || [])[0]);
        dit(v.env.length === 7 && v.plaques.join() === 'N°118,N°125,N°132,N°139,N°146,N°153,N°B230', `${tag} une carte par colis, le N° en plaque, tel quel (B230 compris)`, v.plaques);
        dit(v.photos.length === 5 && v.photos.every((s) => /^https:\/\/images1\.vinted\.net\//.test(s)) && window_pirate === 0, `${tag} la photo de l'article : seulement l'image PUBLIQUE de Vinted (l'hôte étranger et le data: écartés, jamais chargés)`, { photos: v.photos, pirate: window_pirate });
        dit(v.bord.length === 5 && v.bord.every((h) => /mode=lien-aide&t=.+&bord=email\\?_bord\\?_6200\d$/.test(h)) && v.sansBord === 2 && v.tout === '5', `${tag} « Imprimer le bordereau » par la route du lien (5), « pas encore prêt » sinon (2), UN « Imprimer tous les bordereaux »`, v);
        dit(v.points.join('|') === '2:Relais Pressing du Marché|1:Locker Vinted Go' && v.adresse === '4 place Inventée, 75011 Paris', `${tag} un point = une carte : 2 points pour 3 colis, nom et adresse séparés`, v.points);
        dit(v.codes.join() === 'AB12CD,583921,7741' && v.qrs === 1 && v.codeTaille >= 28, `${tag} chaque code de retrait en GRAND (≥ 28 px), le QR seulement quand il est vrai (1)`, { codes: v.codes, qrs: v.qrs, taille: v.codeTaille });
        await capture(p, 'aide'); await capture(p, 'aide-entiere', true); await forme(p, 'page de l\'aide');
        const avant = await p.evaluate(() => window.__appels.length);
        await p.click('[data-aide-tout-imprimer]');
        await p.waitForFunction(() => window.__ouvertes.length && /^blob:/.test(window.__ouvertes[0].location.href), null, { timeout: 15000 }).catch(() => {});
        const im = await p.evaluate((a) => ({ bords: window.__appels.slice(a).filter((x) => /&bord=/.test(x.url)).length, href: window.__ouvertes[0] && window.__ouvertes[0].location.href, txt: (document.querySelector('[data-n-resultat]') || {}).textContent || '' }), avant);
        dit(im.bords === 5 && /^blob:/.test(im.href || '') && /5 bordereaux prêts/.test(im.txt), `${tag} « Imprimer tous les bordereaux » : les 5 lus par la route du lien, assemblés en UN PDF ouvert d'un toucher`, im);
        await p.close(); }
      { const p = await ouvrir('aide-rien');
        await p.waitForSelector('[data-aide-rien]', { timeout: 5000 }).catch(() => {});
        const t = await p.evaluate(() => ({ t: document.body.innerText, m: document.querySelectorAll('[data-aide-mission]').length }));
        dit(/Tout est fait, merci !/.test(t.t) && t.m === 0, `${tag} rien à faire ⇒ « Tout est fait, merci ! »`, t.t.slice(0, 200));
        await capture(p, 'aide-rien'); await forme(p, 'rien à faire'); await p.close(); }
      { const p = await ouvrir('aide-fin');
        await p.waitForSelector('[data-lien-aide-fin]', { timeout: 5000 }).catch(() => {});
        const t = await p.evaluate(() => ({ t: document.body.innerText, env: document.querySelectorAll('[data-aide-envoyer]').length }));
        dit(/Ce lien n'est plus actif/.test(t.t) && /Demande-en un nouveau/.test(t.t) && t.env === 0, `${tag} lien expiré ou coupé ⇒ « Ce lien n'est plus actif, demande-en un nouveau », rien d'autre`, t.t.slice(0, 200));
        await capture(p, 'aide-fin'); await forme(p, 'lien fini'); await p.close(); }
      { const p = await ouvrir('aide-panne');
        await p.waitForSelector('[data-lien-aide-panne]', { timeout: 5000 }).catch(() => {});
        const t = await p.evaluate(() => document.body.innerText);
        dit(/—/.test(t) && /Le serveur n'a pas répondu/.test(t) && /Réessayer/.test(t) && !/\b0 colis/.test(t), `${tag} panne ⇒ « — » et la raison, jamais « 0 colis »`, t.slice(0, 200));
        await capture(p, 'aide-panne'); await p.close(); }

      // ── le réglage du vendeur ──
      { const p = await ouvrir('reglage');
        await p.waitForSelector('[data-lien-aide-creer]', { timeout: 5000 }).catch(() => {});
        const a = await p.evaluate(() => ({ t: document.querySelector('[data-lien-aide]').innerText, pq: (document.querySelector('[data-lien-aide-pourquoi]') || {}).textContent || '', plein: [...document.querySelectorAll('[data-n-variante="plein"]')].map((b) => b.textContent) }));
        dit(/Ton aide voit les colis du jour, sans compte\./.test(a.t) && /Aucun montant/.test(a.pq) && !/Aucun montant/.test(a.t) && a.plein.join() === 'Créer un lien', `${tag} réglage : UNE phrase, le détail sous « Pourquoi ? », LE bouton « Créer un lien »`, a);
        await capture(p, 'reglage-avant');
        await p.click('[data-lien-aide-creer]'); await p.waitForSelector('[data-lien-aide-court]', { timeout: 5000 }).catch(() => {});
        const c = await p.evaluate(() => { const cr = window.__appels.find((x) => x.corps && x.corps.action === 'creer'); return { neuf: (document.querySelector('[data-lien-aide-neuf]') || { getAttribute: () => '' }).getAttribute('data-lien-aide-neuf'), court: (document.querySelector('[data-lien-aide-court]') || {}).textContent, t: document.querySelector('[data-lien-aide]').innerText, proj: cr ? JSON.stringify(cr.corps.projection) : '', gestes: ['copier', 'partager', 'qr', 'apercu', 'couper'].filter((g) => document.querySelector(`[data-lien-aide-${g}]`)) }; });
        dit(/\/\?aide=A{22}\.\d{13}\.S{40}1zs$/.test(c.neuf) && /^127\.0\.0\.1:\d+\/\?aide=…1zs$/.test(c.court) && !/A{22}/.test(c.t), `${tag} le lien affiché en COURT (« …1zs »), jamais le mur de caractères`, c);
        dit(c.gestes.join() === 'copier,partager,qr,apercu,couper' && /Actif jusqu'à \S+ \d\d:\d\d · ouvert 0 fois/.test(c.t), `${tag} Copier · Partager · QR, « Actif jusqu'à mercredi 20:54 · ouvert 0 fois », Voir, Couper`, c);
        dit(c.proj && !INTERDIT.test(c.proj), `${tag} ce qui part au serveur est déjà la projection sans montant ni message`, (c.proj.match(INTERDIT) || [])[0]);
        await p.click('[data-lien-aide-qr]'); await p.waitForSelector('[data-lien-aide-qr-image] img', { timeout: 5000 }).catch(() => {});
        const q = await p.evaluate(() => { const i = document.querySelector('[data-lien-aide-qr-image] img'); return i ? { src: /^data:image\/gif/.test(i.src), w: i.getBoundingClientRect().width, presse: document.querySelector('[data-lien-aide-qr]').getAttribute('aria-pressed') } : null; });
        dit(q && q.src && q.w >= 200 && q.presse === 'true', `${tag} le QR du lien, dessiné ici (aucune image externe), à scanner par l'aide`, q);
        await capture(p, 'reglage'); await capture(p, 'reglage-entier', true); await forme(p, 'réglage');
        // Voir ce que voit ton aide : la même page, sans impression.
        await p.click('[data-lien-aide-apercu]'); await p.waitForSelector('[data-aide-apercu]', { timeout: 5000 }).catch(() => {});
        await p.waitForTimeout(400);
        const ap = await p.evaluate(() => { const f = document.querySelector('[data-aide-apercu]'); return f ? { t: f.innerText, html: f.innerHTML, liens: f.querySelectorAll('a[href*="bord="]').length, env: f.querySelectorAll('[data-aide-envoyer]').length, tout: (f.querySelector('[data-aide-tout-imprimer]') || {}).getAttribute ? f.querySelector('[data-aide-tout-imprimer]').getAttribute('aria-disabled') : null } : null; });
        dit(ap && /Bonjour !/.test(ap.t) && ap.env === 7 && ap.liens === 0 && ap.tout === 'true' && !INTERDIT.test(ap.html), `${tag} « Voir ce que voit ton aide » : la même page, en lecture, aucune impression, aucun montant`, ap && { env: ap.env, liens: ap.liens, tout: ap.tout });
        await capture(p, 'reglage-apercu');
        await p.keyboard.press('Escape'); await p.waitForTimeout(450);
        // Couper : UN toucher, aucune confirmation.
        const av = await p.evaluate(() => window.__appels.filter((x) => x.corps && x.corps.action === 'revoquer').length);
        await p.click('[data-lien-aide-couper]');
        await p.waitForSelector('[data-lien-aide-creer]', { timeout: 5000 }).catch(() => {});
        const cp = await p.evaluate((av) => ({ rev: window.__appels.filter((x) => x.corps && x.corps.action === 'revoquer').length - av, creer: !!document.querySelector('[data-lien-aide-creer]'), court: !!document.querySelector('[data-lien-aide-court]'), dialogue: !!document.querySelector('[role="alertdialog"], [role="dialog"][data-confirm]') }), av);
        dit(cp.rev === 1 && cp.creer && !cp.court && !cp.dialogue, `${tag} « Couper le lien » : un toucher, aucune confirmation (on en recrée un d'un toucher), le lien disparaît`, cp);
        await p.close(); }
      { const p = await ouvrir('reglage-actif');
        await p.waitForSelector('[data-lien-aide-court]', { timeout: 5000 }).catch(() => {});
        const v = await p.evaluate(() => ({ court: (document.querySelector('[data-lien-aide-court]') || {}).textContent || '', creer: !!document.querySelector('[data-lien-aide-creer]'), creerAppel: window.__appels.some((x) => x.corps && x.corps.action === 'creer'), anciens: (document.querySelector('[data-lien-aide-anciens]') || { getAttribute: () => '' }).getAttribute('data-lien-aide-anciens') }));
        dit(/…1zs$/.test(v.court) && !v.creer && !v.creerAppel && v.anciens === '1', `${tag} un lien actif est RETROUVÉ (son jeton rendu à son vendeur), rien n'est recréé ; les anciens liens repliés`, v);
        await capture(p, 'reglage-actif'); await forme(p, 'réglage, lien actif'); await p.close(); }
      dit(!erreurs.length, `${tag} aucune erreur de page`, erreurs);
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ lien-aide : ${ko} défaut(s), ${ok} vert(s)` : `\n✅ lien-aide : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
