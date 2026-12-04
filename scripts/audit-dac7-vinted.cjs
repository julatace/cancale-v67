// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « DÉCLARÉ PAR VINTED » — LA DÉCLARATION DAC7 LUE DANS SA PAGE, BORNÉE, SANS RIEN INVENTER (4 déc., ext. 5.543.0)
//
//  A. la page Vinted (VRAI inject.js + VRAI content.js, Chromium) remet au fond la réponse d'un chemin DAC7 / fiscal
//     (GET, 2xx, JSON) et rien d'autre ; aucune requête de plus ;
//  B. le VRAI fond (`_fond-vm.cjs`) n'en range qu'une capture BORNÉE dans `harvest_{compte}_dac7` : nombres, montants,
//     dates de période — AUCUN texte (nom, adresse, n° fiscal, IBAN, e-mail, téléphone, date de naissance) ;
//  C. le lecteur (VRAIE règle src/dac7Vinted.js) lit la forme PUBLIQUE DAC7 (schéma DPI : ReportingPeriod,
//     NumberOfActivities.NumbQ1…Q4, Consideration.ConsQ1…Q4), les formes plates usuelles, une carte par année ;
//  D. il n'invente rien : forme inconnue, ambiguïté, autre devise, autre année ⇒ « pas su » (jamais 0) ;
//  E. les trois états et l'écart avec le compteur de VRM.
//  Mutations : `--mutation nom` (`?` pour la liste) ⇒ rouge. Données INVENTÉES (dépôt public).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
const EXT = path.join(R, 'vinted-sync-extension');
let BG = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
let INJ = fs.readFileSync(path.join(EXT, 'inject.js'), 'utf8');
const REL = fs.readFileSync(path.join(EXT, 'content.js'), 'utf8');
let LECT = fs.readFileSync(path.join(R, 'src', 'dac7Vinted.js'), 'utf8');

const MUTATIONS = {
  // le fond garde les textes (nom, adresse…) tels quels
  'texte-garde': [['bg', `      return '<string>';\n    }\n    return '<' + typeof x + '>';`, `      return x;\n    }\n    return '<' + typeof x + '>';`]],
  // le fond garde un nombre sous une clé d'identité (n° fiscal, identifiant)
  'cle-sensible': [['bg', `    const sk = dac7Snake(k), sensible = DAC7_SENSIBLE.test(sk);`, `    const sk = dac7Snake(k), sensible = false;`]],
  // la page remet toute réponse JSON, pas seulement un chemin DAC7
  'tout-chemin': [['inj', `      if (!hoteVinted(u.hostname) || !RE_DAC7_PAGE.test(u.pathname)) return;`, `      if (!hoteVinted(u.hostname)) return;`], ['bg', `    if (!VINTED_HOTE.test(u.hostname) || !RE_DAC7_CHEMIN.test(u.pathname)) return false;`, `    if (!VINTED_HOTE.test(u.hostname)) return false;`]],
  // le lecteur prend un candidat même ambigu (le dernier vu)
  ambigu: [['lect', `  for (const y of ambigu) delete parAnnee[y];\n  return { parAnnee, ambigu: [...ambigu] };`, `  return { parAnnee, ambigu: [] };`]],
  // le lecteur accepte une autre devise
  devise: [['lect', `  if (dev && dev !== 'EUR') return null;`, ``]],
  // une ligne absente devient « 0 vente »
  'pas-su-zero': [['lect', `  if (!v) return { etat: 'pasSu' };`, `  if (!v) return { etat: 'lu', n: 0, centimes: 0, luLe: null };`]],
  // les trimestres ne sont plus additionnés (le premier seulement)
  trimestres: [['lect', `  for (const k of ks) { const x = lire(o[k]); if (x == null) return null; s += x; }`, `  { const x = lire(o[ks[0]]); if (x == null) return null; s = x; }`]],
};
const iM = process.argv.indexOf('--mutation');
const MUT = iM > 0 ? process.argv[iM + 1] : '';
if (MUT) {
  if (!MUTATIONS[MUT]) { console.log(`mutations : ${Object.keys(MUTATIONS).join(', ')}`); process.exit(MUT === '?' ? 0 : 2); }
  const F = { bg: BG, inj: INJ, lect: LECT };
  for (const [f, de, vers] of MUTATIONS[MUT]) { const n = F[f].split(de).length - 1; if (n !== 1) { console.log(`❌ mutation ${MUT} : ancre trouvée ${n} fois dans ${f}`); process.exit(2); } F[f] = F[f].replace(de, vers); }
  BG = F.bg; INJ = F.inj; LECT = F.lect;
  console.log(`(mutation « ${MUT} »)`);
}

let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`✅ ${quoi}`); } else { ko++; console.log(`❌ ${quoi}${det ? ' — ' + String(det).slice(0, 600) : ''}`); } };

const NOM = 'Gwendoline Martineau', RUE = '14 rue des Lilas', VILLE = 'Quimperlé', CP = '29300', EMAIL = 'gwen.martineau@exemple.fr';
const TEL = '+33612345678', TIN = '1234567890123', IBAN = 'FR7630006000011234567890189', NAISS = '1991-04-17', LOGIN = 'lea_du_92';
const SECRETS = [NOM, 'Martineau', RUE, 'Lilas', VILLE, CP, EMAIL, TEL, '612345678', TIN, IBAN, NAISS, LOGIN];
// La forme PUBLIQUE DAC7 (schéma DPI de l'OCDE, directive (UE) 2021/514), telle qu'un service la rendrait en JSON —
// valeurs inventées, et les champs d'identité qu'une déclaration porte réellement (nom, adresse, n° fiscal, IBAN…).
const DPI = () => ({
  MessageSpec: { ReportingPeriod: '2025-12-31', MessageRefId: 'FR2025-' + TIN },
  Remarque: `Vendeuse ${NOM}, ${RUE}, ${VILLE} — contact ${EMAIL}`, statut_affiche: LOGIN,
  ReportableSeller: {
    Identity: { IndividualSeller: { Name: { FirstName: 'Gwendoline', LastName: 'Martineau' }, BirthInfo: { BirthDate: NAISS }, TIN: TIN, Address: { Street: RUE, City: VILLE, PostCode: CP }, Email: EMAIL, Phone: TEL }, FinancialIdentifier: { Identifier: IBAN }, login: LOGIN },
    RelevantActivities: { SaleOfGoods: {
      Consideration: { ConsQ1: '312.50', ConsQ2: '410.00', ConsQ3: '598.20', ConsQ4: '702.80' },
      NumberOfActivities: { NumbQ1: 9, NumbQ2: 11, NumbQ3: 14, NumbQ4: 13 },
      Fees: { FeesQ1: '0.00', FeesQ2: '0.00', FeesQ3: '0.00', FeesQ4: '0.00' } } },
  },
});

(async () => {
  const L = await import('data:text/javascript;base64,' + Buffer.from(LECT).toString('base64'));

  console.log('── A. la page Vinted remet la réponse d’un chemin DAC7, et rien d’autre');
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const pg = await nav.newPage();
  const requetes = [];
  await pg.route('**/*', (r) => {
    const u = r.request().url(); requetes.push(r.request().method() + ' ' + u);
    if (/\/api\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/dac7/.test(u) ? DPI() : { user: { login: LOGIN, email: EMAIL } }) });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><body>x</body></html>' });
  });
  await pg.goto('https://www.vinted.fr/settings/dac7', { waitUntil: 'domcontentloaded' });
  await pg.evaluate(() => {
    window.__recu = [];
    window.chrome = { runtime: { id: 'x', getURL: (f) => 'about:blank#' + f, sendMessage: (m, cb) => { window.__recu.push(m); if (typeof cb === 'function') cb(undefined); }, onMessage: { addListener() {} }, lastError: null },
      storage: { local: { get: (k, cb) => { if (cb) cb({}); return Promise.resolve({}); }, set: () => Promise.resolve() }, onChanged: { addListener() {} } } };
  });
  await pg.addScriptTag({ content: REL });
  await pg.addScriptTag({ content: INJ });
  await pg.waitForTimeout(500);
  const avant = requetes.length;
  await pg.evaluate(async () => {
    await fetch('/api/v2/users/current/dac7_report?year=2025').then((r) => r.text());
    await fetch('/api/v2/users/current').then((r) => r.text());
    await new Promise((ok) => { const x = new XMLHttpRequest(); x.open('POST', '/api/v2/dac7_consent'); x.onloadend = ok; x.send('{}'); });
  });
  await pg.waitForTimeout(800);
  const dac = (await pg.evaluate(() => window.__recu)).filter((m) => m && m.kind === 'dac7');
  dit(dac.length === 1 && /dac7_report/.test(dac[0].url), 'A · une seule remise : le GET 2xx d’un chemin DAC7 (pas une autre lecture, pas un POST)', JSON.stringify(dac.map((m) => m.url)));
  dit(requetes.length - avant === 3, 'A · aucune requête de plus que celles de la page', String(requetes.length - avant));
  await nav.close();

  console.log('\n── B. le VRAI fond range une capture BORNÉE');
  const BGF = path.join(os.tmpdir(), `vrm-dac7-bg-${process.pid}.js`); fs.writeFileSync(BGF, BG);
  const FD = faireFond({ src: BGF, store: {} });
  try { fs.unlinkSync(BGF); } catch (_) {}
  FD.ctx.activeAccountId = async () => '111';
  const sender = { tab: { id: 7, url: 'https://www.vinted.fr/settings/dac7' }, url: 'https://www.vinted.fr/settings/dac7', frameId: 0, id: 'x' };
  for (const m of dac) await FD.envoyer(Object.assign({}, m, { from: 'cancale-content', domain: 'www.vinted.fr', canal: 'sur' }), sender);
  await FD.envoyer({ from: 'cancale-content', domain: 'www.vinted.fr', canal: 'sur', kind: 'dac7', url: 'https://www.vinted.fr/api/v2/users/current', body: JSON.stringify({ user: { login: LOGIN } }) }, sender);
  await new Promise((r) => setTimeout(r, 80));
  const ligne = FD.lignes.harvest_111_dac7;
  dit(!!ligne && ligne.type === 'dac7' && Object.keys(ligne.captures || {}).length === 1 && ligne.captures['/api/v2/users/current/dac7_report'], 'B · harvest_111_dac7 écrite, une capture (le chemin non DAC7 n’est pas rangé)', JSON.stringify(Object.keys((ligne && ligne.captures) || {})));
  const cap = ligne && ligne.captures['/api/v2/users/current/dac7_report'];
  const brut = JSON.stringify(ligne || {});
  const fuites = SECRETS.filter((x) => brut.includes(x));
  dit(!fuites.length, 'B · AUCUN texte ni identifiant dans la ligne (nom, adresse, code postal, e-mail, téléphone, n° fiscal, IBAN, naissance, pseudo)', fuites.join(' | '));
  const sog = cap && cap.capture && cap.capture.ReportableSeller && cap.capture.ReportableSeller.RelevantActivities && cap.capture.ReportableSeller.RelevantActivities.SaleOfGoods;
  dit(!!sog && sog.Consideration.ConsQ2 === '410.00' && sog.NumberOfActivities.NumbQ3 === 14 && cap.capture.MessageSpec.ReportingPeriod === '2025-12-31' && JSON.stringify(cap.params) === '["year"]', 'B · gardés : montants, nombres, période, noms des paramètres', JSON.stringify(cap && cap.capture).slice(0, 400));

  console.log('\n── C. le lecteur lit les formes connues');
  const bout = L.declarationsDac7([{ id: 'harvest_111_dac7', d: ligne }]);
  const e = L.etatDeclareDac7(bout, '111', 2025);
  dit(e.etat === 'lu' && e.n === 47 && e.centimes === 202350 && e.luLe > 0, 'C · bout à bout (page → fond → ligne → lecteur), forme DPI : 47 ventes · 2 023,50 € pour 2025', JSON.stringify(e));
  const plat = L.lireCaptureDac7({ data: { reporting_year: 2026, number_of_sales: 41, total_amount: { amount: '1834.20', currency_code: 'EUR' } } });
  dit(plat && plat.parAnnee['2026'] && plat.parAnnee['2026'].n === 41 && plat.parAnnee['2026'].centimes === 183420, 'C · forme plate snake_case (année, nombre, montant {amount, currency_code})', JSON.stringify(plat));
  const carte = L.lireCaptureDac7({ years: { 2024: { sales_count: 12, gross_amount: 640.5 }, 2025: { sales_count: 30, gross_amount: '1999.99' } } });
  dit(carte && carte.parAnnee['2024'].n === 12 && carte.parAnnee['2024'].centimes === 64050 && carte.parAnnee['2025'].centimes === 199999, 'C · une carte par année ({ "2024": …, "2025": … })', JSON.stringify(carte));

  console.log('\n── D. rien d’inventé');
  dit(L.lireCaptureDac7({ user: { login: '<string>' }, items: [{ price: '12.00' }] }) === null, 'D · forme inconnue ⇒ null (pas su), jamais 0');
  dit(L.lireCaptureDac7({ year: 2025, number_of_sales: 10 }) === null, 'D · un nombre sans montant ⇒ null');
  dit(L.lireCaptureDac7({ number_of_sales: 10, total_amount: '100.00' }) === null, 'D · sans année ⇒ null');
  const amb = L.lireCaptureDac7({ a: { year: 2025, number_of_sales: 10, total_amount: '100.00' }, b: { year: 2025, number_of_sales: 12, total_amount: '130.00' } });
  dit(amb && !amb.parAnnee['2025'] && amb.ambigu.includes('2025'), 'D · deux déclarations différentes pour la même année ⇒ pas su (ambigu)', JSON.stringify(amb));
  dit(L.lireCaptureDac7({ year: 2025, number_of_sales: 10, total_amount: { amount: '100.00', currency_code: 'GBP' } }) === null, 'D · une autre devise ⇒ écartée, jamais convertie');
  const deux = L.lireCaptureDac7({ year: 2025, number_of_sales: 10, sales_count: 11, total_amount: '100.00' });
  dit(deux === null, 'D · deux nombres côte à côte ⇒ on ne choisit pas', JSON.stringify(deux));

  console.log('\n── E. trois états, et l’écart');
  dit(L.etatDeclareDac7(undefined, '111', 2025).etat === 'enCours', 'E · en cours');
  dit(L.etatDeclareDac7(null, '111', 2025).etat === 'pasSu' && L.etatDeclareDac7({}, '111', 2025).etat === 'pasSu' && L.etatDeclareDac7(bout, '111', 2024).etat === 'pasSu' && L.etatDeclareDac7(bout, '222', 2025).etat === 'pasSu', 'E · pas su : lecture ratée, aucune ligne, autre année, autre compte');
  dit(L.declarationsDac7(null) === null, 'E · une lecture ratée reste « pas su » (null), jamais une liste vide');
  const ec = L.ecartDac7(e, { etat: 'lu', n: 45, cts: 198000 });
  dit(ec && ec.n === 2 && ec.centimes === 4350 && L.ecartDac7(e, { etat: 'lu', n: 47, cts: 202350 }) === null && L.ecartDac7(e, { etat: 'pasSu' }) === null, 'E · écart : +2 ventes · +43,50 € ; aucun écart ⇒ rien ; compteur pas lu ⇒ rien', JSON.stringify(ec));

  console.log(`\n${ko ? '❌' : '✅'} audit-dac7-vinted : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack)); process.exit(1); });
