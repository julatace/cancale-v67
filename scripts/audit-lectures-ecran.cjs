// ════════════════════════════════════════════════════════════════════════════
//  « À l'ouverture, seulement ce que l'écran montré montre » (src/lecturesEcran.js, 10 déc., chargement-rapide) —
//  la VRAIE règle EXÉCUTÉE contre un faux `fetch` qui note ses appels, et une fausse horloge.
//
//   1. un lot que l'écran ouvert montre part tout de suite ;
//   2. ouvert ailleurs, il attend que l'écran soit montré (`noterEcranPret`), puis le repos — jamais avant ;
//   3. passer sur un écran qui le montre le libère aussitôt ;
//   4. au plus le plafond : un écran qui ne se dit jamais prêt ne retient rien au-delà ;
//   5. avant que la coque dise son onglet, un lot attend (le préchargement part avant elle) ;
//   6. un lot inconnu, un écran déjà montré : tout de suite ;
//   7. la porte sur `fetch` : une lecture d'une ligne déclarée est retenue PUIS part telle quelle (même adresse, mêmes
//      en-têtes, même réponse) ; une écriture, une autre ligne, `in.(…)`, `or=`, une autre table, une route : jamais ;
//   8. une lecture retenue qui ÉCHOUE rend son échec (« pas su » reste « pas su ») ;
//   9. la mutation du banc (`__vrmMutationLecturesEcran='tout'`) ne retient rien.
//  `--prouve` réaffaiblit la règle (mutations) et exige du ROUGE.
//  Lancer : node scripts/audit-lectures-ecran.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const SRC = path.join(__dirname, '..', 'src', 'lecturesEcran.js');
const BASE = 'https://exemple.supabase.co';

let n = 0;
async function charger(texte) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'le-'));
  const f = path.join(dir, `le${n++}.mjs`);
  fs.writeFileSync(f, texte);
  try { return await import(pathToFileURL(f).href); } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
}
const tic = () => new Promise((r) => setImmediate(r));
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

async function juger(texte) {
  const fautes = [];
  const ok = (c, m) => { if (!c) fautes.push(m); };
  // Un repos du navigateur immédiat (le banc juge l'ORDRE, pas le délai).
  global.window = { requestIdleCallback: (f) => setTimeout(f, 0) };
  const M = await charger(texte);
  const { apresEcran, noterEcran, noterEcranPret, creerPorteEcran, _reinitialiser, LECTURES_ECRAN } = M;
  const libere = (p) => { let fait = false; p.then(() => { fait = true; }); return () => fait; };

  // 1
  _reinitialiser(); noterEcran('journee');
  let f = libere(apresEcran('cloche')); await tic(); ok(f(), '1 : la cloche sur Aujourd\'hui part tout de suite');
  // 2
  _reinitialiser(); noterEcran('ventes');
  f = libere(apresEcran('cloche')); await attendre(30); ok(!f(), '2 : la cloche sur Ventes attend l\'écran');
  noterEcranPret('annonces'); await attendre(10); ok(!f(), '2 : un AUTRE écran prêt ne libère rien');
  noterEcranPret('ventes'); await attendre(10); ok(f(), '2 : Ventes montré ⇒ la cloche part au repos');
  // 3
  _reinitialiser(); noterEcran('ventes');
  f = libere(apresEcran('cloche')); await attendre(10); ok(!f(), '3 : retenue sur Ventes');
  noterEcran('journee'); await tic(); ok(f(), '3 : passer sur Aujourd\'hui la libère');
  // 4
  _reinitialiser(); noterEcran('ventes');
  f = libere(apresEcran('cloche', { plafondMs: 40 })); await attendre(10); ok(!f(), '4 : retenue avant le plafond');
  await attendre(60); ok(f(), '4 : libérée au plafond');
  ok(M.PLAFOND_MS > 0 && M.PLAFOND_MS <= 10000, '4 : le plafond est borné (≤ 10 s)');
  // 5
  _reinitialiser();
  f = libere(apresEcran('tetesJournee')); await attendre(10); ok(!f(), '5 : avant l\'onglet, un lot attend');
  noterEcran('achats'); await tic(); ok(f(), '5 : Achats montre les têtes ⇒ libérées');
  _reinitialiser();
  f = libere(apresEcran('cloche')); await attendre(10); noterEcran('annonces'); await attendre(10); ok(!f(), '5 : Annonces ne montre pas la cloche ⇒ toujours retenue');
  // 6
  _reinitialiser(); noterEcran('ventes');
  f = libere(apresEcran('lot-inconnu')); await tic(); ok(f(), '6 : un lot inconnu n\'est jamais retenu');
  noterEcranPret('ventes'); await attendre(10);
  f = libere(apresEcran('cloche')); await tic(); ok(f(), '6 : écran déjà montré ⇒ tout de suite');
  ok(Array.isArray(LECTURES_ECRAN.cloche) && LECTURES_ECRAN.cloche.includes('journee'), '6 : la cloche est déclarée par Aujourd\'hui');
  // 7, 8
  _reinitialiser(); noterEcran('annonces');
  const appels = [];
  const faux = (u, init) => { appels.push({ u, init }); return Promise.resolve(/echec/.test(u) ? { ok: false, status: 503 } : { ok: true, status: 200, u }); };
  const fe = creerPorteEcran(faux, BASE);
  const R = `${BASE}/rest/v1/`;
  const h = { headers: { apikey: 'k', Authorization: 'Bearer t' } };
  const retenue = fe(R + 'app_data?id=eq.push_journal&select=n:data->n', h);
  const retenue2 = fe(R + 'app_data?id=like.vrm_relances_*&select=id&order=id.asc', h);
  const libres = [
    R + 'app_data?id=eq.main&select=data',
    R + 'app_data?id=in.(push_journal,main)&select=id',
    R + 'app_data?or=(id.eq.push_journal)&select=id',
    R + 'vinted_accounts?select=id',
    'https://autre.example/rest/v1/app_data?id=eq.push_journal',
  ];
  for (const u of libres) fe(u, h);
  fe(R + 'app_data?id=eq.push_journal', { method: 'POST', body: '[]' });
  await tic();
  ok(appels.length === libres.length + 1, `7 : seules les lectures déclarées sont retenues (${appels.length} appels, ${libres.length + 1} attendus)`);
  ok(!appels.some((a) => /push_journal&select|vrm_relances/.test(a.u) && !(a.init && a.init.method)), '7 : aucune lecture déclarée partie avant l\'écran');
  noterEcranPret('annonces');
  const r1 = await retenue; await retenue2;
  ok(appels.some((a) => a.u === R + 'app_data?id=eq.push_journal&select=n:data->n' && a.init === h), '7 : partie ensuite, même adresse, mêmes en-têtes');
  ok(r1 && r1.ok && r1.u === R + 'app_data?id=eq.push_journal&select=n:data->n', '7 : même réponse rendue');
  _reinitialiser(); noterEcran('annonces');
  const ech = fe(R + 'app_data?id=eq.push_journal&select=echec', h);
  noterEcranPret('annonces');
  const re = await ech; ok(re && re.ok === false && re.status === 503, '8 : un échec reste un échec');
  // 9
  _reinitialiser(); noterEcran('ventes'); global.window.__vrmMutationLecturesEcran = 'tout';
  f = libere(apresEcran('cloche')); await tic(); ok(f(), '9 : la mutation du banc ne retient rien');
  delete global.window.__vrmMutationLecturesEcran;
  _reinitialiser();
  return fautes;
}

const MUTATIONS = [
  ['tout part tout de suite', (s) => s.replace("if (mutation() || !LECTURES_ECRAN[lot]", 'if (true || mutation() || !LECTURES_ECRAN[lot]')],
  ['un autre écran prêt libère', (s) => s.replace("if (e && e !== etat.courant) return;", '')],
  ['naviguer ne libère pas', (s) => s.replace('liberer((a) => ecranMontre(a.lot, e));', '')],
  ['sans plafond', (s) => s.replace("a.t = setTimeout(() => { attentes.delete(a); noter('plafond', lot); ok(); }, opts.plafondMs != null ? opts.plafondMs : PLAFOND_MS);", 'a.t = 0;')],
  ['la porte retient tout', (s) => s.replace("if (url && methode === 'GET' && url.indexOf(prefixe) === 0) {", "if (url) {").replace("const lot = lotRetenu(url.slice(prefixe.length));", "const lot = 'cloche';")],
  ['la porte ne retient rien', (s) => s.replace("if (lot) return apresEcran(lot).then(() => fetchOrig(input, init));", '')],
  ['in.(…) retenu', (s) => s.replace("const m = /^(eq|like)\\.(.+)$/.exec(v);", "const m = /^(eq|like|in)\\.\\(?([^,)]+)/.exec(v);")],
];

(async () => {
  const src = fs.readFileSync(SRC, 'utf8');
  const fautes = await juger(src);
  for (const f of fautes) console.log('  ❌ ' + f);
  console.log(fautes.length ? `❌ ${fautes.length} défaut(s)` : '✅ lecturesEcran : la règle tient');
  let ko = fautes.length;
  if (process.argv.includes('--prouve')) {
    for (const [nom, mut] of MUTATIONS) {
      const m = mut(src);
      if (m === src) { console.log(`  ❌ mutation « ${nom} » : motif introuvable`); ko++; continue; }
      const f = await juger(m);
      console.log(f.length ? `  ✅ mutation « ${nom} » : rouge (${f[0]})` : `  ❌ mutation « ${nom} » : reste vert`);
      if (!f.length) ko++;
    }
  }
  process.exit(ko ? 1 : 0);
})();
