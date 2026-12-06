#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  INVENTAIRE DES FAMILLES DE CLÉS D'app_data, LU DANS LE CODE (5 déc. 2026, chantier « échelle de la base »)
//
//    node scripts/charge/inventaire-familles.cjs            tableau markdown sur la sortie
//    node scripts/charge/inventaire-familles.cjs --json     la même chose en JSON
//
//  Chaque ligne d'app_data a un `id` dont le préfixe dit la famille (`harvest_{uid}_listings`, `email_bord_{tx}`…).
//  Ce script relève, dans src/, api/ et vinted-sync-extension/, chaque GABARIT d'identifiant écrit dans le code
//  (littéral ou gabarit `${…}`, normalisé en `{}`), et pour chacun : qui le nomme (app · ext · api), combien de fois
//  sur une ligne qui ÉCRIT (POST / PATCH / DELETE / on_conflict / upsert), et combien sur une ligne qui lit la ligne
//  ENTIÈRE (`select=data` sans projection, §4.4) ou PROJETÉE (`alias:data->…`, `meta->>…`).
//  C'est une lecture statique (heuristique par ligne de code) : elle dit OÙ regarder, elle ne remplace pas la mesure.
//  Aucune donnée réelle n'est lue.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..', '..');
const ZONES = [['app', 'src'], ['api', 'api'], ['ext', 'vinted-sync-extension']];

// Les premiers mots d'identifiant connus (relevés dans les journaux de prod du 4 déc. et dans la 038) : un mot hors
// liste n'est pas une famille d'app_data (évite de compter des noms de variables ou de clés de localStorage).
const PREFIXES = ['main', 'harvest', 'email', 'lbc', 'vc', 'ebay', 'coffre', 'panel', 'transp', 'vrm', 'vinted', 'cmd',
  'presence', 'actions', 'moderation', 'capte', 'depart', 'photo', 'push', 'alertes', 'ext', 'favoris', 'widget',
  'journal', 'statut', 'colis', 'relais', 'mesures', 'bilan', 'cron', 'mr', 'sonde', 'profil', 'vacances', 'label',
  'catalogue', 'discretion', 'sauvegarde', 'agent', 'repub', 'lot', 'relance', 'courbe', 'suivi', 'achat', 'retour',
  'marque', 'empreinte', 'ombre', 'usage', 'partenaire', 'parrainage', 'facture', 'compta', 'urssaf', 'stock'];
const SEG = '(?:' + PREFIXES.join('|') + ')(?:_(?:[a-z0-9]+|\\$\\{[^}]{1,80}\\}|\\*|%25|%))*';
// Un identifiant de LIGNE : dans une adresse PostgREST (`id=eq.X`, `id=like.X`, `id=in.(X,Y)`) ou en clé d'objet (`id: 'X'`).
const RE_URL = new RegExp('[?&]id=(?:eq|like|in)\\.(?:\\(|%28)?(' + SEG + '(?:,' + SEG + ')*)', 'g');
const RE_OBJ = new RegExp('\\bid\\s*:\\s*[\'"`](' + SEG + ')[\'"`]', 'g');

function normaliser(g) {
  return g.replace(/\$\{[^}]*\}/g, '{}').replace(/%25|%/g, '*').replace(/\d{3,}/g, '{n}').replace(/_+$/, '');
}
// La famille : le gabarit jusqu'au premier segment variable (« harvest_{}_listings » garde son suffixe fixe).
function famille(g) {
  const parts = g.split('_');
  return parts.map((p) => (p === '{}' || p === '*' || p === '{n}' ? '{}' : p)).join('_').replace(/(_\{\})+$/, '_{}');
}

function fichiers(dir) {
  const out = [];
  const voir = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!/node_modules|dist|i18n/.test(e.name)) voir(p); }
    else if (/\.(js|jsx|mjs|cjs)$/.test(e.name) && !/\.min\./.test(e.name)) out.push(p);
  } };
  voir(path.join(RACINE, dir));
  return out;
}

const tab = new Map();
for (const [qui, dir] of ZONES) {
  for (const f of fichiers(dir)) {
    const lignes = fs.readFileSync(f, 'utf8').split('\n');
    lignes.forEach((l, i) => {
      if (/^\s*\/\//.test(l)) return;
      const ctx = l + ' ' + (lignes[i + 1] || '') + ' ' + (lignes[i + 2] || '');
      const ecrit = /method\s*:\s*['"](POST|PATCH|DELETE)['"]|on_conflict|upsert|modifierLigneCas|modifierCas|ecrireLigne|withOwner/.test(ctx);
      const entiere = /select=data(?![\w>-])/.test(l) || /select=owner,data(?![\w>-])/.test(l) || /select=\*/.test(l);
      const projetee = /select=[^&'"`]*(:data->|meta->>|data->>)/.test(l);
      const trouves = [...l.matchAll(RE_URL)].flatMap((m) => m[1].split(',')).concat([...l.matchAll(RE_OBJ)].map((m) => m[1]));
      for (const brut of trouves) {
        const g = normaliser(brut);
        if (g.length < 4) continue;
        const fam = famille(g);
        const e = tab.get(fam) || { famille: fam, gabarits: new Set(), app: 0, ext: 0, api: 0, ecritures: 0, entieres: 0, projetees: 0, fichiers: new Set() };
        e.gabarits.add(g); e[qui]++; if (ecrit) e.ecritures++; if (entiere) e.entieres++; if (projetee) e.projetees++;
        e.fichiers.add(path.relative(RACINE, f));
        tab.set(fam, e);
      }
    });
  }
}

const lignes = [...tab.values()].map((e) => ({ ...e, gabarits: [...e.gabarits].sort(), fichiers: [...e.fichiers].sort(), total: e.app + e.ext + e.api }))
  .sort((a, b) => b.total - a.total);
if (process.argv.includes('--json')) { console.log(JSON.stringify(lignes, null, 1)); process.exit(0); }
console.log(`| famille | app | ext | api | lignes qui écrivent | lectures entières (\`select=data\`) | lectures projetées | fichiers |`);
console.log('|---|---|---|---|---|---|---|---|');
for (const e of lignes) console.log(`| \`${e.famille}\` | ${e.app} | ${e.ext} | ${e.api} | ${e.ecritures} | ${e.entieres} | ${e.projetees} | ${e.fichiers.length} |`);
console.log(`\n${lignes.length} familles, ${lignes.reduce((s, e) => s + e.total, 0)} mentions.`);
