// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA COPIE D'UN ÉCRAN » (20 nov., affichage instantané — src/copieEcran.js, src/CopieEcran.jsx)
//
//    node scripts/bancs/copie-ecran.cjs <dist> [port]
//    Mutations (un build fait avec `VRM_COPIE_MUTATION=…`, rouge attendu) :
//      compte → la copie n'est plus par compte  ⇒ B ROUGE ;   panne → une lecture ratée ne garde plus la copie ⇒ C ROUGE.
//
//  390 × 844 tactile, base INVENTÉE (`_base-volume`), un profil de navigateur PERSISTANT (le même appareil d'une étape
//  à l'autre : IndexedDB et localStorage survivent, comme sur son iPhone). Il juge des RÈGLES, jamais un libellé :
//   A) UNE COPIE N'ÉCRIT RIEN ET NE DÉCIDE RIEN — toutes les lectures de la base TENUES (la copie reste à l'écran) :
//      elle est montrée (`[data-copie-ecran]`), inerte, datée ; on la touche (3 rangées : `.n-rangee` ou, depuis le 21 nov., `[data-ad-rangee]` d'Annonces), on presse Entrée : AUCUNE
//      requête d'écriture (POST/PATCH/PUT/DELETE vers la base ou /api), aucune fiche ouverte, l'adresse ne bouge pas ;
//      son HTML ne porte ni gestionnaire `on*`, ni `href`, ni `id`, ni script. Lectures rendues : l'écran vrai la remplace.
//   B) UN CHANGEMENT DE COMPTE N'AFFICHE JAMAIS LA COPIE D'UN AUTRE — le vendeur A a ses copies sur l'appareil ; B se
//      connecte sur le même navigateur : de la navigation au calme, AUCUNE copie n'apparaît (ni avant l'app, ni dedans).
//   C) UNE LECTURE RATÉE GARDE LA COPIE — la liste des comptes répond 503 (base injoignable) : la copie reste, « pas à
//      jour » (`data-copie-etat="pas-a-jour"`) avec SON bouton Réessayer, 6 s plus tard toujours là, jamais un écran vide.
//   D) LA COPIE FRAÎCHE (30 nov.) — D1 la copie de Ma journée est rangée PAGE OUVERTE (main : jamais, sauf à la sortie) ;
//      D2 lectures tenues, un toucher sur la copie dit « Relecture en cours » et n'écrit rien ; D3 une copie d'un AUTRE build
//      qui écrit un numéro de version (« installe la 5.465.0 ») le masque, sa place gardée.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
const base = fabriquer({ volumeReel: true, qr: true, ventes: 600, achats: 300, annonces: 400 });
const DIST = path.resolve(process.argv[2] || path.join(RACINE, 'dist'));
const PORT = +(process.argv[3] || process.env.BANC_PORT || (21000 + Math.floor(Math.random() * 9000)));
const UID_A = '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b', UID_B = '0c0c0c0c-0c0c-4c0c-8c0c-0c0c0c0c0c0c';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let verts = 0, rouges = 0;
const dit = (ok, quoi) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi); } };

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream', 'cache-control': /^\/assets\//.test(f) ? 'public, max-age=31536000, immutable' : 'no-cache' }); r.end(fs.readFileSync(p));
}).listen(PORT);

// L'état du banc : lectures tenues ? comptes en panne ? écritures vues.
const { OFFRE } = require('./_offre-servie.cjs');   // (1er janv. 2027) sans `plan`, Argent dit « VRM n'a pas pu lire ton offre » : la copie n'avait aucun montant à garder
const etat = { tenir: false, attente: [], panneComptes: false, ecritures: [], ouverture: 0, session: [] };
async function preparer(ctx) {
  await ctx.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await ctx.route('**/rest/v1/**', async (route) => {
    const rq = route.request();
    if (!['GET', 'HEAD', 'OPTIONS'].includes(rq.method())) { etat.ecritures.push(rq.method() + ' ' + rq.url().replace(/^.*\/rest\/v1\//, '').slice(0, 80)); return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' }); }
    if (etat.tenir) await new Promise((ok) => etat.attente.push(ok));
    if (etat.panneComptes && /\/rest\/v1\/vinted_accounts/.test(rq.url())) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"panne"}' });
    const h = await rq.allHeaders();
    const rep = repondre(rq.url(), h.range, base);
    return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { ...(rep.headers || {}) }, body: JSON.stringify(rep.body) }).catch(() => {});
  });
  await ctx.route('**/api/**', (r) => {
    const rq = r.request(); const u = rq.url();
    // La vérification d'APPAREIL de la session (src/appareilNouveau.js, `action: 'verifier'`) part à chaque ouverture de
    // l'app, copie ou pas : notée à part (`etat.session`), jamais confondue avec un geste.
    // (30 nov.) Idem pour l'ÉTAT des comptes eBay (`POST /api/ebay` `action: 'status'`, SourceAgir, 5.450.0) : une LECTURE
    // partie au montage de l'app (la porte d'action lit la date du jeton), jamais un geste — notée à part, comme la vérification.
    if (rq.method() !== 'GET' && /mode=appareils/.test(u) && /"verifier"/.test(rq.postData() || '')) etat.session.push(u);
    else if (rq.method() === 'POST' && /\/api\/ebay(\?|$)/.test(u) && (() => { try { return JSON.parse(rq.postData() || '{}').action === 'status'; } catch (_) { return false; } })()) etat.session.push(u);
    // (1er janv. 2027) Le signal d'OUVERTURE de l'app (`lecture-ponctuelle`, 22 déc. : corps vide, aucune ligne écrite, une fois par ouverture — avec ou
    // sans copie) n'est pas un geste de la copie. Compté à part : plus d'un par page, ou un corps qui porte quelque chose, reste une écriture.
    else if (rq.method() === 'POST' && /mode=lecture-ponctuelle/.test(u) && (rq.postData() || '') === '{}' && etat.ouverture === 0) etat.ouverture++;
    else if (rq.method() !== 'GET' && !/mode=(confidentialite|equipe|abonnement)/.test(u)) etat.ecritures.push(rq.method() + ' ' + u.replace(/^.*\/api\//, 'api/').slice(0, 80));
    const corps = /mode=equipe/.test(u) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true }
      : /mode=abonnement/.test(u) ? OFFRE : { pret: true, devices: 1 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) });
  });
}
const relacher = () => { etat.tenir = false; const l = etat.attente.splice(0); for (const ok of l) ok(); };
// Une sonde posée AVANT tout script : toute copie qui apparaît (avant l'app ou dedans) est notée.
const sondeCopies = () => {
  window.__vrmCopiesVues = [];
  const voir = () => { for (const e of document.querySelectorAll('[data-copie-ecran]')) { const k = e.getAttribute('data-copie-ecran') + '@' + e.getAttribute('data-copie-t'); if (!window.__vrmCopiesVues.includes(k)) window.__vrmCopiesVues.push(k); } };
  new MutationObserver(voir).observe(document, { subtree: true, childList: true });
};
async function contexte(dossier, uid) {
  process.env.BANC_SESSION_UID = uid;
  const ctx = await chromium.launchPersistentContext(dossier, { executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--explicitly-allowed-ports=' + PORT],
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'fr-FR', serviceWorkers: 'block' });
  await preparer(ctx);
  await ctx.addInitScript(sondeCopies);
  return ctx;
}
// Ouvrir un écran, attendre qu'il soit prêt, puis le temps que sa copie soit prise (≈ 1,5 s après le calme).
async function visiter(ctx, ecran) {
  const pg = await ctx.newPage();
  await pg.goto(`http://localhost:${PORT}/?tab=${ecran}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await pg.waitForSelector(`[data-attente-ecran="${ecran}"][data-attente="pret"]`, { timeout: 120000 }).catch(() => {});
  await attendre(6000);
  const n = await pg.evaluate((e) => new Promise((ok) => { try { const rq = indexedDB.open('vrm-copies-ecrans', 1); rq.onsuccess = () => { try { const g = rq.result.transaction('copies', 'readonly').objectStore('copies').getAll(); g.onsuccess = () => ok(g.result.filter((c) => c.ecran === e).length); g.onerror = () => ok(-1); } catch (_) { ok(-1); } }; rq.onerror = () => ok(-1); } catch (_) { ok(-1); } }), ecran);
  await pg.close();
  return n;
}

(async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-copie-'));
  console.log(`Banc copie-ecran · ${path.relative(process.cwd(), DIST) || DIST}`);
  try {
    // ── Le vendeur A ouvre Annonces et Ventes : ses copies sont prises ──
    let ctx = await contexte(dossier, UID_A);
    const nA = await visiter(ctx, 'annonces'); await visiter(ctx, 'ventes');
    dit(nA === 1, `A : la copie d'Annonces est rangée sur l'appareil (${nA})`);

    // ── A) Une copie n'écrit rien et ne décide rien ──
    console.log('A) une copie n\'écrit rien, ne décide rien');
    {
      etat.ecritures = []; etat.ouverture = 0; etat.tenir = true;
      const pg = await ctx.newPage();
      const url0 = `http://localhost:${PORT}/?tab=annonces`;
      await pg.goto(url0, { waitUntil: 'domcontentloaded', timeout: 120000 });
      const vue = await pg.waitForSelector('#root [data-copie-ecran="annonces"][data-copie-contenu]', { timeout: 60000 }).then(() => true, () => false);
      dit(vue, 'lectures tenues : la copie d\'Annonces est À L\'ÉCRAN dans l\'app');
      const ecritAvant = etat.ecritures.length;
      // Les rangées de la copie, touchées ; Entrée pressée.
      const cibles = await pg.evaluate(() => [...document.querySelectorAll('#root [data-copie-ecran] .n-rangee, #root [data-copie-ecran] [data-ad-rangee]')].slice(0, 3).map((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }).filter((p) => p.y > 0 && p.y < innerHeight - 80));
      for (const c of cibles) { await pg.touchscreen.tap(c.x, c.y).catch(() => {}); await attendre(400); }
      await pg.keyboard.press('Enter').catch(() => {}); await attendre(1200);
      const apres = await pg.evaluate(() => {
        const cop = document.querySelector('#root [data-copie-ecran="annonces"]');
        const h = cop;   // le conteneur de la copie EST son contenu inerte (src/CopieEcran.jsx)
        const tout = h ? [...h.querySelectorAll('*')] : [];
        return {
          inerte: !!(h && h.hasAttribute('inert')), etat: cop && cop.getAttribute('data-copie-etat'), age: cop && cop.getAttribute('data-copie-age'),
          mention: !!(cop && cop.parentElement.querySelector('[data-copie-mention]')), on: tout.filter((e) => [...e.attributes].some((a) => /^on/i.test(a.name))).length,
          href: tout.filter((e) => e.hasAttribute('href')).length, idDevant: tout.filter((e) => e.id && document.getElementById(e.id) === e && [...document.querySelectorAll('#' + CSS.escape(e.id))].length > 1).length, script: tout.filter((e) => /^(script|iframe|object|embed)$/i.test(e.localName)).length,
          fiche: !!document.querySelector('[data-fiche-paire]'), url: location.pathname + location.search, encore: !!cop, rangees: cop ? cop.querySelectorAll('.n-rangee, [data-ad-rangee]').length : 0,
        };
      });
      dit(cibles.length >= 2, `${cibles.length} rangées de la copie touchées`);
      dit(etat.ecritures.length === 0, `AUCUNE requête d'écriture pendant la copie (${etat.ecritures.length}${etat.ecritures.length ? ' : ' + etat.ecritures.slice(0, 3).join(' | ') : ''})`);
      dit(etat.ecritures.length === ecritAvant, 'les touchers et Entrée sur la copie n\'ont rien déclenché');
      dit(!apres.fiche, 'aucune fiche ouverte depuis la copie');
      dit(apres.encore && apres.inerte, 'la copie est toujours là, INERTE');
      dit(apres.mention && apres.etat === 'mise-a-jour' && apres.age != null, `elle est DATÉE (« Mis à jour il y a ${apres.age} min ») et dit sa mise à jour`);
      dit(apres.on === 0 && apres.href === 0 && apres.script === 0, `son HTML est nettoyé (on* ${apres.on}, href ${apres.href}, script ${apres.script})`);
      dit(apres.idDevant === 0, `aucun id de la copie ne passe devant l'écran vrai (${apres.idDevant})`);
      dit(apres.rangees >= 5, `elle montre des rangées (${apres.rangees})`);
      relacher();
      const remplacee = await pg.waitForFunction(() => !document.querySelector('#root [data-copie-ecran="annonces"]') && !!document.querySelector('[data-attente-ecran="annonces"][data-attente="pret"]'), null, { timeout: 60000 }).then(() => true, () => false);
      dit(remplacee, 'lectures rendues : l\'écran vrai la REMPLACE');
      await pg.close();
    }

    // ── D) La copie fraîche (30 nov., docs/passation/2026-11-30-copie-fraiche.md) ──
    console.log('D) la copie fraîche : Ma journée rangée page ouverte, un toucher dit pourquoi, une version d\'un autre build masquée');
    {
      // D1 — Ma journée retenue par ses lectures de tête : sa copie était prise UNE fois écran caché (ratée) et plus jamais
      // page ouverte (main : seulement à la sortie de page, souvent jamais). Ici on lit la base des copies PAGE OUVERTE.
      const nJ = await visiter(ctx, 'journee');
      dit(nJ === 1, `D1 Ma journée : sa copie est rangée pendant que l'écran est ouvert (${nJ})`);
      // D1' — les montants de l'app sont des <bdi> (« 8 680 € ») : la copie les garde (main : retirés avec leur contenu, le grand
      // chiffre d'Argent et de Ma journée manquait à la copie puis poussait l'écran de 20 px à l'arrivée de l'écran vrai).
      const nA2 = await visiter(ctx, 'compta');
      const pgB = await ctx.newPage(); await pgB.goto(`http://localhost:${PORT}/vide-banc`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      const bdi = await pgB.evaluate(() => new Promise((ok) => { try { const rq = indexedDB.open('vrm-copies-ecrans', 1); rq.onsuccess = () => { try { const g = rq.result.transaction('copies', 'readonly').objectStore('copies').getAll(); g.onsuccess = () => { const c = g.result.find((x) => x.ecran === 'compta'); ok(c ? (c.html.match(/<bdi[^>]*>\s*\d/g) || []).length : -1); }; } catch (_) { ok(-1); } }; rq.onerror = () => ok(-1); } catch (_) { ok(-1); } }));
      await pgB.close();
      dit(nA2 === 1 && bdi > 0, `D1' la copie d'Argent garde ses montants <bdi> (${bdi})`);
      // D2 — lectures tenues : la copie de Ma journée est montrée ; un toucher dessus n'envoie rien et dit « relecture en cours ».
      etat.ecritures = []; etat.ouverture = 0; etat.tenir = true;
      const pg = await ctx.newPage();
      await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded', timeout: 120000 });
      const vue = await pg.waitForSelector('#root [data-copie-ecran="journee"][data-copie-contenu]', { timeout: 60000 }).then(() => true, () => false);
      dit(vue, 'D2 lectures tenues : la copie de Ma journée est à l\'écran dans l\'app');
      const c = await pg.evaluate(() => { const e = document.querySelector('#root [data-copie-ecran="journee"]'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: Math.min(r.top + 260, innerHeight - 120) }; });
      if (c) { await pg.touchscreen.tap(c.x, c.y).catch(() => {}); await attendre(300); }
      const rappel = await pg.evaluate(() => !!document.querySelector('#root [data-copie-rappel]'));
      dit(!!c && rappel, 'D2 un toucher sur la copie : la mention dit « Relecture en cours » (le geste attend la relecture)');
      dit(etat.ecritures.length === 0, `D2 … et AUCUNE écriture (${etat.ecritures.length}${etat.ecritures.length ? ' : ' + etat.ecritures.slice(0, 3).join(' | ') : ''})`);
      // D3 — la copie d'un AUTRE build qui écrit un numéro de version : la phrase est masquée (sa place gardée).
      const pose = await pg.evaluate(() => new Promise((ok) => { try { const rq = indexedDB.open('vrm-copies-ecrans', 1); rq.onsuccess = () => { try { const st = rq.result.transaction('copies', 'readwrite').objectStore('copies'); const g = st.getAll(); g.onsuccess = () => { const cj = g.result.find((x) => x.ecran === 'journee'); if (!cj) return ok(false); cj.html = '<p data-banc-version="" style="height:20px">installe la 5.465.0</p>' + cj.html; cj.build = 'build-d-avant'; st.put(cj).onsuccess = () => ok(true); }; } catch (_) { ok(false); } }; rq.onerror = () => ok(false); } catch (_) { ok(false); } }));
      dit(pose, 'D3 copie d\'un autre build posée (inventée : « installe la 5.465.0 »)');
      etat.ouverture = 0; await pg.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
      await pg.waitForSelector('#root [data-copie-ecran="journee"][data-copie-contenu]', { timeout: 60000 }).catch(() => {});
      const v = await pg.evaluate(() => { const e = document.querySelector('#root [data-copie-ecran="journee"] [data-banc-version]'); return e ? { masque: e.hasAttribute('data-copie-version-masquee'), vis: getComputedStyle(e).visibility, h: e.getBoundingClientRect().height } : null; });
      dit(!!v && v.masque && v.vis === 'hidden' && v.h >= 19, `D3 la version écrite par l'autre build n'est pas montrée, sa place reste (${JSON.stringify(v)})`);
      dit(etat.ecritures.length === 0, `D3 … toujours aucune écriture (${etat.ecritures.length})`);
      relacher();
      const remplacee = await pg.waitForFunction(() => !document.querySelector('#root [data-copie-ecran="journee"]') && !!document.querySelector('[data-attente-ecran="journee"][data-attente="pret"]'), null, { timeout: 60000 }).then(() => true, () => false);
      dit(remplacee, 'D lectures rendues : l\'écran vrai prend la place');
      await pg.close();
    }

    // ── C) Une lecture ratée garde la copie ──
    console.log('C) une lecture ratée garde la copie');
    {
      etat.panneComptes = true;
      const pg = await ctx.newPage();
      await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded', timeout: 120000 });
      const vue = await pg.waitForSelector('#root [data-copie-ecran="annonces"][data-copie-etat="pas-a-jour"]', { timeout: 60000 }).then(() => true, () => false);
      dit(vue, 'base injoignable : la copie est montrée « Pas à jour »');
      await attendre(6000);
      const r = await pg.evaluate(() => { const c = document.querySelector('#root [data-copie-ecran="annonces"]'); return { la: !!c, etat: c && c.getAttribute('data-copie-etat'), bouton: !!(c && c.parentElement.querySelector('[data-copie-reessayer]')), rangees: c ? c.querySelectorAll('.n-rangee, [data-ad-rangee]').length : 0 }; });
      dit(r.la && r.etat === 'pas-a-jour', '6 s plus tard, la copie est TOUJOURS là (jamais un écran vide)');
      dit(r.bouton, 'avec SON bouton « Réessayer »');
      dit(r.rangees >= 5, `ses rangées restent lisibles (${r.rangees})`);
      etat.panneComptes = false;
      await pg.close();
    }
    await ctx.close();

    // ── B) Un autre compte sur le même appareil ──
    console.log('B) un changement de compte n\'affiche jamais la copie d\'un autre');
    {
      ctx = await contexte(dossier, UID_B);
      const pg = await ctx.newPage();
      // La session de A part (déconnexion) ; la porte du banc range celle de B à la navigation suivante.
      await pg.goto(`http://localhost:${PORT}/vide-banc`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await pg.evaluate(() => { try { localStorage.removeItem('vrm_session'); } catch (_) {} });
      for (const ecran of ['annonces', 'ventes']) {
        await pg.goto(`http://localhost:${PORT}/?tab=${ecran}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
        await pg.waitForSelector(`[data-attente-ecran="${ecran}"][data-attente="pret"]`, { timeout: 120000 }).catch(() => {});
        await attendre(1500);
        const r = await pg.evaluate(() => ({ vues: window.__vrmCopiesVues || [], uid: (() => { try { return JSON.parse(localStorage.getItem('vrm_session')).user.id; } catch (_) { return null; } })() }));
        dit(r.uid === '0c0c0c0c-0c0c-4c0c-8c0c-0c0c0c0c0c0c', `B est bien connecté (${String(r.uid).slice(0, 8)}…)`);
        const deA = r.vues.filter((k) => k.startsWith(ecran + '@'));
        dit(deA.length === 0, `${ecran} : AUCUNE copie montrée à B (${deA.length ? deA.join(', ') : 'aucune'})`);
      }
      await ctx.close();
    }
  } finally { srv.close(); try { fs.rmSync(dossier, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${rouges ? '❌' : '✅'} copie-ecran : ${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); srv.close(); process.exit(1); });
