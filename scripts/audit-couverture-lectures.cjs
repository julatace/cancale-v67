#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « IL FAUT ÊTRE SÛR QUE L'EXTENSION VA POUVOIR CAPTER À CHAQUE FOIS TOUTES LES ANNONCES, TOUTES LES VENTES,
//  TOUS LES ACHATS. SUR TOUT. » (Julien, 20 déc. 2026 — « c'est le plus important »)
//
//  LA PREUVE DE COUVERTURE, site par site, sorte par sorte. Pour chaque case on dit COMMENT une lecture complète est
//  garantie (pagination jusqu'au bout, compteur contre articles lus, une lecture partielle n'écrase jamais une complète)
//  et on EXÉCUTE l'audit qui le prouve ; là où une mutation « une page manquée » existe, on la lance et on EXIGE le
//  rouge (un contrôle qui ne peut pas échouer est pire qu'absent, §6.1). Une case sans preuve est dite « TROU », jamais
//  cachée : le tableau final est le rapport honnête.
//    node scripts/audit-couverture-lectures.cjs            (tout : audits + mutations « page manquée »)
//    node scripts/audit-couverture-lectures.cjs --vite     (audits seulement, sans les mutations)
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ICI = __dirname;
const VITE = process.argv.includes('--vite');

// Chaque case : la garantie (en mots), les audits qui doivent être VERTS, et les mutations « page manquée » qui doivent
// rendre l'audit ROUGE. `trou` : ce qui n'est pas garanti aujourd'hui (dit dans le tableau).
const CASES = [
  { site: 'Vinted', sorte: 'annonces',
    garantie: 'dressing lu jusqu’à `total_pages` (garde-fou 1000 pages) ; complet seulement si toutes les pages sont lues ; une lecture partielle n’écrase pas la complète (`listePlusRiche`, `<enligne-regle>`) ; relu sans naviguer toutes les 10–15 min (5.732)',
    audits: ['audit-dressing-jusqu-au-bout.cjs', 'audit-enligne.cjs', 'audit-relecture-fond.cjs'],
    mutations: [['audit-dressing-jusqu-au-bout.cjs', 'pages'], ['audit-dressing-jusqu-au-bout.cjs', 'passive']] },
  { site: 'Vinted', sorte: 'ventes',
    garantie: '« Mes commandes » (escrow-orders) lue page par page jusqu’à `total_pages` ; les ventes finies relues seulement dans les dernières : la tête jusqu’à 20 connues d’affilée dans le même état (5.732, marge de recouvrement), un tour complet par semaine, le rattrapage reprend aux pages anciennes jusqu’à la fin (`<lecture-nouveau-regle>`)',
    audits: ['audit-commandes-nouvelle-liste.cjs', 'audit-lecture-incrementale.cjs'],
    mutations: [['audit-commandes-nouvelle-liste.cjs', 'complete'], ['audit-commandes-nouvelle-liste.cjs', 'nouvelle'], ['audit-lecture-incrementale.cjs', 'recouvrement']],
    trou: 'relues par la moisson complète (20 min) ou la visite, PAS encore par la relecture légère sans naviguer de la 5.732' },
  { site: 'Vinted', sorte: 'achats',
    garantie: 'même liste (type achats), même pagination jusqu’au bout, même règle « finis lus une fois »',
    audits: ['audit-commandes-nouvelle-liste.cjs', 'audit-lecture-incrementale.cjs'],
    mutations: [['audit-commandes-nouvelle-liste.cjs', 'complete']],
    trou: 'comme les ventes : pas encore dans la relecture légère sans naviguer' },
  { site: 'Leboncoin', sorte: 'annonces',
    garantie: '« Mes annonces » : la lecture complète n’est posée que quand toutes les pages sont lues ; relue en arrière-plan 1 h tant qu’un onglet est ouvert (5.732)',
    audits: ['audit-lbc-mes-annonces.cjs', 'audit-lbc-relecture-fond.cjs'],
    prouve: ['audit-lbc-mes-annonces.cjs'] },
  { site: 'Leboncoin', sorte: 'ventes',
    garantie: 'transactions lues par la page (liste paginée + détail)',
    audits: ['audit-lbc-ventes.cjs'],
    trou: 'aucune mutation « page manquée » : la complétude n’est pas prouvée' },
  { site: 'Leboncoin', sorte: 'achats', garantie: 'seulement ce que la page charge quand il l’ouvre (relais passif)', audits: [], trou: 'aucune lecture active ni pagination : un achat d’une page jamais ouverte manque' },
  { site: 'Vestiaire', sorte: 'annonces',
    garantie: '« Mes articles » relus par l’adresse apprise de SA page, chaque page sur le budget ; complet seulement à la dernière page (5.711, relu 20–30 min en 5.732)',
    audits: ['audit-lbc-vc-lecture.cjs'], prouve: ['audit-lbc-vc-lecture.cjs'] },
  { site: 'Vestiaire', sorte: 'ventes',
    garantie: '« Mes ventes » relues par les adresses que la page a demandées ; une vente finie relue n’est plus « à expédier »',
    audits: ['audit-vc-ventes-lecture.cjs'], prouve: ['audit-vc-ventes-lecture.cjs'],
    trou: 'la règle est prouvée, la pagination jusqu’au bout n’a pas de mutation dédiée' },
  { site: 'Vestiaire', sorte: 'achats', garantie: 'seulement ce que la page charge (reconnu à son chemin, 5.239)', audits: [], trou: 'la liste des achats n’a jamais été vue : adresse à apprendre (ouvrir une fois « Mes achats » sur vestiairecollective.com)' },
  { site: 'eBay', sorte: 'ventes',
    garantie: 'par l’API d’eBay (serveur), commandes des 90 derniers jours, toutes les pages',
    audits: ['audit-ebay-lecture.cjs'],
    trou: 'aucune mutation « page manquée »' },
  { site: 'eBay', sorte: 'annonces', garantie: 'par l’API d’eBay (SKU `VRM-{n°}`)', audits: [], trou: 'aucune preuve de lecture complète trouvée ici' },
  { site: 'eBay', sorte: 'achats', garantie: '—', audits: [], trou: 'pas lus par VRM' },
];

const lancer = (script, args = []) => {
  const f = path.join(ICI, script);
  if (!fs.existsSync(f)) return { absent: true, code: 99, sortie: '' };
  const r = spawnSync('node', [f, ...args], { encoding: 'utf8', timeout: 900000, maxBuffer: 64 << 20 });
  return { code: r.status == null ? 98 : r.status, sortie: String(r.stdout || '') + String(r.stderr || '') };
};

let ko = 0;
const lignes = [];
for (const c of CASES) {
  const etat = [];
  for (const a of c.audits || []) {
    const r = lancer(a);
    if (r.code !== 0) { ko++; etat.push(`❌ ${a}${r.absent ? ' (absent)' : ''}`); console.log(`❌ ${c.site} · ${c.sorte} : ${a} rouge\n${r.sortie.split('\n').filter((l) => /❌/.test(l)).slice(0, 5).join('\n')}`); }
    else etat.push(`✅ ${a.replace(/^audit-|\.cjs$/g, '')}`);
  }
  if (!VITE) {
    for (const [a, m] of c.mutations || []) {
      const r = lancer(a, ['--mutation', m]);
      if (r.code === 0) { ko++; etat.push(`❌ mutation ${m} reste verte`); console.log(`❌ ${c.site} · ${c.sorte} : la mutation « ${m} » (${a}) ne rougit pas — la page manquée passerait`); }
      else etat.push(`✅ mutation ${m} rouge`);
    }
    for (const a of c.prouve || []) {
      const r = lancer(a, ['--prouve']);
      if (r.code !== 0) { ko++; etat.push(`❌ ${a} --prouve`); console.log(`❌ ${c.site} · ${c.sorte} : ${a} --prouve rouge`); }
      else etat.push('✅ --prouve');
    }
  }
  const prouve = (c.audits || []).length && ((c.mutations || []).length || (c.prouve || []).length);
  lignes.push(`| ${c.site} | ${c.sorte} | ${prouve ? 'PROUVÉ' : (c.audits || []).length ? 'règle vérifiée, page manquée non prouvée' : 'TROU'} | ${c.garantie} | ${c.trou || ''} | ${etat.join(' · ')} |`);
}
console.log('\n| site | sorte | état | comment c’est garanti | trou | preuves |\n|---|---|---|---|---|---|\n' + lignes.join('\n'));
console.log(ko ? `\n❌ audit-couverture-lectures : ${ko} rouge(s)` : '\n✅ audit-couverture-lectures : chaque preuve exécutée est verte, chaque mutation « page manquée » rougit');
process.exit(ko ? 1 : 0);
