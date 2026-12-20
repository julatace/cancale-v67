// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LA UNE » D'AUJOURD'HUI ET « LA FRISE » DE LA FICHE (1er déc. 2026, Julien : « lance tout »)
//  Les VRAIS écrans, montés seuls par esbuild avec des données INVENTÉES (le dépôt est public) :
//    · outils/natif-aujourdhui/ecran.jsx (Aujourd'hui) — bases capture (2 colis pressés), retirer, calme (rien ne presse :
//      102 € vendus), partiel (au moins), passu (ventes pas lues), attente (on lit) ;
//    · outils/fiche-frise/ecran.jsx (src/FichePaire.jsx + src/natif/ecrans/Fiche.jsx, `src/App.jsx` remplacé par un
//      bouchon) — cas vendue (achetée → versée), passu (prouvé sans date, sources pas lues), double, neuve.
//  390 × 844 tactile et 1512 × 900, clair et sombre. Ce qu'il juge (par les `data-*` et les nombres, jamais un libellé) :
//    U1 la Une est EN TÊTE (avant « Ce matin », avant le graphique) : UN grand chiffre et UNE ligne (≤ 8 mots) ;
//    U2 ce qui presse passe devant le vendu, avec SON nombre ; l'alerte n'est dite qu'UNE fois sur l'écran ;
//    U3 rien ne presse : le vendu du jour ; « ≥ » quand partiel ; « — » quand pas su (jamais 0) ; lecture : « — » ;
//    U4 la Une se touche (≥ 44 px) et fait SON geste ; aucun bouton plein ajouté (un seul sur l'écran) ;
//    U5 le grand chiffre est lisible (contraste ≥ 4,5:1 sur le fond rendu) ;
//    F1 la fiche : photo, plaque N°, titre, puis la frise AVANT « Informations » ;
//    F2 la frise : le plus récent EN HAUT (dates décroissantes), chaque ligne SA source ;
//    F3 prouvé sans date ⇒ après les datés, « date pas sue » écrit (jamais une date) ; source pas lue nommée ;
//    F4 deux paires sous ce N° ⇒ aucune ligne, c'est dit ; rien de prouvé ⇒ dit, jamais une ligne inventée ;
//    F5 repliée aux 6 plus récentes, « Tout voir » ≥ 44 px montre le reste ; rien ne déborde à 390.
//  `BANC_SRC=<arbre>` : construit les écrans d'un AUTRE arbre (le code d'avant : il doit ROUGIR).
//  `SHOTS=<dossier>` (les captures se REGARDENT), `DSF=2`, `LARGEURS`, `THEMES`, `PARTIES=une,frise`.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const ICI = path.join(__dirname, '..', '..');
const RACINE = process.env.BANC_SRC ? path.resolve(process.env.BANC_SRC) : ICI;
const NM = path.join(ICI, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number), THEMES = liste('THEMES', 'clair,sombre'), PARTIES = liste('PARTIES', 'une,frise');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-une-frise'); fs.mkdirSync(SHOTS, { recursive: true });
const DOSSIER = fs.mkdtempSync(path.join(os.tmpdir(), 'une-frise-'));
const DSF = Number(process.env.DSF || 1);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } return c; };

async function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/); if (!m) throw new Error('ICON_PATHS introuvable');
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx'); fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  // `src/App.jsx` (la coque entière) n'entre pas dans le banc : un bouchon rend ce que la fiche lui emprunte, sans base.
  const bouchon = path.join(DOSSIER, 'app-bouchon.js');
  fs.writeFileSync(bouchon, "export const lireTout = async () => null; export const load = (k, d) => d; export const save = () => {};"
    // (7 déc.) ce que la fiche emprunte depuis main (Leboncoin, Vestiaire, « Partout ») : rien n'est lu (`null` = pas lu), aucune base jointe.
    + " export const lbcListingsSession = async () => null; export const lireBaseRelue = async () => null; export const SUPABASE_URL = 'https://banc.invalid';"
    + " export const askConfirm = async () => false; export const askChoix = async () => null; export const toast = () => {}; export const appelEbay = async () => null; export const corpsCompteEbay = () => ({});"
    // (19 déc.) la fiche emprunte aussi l'en-tête de session et le registre des ventes à relier : ni session ni vente (rien lu).
    + " export const sbAuth = () => ({}); export const RELIER_VENTES = { de: null, sig: '' }; export default {};\n");
  const sansApp = { name: 'sans-app', setup(b) { b.onResolve({ filter: /(^|\/)App\.jsx$/ }, (a) => (a.importer && a.importer.includes(path.join(RACINE, 'src')) ? { path: bouchon } : undefined)); } };
  // Les écrans du banc : ceux de CE dépôt, mais les règles et les vues de l'arbre jugé (`BANC_SRC`).
  const versArbre = { name: 'arbre', setup(b) { b.onResolve({ filter: /^\.\.\/\.\.\/src\// }, (a) => ({ path: path.join(RACINE, a.path.replace(/^\.\.\/\.\.\//, '')) })); } };
  for (const [nom, dossier] of [['une', 'natif-aujourdhui'], ['frise', 'fiche-frise']]) {
    if (!PARTIES.includes(nom)) continue;
    const src = path.join(ICI, 'outils', dossier);
    fs.mkdirSync(path.join(DOSSIER, nom), { recursive: true });
    await esbuild.build({ entryPoints: [path.join(src, 'ecran.jsx')], bundle: true, outfile: path.join(DOSSIER, nom, 'ecran.js'), plugins: [versArbre, sansApp],
      loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file', '.png': 'file', '.svg': 'file', '.jpg': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
      alias: { 'vrm-icones-app': gen }, external: ['/brands/*', '/fonts/*', '/icons/*'], nodePaths: [NM], logLevel: 'error' });
    fs.copyFileSync(path.join(src, 'index.html'), path.join(DOSSIER, nom, 'index.html'));
  }
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((res) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(DOSSIER, u.endsWith('/') ? u + 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }); s.listen(0, () => res(s)); });

async function ouvrir(nav, url, W, sombre) {
  const tel = W < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: W, height: 900 } }), deviceScaleFactor: DSF, colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR' });
  const pg = await ctx.newPage(); const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 200)));
  await pg.goto(url + (sombre ? '&theme=dark' : ''), { waitUntil: 'load' });
  return { ctx, pg, erreurs, tel };
}
// Le contraste d'un texte sur le fond RENDU (lu dans les pixels de la capture, au centre de la boîte du texte, hors glyphes).
const lum = (r, g, b) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const rgb = (s) => (String(s).match(/[\d.]+/g) || []).slice(0, 3).map(Number);

async function partieUne(nav, port) {
  const BASES = ['capture', 'retirer', 'calme', 'partiel', 'passu', 'attente'];
  for (const W of LARGEURS) for (const th of THEMES) for (const base of BASES) {
    const ou = `une ${base} ${W} ${th}`;
    const { ctx, pg, erreurs, tel } = await ouvrir(nav, `http://localhost:${port}/une/?base=${base}`, W, th === 'sombre');
    try {
      await pg.waitForSelector('[data-v2-ecran="aujourdhui"]', { timeout: 20000 }).catch(() => {});
      await pg.waitForTimeout(500);
      const m = await pg.evaluate(() => {
        const u = document.querySelector('[data-une]'); if (!u) return null;
        const r = u.getBoundingClientRect(); const cm = document.querySelector('[data-v2-bloc="ce-matin"]'); const pil = document.querySelector('[data-v2-bloc="pilotage"]');
        const ch = u.querySelector('.n-une-chiffre'), li = u.querySelector('.n-une-ligne');
        const cs = getComputedStyle(ch);
        let fond = getComputedStyle(u).backgroundColor;
        return { sorte: u.getAttribute('data-une'), etat: u.getAttribute('data-une-etat'), n: u.getAttribute('data-une-n'), cents: u.getAttribute('data-une-cents'), partiel: u.getAttribute('data-une-partiel'),
          chiffre: ch.textContent.trim(), ligne: li.textContent.trim(), ligneAuMoins: li.textContent.trim().length > 0 && u.getAttribute('aria-label').includes(li.textContent.trim()), mots: li.textContent.trim().split(/\s+/).filter((x) => x && x !== '·').length, h: r.height, w: r.width, top: r.top,
          tag: u.tagName, rienAuDessus: [...document.querySelectorAll('[data-v2-bloc], [data-tb]')].filter((x) => !x.contains(u) && x.getClientRects().length).every((x) => x.getBoundingClientRect().top >= r.bottom - 1), avantCM: !cm || cm.getBoundingClientRect().top >= r.bottom - 1, avantPil: !pil || pil.getBoundingClientRect().top >= r.bottom - 1,
          couleur: cs.color, fond, alertes: [...document.querySelectorAll('[data-v2-alerte]')].map((x) => x.getAttribute('data-v2-alerte') + (x === u ? ':une' : '')),
          pleins: [...document.querySelectorAll('.n-bouton[data-n-variante="plein"], .sb-btn-plein, [data-n-variante="plein"]')].filter((x) => x.getClientRects().length).length,
          pleinsDansUne: u.querySelectorAll('[data-n-variante="plein"], .sb-btn-plein').length,
          deborde: document.documentElement.scrollWidth > innerWidth + 1, chiffresP: (document.querySelector('[data-v2-bloc="chiffres"]') || { getAttribute: () => '' }).getAttribute('data-v2-periode') };
      });
      if (!dit(!!m, `${ou} : la Une est rendue`)) continue;
      dit(m.avantCM && m.avantPil && m.rienAuDessus, `U1 ${ou} : en tête (top ${Math.round(m.top)}) — aucun bloc au-dessus, avant « Ce matin » et le graphique`, m);
      dit(m.mots <= 8 && m.ligne.length > 0, `U1 ${ou} : une ligne de ${m.mots} mots (≤ 8) — « ${m.ligne} »`);
      if (base === 'capture') {
        dit(m.sorte === 'poster' && m.n === '2' && m.chiffre === '2', `U2 ${ou} : 2 colis pressés en grand (pas le vendu)`, m);
        dit(m.alertes.length === 1 && m.alertes[0] === 'poster:une', `U2 ${ou} : l’alerte dite UNE fois, par la Une (${m.alertes.join(',')})`, m.alertes);
        if (W < 1024) dit(m.chiffresP === 'jour', `U2 ${ou} : « Tes chiffres » reste sur le jour (le vendu n’est pas dans la Une)`, m.chiffresP);
        else dit(m.chiffresP === 'f7', `U2 ${ou} : « Tes chiffres » suit le graphique (7 j) — décision du 12 déc.`, m.chiffresP);
      }
      if (base === 'retirer') dit(m.sorte === 'retirer' && m.chiffre === '4' && m.alertes.length === 1, `U2 ${ou} : 4 colis à retirer en grand, l’alerte une fois`, m);
      if (base === 'calme') {
        dit(m.sorte === 'vendu' && m.etat === 'lu' && m.cents === '10200' && /^102\s*€$/.test(m.chiffre.replace(/ | /g, ' ')), `U3 ${ou} : rien ne presse ⇒ 102 € vendus aujourd’hui`, m);
        if (W < 1024) dit(m.chiffresP === 'mois' && m.alertes.length === 0, `U3 ${ou} : « Tes chiffres » s’ouvre sur le mois (102 € écrit une fois), aucune alerte`, m);
        else {
          // ⚠️ (12 déc., décision de Julien) À l'ordinateur, « Tes chiffres » SUIT la période du graphique (7 j · 30 j · Mois) et ne redit
          // AUCUN nombre déjà écrit par la Une ou le graphique (vendu, ventes, bénéfice, reçu). Jugé pour chaque période, sur les
          // nombres RENDUS (texte des valeurs, espaces ôtés, « — » ignoré) : un nombre du bloc présent dans la Une ou le héros ⇒ rouge ;
          // le vendu du jour (102 €) écrit une seule fois en tout.
          dit(m.alertes.length === 0, `U3 ${ou} : aucune alerte`, m.alertes);
          for (const [fen, attendu] of [['7', 'f7'], ['30', 'f30'], ['mois', 'mois']]) {
            await pg.locator(`[data-v2-bloc="pilotage"] .n-segmente-choix`).filter({ hasText: fen === 'mois' ? /^\s*Mois\s*$/ : new RegExp('^\\s*' + fen + '\\s*j\\s*$') }).first().click().catch(() => {});
            await pg.waitForTimeout(300);
            const d = await pg.evaluate(() => {
              const net = (t) => String(t || '').replace(/[^\d,.]/g, '').replace(/[,.]00$/, '');
              const vals = (root, sel) => (root ? [...root.querySelectorAll(sel)] : []).filter((e) => e.getClientRects().length).map((e) => net(e.textContent)).filter((x) => /\d/.test(x));
              const une = document.querySelector('[data-une]'), pil = document.querySelector('[data-v2-bloc="pilotage"]'), ch = document.querySelector('[data-v2-bloc="chiffres"]');
              const deUne = vals(une, '.n-une-chiffre'), deHeros = [...vals(pil, '.n-heros-valeur, .n-heros-trio dd'), ...(pil ? [...pil.querySelectorAll('.n-heros-sous')].map((e) => e.textContent) : []).flatMap((t) => (t.match(/\d[\d\s\u00a0\u202f,.]*(?:€|\s*ventes?)/g) || []).map(net))];
              const duBloc = vals(ch, '.n-tuile-valeur');
              const stats = ch ? [...ch.querySelectorAll('[data-v2-stat]')].map((e) => e.getAttribute('data-v2-stat')) : [];
              return { p: ch ? ch.getAttribute('data-v2-periode') : '', deUne, deHeros, duBloc, stats, une102: [...deUne, ...deHeros, ...duBloc].filter((x) => x === '102').length };
            });
            const doubles = d.duBloc.filter((x) => d.deUne.includes(x) || d.deHeros.includes(x));
            dit(d.p === attendu, `U3 ${ou} ${fen} : « Tes chiffres » suit le graphique (${d.p})`, d);
            dit(!doubles.length && !d.stats.includes('vendu') && !d.stats.includes('ventes') && !d.stats.includes('brut'), `U3 ${ou} ${fen} : aucun nombre de la Une ou du graphique redit (bloc : ${d.duBloc.join(' ') || '—'} ; tuiles ${d.stats.join(',')})`, { doubles, d });
            dit(d.une102 === 1, `U3 ${ou} ${fen} : le vendu du jour (102 €) écrit une fois (${d.une102})`, d);
            await pg.screenshot({ path: path.join(SHOTS, `une-calme-${W}-${th}-${fen}.png`), fullPage: true });
          }
        }
      }
      if (base === 'partiel') dit(m.partiel === '1' && m.cents === '10200' && m.ligneAuMoins, `U3 ${ou} : partiel ⇒ 102 € et « au moins » dans la ligne`, m);
      if (base === 'passu') dit(m.etat === 'passu' && m.chiffre === '—' && m.cents === '', `U3 ${ou} : pas su ⇒ « — », jamais 0`, m);
      if (base === 'attente') dit(m.chiffre === '—' && m.cents === '', `U3 ${ou} : en lecture ⇒ « — »`, m);
      dit(m.pleinsDansUne === 0, `U4 ${ou} : aucun bouton plein dans la Une`, m.pleinsDansUne);
      if (m.tag === 'BUTTON') {
        dit(m.h >= 44, `U4 ${ou} : la Une se touche (${Math.round(m.h)} px ≥ 44)`);
        if (base === 'capture') {
          const sel = '[data-une]';
          await (tel ? pg.locator(sel).tap() : pg.locator(sel).click());
          dit(await pg.evaluate(() => document.documentElement.getAttribute('data-banc-une')) === 'colis', `U4 ${ou} : toucher la Une ouvre Colis`);
        }
      }
      const [cr, cg, cb] = rgb(m.couleur), [fr, fg, fb] = rgb(m.fond);
      const L1 = lum(cr, cg, cb), L2 = lum(fr, fg, fb); const c = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      dit(c >= 4.5, `U5 ${ou} : le grand chiffre contraste ${c.toFixed(2)}:1 (≥ 4,5)`, { couleur: m.couleur, fond: m.fond });
      dit(!m.deborde && !erreurs.length, `${ou} : rien ne déborde, aucune erreur`, { deborde: m.deborde, erreurs });
      await pg.screenshot({ path: path.join(SHOTS, `une-${base}-${W}-${th}.png`) });
    } catch (e) { dit(false, `${ou} : le parcours a pu jouer`, e && e.message); }
    await ctx.close();
  }
}

async function partieFrise(nav, port) {
  const CAS = ['vendue', 'passu', 'double', 'neuve'];
  for (const W of LARGEURS) for (const th of THEMES) for (const cas of CAS) {
    const ou = `frise ${cas} ${W} ${th}`;
    const { ctx, pg, erreurs, tel } = await ouvrir(nav, `http://localhost:${port}/frise/?cas=${cas}`, W, th === 'sombre');
    try {
      await pg.waitForSelector('[data-fiche-paire]', { timeout: 20000 }).catch(() => {});
      await pg.waitForTimeout(700);
      const lire = () => pg.evaluate(() => {
        const f = document.querySelector('[data-fd-frise]'); if (!f) return null;
        const vis = (e) => !!e.getClientRects().length;
        const lignes = [...f.querySelectorAll('[data-fiche-hist-etape]')].filter(vis).map((e) => ({ q: e.getAttribute('data-fiche-hist-etape'), d: e.getAttribute('data-fiche-hist-date'), sue: e.getAttribute('data-fiche-hist-sue'),
          dateTxt: (e.querySelector('.nf-etape-date') || { textContent: '' }).textContent.trim(), src: (e.querySelector('[data-fiche-hist-source]') || { textContent: '' }).textContent.trim(), h: e.getBoundingClientRect().height }));
        const infos = document.querySelector('[data-nf-infos]'); const photo = document.querySelector('[data-fiche-heros]'); const plaque = document.querySelector('[data-fiche-grand-num]'); const titre = document.querySelector('[data-fd-titre]');
        const tv = f.querySelector('[data-fd-tout-voir]');
        const haut = (e) => (e ? e.getBoundingClientRect().top + scrollY : null);
        return { lignes, total: Number(f.getAttribute('data-fiche-hist')), double: !!f.querySelector('[data-fd-frise-double]'), vide: !!f.querySelector('[data-fd-frise-vide]'), passu: (f.querySelector('[data-fd-frise-passu]') || { textContent: '' }).textContent.trim(),
          yFrise: haut(f), yInfos: haut(infos), yPhoto: haut(photo), yPlaque: haut(plaque), yTitre: haut(titre), photo: !!photo && !!plaque && !!titre,
          toutVoir: tv ? tv.getBoundingClientRect().height : null, deborde: document.documentElement.scrollWidth > innerWidth + 1 };
      });
      let m = null; for (let i = 0; i < 20 && !(m && (m.lignes.length || m.double || m.vide)); i++) { m = await lire(); if (!(m && (m.lignes.length || m.double || m.vide))) await pg.waitForTimeout(250); }
      if (!dit(!!m, `${ou} : la frise est rendue (data-fd-frise)`)) { await pg.screenshot({ path: path.join(SHOTS, `frise-${cas}-${W}-${th}.png`) }); await ctx.close(); continue; }
      dit(m.photo && m.yTitre != null && m.yFrise > m.yTitre && (m.yInfos == null || m.yFrise < m.yInfos), `F1 ${ou} : photo, N°, titre, puis la frise avant « Informations »`, { yTitre: m.yTitre, yFrise: m.yFrise, yInfos: m.yInfos });
      const datees = m.lignes.filter((l) => l.sue === '1'), t = datees.map((l) => Date.parse(l.d));
      await pg.screenshot({ path: path.join(SHOTS, `frise-${cas}-${W}-${th}.png`) });
      if (cas === 'vendue') { await pg.locator('[data-fd-frise]').scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(SHOTS, `frise-${cas}-${W}-${th}-repliee.png`) }); }
      if (cas === 'vendue') {
        dit(m.lignes[0] && m.lignes[0].q === 'versement' && t.every((v, i) => i === 0 || v <= t[i - 1]), `F2 ${ou} : le plus récent en haut (${m.lignes.map((l) => l.q).join(' → ')})`, m.lignes);
        dit(m.lignes.length === 6 && m.total > 6 && m.toutVoir >= 44, `F5 ${ou} : repliée aux 6 plus récentes sur ${m.total}, « Tout voir » ${Math.round(m.toutVoir || 0)} px`, { n: m.lignes.length, total: m.total, tv: m.toutVoir });
        dit(m.lignes.every((l) => l.src.length > 0), `F2 ${ou} : chaque ligne dit SA source`, m.lignes.filter((l) => !l.src));
        await (tel ? pg.locator('[data-fd-frise] [data-fd-tout-voir]').tap() : pg.locator('[data-fd-frise] [data-fd-tout-voir]').click()); await pg.waitForTimeout(300);
        const m2 = await lire();
        const ach = m2.lignes[m2.lignes.length - 1];
        dit(m2.lignes.length === m2.total && ach && ach.q === 'achetee', `F5 ${ou} : « Tout voir » ⇒ les ${m2.total}, l’achat tout en bas`, m2.lignes.map((l) => l.q));
        await pg.locator('[data-fd-frise]').scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(SHOTS, `frise-${cas}-${W}-${th}-tout.png`) });
      }
      if (cas === 'passu') {
        const iSans = m.lignes.findIndex((l) => l.sue === '0');
        dit(iSans > 0 && m.lignes.slice(iSans).every((l) => l.sue === '0' && l.d === '' && /pas sue/.test(l.dateTxt)), `F3 ${ou} : prouvé sans date ⇒ après les datés, « date pas sue » (${m.lignes.map((l) => l.q + (l.sue === '0' ? '?' : '')).join(' → ')})`, m.lignes);
        dit(/Pas encore lu/.test(m.passu), `F3 ${ou} : les sources pas lues sont nommées (« ${m.passu.slice(0, 80)} »)`);
      }
      if (cas === 'double') dit(m.double && m.lignes.length === 0, `F4 ${ou} : deux paires sous ce N° ⇒ aucune ligne, c’est dit`, m);
      if (cas === 'neuve') dit(m.vide && m.lignes.length === 0, `F4 ${ou} : rien de prouvé ⇒ dit, aucune ligne inventée`, m);
      dit(m.lignes.every((l) => l.sue === '0' || /\d/.test(l.dateTxt)), `F3 ${ou} : chaque ligne datée montre sa date`, m.lignes.filter((l) => l.sue === '1' && !/\d/.test(l.dateTxt)));
      dit(!m.deborde && !erreurs.length, `${ou} : rien ne déborde, aucune erreur`, { deborde: m.deborde, erreurs });
    } catch (e) { dit(false, `${ou} : le parcours a pu jouer`, e && e.message); }
    await ctx.close();
  }
}

(async () => {
  console.log(`BANC une-frise — arbre ${RACINE === ICI ? 'courant' : RACINE}`);
  try { await construire(); } catch (e) { dit(false, 'les écrans se construisent', (e.errors && e.errors.length ? e.errors.slice(0, 3).map((x) => x.text + ' @ ' + (x.location ? x.location.file : '')).join(' ¦ ') : e.message)); console.log(`\n❌ une-frise : ${ko} rouge(s)`); process.exit(1); }
  const srv = await servir(); const port = srv.address().port;
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    if (PARTIES.includes('une')) await partieUne(nav, port);
    if (PARTIES.includes('frise')) await partieFrise(nav, port);
  } finally { await nav.close(); srv.close(); fs.rmSync(DOSSIER, { recursive: true, force: true }); }
  console.log(`\n${ko ? '❌' : '✅'} une-frise : ${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
