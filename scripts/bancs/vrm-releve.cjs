// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// BANC : « VRM RELEVÉ » — l'extension SÉPARÉE (outils/vrm-releve), chargée EN MÊME TEMPS que l'extension VRM (4 déc.)
//        node scripts/bancs/vrm-releve.cjs     (BANC_CAPTURE=dossier : capture de la fenêtre)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Chromium avec les DEUX extensions (--load-extension). Une page locale imite www.vinted.fr (toutes les requêtes sont
// interceptées : rien ne sort). La page fait ses propres requêtes — fetch et XHR (texte et `responseType = 'json'`),
// avec un en-tête Authorization et un cookie — et porte des données embarquées (__NEXT_DATA__, un magasin JSON).
// On exige :
//   A. les réponses JSON de la page, fetch ET XHR, sont gardées (méthode, adresse complète, statut, corps entier) ;
//      une réponse non JSON (HTML, image) ne l'est pas ; un corps de plus de 2 Mo est tronqué et le dit ;
//   B. les données embarquées de la page ouverte sont gardées ;
//   C. ni l'en-tête Authorization, ni le cookie n'apparaissent nulle part (base, fichier) ;
//   D. l'extension n'émet AUCUNE requête (les seules requêtes vues sont celles de la page) ; et dans son code, aucun
//      appel réseau ni geste (fetch, XHR, sendBeacon, WebSocket, click, dispatchEvent…) ;
//   E. l'extension VRM chargée en même temps REÇOIT TOUJOURS ses réponses (son fond reçoit la commande captée, au corps
//      intact) et la page reçoit les siennes, intactes ;
//   F. la fenêtre : compteur par site, « Télécharger le relevé » produit le JSON attendu (un fichier daté par site),
//      « Tout effacer » vide ; le zip de pack.sh n'a qu'un dossier à la racine ;
//   G. pages, permissions : seulement vinted.fr, leboncoin.fr, vestiairecollective.com, `storage`, `downloads`.
// Données INVENTÉES (dépôt public).
const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const RACINE = path.join(__dirname, '..', '..');
let RELEVE = path.join(RACINE, 'outils', 'vrm-releve');
// Mutations (§6.1) : `--mutation nom` (`?` pour la liste) — une copie de l'extension réaffaiblie sur UNE règle ⇒ rouge.
const MUTATIONS = {
  // la réponse est lue sur l'ORIGINAL (plus de copie) : la page perd la sienne
  'sans-copie': ['page.js', "res.clone().text().then((t) => garder('fetch'", "res.text().then((t) => garder('fetch'"],
  // XMLHttpRequest n'est plus écouté
  'sans-xhr': ['page.js', "  const X = window.XMLHttpRequest;", "  const X = null;"],
  // les en-têtes de la requête sont gardés avec la réponse
  'entetes': ['page.js', "      const p = fetchAvant.apply(this, arguments);", "      try { window.__dernierInit = init && init.headers; } catch (_) {} const p = fetchAvant.apply(this, arguments); const h0 = init && init.headers; p.then(() => { try { envoyer({ sorte: 'reponse', via: 'fetch', methode: 'GET', url: location.href + '#h', statut: 200, type: 'application/json', corps: JSON.stringify(h0 || {}), tronque: false, tailleOrigine: 1 }); } catch (_) {} }, () => {});"],
  // pas de borne de 2 Mo
  'sans-borne': ['page.js', "corps: t.length > MAX ? t.slice(0, MAX) : t, tronque: t.length > MAX,", "corps: t, tronque: false,"],
  // l'extension fait sa propre lecture
  // le Relevé ÉCRASE fetch par le fetch natif (pris dans un cadre vierge) au lieu de chaîner : VRM ne voit plus rien
  'ecrase': ['page.js', "  const fetchAvant = window.fetch;", "  const fetchAvant0 = window.fetch; let fetchAvant = fetchAvant0; document.addEventListener('DOMContentLoaded', () => { try { const fr = document.createElement('iframe'); fr.style.display = 'none'; document.documentElement.append(fr); const nat = fr.contentWindow.fetch.bind(window); fetchAvant = nat; const w = window.fetch; window.fetch = function () { return w.apply(this, arguments); }; } catch (_) {} });"],
  'requete': ['relais.js', "  let canal = null;", "  let canal = null; try { fetch('/api/v2/releve-a-moi'); } catch (_) {}"],
};
const iM = process.argv.indexOf('--mutation'), MUT = iM > 0 ? process.argv[iM + 1] : '';
if (MUT) {
  if (!MUTATIONS[MUT]) { console.log('mutations : ' + Object.keys(MUTATIONS).join(', ')); process.exit(MUT === '?' ? 0 : 2); }
  const copie = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-releve-mut-'));
  for (const f of fs.readdirSync(RELEVE)) fs.copyFileSync(path.join(RELEVE, f), path.join(copie, f));
  const [f, de, vers] = MUTATIONS[MUT], src = fs.readFileSync(path.join(copie, f), 'utf8');
  if (src.split(de).length !== 2) { console.log(`❌ mutation ${MUT} : ancre absente`); process.exit(2); }
  fs.writeFileSync(path.join(copie, f), src.replace(de, vers));
  RELEVE = copie; console.log(`(mutation « ${MUT} »)`);
}
const VRM = path.join(RACINE, 'vinted-sync-extension');

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 500) : '')); };

const AUTH = 'Bearer eyJhbGciOiJIUzI1NiJ9.jetonSecretBanc.signature';
const COOKIE = 'access_token_web=cookieSecretBanc';
const COMMANDES = { my_orders: [{ transaction_id: 15077788899, status: 'Commande finalisée', title: 'Baskets inventées', price: { amount: '45.0', currency_code: 'EUR' } }], pagination: { current_page: 1, per_page: 20 } };
const DAC7 = { report: { year: 2025, number_of_sales: 41, total_amount: { amount: '1834.20', currency_code: 'EUR' } } };
const PORTEFEUILLE = { balance: { amount: '87.65', currency_code: 'EUR' }, pending: [] };
const GROS = { donnees: 'x'.repeat(2.5 * 1024 * 1024) };
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>Vinted (imitation)</title>
<script id="__NEXT_DATA__" type="application/json">{"props":{"pageProps":{"compte":{"ventes":12}}}}</script>
<script type="application/json" data-js-react-on-rails-store="MainStore">{"session":{"pays":"fr"}}</script>
</head><body><main>Imitation de www.vinted.fr</main></body></html>`;

(async () => {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-releve-'));
  const ctx = await chromium.launchPersistentContext(prof, {
    executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', headless: true, acceptDownloads: true,
    args: ['--no-sandbox', '--use-angle=swiftshader', `--disable-extensions-except=${RELEVE},${VRM}`, `--load-extension=${RELEVE},${VRM}`],
  });
  try {
    const requetes = [];
    await ctx.route('**/*', (r) => {
      const q = r.request(), u = q.url();
      if (!/^https?:/.test(u)) return r.continue();
      requetes.push({ m: q.method(), u, auth: q.headers().authorization || '' });
      const json = (o, st = 200) => r.fulfill({ status: st, contentType: 'application/json; charset=utf-8', body: JSON.stringify(o) });
      if (!/vinted\.fr/.test(u)) return r.fulfill({ status: 204, body: '' });
      if (/\/settings\//.test(u)) return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: PAGE });
      if (/my_orders/.test(u)) return json(COMMANDES);
      if (/dac7_report/.test(u)) return json(DAC7);
      if (/wallet/.test(u)) return json(PORTEFEUILLE);
      if (/gros/.test(u)) return json(GROS);
      if (/refus/.test(u)) return json({ message: 'interdit' }, 403);
      if (/image/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from([0x89, 0x50, 0x4e, 0x47]) });
      return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: PAGE });
    });
    // Les deux fonds (service workers) : lequel est lequel, par le nom du manifeste.
    const attendreFonds = async () => { for (let i = 0; i < 50 && ctx.serviceWorkers().length < 2; i++) await new Promise((r) => setTimeout(r, 200)); return ctx.serviceWorkers(); };
    const fonds = await attendreFonds();
    let swR = null, swV = null;
    for (const w of fonds) { const nom = await w.evaluate(() => chrome.runtime.getManifest().name).catch(() => ''); if (nom === 'VRM Relevé') swR = w; else if (/^VRM —/.test(nom)) swV = w; }
    dit(!!swR && !!swV, 'les deux extensions sont chargées (VRM Relevé et VRM)', fonds.map((w) => w.url()).join(' | '));
    if (!swR || !swV) throw new Error('extensions absentes');
    const idR = new URL(swR.url()).host;
    // Le fond de VRM : on écoute ce que son relais lui remet (sans rien changer à son code).
    await swV.evaluate(() => { self.__banc = []; chrome.runtime.onMessage.addListener((m) => { try { self.__banc.push({ kind: m && m.kind, url: m && m.url, body: m && typeof m.body === 'string' ? m.body : null }); } catch (_) {} }); });

    const pg = await ctx.newPage();
    await pg.goto('https://www.vinted.fr/settings/dac7', { waitUntil: 'load' });
    await pg.waitForTimeout(800);
    const avant = requetes.length;
    const recuParPage = await pg.evaluate(async (AUTH) => {
      document.cookie = 'access_token_web=cookieSecretBanc; path=/';
      const r = {};
      r.commandes = await fetch('/api/v2/my_orders?type=sold&page=1', { headers: { Authorization: AUTH, 'X-CSRF-Token': 'csrfBanc' }, credentials: 'include' }).then((x) => x.json());
      r.dac7 = await fetch(new Request('https://www.vinted.fr/api/v2/users/current/dac7_report?year=2025', { headers: { Authorization: AUTH } })).then((x) => x.text());
      r.xhrTexte = await new Promise((ok) => { const x = new XMLHttpRequest(); x.open('GET', '/api/v2/wallet/balance'); x.setRequestHeader('Authorization', AUTH); x.onload = () => ok(x.responseText); x.send(); });
      r.xhrJson = await new Promise((ok) => { const x = new XMLHttpRequest(); x.open('POST', '/api/v2/wallet/refresh'); x.responseType = 'json'; x.onload = () => ok(x.response); x.send('{"a":1}'); });
      r.refus = await fetch('/api/v2/refus').then((x) => x.status);
      r.image = await fetch('/image.png').then((x) => x.status);
      r.gros = await fetch('/api/v2/gros').then((x) => x.text()).then((t) => t.length);
      return r;
    }, AUTH);
    await pg.waitForTimeout(2500);
    const pageRequetes = requetes.slice(avant);

    console.log('── E. la page et l’extension VRM reçoivent toujours leurs réponses');
    dit(recuParPage.commandes && recuParPage.commandes.my_orders[0].transaction_id === 15077788899 && JSON.parse(recuParPage.dac7).report.number_of_sales === 41
      && JSON.parse(recuParPage.xhrTexte).balance.amount === '87.65' && recuParPage.xhrJson && recuParPage.xhrJson.balance && recuParPage.gros === JSON.stringify(GROS).length,
      'la page reçoit ses réponses intactes (fetch, Request, XHR texte et json, 2,5 Mo)', JSON.stringify(recuParPage).slice(0, 300));
    const vuVrm = await swV.evaluate(() => self.__banc);
    const h = vuVrm.find((m) => m.kind === 'harvest' && /my_orders/.test(m.url || ''));
    dit(!!h && h.body === JSON.stringify(COMMANDES), 'le fond de l’extension VRM reçoit toujours la commande captée, au corps intact', JSON.stringify(vuVrm.map((m) => m.kind)).slice(0, 300));

    // Ce que le Relevé a gardé : la base de l'extension, lue depuis SA fenêtre.
    const pop = await ctx.newPage();
    await pop.goto(`chrome-extension://${idR}/popup.html`);
    await pop.waitForTimeout(600);
    const base = await pop.evaluate(async () => ({ etat: await etatReleve(), vinted: await entreesDuSite('vinted') }));
    const rep = base.vinted.filter((e) => e.sorte === 'reponse');
    const trouve = (re, via) => rep.find((e) => re.test(e.url) && (!via || e.via === via));
    console.log('\n── A. les réponses JSON gardées');
    const c = trouve(/my_orders/, 'fetch');
    dit(!!c && c.methode === 'GET' && c.url === 'https://www.vinted.fr/api/v2/my_orders?type=sold&page=1' && c.statut === 200 && c.corps === JSON.stringify(COMMANDES) && /json/.test(c.type) && c.date && c.site === 'vinted',
      'fetch : méthode, adresse complète, statut, type, date, corps entier', JSON.stringify(c).slice(0, 300));
    const d = trouve(/dac7_report/, 'fetch');
    dit(!!d && d.corps === JSON.stringify(DAC7), 'fetch(new Request(…)) : gardé', JSON.stringify(d).slice(0, 200));
    const xt = trouve(/wallet\/balance/, 'xhr'), xj = trouve(/wallet\/refresh/, 'xhr');
    dit(!!xt && xt.corps === JSON.stringify(PORTEFEUILLE) && !!xj && xj.methode === 'POST' && JSON.parse(xj.corps).balance.amount === '87.65', 'XHR texte et XHR `responseType = json` : gardés', JSON.stringify([xt, xj]).slice(0, 300));
    const rf = trouve(/refus/);
    dit(!!rf && rf.statut === 403, 'une réponse JSON en erreur est gardée avec son statut (403)', JSON.stringify(rf));
    dit(!rep.some((e) => /image\.png|settings\/dac7$/.test(e.url)), 'ni la page HTML, ni une image : seulement du JSON');
    const g = trouve(/gros/);
    dit(!!g && g.tronque === true && g.corps.length === 2 * 1024 * 1024 && g.tailleOrigine === JSON.stringify(GROS).length, 'un corps de plus de 2 Mo est tronqué à 2 Mo, et le dit (taille d’origine)', g && JSON.stringify({ t: g.tronque, l: g.corps.length, o: g.tailleOrigine }));
    console.log('\n── B. les données embarquées');
    const pgE = base.vinted.find((e) => e.sorte === 'page' && /settings\/dac7/.test(e.url));
    const quoi = pgE ? pgE.elements.map((x) => x.quoi) : [];
    dit(!!pgE && quoi.some((q) => q.startsWith('script#__NEXT_DATA__')) && pgE.elements.some((x) => /MainStore/.test(x.quoi) && x.contenu === '{"session":{"pays":"fr"}}') && pgE.titre === 'Vinted (imitation)',
      '__NEXT_DATA__ et le magasin JSON de la page ouverte', JSON.stringify(quoi));
    console.log('\n── C. aucun en-tête d’autorisation, aucun cookie');
    const tout = JSON.stringify(base);
    dit(!tout.includes('jetonSecretBanc') && !tout.includes('cookieSecretBanc') && !tout.includes('csrfBanc') && !/authorization|cookie/i.test(Object.keys(c || {}).join(',')),
      'ni Authorization, ni cookie, ni csrf dans la base du relevé');
    dit(requetes.some((r) => r.auth === AUTH), '(le banc a bien envoyé un Authorization : le contrôle n’est pas vide)');
    console.log('\n── D. aucune requête de l’extension');
    const attendues = ['my_orders', 'dac7_report', 'wallet/balance', 'wallet/refresh', 'refus', 'image.png', 'gros'];
    dit(pageRequetes.length === 7 && pageRequetes.every((r) => attendues.some((a) => r.u.includes(a))), 'seules les 7 requêtes de la page sont parties', pageRequetes.map((r) => r.m + ' ' + r.u).join(' | '));
    const code = ['page.js', 'relais.js', 'background.js', 'db.js', 'popup.js'].map((f) => fs.readFileSync(path.join(RELEVE, f), 'utf8').replace(/\/\/.*$/gm, '')).join('\n');
    const interdits = [/\bfetchAvant\.apply/, /\bsendAvant\.apply/, /\bopenAvant\.apply/].reduce((t, re) => t.replace(re, ''), code);
    const gestes = ['fetch(', 'new XMLHttpRequest', 'sendBeacon', 'WebSocket', 'EventSource', '.click()', 'dispatchEvent', 'chrome.tabs', 'chrome.scripting', 'location.href =', 'window.open'];
    const vus = gestes.filter((x) => interdits.replace(/a\.click\(\)/g, '').includes(x));
    dit(!vus.length, 'dans le code : aucun appel réseau ni geste (seulement les appels chaînés de la page ; le seul clic est celui du lien de téléchargement dans sa fenêtre)', vus.join(', '));

    console.log('\n── F. la fenêtre');
    await pop.reload(); await pop.waitForTimeout(500);
    const nV = await pop.getAttribute('li[data-site="vinted"]', 'data-n');
    dit(Number(nV) === base.etat.parSite.vinted.n && Number(nV) === base.vinted.length && Number(nV) === 7, 'compteur par site (Vinted)', nV);
    if (process.env.BANC_CAPTURE) { fs.mkdirSync(process.env.BANC_CAPTURE, { recursive: true }); await pop.setViewportSize({ width: 360, height: 420 }); await pop.screenshot({ path: path.join(process.env.BANC_CAPTURE, 'vrm-releve-fenetre.png') }); }
    const dl = pop.waitForEvent('download');
    await pop.click('#telecharger');
    const fich = await dl;
    const f = path.join(prof, 'releve.json'); await fich.saveAs(f);
    const J = JSON.parse(fs.readFileSync(f, 'utf8'));
    dit(/^vrm-releve-vinted-\d{4}-\d{2}-\d{2}-\d{4}\.json$/.test(fich.suggestedFilename()) && J.outil === 'VRM Relevé' && J.site === 'vinted' && J.n === base.vinted.length && J.entrees.some((e) => e.corps === JSON.stringify(COMMANDES)),
      '« Télécharger le relevé » : un fichier JSON daté pour Vinted, toutes ses entrées', `${fich.suggestedFilename()} · ${J.n}`);
    dit(!fs.readFileSync(f, 'utf8').includes('jetonSecretBanc'), 'le fichier ne porte aucun Authorization');
    await pop.click('#effacer'); await pop.waitForTimeout(500);
    const apres = await pop.evaluate(async () => ({ etat: await etatReleve(), n: (await entreesDuSite('vinted')).length }));
    dit(apres.n === 0 && apres.etat.octets === 0 && (await pop.getAttribute('li[data-site="vinted"]', 'data-n')) === '0', '« Tout effacer » vide la base et le compteur', JSON.stringify(apres.etat));
    const zip = path.join(prof, 'r.zip');
    execFileSync(path.join(RELEVE, 'pack.sh'), [zip]);
    const noms = execFileSync('unzip', ['-Z1', zip]).toString().trim().split('\n');
    dit(noms.every((n) => n.startsWith('vrm-releve/')) && noms.includes('vrm-releve/manifest.json') && !noms.some((n) => /banc|pack\.sh|\.zip$/.test(n)), 'pack.sh : un seul dossier « vrm-releve » à la racine', noms.join(' '));
    console.log('\n── G. les permissions');
    const M = JSON.parse(fs.readFileSync(path.join(RELEVE, 'manifest.json'), 'utf8'));
    const hotes = [...M.host_permissions, ...M.content_scripts.flatMap((x) => x.matches)];
    dit(JSON.stringify(M.permissions.sort()) === '["downloads","storage"]' && hotes.every((x) => /^https:\/\/\*\.(vinted\.fr|leboncoin\.fr|vestiairecollective\.com)\/\*$/.test(x)) && M.name === 'VRM Relevé' && !M.externally_connectable,
      'storage et downloads seulement ; hôtes : vinted.fr, leboncoin.fr, vestiairecollective.com', JSON.stringify({ p: M.permissions, hotes }));
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', e && e.stack); }
  await ctx.close();
  console.log(`\n${ko ? '❌' : '✅'} vrm-releve : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
