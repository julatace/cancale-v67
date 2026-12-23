#!/usr/bin/env node
// (23 déc., créer-une-annonce — Julien : « faut pas qu'il s'appelle Nouvel article, faut qu'il s'appelle créer une nouvelle annonce »)
// Contrôle : aucun texte VISIBLE ne nomme la création « Nouvel article » (textes français de tr(), titres de « Quoi de neuf »,
// texte en dur dans le JSX) ; la création s'appelle « Créer une nouvelle annonce » (ea.nouveau, egalite.publier).
// Exception exprès : bm.nouvelArticle (« Nouvel article suivi ») est une catégorie d'e-mail de VINTED, pas notre geste.
// Les phrases où « nouvel article » est un nom commun (« chaque nouvel article reçoit un N° ») ne sont pas un nom d'écran.
//   node scripts/audit-creer-annonce-nom.cjs            le contrôle
//   node scripts/audit-creer-annonce-nom.cjs --prouve   chaque mutation doit le faire rougir
const fs = require('fs');
const path = require('path');
const RACINE = path.join(__dirname, '..');
const lire = (r) => fs.readFileSync(path.join(RACINE, r), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const EXCEPTIONS = new Set(['bm.nouvelArticle']);
const NOM = /(^|«\s*|[>"'`])Nouvel article(?!\s+suivi)/;

function sources() {
  const fr = {};
  const dos = path.join(RACINE, 'src/i18n/langues/fr');
  for (const f of fs.readdirSync(dos).filter((x) => x.endsWith('.js'))) fr['src/i18n/langues/fr/' + f] = lire('src/i18n/langues/fr/' + f);
  const jsx = {};
  const marcher = (d) => { for (const e of fs.readdirSync(path.join(RACINE, d), { withFileTypes: true })) {
    const r = d + '/' + e.name; if (e.isDirectory()) { if (e.name !== 'i18n') marcher(r); } else if (/\.jsx$/.test(e.name)) jsx[r] = lire(r); } };
  marcher('src');
  return { fr, jsx, nouveautes: lire('src/nouveautes.js') };
}

function juger({ fr, jsx, nouveautes }) {
  const ko = [];
  const valeurs = {};
  for (const [f, s] of Object.entries(fr)) {
    for (const m of sansCommentaires(s).matchAll(/^\s*"([^"]+)":\s*("(?:[^"\\]|\\.)*"|\{[^\n]*\})\s*,?\s*$/gm)) {
      valeurs[m[1]] = m[2];
      if (EXCEPTIONS.has(m[1])) continue;
      if (NOM.test(m[2].replace(/^"/, '').replace(/\\"/g, '"'))) ko.push(`${f} ${m[1]} : ${m[2].slice(0, 70)}`);
    }
  }
  for (const m of sansCommentaires(nouveautes).matchAll(/titre:\s*'((?:[^'\\]|\\.)*)'/g)) if (NOM.test(m[1])) ko.push(`src/nouveautes.js titre : ${m[1]}`);
  for (const [f, s] of Object.entries(jsx)) {
    const c = sansCommentaires(s);
    for (const m of c.matchAll(/>\s*([^<>{}\n]*Nouvel article[^<>{}\n]*)\s*</g)) ko.push(`${f} texte en dur : ${m[1].trim().slice(0, 60)}`);
    for (const m of c.matchAll(/(?:aria-label|title|libelle|titre)=["']([^"']*Nouvel article[^"']*)["']/g)) ko.push(`${f} attribut : ${m[1].slice(0, 60)}`);
  }
  const nom = (k) => (valeurs[k] || '').replace(/^"|"$/g, '');
  const ok = [];
  if (nom('ea.nouveau') !== 'Créer une nouvelle annonce') ko.push(`ea.nouveau = « ${nom('ea.nouveau')} » (attendu « Créer une nouvelle annonce »)`); else ok.push('ea.nouveau');
  if (nom('egalite.publier') !== 'Créer une nouvelle annonce') ko.push(`egalite.publier = « ${nom('egalite.publier')} »`); else ok.push('egalite.publier');
  return { ko, ok };
}

const MUTATIONS = {
  'cle-fr': (S) => { const k = Object.keys(S.fr)[0]; S.fr[k] = S.fr[k].replace(/\n\};?\s*$/, '\n  "x.mut": "Nouvel article",\n};\n'); },
  'guillemets': (S) => { const k = Object.keys(S.fr)[0]; S.fr[k] = S.fr[k].replace(/\n\};?\s*$/, '\n  "x.mut2": "Ouvre « Nouvel article » ici",\n};\n'); },
  'nouveaute': (S) => { S.nouveautes += "\nconst x = [{ titre: 'Nouvel article : plus simple' }];\n"; },
  'jsx-dur': (S) => { S.jsx['src/mutant.jsx'] = 'export default () => <button>Nouvel article</button>;'; },
  'nom-ancien': (S) => { for (const k of Object.keys(S.fr)) S.fr[k] = S.fr[k].replace(/"ea\.nouveau":\s*"[^"]*"/, '"ea.nouveau": "Publier un article"'); },
};

if (process.argv.includes('--prouve')) {
  let echec = 0;
  for (const [nom, muter] of Object.entries(MUTATIONS)) {
    const S = sources(); muter(S); const r = juger(S);
    console.log(r.ko.length ? `  ✅ mutation ${nom} : rouge (${r.ko.length})` : `  ❌ mutation ${nom} : passe`); if (!r.ko.length) echec++;
  }
  console.log(echec ? '\n❌ l\'audit ne sait pas échouer' : '\n✅ l\'audit sait échouer'); process.exit(echec ? 1 : 0);
}
const r = juger(sources());
for (const k of r.ko) console.log('  ❌ ' + k);
console.log(r.ko.length ? `\n❌ audit-creer-annonce-nom : ${r.ko.length} rouge(s)` : `✅ audit-creer-annonce-nom : aucun « Nouvel article » visible ; ${r.ok.join(', ')} = « Créer une nouvelle annonce »`);
process.exit(r.ko.length ? 1 : 0);
