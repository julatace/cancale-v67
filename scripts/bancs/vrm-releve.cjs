// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// BANC : « VRM RELEVÉ — TEST » — l'extension SÉPARÉE (outils/vrm-releve), chargée EN MÊME TEMPS que l'extension VRM
//        node scripts/bancs/vrm-releve.cjs     (BANC_CAPTURE=dossier : capture de la fenêtre ; --mutation ? : la liste)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Chromium avec les DEUX extensions (--load-extension). Une page locale imite www.vinted.fr (toutes les requêtes sont
// interceptées : rien ne sort). La page fait ses propres requêtes — fetch, fetch(Request), XHR texte et `json` — avec un
// en-tête Authorization et un cookie, et reçoit des réponses PIÉGÉES (nom, adresse, e-mail, IBAN, message, montants).
// On exige :
//   A. la FORME de chaque réponse JSON est gardée (chemin avec :id/:x, noms des paramètres, statut, clés, types,
//      longueurs), fetch ET XHR ; une réponse non JSON (HTML, image) ne l'est pas ;
//   B. la forme des données embarquées de la page ouverte (__NEXT_DATA__, magasin JSON) ;
//   C. AUCUNE valeur (ni nom, adresse, e-mail, IBAN, message, montant, identifiant), ni Authorization, ni cookie —
//      ni dans ce qui est gardé, ni dans le fichier exporté ; la règle est la même dans la page et dans le fond ;
//   D. l'extension n'émet AUCUNE requête ; dans son code, aucun appel réseau ni geste ;
//   E. l'extension VRM chargée en même temps REÇOIT TOUJOURS ses réponses (son fond reçoit la commande captée, au corps
//      intact) et la page reçoit les siennes, intactes ;
//   F. la fenêtre : compteur par site, « Exporter le relevé » (un fichier JSON daté), « Tout effacer », la page d'aide
//      (5 lignes) ; le zip de pack.sh n'a qu'un dossier à la racine ;
//   G. nom « VRM Relevé — test » ; permissions : `storage` et les trois sites seulement.
// Données INVENTÉES (dépôt public).
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const RACINE = path.join(__dirname, '..', '..');
let RELEVE = path.join(RACINE, 'outils', 'vrm-releve');
const VRM = path.join(RACINE, 'vinted-sync-extension');

// Mutations (§6.1) : une copie de l'extension réaffaiblie sur UNE règle ⇒ rouge.
const MUTATIONS = {
  // la réponse est lue sur l'ORIGINAL (plus de copie) : la page perd la sienne
  'sans-copie': [['page.js', "res.clone().text().then((t) => noter('fetch'", "res.text().then((t) => noter('fetch'"]],
  // XMLHttpRequest n'est plus écouté
  'sans-xhr': [['page.js', "  const X = window.XMLHttpRequest;", "  const X = null;"]],
  // une feuille garde sa VALEUR (dans la page ET dans le fond, la règle étant la même)
  valeur: [['page.js', "typeof x === 'string' ? 'string' : typeof x === 'number'", "typeof x === 'string' ? x : typeof x === 'number'"],
    ['regle.js', "typeof x === 'string' ? 'string' : typeof x === 'number'", "typeof x === 'string' ? x : typeof x === 'number'"],
    ['regle.js', "    if (!m || !MES_TYPES.test(m[2])) continue;", "    if (!m) continue;"], ['regle.js', ":([a-z]{1,8})$/.exec(", ":(.{1,200})$/.exec("]],
  // le fond garde la forme telle qu'elle arrive (plus rebâtie) : une page qui mentirait y ferait entrer des valeurs
  'fond-brut': [['background.js', "    for (const f of mesFormeSure(e.forme)) if (!c.forme.includes(f)", "    for (const f of (e.forme || [])) if (!c.forme.includes(f)"]],
  // le MAQUILLAGE revient : l'enveloppe de fetch recopie le nom, la longueur et le texte natif (refusé : CLAUDE.md §3)
  maquillage: [['page.js', "      return p;\n    };\n", "      return p;\n    };\n    try { for (const k of ['name', 'length']) Object.defineProperty(window.fetch, k, { value: fetchAvant[k], configurable: true }); const texte = Function.prototype.toString.call(fetchAvant); Object.defineProperty(window.fetch, 'toString', { value: function toString() { return texte; }, configurable: true }); } catch (_) {}\n"]],
  // l'extension fait sa propre lecture
  requete: [['relais.js', "  let canal = null;", "  let canal = null; try { fetch('/api/v2/releve-a-moi'); } catch (_) {}"]],
  // le Relevé ÉCRASE fetch par le fetch natif (pris dans un cadre vierge) au lieu de chaîner : VRM ne voit plus rien
  ecrase: [['page.js', "  const fetchAvant = window.fetch;", "  let fetchAvant = window.fetch; document.addEventListener('DOMContentLoaded', () => { try { const fr = document.createElement('iframe'); fr.style.display = 'none'; document.documentElement.append(fr); fetchAvant = fr.contentWindow.fetch.bind(window); const w = window.fetch; window.fetch = function () { return w.apply(this, arguments); }; } catch (_) {} });"]],
};
const iM = process.argv.indexOf('--mutation'), MUT = iM > 0 ? process.argv[iM + 1] : '';
if (MUT) {
  if (!MUTATIONS[MUT]) { console.log('mutations : ' + Object.keys(MUTATIONS).join(', ')); process.exit(MUT === '?' ? 0 : 2); }
  const copie = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-releve-mut-'));
  for (const f of fs.readdirSync(RELEVE)) fs.copyFileSync(path.join(RELEVE, f), path.join(copie, f));
  for (const [f, de, vers] of MUTATIONS[MUT]) {
    const src = fs.readFileSync(path.join(copie, f), 'utf8');
    if (src.split(de).length !== 2) { console.log(`❌ mutation ${MUT} : ancre absente dans ${f}`); process.exit(2); }
    fs.writeFileSync(path.join(copie, f), src.replace(de, vers));
  }
  RELEVE = copie; console.log(`(mutation « ${MUT} »)`);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 500) : '')); };

const AUTH = 'Bearer eyJhbGciOiJIUzI1NiJ9.jetonSecretBanc.signature';
const NOM = 'Gwendoline Martineau', RUE = '14 rue des Lilas', EMAIL = 'gwen.martineau@exemple.fr', IBAN = 'FR7630006000011234567890189';
const MSG = 'Bonjour je passe chercher la paire demain soir', LOGIN = 'lea_du_92';
const COMMANDES = { my_orders: [{ transaction_id: 15077788899, status: 'Commande finalisée', title: 'Baskets inventées', acheteur: { login: LOGIN, nom: NOM, email: EMAIL }, price: { amount: '45.0', currency_code: 'EUR' } }], pagination: { current_page: 1, per_page: 20 } };
const DAC7 = { report: { year: 2025, number_of_sales: 41, total_amount: { amount: '1834.20', currency_code: 'EUR' }, vendeur: { nom: NOM, adresse: RUE, iban: IBAN } } };
const PORTEFEUILLE = { balance: { amount: '87.65', currency_code: 'EUR' }, messages: [{ body: MSG }] };
const SECRETS = ['jetonSecretBanc', 'cookieSecretBanc', 'csrfBanc', NOM, 'Martineau', RUE, 'Lilas', EMAIL, 'gwen.martineau', IBAN, MSG, LOGIN, '1834.20', '87.65', '45.0', '15077788899', '48213377', 'Baskets', 'pays_secret_fr'];
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>Vinted (imitation)</title>
<script id="__NEXT_DATA__" type="application/json">{"props":{"pageProps":{"compte":{"ventes":12,"login":"${LOGIN}"}}}}</script>
<script type="application/json" data-js-react-on-rails-store="MainStore">{"session":{"pays":"pays_secret_fr"}}</script>
</head><body><main>Imitation de www.vinted.fr</main></body></html>`;

(async () => {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-releve-'));
  console.log('── la règle de forme : la même dans la page et dans le fond');
  const bloc = (t) => { const i = t.indexOf('// <forme-regle>'), j = t.indexOf('// </forme-regle>'); return i >= 0 && j > i ? t.slice(i, j).split('\n').map((l) => l.trim()).join('\n') : null; };
  const b1 = bloc(fs.readFileSync(path.join(RELEVE, 'page.js'), 'utf8')), b2 = bloc(fs.readFileSync(path.join(RELEVE, 'regle.js'), 'utf8'));
  dit(!!b1 && b1 === b2, 'le bloc <forme-regle> de page.js est celui de regle.js (relais et fond)');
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
      if (/refus/.test(u)) return json({ message: MSG }, 403);
      if (/image/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from([0x89, 0x50, 0x4e, 0x47]) });
      return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: PAGE });
    });
    for (let i = 0; i < 50 && ctx.serviceWorkers().length < 2; i++) await new Promise((r) => setTimeout(r, 200));
    let swR = null, swV = null;
    for (const w of ctx.serviceWorkers()) { const nom = await w.evaluate(() => chrome.runtime.getManifest().name).catch(() => ''); if (nom === 'VRM Relevé — test') swR = w; else if (/^VRM —/.test(nom)) swV = w; }
    dit(!!swR && !!swV, 'les deux extensions sont chargées (VRM Relevé — test, et VRM)', ctx.serviceWorkers().map((w) => w.url()).join(' | '));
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
      r.commandes = await fetch('/api/v2/my_orders?type=sold&page=1&search_text=gwen.martineau%40exemple.fr', { headers: { Authorization: AUTH, 'X-CSRF-Token': 'csrfBanc' }, credentials: 'include' }).then((x) => x.json());
      r.dac7 = await fetch(new Request('https://www.vinted.fr/api/v2/users/48213377/dac7_report?year=2025', { headers: { Authorization: AUTH } })).then((x) => x.text());
      r.xhrTexte = await new Promise((ok) => { const x = new XMLHttpRequest(); x.open('GET', '/api/v2/wallet/balance'); x.setRequestHeader('Authorization', AUTH); x.onload = () => ok(x.responseText); x.send(); });
      r.xhrJson = await new Promise((ok) => { const x = new XMLHttpRequest(); x.open('POST', '/api/v2/member/lea_du_92/wallet'); x.responseType = 'json'; x.onload = () => ok(x.response); x.send('{"a":1}'); });
      r.refus = await fetch('/api/v2/refus').then((x) => x.status);
      r.image = await fetch('/image.png').then((x) => x.status);
      return r;
    }, AUTH);
    await pg.waitForTimeout(3500);
    const pageRequetes = requetes.slice(avant);

    console.log('\n── E. la page et l’extension VRM reçoivent toujours leurs réponses');
    dit(recuParPage.commandes && recuParPage.commandes.my_orders[0].transaction_id === 15077788899 && JSON.parse(recuParPage.dac7).report.number_of_sales === 41
      && JSON.parse(recuParPage.xhrTexte).balance.amount === '87.65' && recuParPage.xhrJson && recuParPage.xhrJson.balance && recuParPage.refus === 403,
      'la page reçoit ses réponses intactes (fetch, Request, XHR texte et json)', JSON.stringify(recuParPage).slice(0, 300));
    const vuVrm = await swV.evaluate(() => self.__banc);
    const h = vuVrm.find((m) => m.kind === 'harvest' && /my_orders/.test(m.url || ''));
    dit(!!h && h.body === JSON.stringify(COMMANDES), 'le fond de l’extension VRM reçoit toujours la commande captée, au corps intact', JSON.stringify(vuVrm.map((m) => m.kind)).slice(0, 300));

    // Une page qui mentirait : un message forgé envoyé au fond par le relais (le canal est déjà pris : on passe par
    // le fond directement, comme le ferait un relais trompé) — le fond rebâtit, une « forme » faite d'une valeur tombe.
    const pop = await ctx.newPage();
    await pop.goto(`chrome-extension://${idR}/popup.html`);
    await pop.waitForTimeout(600);
    const R = await pop.evaluate(async () => (await chrome.storage.local.get('vrmReleve')).vrmReleve || null);
    const V = (R && R.vinted) || { chemins: {}, pages: {} };
    const ch = (k) => V.chemins[k];
    console.log('\n── A. la forme des réponses JSON');
    const c = ch('GET www.vinted.fr /api/v2/my_orders');
    dit(!!c && c.forme.includes('$.my_orders[].transaction_id:number') && c.forme.includes('$.my_orders[].acheteur.email:string') && c.forme.includes('$.my_orders[].price.amount:string')
      && c.listes['$.my_orders'] === 1 && JSON.stringify(c.params) === '["type","page","search_text"]' && c.statuts['200'] === 1 && c.via.includes('fetch') && c.types.includes('application/json') && c.premier && c.dernier,
      'fetch : clés, types, longueurs, noms des paramètres, statut, type, première et dernière vue', JSON.stringify(c).slice(0, 400));
    const d = ch('GET www.vinted.fr /api/v2/users/:id/dac7_report');
    dit(!!d && d.forme.includes('$.report.number_of_sales:number') && d.forme.includes('$.report.vendeur.iban:string'), 'fetch(new Request(…)) : chemin avec :id, forme gardée', JSON.stringify(d).slice(0, 300));
    const xt = ch('GET www.vinted.fr /api/v2/wallet/balance'), xj = ch('POST www.vinted.fr /api/v2/member/:x/wallet');
    dit(!!xt && xt.via.includes('xhr') && xt.forme.includes('$.messages[].body:string') && !!xj && xj.forme.includes('$.balance.amount:string'), 'XHR texte et XHR `responseType = json` ; le pseudo du chemin devient :x', JSON.stringify(Object.keys(V.chemins)));
    const rf = ch('GET www.vinted.fr /api/v2/refus');
    dit(!!rf && rf.statuts['403'] === 1, 'une réponse JSON en erreur : son statut (403)', JSON.stringify(rf));
    dit(!Object.keys(V.chemins).some((k) => /image|settings/.test(k)), 'ni la page HTML, ni une image : seulement du JSON');
    console.log('\n── B. la forme des données embarquées');
    const pgE = V.pages['/settings/dac7'];
    const nd = pgE && pgE.elements['script#__NEXT_DATA__'], st = pgE && pgE.elements['script[data-js-react-on-rails-store=MainStore]'];
    dit(!!nd && nd.forme.includes('$.props.pageProps.compte.ventes:number') && !!st && st.forme.includes('$.session.pays:string'), '__NEXT_DATA__ et le magasin JSON : leur forme', JSON.stringify(pgE).slice(0, 400));
    console.log('\n── C. aucune valeur, aucun en-tête');
    const brut = JSON.stringify(R);
    const fuites = SECRETS.filter((x) => brut.includes(x));
    dit(!!R && !fuites.length, 'ni nom, adresse, e-mail, IBAN, message, pseudo, montant, identifiant, Authorization, cookie, csrf dans ce qui est gardé', fuites.join(' | '));
    dit(requetes.some((r) => r.auth === AUTH), '(le banc a bien envoyé un Authorization : le contrôle n’est pas vide)');
    const forgeR = await swR.evaluate(async (FORGE) => { ajouterReponses(FORGE.R, 'vinted', FORGE.ev); return FORGE.R.vinted.chemins['GET www.vinted.fr /api/v2/forge'] || null; },
      { R: {}, ev: [{ methode: 'GET', hote: 'www.vinted.fr', chemin: '/api/v2/forge/gwen.martineau@exemple.fr', forme: ['$.a:Gwendoline Martineau', '$.b:string', '$.gwen.martineau@exemple.fr:string', 'FR7630006000011234567890189:string'], params: ['FR7630006000011234567890189', 'ok'], statuts: { 200: 1 }, via: ['fetch'], types: [], listes: {}, vues: 1, texte: MSG }] });
    const forge = forgeR || (await swR.evaluate(async (FORGE) => { const R = {}; ajouterReponses(R, 'vinted', FORGE); return R.vinted && Object.values(R.vinted.chemins)[0]; },
      [{ methode: 'GET', hote: 'www.vinted.fr', chemin: '/api/v2/forge/gwen.martineau@exemple.fr', forme: ['$.a:Gwendoline Martineau', '$.b:string', '$.gwen.martineau@exemple.fr:string', 'FR7630006000011234567890189:string'], params: ['FR7630006000011234567890189', 'ok'], statuts: { 200: 1 }, via: ['fetch'], types: [], listes: {}, vues: 1, texte: MSG }]));
    const fj = JSON.stringify(forge || {});
    dit(!!forge && !/Martineau|gwen|FR76|Bonjour/.test(fj) && forge.forme.includes('$.b:string') && !('texte' in forge), 'le fond rebâtit un message forgé : aucune valeur n’entre (chemin, paramètres, forme, champ inconnu)', fj);
    console.log('\n── D. aucune requête de l’extension');
    const attendues = ['my_orders', 'dac7_report', 'wallet/balance', 'member/lea_du_92/wallet', 'refus', 'image.png'];
    dit(pageRequetes.length === 6 && pageRequetes.every((r) => attendues.some((a) => r.u.includes(a))), 'seules les 6 requêtes de la page sont parties', pageRequetes.map((r) => r.m + ' ' + r.u).join(' | '));
    const code = ['page.js', 'relais.js', 'background.js', 'regle.js', 'popup.js'].map((f) => fs.readFileSync(path.join(RELEVE, f), 'utf8').replace(/\/\/.*$/gm, '')).join('\n');
    const gestes = ['fetch(', 'new XMLHttpRequest', 'sendBeacon', 'WebSocket', 'EventSource', 'dispatchEvent', 'chrome.tabs', 'chrome.scripting', 'location.href =', 'window.open', '.click()'];
    const vus = gestes.filter((x) => code.replace(/a\.click\(\)/g, '').includes(x));
    dit(!vus.length, 'dans le code : aucun appel réseau ni geste (le seul clic est celui du lien d’export, dans sa fenêtre)', vus.join(', '));

    dit(!/Function\.prototype\.toString|defineProperty\(\s*f\b|['"]toString['"]|['"]name['"]\s*,\s*['"]length['"]/.test(code), 'aucun maquillage des enveloppes (ni nom, ni longueur, ni texte natif recopiés) — règle de Julien');
    console.log('\n── F. la fenêtre et l’aide');
    await pop.reload(); await pop.waitForTimeout(500);
    const nV = Number(await pop.getAttribute('li[data-site="vinted"]', 'data-chemins')), npV = Number(await pop.getAttribute('li[data-site="vinted"]', 'data-pages'));
    dit(nV === Object.keys(V.chemins).length && nV >= 5 && npV === 1, 'compteur par site (Vinted : réponses et pages)', `${nV} · ${npV}`);
    if (process.env.BANC_CAPTURE) { fs.mkdirSync(process.env.BANC_CAPTURE, { recursive: true }); await pop.setViewportSize({ width: 340, height: 400 }); await pop.screenshot({ path: path.join(process.env.BANC_CAPTURE, 'vrm-releve-fenetre.png') }); }
    const dl = pop.waitForEvent('download');
    await pop.click('#exporter');
    const fich = await dl;
    const f = path.join(prof, 'releve.json'); await fich.saveAs(f);
    const texte = fs.readFileSync(f, 'utf8'), J = JSON.parse(texte);
    dit(/^vrm-releve-\d{4}-\d{2}-\d{2}-\d{4}\.json$/.test(fich.suggestedFilename()) && J.outil === 'VRM Relevé — test' && J.sites && J.sites.vinted && J.sites.vinted.chemins['GET www.vinted.fr /api/v2/my_orders'],
      '« Exporter le relevé » : un fichier JSON daté, les formes de chaque site', fich.suggestedFilename());
    const fuitesF = SECRETS.filter((x) => texte.includes(x));
    dit(!fuitesF.length, 'le fichier exporté ne porte aucune valeur ni aucun en-tête', fuitesF.join(' | '));
    await pop.click('#effacer'); await pop.waitForTimeout(500);
    const apres = await pop.evaluate(async () => (await chrome.storage.local.get('vrmReleve')).vrmReleve || null);
    dit(apres === null && (await pop.getAttribute('li[data-site="vinted"]', 'data-chemins')) === '0', '« Tout effacer » vide le relevé et le compteur', JSON.stringify(apres));
    const aide = await ctx.newPage(); await aide.goto(`chrome-extension://${idR}/aide.html`);
    dit((await aide.locator('ol > li').count()) === 5, 'la page d’aide : 5 lignes');
    const zip = path.join(prof, 'r.zip');
    execFileSync(path.join(RELEVE, 'pack.sh'), [zip]);
    const noms = execFileSync('unzip', ['-Z1', zip]).toString().trim().split('\n');
    const M0 = JSON.parse(fs.readFileSync(path.join(RELEVE, 'manifest.json'), 'utf8'));
    const requis = ['manifest.json', M0.background.service_worker, ...M0.content_scripts.flatMap((x) => x.js), M0.action.default_popup, 'popup.js', 'style.css', 'aide.html', ...Object.values(M0.icons)];
    dit(noms.every((n) => n.startsWith('vrm-releve/')) && requis.every((r) => noms.includes('vrm-releve/' + r)) && !noms.some((n) => /banc|pack\.sh|\.zip$|LISEZMOI/.test(n)), 'pack.sh : un seul dossier « vrm-releve », tout ce que le manifeste demande', noms.join(' '));
    console.log('\n── G. le nom et les permissions');
    const hotes = [...M0.host_permissions, ...M0.content_scripts.flatMap((x) => x.matches)];
    dit(M0.name === 'VRM Relevé — test' && JSON.stringify(M0.permissions) === '["storage"]' && hotes.every((x) => /^https:\/\/\*\.(vinted\.fr|leboncoin\.fr|vestiairecollective\.com)\/\*$/.test(x)) && !M0.externally_connectable,
      '« VRM Relevé — test » ; storage seulement ; hôtes : vinted.fr, leboncoin.fr, vestiairecollective.com', JSON.stringify({ n: M0.name, p: M0.permissions, hotes }));
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', e && e.stack); }
  await ctx.close();
  console.log(`\n${ko ? '❌' : '✅'} vrm-releve : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
