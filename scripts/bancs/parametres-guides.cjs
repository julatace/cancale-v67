process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // (1er janv., v20) l'écran que voit le vendeur, pas le DOM d'échafaudage
require('./_reglages-compat.cjs');   // (15 nov.) Paramètres en catégories : la catégorie d'une rangée touchée avant elle
// Navigation des paramètres : recherche et aller-retour à 390 et 1512 px.
// Données synthétiques, aucune connexion ou mutation réelle.
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = 4341 + 7;   // 4348

const auj = new Date();
const vente = (id, titre) => ({ transaction_id: id, title: titre, price: { amount: '50', currency_code: 'EUR' }, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: new Date(auj.getTime() - 86400000).toISOString() });
// (16 oct.) 9004 : une vente d'il y a UN MOIS que Vinted dit encore « à
// expédier » (le compte n'a pas été relu) — la plainte de Julien : « Tout
// imprimer m'a donné des bordereaux d'il y a un mois ». Elle doit être dans
// l'aperçu, DÉCOCHÉE avec la raison, et ne pas partir à l'impression.
const VENTES = [vente(9001, 'Paire A taille 42'), vente(9002, 'Paire B taille 40'), vente(9003, 'Paire C taille 38'),
  { ...vente(9004, 'Paire ancienne taille 41'), date: new Date(auj.getTime() - 31 * 86400000).toISOString() }];
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const PDF_B64 = fs.readFileSync(path.join(__dirname, 'bordereau-test.b64'), 'utf8').trim();
const ABIME_B64 = Buffer.from('%PDF-1.4\n' + 'ceci n’est pas un PDF lisible '.repeat(20)).toString('base64');
const bord = (tx, titre, pdf) => ({ id: 'email_bord_' + tx, data: { transaction: String(tx), uid: '111', filename: 'bordereau-' + tx + '.pdf', modele: titre, article: titre, receivedAt: auj.toISOString(), pdfB64: pdf } });
const rows = [
  bord(9001, 'Paire A taille 42', PDF_B64),
  bord(9002, 'Paire B taille 40', ABIME_B64),
  bord(9003, 'Paire C taille 38', null),
  bord(9004, 'Paire ancienne taille 41', PDF_B64),
  { id: 'harvest_111_orders_sold', data: { capturedAt: auj.toISOString(), payload: { my_orders: VENTES } } },
];

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul'); process.exit(1); });
srv.listen(PORT);
// Projection PostgREST (§6.3) : une requête projetée reçoit la projection.
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : v;
  }
  return out;
};

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const ctx = await b.newContext({ viewport: { width: 1512, height: 950 }, acceptDownloads: true });
    const pg = await ctx.newPage();
    const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
    await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
    await pg.route('**/rest/v1/**', (route) => {
      const u = decodeURIComponent(metaVersData(route.request().url()));
      const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
      if (route.request().method() !== 'GET') return j([]);
      if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', body: '{"m":1}' });
      if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
      const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
      const forme = (r) => (sel && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: auj.toISOString(), cap: r.data.capturedAt });
      // Filtres PostgREST `data->>x=not.is.null` / `is.null` (une ligne sans PDF n'est pas « prête »).
      const filtres = [...u.matchAll(/[?&]data->>([a-zA-Z]+)=(not\.)?is\.null/g)].map((m) => ({ k: m[1], non: !!m[2] }));
      const passe = (r) => filtres.every((f) => (f.non ? r.data[f.k] != null : r.data[f.k] == null));
      const eq = /id=eq\.([^&]*)/.exec(u);
      if (eq) return j(rows.filter((r) => r.id === eq[1] && passe(r)).map(forme));
      const lk = /id=like\.([^&]*)/.exec(u);
      if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id) && passe(r)).map(forme)); }
      return j([]);
    });
    await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
    // (1er janv., v20) Depuis le 17 nov. un résultat de recherche est SA rangée (`data-v2-pm-resultat`, le nom puis où il vit), plus la rangée
    // du réglage déplacée : mêmes exigences (le bon réglage trouvé, les autres absents, le toucher l'ouvre, « ‹ » garde la recherche).
    const resultat = (id) => pg.locator(`[data-v2-pm-resultat="${id}"]`);
    const attendreResultat = (id) => resultat(id).waitFor({ state: 'visible', timeout: 3000 }).catch(() => {});   // la liste suit la frappe en différé
    for (const largeur of [390, 1512]) {
      await pg.setViewportSize({width:largeur,height:950});
      await pg.goto(`http://localhost:${PORT}/?tab=settings`, {waitUntil:'domcontentloaded'});
      await pg.waitForSelector('[data-sous-ouvrir="numeros"]',{timeout:20000});
      dit(await pg.locator('[data-sous-ouvrir="numeros"]').isVisible(), `${largeur} : liste compacte des réglages`);
      dit(!(await pg.locator('[data-numeros-reglage]').isVisible()), `${largeur} : les détails ne sont pas dépliés dans la liste`);
      await pg.locator('[aria-label="Rechercher dans les paramètres"]').fill('numero'); await attendreResultat('numeros');
      dit(await resultat('numeros').isVisible() && !(await resultat('imprimante').count()), `${largeur} : recherche sans accent`);
      await pg.locator('[aria-label="Rechercher dans les paramètres"]').fill('papier thermique'); await attendreResultat('imprimante');
      dit(await resultat('imprimante').isVisible() && !(await resultat('numeros').count()), `${largeur} : recherche par termes courants et plusieurs mots`);
      await pg.locator('[data-recherche-reglages] [data-champ-recherche-effacer]').click();   // (5 nov., chantier H) la croix de `ChampRecherche`
      dit(await pg.locator('[aria-label="Rechercher dans les paramètres"]').inputValue()==='',`${largeur} : effacer rétablit la liste`);
      await pg.locator('[aria-label="Rechercher dans les paramètres"]').fill('numero');
      await resultat('numeros').click();
      // (29 déc.) un résultat MÈNE à la rangée de son réglage (sa catégorie, surlignée) ; un toucher l'ouvre ; « ‹ » remonte d'autant de crans.
      await pg.locator('[data-sous-ouvrir="numeros"]').filter({ visible: true }).first().click({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(400);
      dit(await pg.locator('[data-numeros-reglage]').isVisible(), `${largeur} : ouverture du réglage`);
      dit(await pg.locator('[data-sous-retour]').isVisible(), `${largeur} : retour explicite`);
      await pg.locator('[data-sous-retour]').click(); await pg.waitForTimeout(400);
      if (largeur < 600) { await pg.locator('[data-categorie-retour]').filter({ visible: true }).first().click({ timeout: 5000 }).catch(() => {}); }
      await attendreResultat('numeros');
      dit(await resultat('numeros').isVisible(), `${largeur} : retour à la recherche conservée`);
      await pg.locator('[aria-label="Rechercher dans les paramètres"]').fill('');
      await pg.screenshot({path:`/tmp/vrm-parametres-liste-${largeur}.png`,fullPage:true});
      await pg.locator('[data-sous-ouvrir="imprimante"]').click();
      dit(await pg.locator('[data-imprimante-reglage]').isVisible(), `${largeur} : impression accessible sans défilement dans les emails`);
      await pg.locator('[data-imprimante-choix="thermique"]').click();
      dit(await pg.evaluate(()=>JSON.parse(localStorage.getItem('vrm_imprimante')))==='thermique', `${largeur} : le choix thermique est utilisable immédiatement par l’impression`);
      await pg.locator('[data-imprimante-choix="normale"]').click();
      dit(await pg.evaluate(()=>JSON.parse(localStorage.getItem('vrm_imprimante')))==='normale', `${largeur} : retour au format A4 cohérent`);
      dit(await pg.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1), `${largeur} : aucun débordement horizontal`);
      await pg.screenshot({path:`/tmp/vrm-parametres-${largeur}.png`,fullPage:true});
      // (5 nov., chantiers G et H) Les adresses ne sont plus un sous-écran de Paramètres : la
      // ligne « E-mails » MÈNE à l'écran E-mails (« Relier ma boîte »), au lieu d'un panneau caché.
      await pg.locator('[data-sous-retour]').click().catch(() => {});
      // (15 nov., rouges-connus) Paramètres rangés en dix catégories (docs/passation/2026-11-15-parametres.md) : au
      // téléphone, la ligne « E-mails » vit dans SA catégorie (« Plateformes ») — on revient à la liste et on l'ouvre.
      for (let k = 0; k < 4 && !(await pg.locator('[data-reglage-emails]').first().isVisible().catch(() => false)); k++) {
        const cat = pg.locator('[data-categorie-contient*=" adresses "]').first();
        if (await cat.isVisible().catch(() => false)) { await cat.click(); await pg.waitForTimeout(500); continue; }
        await pg.locator('[data-categorie-retour], [data-sous-retour]').first().click({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(400);
      }
      await pg.locator('[data-reglage-emails]').first().click();
      await pg.waitForSelector('.vrm-main[data-ecran="emails"]',{timeout:15000}).catch(() => {});
      dit(await pg.evaluate(()=>(document.querySelector('.vrm-main')||{}).getAttribute?.('data-ecran'))==='emails', `${largeur} : un raccourci ouvre les adresses (l'écran E-mails) au lieu de défiler vers un panneau caché`);
    }
    dit(errs.length === 0, 'aucune erreur d’app', errs.join(' | ').slice(0, 160));
    await ctx.close();
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 160)); }
  finally {
    if (b) await b.close(); srv.close();
    console.log(ko ? `\nKO paramètres : ${ko} contrôle(s) non conforme(s), ${ok} conforme(s)` : `\nOK paramètres : ${ok} conformes`);
    process.exit(ko ? 1 : 0);
  }
})();
