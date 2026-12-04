// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « MESURER LES PAGES, 24 H » NE GARDE AUCUNE VALEUR (4 déc., ext. 5.543.0)
//
//  Julien : « des extensions de test pour scrapper tous les sites ». L'extension note la FORME de chaque réponse JSON
//  que la PAGE reçoit déjà sur vinted.fr, leboncoin.fr, vestiairecollective.com. Ce banc sert, sur chaque site, une page
//  et des réponses PIÉGÉES (pseudos, noms, adresses, e-mails, téléphones, messages, montants, identifiants), charge le
//  VRAI relais (content.js · lbc-relay.js · vc.js) et le VRAI script de page (inject.js · lbc-inject.js · vc-inject.js)
//  dans Chromium, fait faire à la page ses requêtes (fetch et XHR), puis passe ce qui a été relayé au VRAI background.js
//  (`_fond-vm.cjs`) jusqu'aux lignes `harvest_{compte}_mesure_{site}` de la fausse base. On juge :
//   A. la règle `<mesure-regle>` est la MÊME, ligne pour ligne, dans les trois pages et dans le fond ;
//   B. chaque site relaie la forme (chemins des clés, types, :id, noms des paramètres) — sinon C passerait à vide ;
//   C. AUCUNE valeur dans ce que la page relaie ;
//   D. AUCUNE valeur dans les lignes écrites ; le fond rebâtit (un champ forgé, un autre site, un type inconnu tombent) ;
//   E. aucune requête de plus ; éteint, rien n'est noté ; le fond jette tout quand il est éteint ; 24 h ⇒ éteint seul.
//  Mutations (§6.1, `--mutation nom`, `--mutation ?`) : chacune réaffaiblit UNE règle ⇒ rouge.
//  Données INVENTÉES (dépôt public).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const { faireFond } = require('./_fond-vm.cjs');
const EXT = path.join(__dirname, '..', 'vinted-sync-extension');
const lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const F = { inject: lire('inject.js'), lbc: lire('lbc-inject.js'), vc: lire('vc-inject.js'), bg: lire('background.js'),
  content: lire('content.js'), lbcRelay: lire('lbc-relay.js'), vcRelay: lire('vc.js') };

const PAGES = ['inject', 'lbc', 'vc'];
const PARTOUT = (de, vers) => [...PAGES.map((p) => [p, '  ' + de, '  ' + vers]), ['bg', de, vers]];
const MUTATIONS = {
  // une feuille garde sa VALEUR au lieu de son type
  'valeur-feuille': PARTOUT(`    forme.add(pre + ':' + (x === null ? 'null' : typeof x === 'string' ? 'string' : typeof x === 'number' ? 'number' : typeof x === 'boolean' ? 'boolean' : 'null'));`, `    forme.add(pre + ':' + String(x));`),
  // une clé qui ressemble à une donnée (pseudo, e-mail) est gardée telle quelle
  'cle-brute': PARTOUT(`function mesCle(k) { const t = String(k == null ? '' : k); return t === '{k}' || (/^[A-Za-z_$][A-Za-z0-9_$-]{0,39}$/.test(t) && !/\\d{2,}/.test(t)) ? t : '{k}'; }`, `function mesCle(k) { return String(k == null ? '' : k); }`),
  // le chemin garde ses identifiants et le pseudo qui suit /member/
  'chemin-brut': PARTOUT(`  return a.map((x, i) => (i === 0 ? '' : mesSegment(x, a[i - 1]))).join('/').slice(0, 200);`, `  return a.join('/').slice(0, 200);`),
  // la page ne s'éteint plus à l'heure de fin
  'sans-fin-page': [['inject', `  const mesActif = () => mesFin > 0 && Date.now() < mesFin;`, `  const mesActif = () => mesFin > 0;`]],
  // le fond ne s'éteint plus au bout de 24 h
  'sans-fin-fond': [['bg', `const mesActive = (s, t = Date.now()) => !!(s && s.actif === true && Number(s.fin) > t);`, `const mesActive = (s) => !!(s && s.actif === true);`],
    ['bg', `    if (s && s.actif === true && !(Number(s.fin) > Date.now())) { s.actif = false; s.raison = 'delai';`, `    if (false) { s.actif = false; s.raison = 'delai';`]],
  // le fond garde l'entrée telle qu'elle arrive (plus rebâtie)
  'fond-brut': [['bg', `      const e = entreeMesure(e0, site); if (!e) continue;`, `      const e = Object.assign({ q: [], st: {}, forme: [], listes: {}, n: 1 }, e0); if (!e.p) continue;`],
    ['bg', `    const e = entreeMesure(Object.assign({}, c, { n: 1 }), g.site);`, `    const e = c;`]],
  // la page relaie aussi le corps brut
  'corps-brut': [['inject', `        mesNoter(m, h, p, q, st, j === undefined ? null : mesForme(j));`, `        mesNoter(m, h, p, q, st, j === undefined ? null : { forme: [String(t).slice(0, 2000)], listes: {} });`]],
};
const iM = process.argv.indexOf('--mutation');
const MUT = iM > 0 ? process.argv[iM + 1] : '';
if (MUT) {
  if (!MUTATIONS[MUT]) { console.log(`mutations : ${Object.keys(MUTATIONS).join(', ')}`); process.exit(MUT === '?' ? 0 : 2); }
  for (const [f, de, vers] of MUTATIONS[MUT]) { const n = F[f].split(de).length - 1; if (n !== 1) { console.log(`❌ mutation ${MUT} : ancre trouvée ${n} fois dans ${f}`); process.exit(2); } F[f] = F[f].replace(de, vers); }
  console.log(`(mutation « ${MUT} »)`);
}

let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`✅ ${quoi}`); } else { ko++; console.log(`❌ ${quoi}${det ? ' — ' + String(det).slice(0, 700) : ''}`); } };

// Les VRAIES valeurs servies (inventées, mais de la forme des vraies).
const PSEUDO = 'lea_du_92', NOM = 'Martineau', PRENOM = 'Gwendoline', RUE = '14 rue des Lilas', VILLE = 'Quimperlé', CP = '29300';
const EMAIL = 'gwen.martineau@exemple.fr', TEL = '+33612345678', MSG = 'Bonjour je passe chercher la paire demain soir', MONTANT = '1234.56';
const ITEM = '91847362', USER = '48213377', UUID = '3c9d7e1a-5b2f-4c8d-9e0a-7f6b5c4d3e2a', IBAN = 'FR7630006000011234567890189';
const SECRETS = [PSEUDO, NOM, PRENOM, RUE, 'Lilas', VILLE, CP, EMAIL, 'gwen.martineau', TEL, '612345678', MSG, 'Bonjour', MONTANT, '1234', '87.65', ITEM, USER, UUID, IBAN];
const PIEGE = () => ({
  user: { id: Number(USER), login: PSEUDO, real_name: `${PRENOM} ${NOM}`, email: EMAIL, phone: TEL,
    address: { line1: RUE, city: VILLE, postal_code: CP }, iban: IBAN, balance: { amount: MONTANT, currency_code: 'EUR' }, solde: 87.65 },
  messages: [{ id: UUID, body: MSG, sender: { login: PSEUDO } }, { id: 2, body: MSG }],
  par_pseudo: { [PSEUDO]: { n: 3 }, [EMAIL]: { n: 1 } },
  [USER]: { total: 87.65 },
});

const SITES = {
  vinted: { origine: 'https://www.vinted.fr', api: 'https://www.vinted.fr', relais: 'content', page: 'inject', kind: (m) => m && m.kind === 'mesure' },
  leboncoin: { origine: 'https://www.leboncoin.fr', api: 'https://api.leboncoin.fr', relais: 'lbcRelay', page: 'lbc', kind: (m) => m && m.from === 'cancale-lbc' && m.action === 'mesure' },
  vestiaire: { origine: 'https://www.vestiairecollective.com', api: 'https://apiv2.vestiairecollective.com', relais: 'vcRelay', page: 'vc', kind: (m) => m && m.from === 'cancale-vc' && m.action === 'mesure' },
};

async function jouerSite(nav, site, allume) {
  const S = SITES[site];
  const ctx = await nav.newContext();
  const pg = await ctx.newPage();
  const requetes = [];
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    requetes.push(r.request().method() + ' ' + u);
    if (/\/api\//.test(u) || /\/v1\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json; charset=utf-8', body: JSON.stringify(PIEGE()) });
    if (/pub\.exemple\.org/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ email: EMAIL }) });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"></head><body><main>' + 'Annonces '.repeat(80) + '<input><input><input></main></body></html>' });
  });
  await pg.goto(`${S.origine}/member/${USER}-${PSEUDO}?email=${encodeURIComponent(EMAIL)}`, { waitUntil: 'domcontentloaded' });
  const FIN = Date.now() + 24 * 3600000;
  await pg.evaluate(({ FIN, allume }) => {
    window.__recu = []; window.__ecoutes = [];
    const store = { vrmMesure: allume ? { actif: true, debut: Date.now() - 1000, fin: FIN } : null };
    window.__store = store;
    window.chrome = {
      runtime: { id: 'x', getURL: (f) => 'about:blank#' + f, sendMessage: (m, cb) => { window.__recu.push(m); if (typeof cb === 'function') cb(undefined); }, onMessage: { addListener() {} }, lastError: null, getManifest: () => ({ version: '0' }) },
      storage: { local: { get: (k, cb) => { const o = {}; for (const c of [].concat(k)) if (store[c] !== undefined && store[c] !== null) o[c] = store[c]; if (cb) cb(o); return Promise.resolve(o); }, set: (o, cb) => { const ch = {}; for (const c of Object.keys(o)) { ch[c] = { oldValue: store[c], newValue: o[c] }; store[c] = o[c]; } for (const f of window.__ecoutes) f(ch, 'local'); if (cb) cb(); return Promise.resolve(); }, remove: (k, cb) => { if (cb) cb(); return Promise.resolve(); } },
        session: { get: (k, cb) => { if (cb) cb({}); return Promise.resolve({}); }, set: (o, cb) => { if (cb) cb(); return Promise.resolve(); } },
        onChanged: { addListener: (f) => window.__ecoutes.push(f) } },
    };
  }, { FIN, allume });
  // L'ordre du manifeste : Vinted et Leboncoin, le relais écoute avant que la page ouvre son canal ; Vestiaire, le
  // script de page (monde MAIN) d'abord, puis le relais.
  for (const f of site === 'vestiaire' ? [S.page, S.relais] : [S.relais, S.page]) await pg.addScriptTag({ content: F[f] });
  await pg.waitForTimeout(800);
  const avant = requetes.length;
  await pg.evaluate(async ({ api, USER, UUID, EMAIL }) => {
    await fetch(`${api}/api/v2/users/${USER}/items?page=2&email=${encodeURIComponent(EMAIL)}`, { credentials: 'include' }).then((r) => r.text());
    await fetch(`${api}/api/v2/conversations/${UUID}`).then((r) => r.json());
    await new Promise((ok) => { const x = new XMLHttpRequest(); x.open('GET', `${api}/v1/member/lea_du_92/wallet`); x.onloadend = ok; x.send(); });
    await new Promise((ok) => { const x = new XMLHttpRequest(); x.open('GET', `${api}/api/v2/x/settings?login=lea_du_92`); x.responseType = 'json'; x.onloadend = ok; x.send(); });
    await fetch('https://pub.exemple.org/api/pixel?email=x').then((r) => r.text()).catch(() => {});
  }, { api: S.api, USER, UUID, EMAIL });
  await pg.waitForTimeout(3800);
  const recu = (await pg.evaluate(() => window.__recu)).filter(S.kind);
  const gestes = requetes.slice(avant);
  return { pg, ctx, recu, gestes, requetes };
}

(async () => {
  console.log('── A. une règle, quatre exécutions');
  const bloc = (t) => { const i = t.indexOf('// <mesure-regle>'), j = t.indexOf('// </mesure-regle>'); return i >= 0 && j > i ? t.slice(i, j).split('\n').map((l) => l.trim()).join('\n') : null; };
  const blocs = ['inject', 'lbc', 'vc', 'bg'].map((k) => bloc(F[k]));
  dit(blocs.every(Boolean) && blocs.every((b) => b === blocs[0]), 'le bloc <mesure-regle> est le même dans inject.js, lbc-inject.js, vc-inject.js et background.js', blocs.map((b) => !!b).join(' '));

  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const BGF = path.join(os.tmpdir(), `vrm-mesure-bg-${process.pid}.js`); fs.writeFileSync(BGF, F.bg);
  const FD = faireFond({ src: BGF, store: { vrmIdNavigateur: '0123456789abcdef' } });
  try { fs.unlinkSync(BGF); } catch (_) {}
  FD.ctx.activeAccountId = async () => '111';
  FD.ctx.compteVcOnglet = async () => '777';
  FD.store.vrmLbcTransport = { 8: { source: 'prive', compte: 'lbc-account:abc-555', ambigue: false } };

  const dem = await FD.ctx.commandeMesure({ quoi: 'demarrer' });
  const s0 = FD.store.vrmMesure;
  dit(dem && dem.actif === true && s0 && s0.fin - s0.debut === 24 * 3600000, 'le fond allume la mesure pour 24 h exactement', JSON.stringify(dem));

  const onglets = { vinted: 7, leboncoin: 8, vestiaire: 9 };
  const lignesAttendues = { vinted: 'harvest_111_mesure_vinted', leboncoin: 'harvest_abc-555_mesure_leboncoin', vestiaire: 'harvest_777_mesure_vestiaire' };
  const ouverts = [];
  for (const site of Object.keys(SITES)) {
    console.log(`\n── ${site}`);
    const R = await jouerSite(nav, site, true);
    ouverts.push(R);
    const ev = R.recu.flatMap((m) => m.ev || []);
    // B. la forme est relayée
    const items = ev.find((e) => /\/api\/v2\/users\/:id\/items$/.test(e.p));
    dit(!!items && (items.forme || []).includes('$.user.login:string') && (items.forme || []).includes('$.messages[].body:string') && (items.forme || []).includes('$.user.balance.amount:string') && items.listes && items.listes['$.messages'] === 2 && JSON.stringify(items.q) === '["page","email"]',
      `B · ${site} : la forme d'une réponse (clés, types, longueur des listes, noms des paramètres)`, JSON.stringify(items || ev.map((e) => e.p)));
    dit(ev.some((e) => e.p === '/api/v2/conversations/:id') && ev.some((e) => e.p === '/v1/member/:x/wallet') && ev.some((e) => e.p === '/api/v2/x/settings' && (e.forme || []).length > 3),
      `B · ${site} : :id, :x et XHR (texte et json)`, JSON.stringify(ev.map((e) => [e.p, (e.forme || []).length])));
    dit(!ev.some((e) => /exemple/.test(JSON.stringify(e))), `B · ${site} : une réponse d'un autre site n'est pas notée`);
    // C. aucune valeur
    const brut = JSON.stringify(R.recu);
    const fuites = SECRETS.filter((x) => brut.includes(x));
    dit(!fuites.length, `C · ${site} : ni pseudo, nom, adresse, e-mail, téléphone, message, montant, identifiant, IBAN dans ce que la page relaie`, fuites.join(' | '));
    // E. aucune requête de plus
    dit(R.gestes.length === 5, `E · ${site} : la page n'a envoyé que ses 5 requêtes (aucune de la mesure)`, R.gestes.join(' | '));
    // vers le fond
    const sender = { tab: { id: onglets[site], url: `${SITES[site].origine}/member/x` }, url: `${SITES[site].origine}/member/x`, frameId: 0, id: 'x' };
    for (const m of R.recu) await FD.envoyer(Object.assign({}, m, site === 'vinted' ? { from: 'cancale-content', domain: 'www.vinted.fr', canal: 'sur' } : {}), sender);
  }
  // un message forgé : autre site, valeurs, type inconnu, chemin brut
  const sV = { tab: { id: 7, url: 'https://www.vinted.fr/x' }, url: 'https://www.vinted.fr/x', frameId: 0, id: 'x' };
  await FD.envoyer({ from: 'cancale-content', domain: 'www.vinted.fr', canal: 'sur', kind: 'mesure', ev: [
    { m: 'GET', h: 'www.vinted.fr', p: `/member/${PSEUDO}/${USER}`, q: [EMAIL, 'ok'], st: { 200: 1 }, forme: [`$.${PSEUDO}:string`, `$.a:${MSG}`, `$.b:string`, `${EMAIL}:string`], listes: { [`$.${EMAIL}`]: 3 }, n: 1, texte: MSG },
    { m: 'GET', h: 'pub.exemple.org', p: '/x', st: { 200: 1 }, forme: ['$.email:string'], n: 1 },
    { m: 'GET', h: 'www.leboncoin.fr', p: '/lbc', st: { 200: 1 }, forme: ['$.x:string'], n: 1 }] }, sV);
  await new Promise((r) => setTimeout(r, 50));
  await FD.ctx.ecrireLignesMesure(true);

  console.log('\n── D. les lignes écrites par le VRAI fond');
  for (const site of Object.keys(SITES)) {
    const d = FD.lignes[lignesAttendues[site]];
    dit(!!d && d.site === site && Array.isArray(d.chemins) && d.chemins.some((c) => (c.forme || []).includes('$.user.address.city:string') && c.n >= 1 && c.premier && c.dernier),
      `D · ${lignesAttendues[site]} écrite (forme, vues, première et dernière vue)`, Object.keys(FD.lignes).filter((k) => /mesure/.test(k)).join(', '));
  }
  const toutes = Object.keys(FD.lignes).filter((k) => /_mesure_/.test(k)).map((k) => FD.lignes[k]);
  const brutL = JSON.stringify(toutes);
  const fuitesL = SECRETS.filter((x) => brutL.includes(x));
  dit(toutes.length === 3 && !fuitesL.length, 'D · AUCUNE valeur dans les lignes (ni pseudo, nom, adresse, e-mail, téléphone, message, montant, identifiant, IBAN)', fuitesL.join(' | ') + ' · ' + toutes.length);
  const v = FD.lignes[lignesAttendues.vinted];
  const forge = v && v.chemins.find((c) => c.p === '/member/:x/:id');
  dit(!!forge && JSON.stringify(forge.q) === '["{k}","ok"]' && JSON.stringify(forge.forme) === '["$.{k}:string","$.b:string"]' && !('texte' in forge) && !v.chemins.some((c) => /exemple|leboncoin/.test(c.h)),
    'D · le fond rebâtit : chemin refait, clé de donnée en {k}, type inconnu jeté, champ inconnu jeté, autre site jeté', JSON.stringify(forge));
  dit(toutes.every((d) => JSON.stringify(d).length <= 300000), 'D · une ligne reste sous 300 Ko');

  console.log('\n── E. éteint, rien ; 24 h, éteint seul');
  // la page : éteinte dès le départ
  const R0 = await jouerSite(nav, 'vinted', false);
  dit(R0.recu.length === 0, 'E · éteint : la page ne note rien', String(R0.recu.length));
  await R0.ctx.close();
  // la page : l'heure de fin passée ⇒ plus rien
  const RV = ouverts[0];
  await RV.pg.evaluate(() => window.chrome.storage.local.set({ vrmMesure: { actif: true, debut: Date.now() - 1000, fin: Date.now() + 1200 } }));
  await RV.pg.waitForTimeout(1600);
  const n0 = (await RV.pg.evaluate(() => window.__recu)).length;
  await RV.pg.evaluate(() => fetch('/api/v2/encore').then((r) => r.text()));
  await RV.pg.waitForTimeout(3600);
  const n1 = (await RV.pg.evaluate(() => window.__recu)).length;
  dit(n1 === n0, 'E · l’heure de fin passée : la page s’éteint seule', `${n0} → ${n1}`);
  // le fond : 24 h passées ⇒ éteint, et ce qui arrive est jeté
  const s = FD.store.vrmMesure; s.fin = Date.now() - 1; FD.store.vrmMesure = s;
  const avantN = JSON.stringify(FD.store.vrmMesureDonnees).length;
  const r = await FD.ctx.recevoirMesure([{ m: 'GET', h: 'www.vinted.fr', p: '/api/v2/apres', st: { 200: 1 }, forme: ['$.a:string'], n: 1 }], sV);
  const etat = await FD.ctx.commandeMesure({ quoi: 'etat' });
  dit(r && r.actif === false && etat.actif === false && etat.raison === 'delai' && JSON.stringify(FD.store.vrmMesureDonnees).length === avantN, 'E · 24 h passées : le fond s’éteint seul et jette ce qui arrive', JSON.stringify({ r, etat }));
  await FD.ctx.commandeMesure({ quoi: 'demarrer' });
  await FD.ctx.commandeMesure({ quoi: 'arreter' });
  const r2 = await FD.ctx.recevoirMesure([{ m: 'GET', h: 'www.vinted.fr', p: '/api/v2/apres', st: { 200: 1 }, forme: ['$.a:string'], n: 1 }], sV);
  dit(r2 && r2.actif === false && FD.store.vrmMesure.actif === false, 'E · « Arrêter » : éteint, plus rien n’est pris', JSON.stringify(r2));

  for (const R of ouverts) await R.ctx.close().catch(() => {});
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} audit-mode-mesure : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack)); process.exit(1); });
