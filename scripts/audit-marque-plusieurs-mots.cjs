#!/usr/bin/env node
// ══════════════════════════════════════════════════════════════════════════
//  « NEW BALANCE 550 » NE FAIT JAMAIS UNE MARQUE « NEW » (21 déc. 2026)
//
//  Vu sur la feuille Filtres (390, sombre) : « New 47 » ET « New Balance 12 ». La cause : des bases de banc qui posaient
//  `brand_title` = premier mot du titre (l'app, elle, lit le champ de l'annonce — décision du 17 déc., audit-annonces-facettes).
//  Ce contrôle tient la règle PARTOUT où une marque est comptée :
//   A. Annonces (facettes) : la marque vient du champ de l'annonce ; un titre seul ne donne rien, jamais un premier mot ;
//   B. Argent → Mes chiffres (anneau des marques) : `clesVenteStats` = champ de l'annonce, sinon `extractBrand` (App.jsx),
//      la plus LONGUE marque connue (« New Balance », « Air Jordan », « Onitsuka Tiger »…), jamais un premier mot ;
//   C. Facture Pro : `marqueDuTitre` — même règle ;
//   D. les bases de banc : `_marque-banc.cjs`, et aucun `brand_title: … .split(' ')[0]` dans `scripts/bancs/` ;
//   E. aucun code de l'app ni de l'extension ne coupe une marque au premier mot (`brand`/`marque` … `.split(' ')[0]`).
//
//  node scripts/audit-marque-plusieurs-mots.cjs                  le contrôle
//  node scripts/audit-marque-plusieurs-mots.cjs --mutation=NOM   une règle réaffaiblie (premiermot, tri, banc, facette)
//  node scripts/audit-marque-plusieurs-mots.cjs --prouve         chaque mutation doit rougir
// ══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const lire = (p) => fs.readFileSync(path.join(RACINE, p), 'utf8');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n)); return a ? (a.split('=')[1] || true) : null; };

const MUTATIONS = {
  // extractBrand coupe au premier mot
  premiermot: ['app', "for(const b of KNOWN_BRANDS){if(t.includes(b.toLowerCase())) return b;}", "return text.trim().split(' ')[0];"],
  // une marque courte passe devant une marque de plusieurs mots qui la contient (« Jordan » avant « Air Jordan »)
  tri: ['app', "'Diadora','Lotto'];", "'Diadora','Lotto'];KNOWN_BRANDS.unshift('Jordan','New');"],
  // la base de banc coupe au premier mot
  banc: ['banc', "return m || t.split(' ')[0];", "return t.split(' ')[0];"],
  // la facette devine la marque par le premier mot du titre
  facette: ['fac', "const premier = (champ) => { for (const x of ann) { const v = propre(x && x[champ]); if (v) return v; } return ''; };",
    "const premier = (champ) => { for (const x of ann) { const v = propre(x && x[champ]); if (v) return v; } if (champ === 'marque') { const t = propre(a && a.titre); return t ? t.split(' ')[0] : ''; } return ''; };"],
};

const FICHIERS = { app: 'src/App.jsx', banc: 'scripts/bancs/_marque-banc.cjs', fac: 'src/articles/facettes.js', fp: 'src/facturePro/langues.js' };
function texte(k, mutation) {
  let t = lire(FICHIERS[k]);
  const m = mutation && MUTATIONS[mutation];
  if (m && m[0] === k) { if (!t.includes(m[1])) throw new Error('mutation ' + mutation + ' : texte introuvable (règle déplacée ?)'); t = t.replace(m[1], m[2]); }
  return t;
}

let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) verts++; else rouges++; console.log((ok ? '✅ ' : '❌ ') + quoi + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 300))); };

async function principal(mutation) {
  if (mutation && !MUTATIONS[mutation]) throw new Error('mutation inconnue : ' + mutation);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-marque-'));

  // B. extractBrand et KNOWN_BRANDS, lus dans App.jsx et exécutés tels quels.
  const app = texte('app', mutation);
  const debut = app.indexOf('const KNOWN_BRANDS=['), fin = app.indexOf('\n}\n', app.indexOf('function extractBrand(text){', debut));
  dit(debut >= 0 && fin > debut, 'B0 KNOWN_BRANDS et extractBrand trouvés dans src/App.jsx');
  const { extractBrand, KNOWN_BRANDS } = new Function(app.slice(debut, fin + 2) + '\nreturn { extractBrand, KNOWN_BRANDS };')();
  // B4 : extractBrand rend la PREMIÈRE marque trouvée ; une marque contenue dans une autre (« Jordan » dans « Air Jordan »)
  // doit donc venir APRÈS elle dans la liste.
  const malRanges = [];
  KNOWN_BRANDS.forEach((court, i) => KNOWN_BRANDS.forEach((long, j) => { if (long !== court && long.toLowerCase().includes(court.toLowerCase()) && i < j) malRanges.push(court + ' avant ' + long); }));
  dit(!malRanges.length, 'B4 KNOWN_BRANDS : une marque contenue dans une autre vient après elle', malRanges);
  const CAS = [['New Balance 550 crème taille 42', 'New Balance'], ['new balance 9060 grise', 'New Balance'], ['Air Jordan 1 Mid taille 43', 'Air Jordan'],
    ['Le Coq Sportif Arthur Ashe', 'Le Coq Sportif'], ['Sergio Tacchini Young Line', 'Sergio Tacchini'], ['Casquette New Era 9Forty', 'New Era'], ['Under Armour HOVR', 'Under Armour']];
  for (const [t, attendu] of CAS) dit(extractBrand(t) === attendu, `B1 extractBrand(« ${t} ») = « ${attendu} »`, extractBrand(t));
  dit(!['New', 'Air', 'Le', 'Under', 'Sergio'].includes(extractBrand('New Balance 550')), 'B2 « New Balance 550 » ne donne jamais un premier mot', extractBrand('New Balance 550'));
  // clesVenteStats : le champ de l'annonce d'abord.
  const cles = /const clesVenteStats = \(titre, it\) => \(\{\n  marque: \(it && it\.brand\) \|\| extractBrand\(titre \|\| ''\) \|\| '',/.test(app);
  dit(cles, 'B3 Mes chiffres : la marque = le champ de l\'annonce, sinon extractBrand (jamais un premier mot)');

  // A. Les facettes d'Annonces (module pur, copié avec la mutation éventuelle).
  fs.writeFileSync(path.join(dir, 'facettes.js'), texte('fac', mutation).replace("'../famillesTaille.js'", `'${pathToFileURL(path.join(__dirname, '..', 'src', 'famillesTaille.js')).href}'`));
  const F = await import(pathToFileURL(path.join(dir, 'facettes.js')).href);
  const art = (titre, marque) => ({ cle: titre, titre, sites: ['vinted'], annonces: [{ site: 'vinted', compte: 'c1', marque, taille: '42', couleurs: [] }] });
  dit(F.valeursArticle(art('New Balance 550 crème', 'New Balance')).marque === 'New Balance', 'A1 facette : champ « New Balance » ⇒ « New Balance »');
  const sans = F.valeursArticle(art('New Balance 550 crème', '')).marque;
  dit(sans === '', 'A2 facette : sans champ, rien (« Non renseignée »), jamais « New »', sans);
  const arts = [art('New Balance 550', 'New Balance'), art('New Balance 2002R', 'New Balance'), art('Nike Dunk', 'Nike')];
  const opts = F.optionsFacettes(arts, {}, F.indexer(arts)).marque.map((o) => o.libelle);
  dit(!opts.includes('New') && opts.includes('New Balance'), 'A3 la liste des marques : « New Balance », aucune « New »', opts);

  // C. Facture Pro.
  const fp = texte('fp', mutation);
  const m1 = fp.indexOf('const MARQUES = ['), m2 = fp.indexOf('export const marqueDuTitre');
  const marqueDuTitre = new Function(fp.slice(m1, fp.indexOf('\n', m2)).replace('export const marqueDuTitre', 'const marqueDuTitre') + '\nreturn marqueDuTitre;')();
  dit(marqueDuTitre('New Balance 550 crème') === 'New Balance', 'C1 Facture Pro : « New Balance 550 » ⇒ « New Balance »', marqueDuTitre('New Balance 550 crème'));
  dit(marqueDuTitre('Onitsuka Tiger Mexico 66') === 'Onitsuka Tiger', 'C2 Facture Pro : « Onitsuka Tiger »', marqueDuTitre('Onitsuka Tiger Mexico 66'));

  // D. Les bases de banc.
  fs.writeFileSync(path.join(dir, 'marque-banc.cjs'), texte('banc', mutation));
  const marqueBanc = require(path.join(dir, 'marque-banc.cjs'));
  dit(marqueBanc('New Balance 550 crème') === 'New Balance', 'D1 base de banc : « New Balance 550 » ⇒ « New Balance »', marqueBanc('New Balance 550 crème'));
  dit(marqueBanc('Nike Dunk Low') === 'Nike', 'D2 base de banc : « Nike Dunk Low » ⇒ « Nike »', marqueBanc('Nike Dunk Low'));
  const COUPE = /\b(brand_title|brand|marque)\s*:\s*[^,}\n]{1,60}\.split\(\s*(?:' '|" "|\/\\s\+\/|\/ \/)\s*\)\[0\]/;
  const suivis = spawnSync('git', ['ls-files', 'scripts/bancs', 'src', 'api', 'vinted-sync-extension'], { cwd: RACINE, encoding: 'utf8' }).stdout.split('\n')
    .filter((f) => /\.(c?js|jsx|mjs)$/.test(f) && !/\/__main-/.test(f));
  const coupes = [];
  for (const f of suivis) { let t; try { t = fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { continue; } t.split('\n').forEach((l, i) => { if (COUPE.test(l)) coupes.push(f + ':' + (i + 1)); }); }
  dit(!coupes.length, 'D3/E aucune marque coupée au premier mot (bancs, app, serveur, extension)', coupes.slice(0, 8));
  fs.rmSync(dir, { recursive: true, force: true });
}

(async () => {
  if (arg('prouve')) {
    let ok = true;
    for (const m of Object.keys(MUTATIONS)) {
      const r = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
      const rouge = r.status !== 0;
      console.log((rouge ? '✅ ' : '❌ ') + 'mutation ' + m + (rouge ? ' rougit' : ' NE ROUGIT PAS'));
      if (!rouge) ok = false;
    }
    process.exit(ok ? 0 : 1);
  }
  await principal(arg('mutation'));
  console.log(`\n${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
