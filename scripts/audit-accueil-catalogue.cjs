#!/usr/bin/env node
// audit-accueil-catalogue — (23 déc., accueil-parcours, demande du coordinateur) Les prix et les NOMS des offres de
// l'accueil public et du parcours de l'essai sont LUS du catalogue serveur (api/_lib/plan-offres.js, par
// src/accueil-reglages.js et tr('offres.nom.*')), jamais écrits en dur : un prix écrit à la main qui diverge du
// catalogue, ou un nom d'offre recopié dans un texte du parcours, rougit ici.
//   C1 aucun montant « 9,99 € » écrit en dur dans le code de l'accueil et du parcours (Accueil.jsx, src/accueil/, src/parcoursEssai/) ;
//   C2 l'accueil lit ses prix de src/accueil-reglages.js (PRIX_*_MOIS), qui les lit de plan-offres.js ;
//   C3 dans les textes de l'accueil (offres.*, accueil.prix*, accueil.offre*) et du parcours (pe.*), tout prix d'abonnement écrit
//      (« N,NN €/mois », « N € par mois ») est un prix du catalogue ;
//   C4 aucun texte de la fin d'essai (pe.fin.*) ne recopie un NOM d'offre : il passe par {nom} = tr('offres.nom.<clé>').
// `--prouve` : 4 mutations, chacune doit rougir.
'use strict';
const fs = require('fs');
const path = require('path');
const RACINE = path.resolve(__dirname, '..');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

function lire(rel, sub) { const s = fs.readFileSync(path.join(RACINE, rel), 'utf8'); return sub && sub[rel] ? sub[rel](s) : s; }
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
function fichiersDe(dir) { const d = path.join(RACINE, dir); return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => /\.(jsx?|css)$/.test(f)).map((f) => path.join(dir, f)) : []; }
function cles(rel, sub) {
  const s = lire(rel, sub); const out = {};
  for (const m of s.matchAll(/"([a-zA-Z0-9_.]+)":\s*"((?:[^"\\]|\\.)*)"/g)) out[m[1]] = m[2];
  return out;
}

function verifier(sub = {}) {
  const ko = [], ok = [];
  const dit = (b, t, d) => (b ? ok : ko).push(b ? t : `${t} — ${JSON.stringify(d).slice(0, 300)}`);
  // Le catalogue : les centimes exportés par plan-offres.js (mois et année).
  const cat = lire('api/_lib/plan-offres.js', sub);
  const centimes = [...cat.matchAll(/export const PRIX_[A-Z_]+_CENTIMES\s*=\s*(\d+)/g)].map((m) => Number(m[1]));
  const prixCatalogue = new Set(centimes.map((c) => (c / 100).toFixed(2)));
  dit(centimes.length >= 3, 'C0 le catalogue serveur expose ses prix (PRIX_*_CENTIMES)', centimes);

  // C1
  const code = ['src/Accueil.jsx', ...fichiersDe('src/accueil'), ...fichiersDe('src/parcoursEssai')];
  const enDur = [];
  for (const f of code) {
    const s = sansCommentaires(lire(f, sub));
    for (const m of s.matchAll(/\d+[,.]\d{2}\s*(?:€|\\u00a0€|&nbsp;€)/g)) enDur.push(`${f}: ${m[0]}`);
    for (const m of s.matchAll(/['"`](?:\d+(?:[,.]\d{2})?)\s?€\s?(?:\/\s?mois|par mois)['"`]/g)) enDur.push(`${f}: ${m[0]}`);
  }
  dit(!enDur.length, 'C1 aucun prix d’abonnement écrit en dur dans l’accueil ni le parcours', enDur);

  // C2
  const acc = sansCommentaires(lire('src/Accueil.jsx', sub));
  const reg = lire('src/accueil-reglages.js', sub);
  dit(/from '\.\/accueil-reglages\.js'/.test(lire('src/Accueil.jsx', sub)) && /PRIX_PRO_MOIS/.test(acc), 'C2a l’accueil lit ses prix de src/accueil-reglages.js', null);
  dit(/from '\.\.\/api\/_lib\/plan-offres\.js'/.test(reg) && /PRIX_PRO_MOIS = enVirgule\(PRIX_PRO_CENTIMES\)/.test(reg), 'C2b accueil-reglages.js les lit du catalogue serveur', null);

  // C3 / C4
  const divergents = [], noms = [];
  for (const l of LANGUES) {
    const tA = cles(`src/i18n/langues/${l}-accueil.js`, sub);
    const tP = fs.existsSync(path.join(RACINE, `src/i18n/langues/${l}/premiersPas.js`)) ? cles(`src/i18n/langues/${l}/premiersPas.js`, sub) : {};
    const nomsOffres = Object.entries(tA).filter(([k]) => /^offres\.nom\.[a-z]+$/.test(k)).map(([, v]) => v.replace(/\s*\(.*\)$/, '').trim()).filter((v) => v.length >= 4);
    const textes = { ...Object.fromEntries(Object.entries(tA).filter(([k]) => /^(offres\.|accueil\.(prix|offre))/.test(k))), ...Object.fromEntries(Object.entries(tP).filter(([k]) => /^pe\./.test(k))) };
    for (const [k, v] of Object.entries(textes)) {
      for (const m of v.matchAll(/(\d+(?:[,.]\d{2})?)\s?(?:€|\\u00a0€)\s?(?:\/\s?(?:mois|month|mes|mese|Monat)|par mois|per month|al mes|al mese|pro Monat)/gi)) {
        const n = Number(m[1].replace(',', '.')).toFixed(2);
        if (!prixCatalogue.has(n)) divergents.push(`${l} ${k}: ${m[0]}`);
      }
    }
    for (const [k, v] of Object.entries(tP)) {
      if (!/^pe\.fin\./.test(k)) continue;   // l'écran de fin parle des OFFRES (ailleurs « extension » nomme le module du navigateur)
      for (const n of nomsOffres) if (new RegExp(`(^|[^\\p{L}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}]|$)`, 'u').test(v)) noms.push(`${l} ${k}: « ${n} »`);
    }
  }
  dit(!divergents.length, 'C3 tout prix d’abonnement écrit dans un texte est un prix du catalogue', divergents);
  dit(!noms.length, 'C4 aucun texte de la fin d’essai ne recopie un nom d’offre (il passe par {nom})', noms);
  return { ok, ko };
}

function rapport(r) { for (const t of r.ok) console.log('OK  ' + t); for (const t of r.ko) console.log('KO  ' + t); console.log(`${r.ok.length} vert(s), ${r.ko.length} rouge(s)`); }

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['prix en dur dans le parcours', { 'src/parcoursEssai/PremiersGestes.jsx': (s) => s + "\nexport const X = '19,99\u00a0€';\n" }],
    ['accueil qui ne lit plus le catalogue', { 'src/accueil-reglages.js': (s) => s.replace('PRIX_PRO_MOIS = enVirgule(PRIX_PRO_CENTIMES)', "PRIX_PRO_MOIS = '19,99'") }],
    ['prix divergent dans un texte', { 'src/i18n/langues/fr/premiersPas.js': (s) => s.replace(/("pe\.fin\.resterGratuit": ")/, '$1À partir de 17,49 €/mois · ') }],
    ['nom d’offre recopié dans le parcours', { 'src/i18n/langues/fr/premiersPas.js': (s) => s.replace('"Garder {nom}"', '"Garder Extension"') }],
  ];
  let n = 0;
  for (const [nom, sub] of MUT) { const r = verifier(sub); const pris = r.ko.length > 0; if (pris) n++; console.log(`${pris ? 'attrapée' : 'MANQUÉE '}  ${nom}`); }
  console.log(`${n}/${MUT.length} mutations attrapées.`);
  process.exit(n === MUT.length ? 0 : 1);
}
const r = verifier();
rapport(r);
process.exit(r.ko.length ? 1 : 0);
