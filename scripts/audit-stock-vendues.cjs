#!/usr/bin/env node
// ── audit-stock-vendues — LE STOCK NE PROPOSE JAMAIS UNE PAIRE PROUVÉE VENDUE (3 déc. 2026, lot stock-juste) ──
// Julien, 3 déc. : « j'ai encore des numéros et des paires de chaussures que tu me proposes qui ont été vendus depuis
// maintenant plus de 2 semaines ». Et sa décision du même jour : la carte « N° à écrire » est RETIRÉE d'Aujourd'hui et du
// Stock. Exécute les VRAIES règles (src/stockAnnonces.js, src/stockPreuvesVente.js) sur 50 PAIRES IDENTIQUES inventées
// (même titre, même marque, même taille — §2.4 « même avec 50 articles identiques, tu ne dois pas pouvoir te tromper ») :
//   A. une annonce prouvée vendue (vente lue, e-mail relié, « Vendue » de SON clic) n'est jamais une annonce actuelle,
//      même quand un dressing pas relu (« à confirmer ») la montre encore ;
//   B. AUCUNE présente ne disparaît à tort : les 46 autres restent, une vente SANS identité (même titre) ne retire rien ;
//   C. « à ranger » = en ligne seulement (une annonce « à confirmer » n'est jamais proposée) ;
//   D. la case d'une vendue s'allume « vendue » par SON N°, jamais un N° encore porté par une annonce actuelle (republiée) ;
//   E. la publication des paires présentes (`vinted_nums_physiques`) retire les vendues ; le Stock lit les mêmes preuves ;
//   F. la carte « N° à écrire » n'est plus rendue ni sur Aujourd'hui ni dans le Stock.
//   node scripts/audit-stock-vendues.cjs                  la règle du dépôt
//   node scripts/audit-stock-vendues.cjs --mutation=NOM   une règle réaffaiblie (doit rougir)
//   node scripts/audit-stock-vendues.cjs --prouve         toutes les mutations : chacune doit rougir
'use strict';
const fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src');

// [fichier, ancre, remplacement]
const MUTATIONS = {
  'ids-ignores': ['stockAnnonces.js', "      if (vendusIds && vendusIds.has(id)) { nVendues++; return; }\n", ''],
  'republiee-eteinte': ['stockPreuvesVente.js', '    if (k && !actuelles.has(k)) s.add(k);', '    if (k) s.add(k);'],
  'email-oublie': ['stockPreuvesVente.js', 'for (const src of [ventes, email, manuels])', 'for (const src of [ventes, manuels])'],
  'publication-sans-filtre': ['ecrans/Comptabilite.jsx', 'const presentes = sansVendues(annoncesPresentes, idsVendusStock);', 'const presentes = annoncesPresentes;'],
  'stock-sans-preuves': ['ecrans/Stock.jsx', 'vestiaire: vcStock, vendus, vendusIds, cle: cleNum', 'vestiaire: vcStock, vendus, cle: cleNum'],
  'carte-revenue': ['ecrans/Comptabilite.jsx', '              onRelier={() => demanderRelier(onNav)}\n', '              onRelier={() => demanderRelier(onNav)}\n              aEcrire={<CarteNumerosAEcrire/>}\n'],
};

const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };

if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + nom], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✓' : '✗'} mutation « ${nom} » ${rouge ? 'rougit' : 'RESTE VERTE'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}

const lire = (rel) => { try { return fs.readFileSync(path.join(SRC, rel), 'utf8'); } catch (_) { return ''; } };
const mutation = arg('mutation');
const sources = {};
const sourceDe = (rel) => {
  if (sources[rel] != null) return sources[rel];
  let s = lire(rel);
  if (mutation && MUTATIONS[mutation] && MUTATIONS[mutation][0] === rel) {
    const [, a, b] = MUTATIONS[mutation];
    if (!s.includes(a)) { console.log(`✗ ancre de la mutation « ${mutation} » introuvable`); process.exit(2); }
    s = s.replace(a, b);
  }
  return (sources[rel] = s);
};
if (mutation && !MUTATIONS[mutation]) { console.log('mutation inconnue : ' + mutation); process.exit(2); }

// Un module muté est écrit À CÔTÉ de l'original (ses imports relatifs restent justes), puis effacé.
const temporaires = [];
const importer = async (rel) => {
  const muté = mutation && MUTATIONS[mutation][0] === rel;
  if (!fs.existsSync(path.join(SRC, rel))) return null;
  let p = path.join(SRC, rel);
  if (muté) { p = path.join(SRC, rel.replace(/\.js$/, `.mut-${process.pid}.js`)); fs.writeFileSync(p, sourceDe(rel)); temporaires.push(p); }
  return import(pathToFileURL(p).href);
};

let ok = 0, ko = 0;
const verif = (nom, cond) => { if (cond) { ok++; console.log('  ✓ ' + nom); } else { ko++; console.log('  ✗ ' + nom); } };

(async () => {
  try {
    const sa = await importer('stockAnnonces.js');
    const pv = await importer('stockPreuvesVente.js');
    const cle = (n) => { const s = String(n == null ? '' : n).toUpperCase().replace(/[\s\-_.]/g, ''); return /^\d+$/.test(s) ? String(parseInt(s, 10)) : s; };

    // ── 50 PAIRES IDENTIQUES (inventées) : même titre, même marque, même taille ; photos et identifiants différents.
    const TITRE = 'Nike Air Max 90 blanc 42';
    const annonce = (i) => ({ id: 1000 + i, title: TITRE, brand: 'Nike', size: '42', photo: `https://images.exemple.test/f${1000 + i}.webp`, price: { amount: '80.0' } });
    const numeros = {};
    for (let i = 1; i <= 50; i++) numeros[String(1000 + i)] = { numero: String(i), title: TITRE, accountId: i <= 30 ? '111' : '222' };
    // Une ANCIENNE annonce vendue (1099) qui portait le N° 7, republiée : la nouvelle (1007) porte aussi le N° 7.
    numeros['1099'] = { numero: '7', title: TITRE, accountId: '111' };
    const enLigneA = []; for (let i = 1; i <= 30; i++) enLigneA.push(annonce(i));          // compte relu il y a 1 h
    const aConfB = []; for (let i = 31; i <= 50; i++) aConfB.push(annonce(i));             // compte relu il y a 16 jours
    const vinted = [
      { uid: '111', nom: 'compte_un', ok: true, lu: Date.now() - 3600e3, enLigne: enLigneA, aConfirmer: [], masquees: [] },
      { uid: '222', nom: 'compte_deux', ok: true, lu: Date.now() - 16 * 86400e3, enLigne: [], aConfirmer: aConfB, masquees: [] },
    ];
    // Les preuves : vente Vinted lue (1005, et l'ancienne 1099), e-mail relié (1010), « Vendue » de SON clic (1015),
    // et une vendue sur le compte pas relu (1035, vente lue). Une vente au MÊME TITRE sans identité : rien.
    const ventesLues = ['1005', '1099', '1035'];
    const email = ['1010'];
    const manuels = ['1015'];
    const venteSansIdentite = [null, '', undefined];

    // Sur le code d'avant (module absent), les contrôles de la RÈGLE du Stock tournent quand même : ils doivent rougir.
    if (!pv) verif('src/stockPreuvesVente.js existe (les preuves de vente d’Annonces, une règle)', false);
    const P = pv || { idsVendusPreuves: ({ ventes, email: e, manuels: m }) => new Set([...(ventes || []), ...(e || []), ...(m || [])].filter(Boolean).map(String)),
      numerosVendusParIdentite: () => new Set(), sansVendues: (l) => l };
    const ids = P.idsVendusPreuves({ ventes: [...ventesLues, ...venteSansIdentite], email, manuels });
    verif('les preuves réunies : vente lue, e-mail, son clic (5 identifiants)', ids.size === 5 && ['1005', '1010', '1015', '1035', '1099'].every((x) => ids.has(x)));
    verif('une vente sans identité (même titre) n’apporte rien', !ids.has('') && !ids.has('null') && !ids.has('undefined'));
    verif('une source pas lue (null) n’efface rien', P.idsVendusPreuves({ ventes: null, email: null, manuels: ['1015'] }).size === 1);

    const base = { vinted, numeros, ebay: { liste: [], illisibles: [] }, lbc: [], vendus: new Set(), cle, clePhoto: (u) => String(u || '').split('/').pop() };
    const aa = sa.annoncesActuelles({ ...base, vendusIds: ids });
    const numsActuels = new Set(aa.articles.map((a) => a.cle));
    // A
    verif('A · aucune annonce prouvée vendue n’est actuelle (N° 5, 10, 15, 35)', ['5', '10', '15', '35'].every((k) => !numsActuels.has(k)));
    verif('A · la vendue d’un compte « à confirmer » (N° 35) n’est pas présente', !aa.articles.some((a) => a.ids.includes('v:1035')));
    verif('A · les vendues retirées sont COMPTÉES (nVendues = 4)', aa.nVendues === 4);
    // B
    verif('B · les 46 autres paires identiques restent (aucune présente perdue)', aa.articles.length === 46 && [1, 2, 7, 20, 30, 31, 50].every((n) => numsActuels.has(String(n))));
    const aaSans = sa.annoncesActuelles({ ...base, vendusIds: P.idsVendusPreuves({ ventes: venteSansIdentite }) });
    verif('B · une vente au même titre SANS identité ne retire aucune des 50', aaSans.articles.length === 50);
    // C
    const pe = sa.partagerParEtat(aa.articles);
    verif('C · « à ranger » ne propose que l’en ligne : aucune « à confirmer » (31–50) n’y est', pe.enLigne.every((a) => Number(a.cle) <= 30) && pe.enLigne.length === 27);
    verif('C · les « à confirmer » sont dites à part (19, sans la vendue)', pe.aConfirmer.length === 19);
    // D
    const actuelles = new Set(aa.articles.map((a) => a.cle));
    const allumees = P.numerosVendusParIdentite({ ids, fiches: numeros, actuelles, cle });
    verif('D · la case de chaque vendue s’allume par SON N° (5, 10, 15, 35)', ['5', '10', '15', '35'].every((k) => allumees.has(k)));
    verif('D · l’ancienne vendue (1099) n’éteint pas la republiée au même N° 7', !allumees.has('7'));
    verif('D · lecture pas sue (actuelles null) ⇒ aucune case allumée', P.numerosVendusParIdentite({ ids, fiches: numeros, actuelles: null, cle }).size === 0);
    // E
    const presentes = P.sansVendues([...enLigneA, ...aConfB], ids);
    verif('E · paires présentes publiées : les vendues en sortent (46 restent)', presentes.length === 46 && !presentes.some((it) => ['1005', '1010', '1015', '1035'].includes(String(it.id))));
    const compta = sourceDe('ecrans/Comptabilite.jsx'), stock = sourceDe('ecrans/Stock.jsx');
    verif('E · Annonces publie les paires présentes SANS les vendues', /const presentes = sansVendues\(annoncesPresentes, idsVendusStock\);/.test(compta));
    verif('E · …avec les preuves d’Annonces (vente lue, e-mail relié, son clic)', /idsVendusPreuves\(\{ ventes: annoncesVenduesToutes,[\s\S]{0,160}emailSoldIds[\s\S]{0,120}manuels: soldManual \}\)/.test(compta));
    verif('E · Annonces publie les identifiants vendus pour le Stock (`vrm_stock_vendus.ids`)', /save\('vrm_stock_vendus', \{ nums: liste, ids, at: Date\.now\(\) \}\)/.test(compta));
    verif('E · le Stock passe les preuves à ses annonces actuelles', /vestiaire: vcStock, vendus, vendusIds, cle: cleNum/.test(stock));
    verif('E · le Stock lit les mêmes preuves (e-mail relié, son clic, ventes lues)', /idsVendusPreuves\(\{ ventes: venduSig[\s\S]{0,200}vinted_annonces_email_sold[\s\S]{0,80}vinted_annonces_vendues/.test(stock));
    verif('E · le Stock allume la case des vendues par identité', /numerosVendusParIdentite\(\{ ids: vendusIds, fiches: numeros, actuelles: actuellesCles, cle: cleNum \}\)/.test(stock));
    // F
    const app = sourceDe('App.jsx'), auj = sourceDe('natif/ecrans/Aujourdhui.jsx'), v2 = sourceDe('stockV2/StockV2.jsx');
    const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
    verif('F · Aujourd’hui ne rend plus la carte « N° à écrire »', !/<CarteNumerosAEcrire\b/.test(sansCom(compta)) && !/\baEcrire=\{/.test(sansCom(compta)));
    verif('F · le Stock ne rend plus la liste « N° à écrire »', !/<NumerosAEcrire\b/.test(sansCom(app)) && !/\baEcrire=\{/.test(sansCom(app)) && !/s\.aEcrire/.test(sansCom(v2)) && !/useNumerosAEcrire/.test(sansCom(stock)));
    verif('F · plus de ligne « nouveaux N° à écrire » dans les choses à faire d’Aujourd’hui', !/id: 'numeros-nouveaux'/.test(sansCom(compta)));
    verif('F · Aujourd’hui ne réserve plus de place à la carte', !/\{(ordinateur|!ordinateur) \? aEcrire : null\}/.test(sansCom(auj)));
  } catch (e) { if (e && e.message !== 'fin') { ko++; console.log('  ✗ erreur : ' + (e && e.stack || e)); } }
  finally { for (const p of temporaires) try { fs.unlinkSync(p); } catch (_) {} }
  console.log(`\n${ok} ✓ · ${ko} ✗${mutation ? ' (mutation ' + mutation + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})();
