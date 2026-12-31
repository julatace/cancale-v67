#!/usr/bin/env node
// ── scripts/audit-espaces.cjs — LES RÈGLES DES ESPACES DE SITE (23 déc. 2026, navigation « comme Boursorama ») ─────────────────────
// Exécute src/navigation/espaces.js (module pur) et juge chaque règle de la décision de Julien :
//   A1 niveau 1 = Ma journée · sites · Stock · Argent (24 déc. : rien d'autre de mélangé) ; aucun site ⇒ Ma journée · Stock · Argent ; ≤ 5 places ;
//   A2 un espace par site prouvé seulement ; « pas su » ⇒ aucun espace ; « Toutes » avec un seul site ⇒ CE site ;
//   A3 Vinted : Annonces · Ventes · Achats · Messages · Favoris et offres ; eBay : Annonces · Commandes · Messages · Offres · Retours ;
//   A4 eBay · Ventes : chaque section allume SON onglet ; Messages · zone favoris ⇒ Vinted · Favoris et offres ;
//   A5 historique : même espace ⇒ remplacer ; niveau 1 → espace ⇒ empiler ; espace → niveau 1 ⇒ la règle d'avant ;
//   A6 SA barre : 3 à 5 places, un site prouvé après le choix entre, un site perdu sort, téléphone ≠ ordinateur, « Rétablir » ;
//   A7 le rond Messages : retiré seulement si un onglet Messages est dans la barre en cours ;
//   A8 le dernier onglet : celui de SA barre, sinon le premier.
//   A9 « Admin » dans SA barre : le propriétaire seul (catalogue ET barre rangée).
//   A10 la colonne de l'ordinateur : SA barre + « Admin » posé par le propriétaire au téléphone (jamais pour un autre compte).
//   A11 UN SEUL catalogue de barre : src/ongletsChoix.js n'en exporte plus, personne n'en importe, la coque lit espaces.js.
// `--prouve` : chaque règle réaffaiblie (le texte du module modifié) doit faire rougir l'audit.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const SRC = path.join(__dirname, '..', 'src', 'navigation', 'espaces.js');

async function juger(fichier) {
  const E = await import('file://' + fichier + '?t=' + Date.now() + Math.random());
  const r = [];
  const dit = (c, m, d) => r.push({ c: !!c, m, d });
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // (24 déc., Julien : « tout ce qui est mélangé, à part Argent, tu ne le mets pas dans la barre » ; « on peut mettre Stock, avec le
  // filtre ») Ma journée · sites · Stock · Argent, 5 places au plus : les sites en trop au Menu, Stock et Argent restent.
  dit(eq(E.barreN1Defaut(['vinted', 'ebay']), ['journee', 'vinted', 'ebay', 'garage', 'compta']), 'A1 Vinted + eBay : Ma journée · Vinted · eBay · Stock · Argent');
  dit(eq(E.barreN1Defaut([]), ['journee', 'garage', 'compta']), 'A1 aucun site (ou pas su) : Ma journée · Stock · Argent');
  dit(eq(E.barreN1Defaut(['vinted']), ['journee', 'vinted', 'garage', 'compta']), 'A1 Vinted seul : Ma journée · Vinted · Stock · Argent (même structure)');
  dit(eq(E.barreN1Defaut(['ebay']), ['journee', 'ebay', 'garage', 'compta']), 'A1 eBay seul : Ma journée · eBay · Stock · Argent');
  dit(eq(E.barreN1Defaut(['vinted', 'ebay', 'leboncoin', 'vestiaire']), ['journee', 'vinted', 'ebay', 'garage', 'compta']), 'A1 quatre sites : 5 places, Stock et Argent restent, les sites en trop au Menu');
  dit(E.espaceCourant({ tab: 'ventes', sub: 'ebay.offres', sites: ['vinted'] }) === null, 'A2 eBay non prouvé : aucun espace eBay');
  dit(E.espaceCourant({ tab: 'annonces', sub: 'vinted', sites: null }) === null, 'A2 « pas su » : aucun espace');
  dit(eq(E.espaceCourant({ tab: 'ventes', sub: 'toutes', sites: ['vinted'] }), { site: 'vinted', onglet: 'ventes' }), 'A2 Toutes les ventes, Vinted seul : l’espace Vinted');
  dit(E.espaceCourant({ tab: 'ventes', sub: 'toutes', sites: ['vinted', 'ebay'] }) === null, 'A2 Toutes les ventes, deux sites : le niveau 1');
  dit(eq(E.barreEspaceDefaut('vinted'), ['annonces', 'ventes', 'achats', 'messages', 'favoris']), 'A3 Vinted : ses cinq onglets');
  dit(eq(E.barreEspaceDefaut('ebay'), ['annonces', 'commandes', 'messages', 'offres']), 'A3 eBay : quatre onglets (31 déc. : retours et litiges sous Commandes, plus d’onglet à part)');
  dit(eq(E.espaceCourant({ tab: 'ventes', sub: 'ebay.offres', sites: ['ebay'] }), { site: 'ebay', onglet: 'offres' }), 'A4 eBay · offres ⇒ Offres');
  dit(eq(E.espaceCourant({ tab: 'ventes', sub: 'ebay.agent', sites: ['ebay'] }), { site: 'ebay', onglet: 'commandes' }), 'A4 eBay · à traiter ⇒ Commandes');
  dit(!(E.sectionsSousOnglet('ebay', 'commandes', [['ventes'], ['tableau'], ['agent'], ['argent']]) || []).some(([k]) => k === 'agent'), 'A4b « À traiter » n’est pas une rubrique de plus sous Commandes');
  dit(eq(E.espaceCourant({ tab: 'messages', sub: 'vinted', zone: 'favoris', sites: ['vinted'] }), { site: 'vinted', onglet: 'favoris' }), 'A4 Messages · favoris ⇒ Vinted · Favoris et offres');
  dit(E.entreeEspace('espace:vinted', 'espace:vinted') === 'remplacer', 'A5 même espace : remplacer');
  dit(E.entreeEspace('n1', 'espace:ebay') === 'empiler', 'A5 niveau 1 → espace : empiler');
  dit(E.entreeEspace('espace:ebay', 'n1') === '', 'A5 espace → niveau 1 : la règle d’avant');
  const pose = E.poserBarre(null, { appareil: 'tel', barre: 'n1', ids: ['journee', 'vinted', 'compta'], sites: ['vinted'] });
  dit(eq(E.barreDe(pose, { appareil: 'tel', barre: 'n1', sites: ['vinted'] }).ids, ['journee', 'vinted', 'compta']), 'A6 SA barre posée (3 places) est gardée');
  dit(eq(E.barreDe(pose, { appareil: 'tel', barre: 'n1', sites: ['vinted', 'ebay'] }).ids, ['journee', 'vinted', 'ebay', 'compta']), 'A6 un site prouvé APRÈS le choix entre à sa place');
  dit(!E.barreDe(pose, { appareil: 'tel', barre: 'n1', sites: [] }).ids.includes('vinted'), 'A6 un site qui n’est plus prouvé sort');
  dit(eq(E.barreDe(pose, { appareil: 'ordi', barre: 'n1', sites: ['vinted'] }).ids, E.barreN1Defaut(['vinted'])), 'A6 téléphone ≠ ordinateur');
  const trop = E.poserBarre(null, { appareil: 'tel', barre: 'vinted', ids: ['annonces'] });
  dit(E.barreDe(trop, { appareil: 'tel', barre: 'vinted' }).ids.length >= E.PLACES_MIN, 'A6 jamais moins de 3 places');
  const six = E.poserBarre(null, { appareil: 'tel', barre: 'n1', ids: ['journee', 'vinted', 'ebay', 'garage', 'compta', 'messages'], sites: ['vinted', 'ebay'] });
  dit(E.barreDe(six, { appareil: 'tel', barre: 'n1', sites: ['vinted', 'ebay'] }).ids.length <= E.PLACES_MAX, 'A6 jamais plus de 5 places');
  dit(eq(E.barreDe(E.poserBarre(pose, { appareil: 'tel', barre: 'n1', ids: [] }), { appareil: 'tel', barre: 'n1', sites: ['vinted'] }).ids, E.barreN1Defaut(['vinted'])), 'A6 « Rétablir » : la barre par défaut');
  E.poserEspacePage({ site: 'vinted', onglet: 'ventes' }, E.barreEspaceDefaut('vinted'));
  dit(E.ongletMessagesVisible() === true, 'A7 espace Vinted (onglet Messages) : le rond se retire');
  E.poserEspacePage(null, E.barreN1Defaut(['vinted']));
  dit(E.ongletMessagesVisible() === false, 'A7 niveau 1 sans Messages : le rond reste');
  dit(E.ongletEntree('vinted', ['annonces', 'ventes', 'achats'], 'ventes') === 'ventes', 'A8 le dernier onglet ouvert, s’il est dans la barre');
  dit(E.ongletEntree('vinted', ['annonces', 'ventes', 'achats'], 'favoris') === 'annonces', 'A8 sinon le premier de SA barre');
  // A9 · « Admin » dans SA barre : le PROPRIÉTAIRE seul (décidé par le serveur, posé par la coque) ; un autre compte ne l'a ni dans le
  // catalogue, ni dans sa barre même si la barre RANGÉE le contient.
  const rangee = { v: 1, tel: { n1: { ids: ['journee', 'administration', 'vinted', 'compta'], connus: ['vinted'] } } };
  E.poserProprietaireBarre(false);
  dit(!E.catalogueBarre('n1', ['vinted']).includes('administration'), 'A9 autre compte : « Admin » absent des onglets possibles');
  dit(!E.barreDe(rangee, { sites: ['vinted'] }).ids.includes('administration'), 'A9 autre compte : une barre rangée avec « Admin » l’ignore');
  E.poserProprietaireBarre(true);
  dit(E.catalogueBarre('n1', ['vinted']).includes('administration'), 'A9 propriétaire : « Admin » proposable');
  dit(eq(E.barreDe(rangee, { sites: ['vinted'] }).ids, ['journee', 'administration', 'vinted', 'compta']), 'A9 propriétaire : « Admin » affiché à SA place');
  E.poserProprietaireBarre('oui');
  dit(!E.catalogueBarre('n1', ['vinted']).includes('administration'), 'A9 « pas su » / autre valeur que true : pas propriétaire');
  // A10 · la tête de la colonne (ordinateur) : SA barre de l'ordinateur + « Admin » posé par le PROPRIÉTAIRE sur le téléphone.
  const telAdmin = { v: 1, tel: { n1: { ids: ['journee', 'vinted', 'administration'], connus: ['vinted'] } } };
  E.poserProprietaireBarre(true);
  const col = E.barreColonne(telAdmin, ['vinted']);
  dit(col.includes('administration') && eq(col.slice(0, E.barreN1Defaut(['vinted']).length), E.barreN1Defaut(['vinted'])), 'A10 propriétaire : « Admin » posé au téléphone ⇒ dans la colonne de l’ordinateur (après SA barre)', col);
  dit(eq(E.barreColonne(null, ['vinted']), E.barreN1Defaut(['vinted'])), 'A10 propriétaire sans « Admin » posé : la colonne = SA barre, rien d’ajouté', E.barreColonne(null, ['vinted']));
  E.poserProprietaireBarre(false);
  dit(!E.barreColonne(telAdmin, ['vinted']).includes('administration'), 'A10 autre compte : jamais « Admin » dans la colonne, même rangé au téléphone', E.barreColonne(telAdmin, ['vinted']));
  return r;
}

// A11 · UN SEUL CATALOGUE DE BARRE (24 déc., train 7) : src/ongletsChoix.js n'exporte plus aucun catalogue (ni liste d'onglets, ni
// défaut, ni ordre, ni onglet allumé, ni hook de barre) et aucun fichier de src/ n'en importe un ; la coque ne lit plus que
// src/navigation/espaces.js. Jugé sur les sources (commentaires retirés), muté sur la copie de ongletsChoix.js.
const INTERDITS_CAT = ['IDS_ONGLETS', 'ONGLETS_DEFAUT', 'ONGLETS_DEFAUT_EBAY', 'ordreLaterale', 'ongletAllume', 'horsBarre', 'barreDe', 'useOngletsChoix', 'tabsDeBarre', 'choixCourant', 'listeChoisie', 'ongletConnu', 'ongletPermis', 'CLE_ONGLETS', 'PLACES_BARRE', 'ID_PLUS', 'defautDe', 'plusNecessaire'];
const sansCom = (t) => String(t || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
function jugerCatalogue(oc, fichiers) {
  const r = []; const dit = (c, m, d) => r.push({ c: !!c, m, d });
  const exp = [...sansCom(oc).matchAll(/export\s+(?:const|function|let)\s+([A-Za-z_$][\w$]*)/g)].map((m) => m[1]);
  const mauvais = exp.filter((x) => INTERDITS_CAT.includes(x));
  dit(!mauvais.length, 'A11 src/ongletsChoix.js n’exporte aucun catalogue de barre (LE catalogue : src/navigation/espaces.js)', mauvais);
  const imp = [];
  for (const [f, t] of fichiers) for (const m of sansCom(t).matchAll(/import\s*\{([^}]*)\}\s*from\s*['"][./]*ongletsChoix\.js['"]/g)) for (const n of m[1].split(',').map((x) => x.trim().split(/\s+as\s+/)[0]).filter(Boolean)) if (INTERDITS_CAT.includes(n)) imp.push(f + ':' + n);
  dit(!imp.length, 'A11 aucun fichier de src/ n’importe un catalogue de src/ongletsChoix.js', imp);
  const app = sansCom((fichiers.find(([f]) => f === 'src/App.jsx') || [])[1]);
  dit(/barreColonne\(/.test(app) && /poserEspacePage\(espace, idsBarreCourante, barreN1\.ids\)/.test(app) && /idsN1: idsNiveau1\(\)/.test(app), 'A11 la coque : colonne, Menu et barre lisent src/navigation/espaces.js (`barreColonne`, `idsNiveau1`)');
  return r;
}
const MUTATIONS_CAT = [
  ['A11 un écran réimporte l’ancienne barre', 'src/App.jsx', 'import { sitesEspaces, cibleOnglet, ', 'import { useOngletsChoix, sitesEspaces, cibleOnglet, '],
  ['A11 la colonne relit une autre liste', 'src/App.jsx', 'barreColonne(barresEsp.brut, sitesN1)', 'barreEspaceDe(barresEsp.brut, { appareil: appareilBarre, barre: \'n1\', sites: sitesN1 }).ids'],
  ['A11 un catalogue réexporté', 'src/ongletsChoix.js', "const SITES = Object.freeze(['ebay', 'leboncoin', 'vestiaire', 'vinted']);", "const SITES = Object.freeze(['ebay', 'leboncoin', 'vestiaire', 'vinted']);\nexport const IDS_ONGLETS = SITES;"],
];
const lireSrc = () => { const out = []; const tour = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'i18n') tour(f); } else if (/\.(m?js|jsx)$/.test(e.name)) out.push([path.relative(path.join(__dirname, '..'), f).split(path.sep).join('/'), fs.readFileSync(f, 'utf8')]); } }; tour(path.join(__dirname, '..', 'src')); return out; };

const MUTATIONS = [
  ['A10 « Admin » du téléphone oublié dans la colonne', "  return tel.includes(ID_ADMIN) ? [...ordi, ID_ADMIN] : ordi;", "  return ordi;"],
  // (« Admin » à la colonne d'un autre compte : mutation ÉQUIVALENTE — la barre rangée d'un autre compte n'a déjà plus « Admin »,
  // `barreDe` ne garde que le catalogue, A9 ; la garde de `barreColonne` est une seconde ceinture.)
  ['A9 « Admin » pour tous', "...(proprietaireBarre ? [ID_ADMIN] : [])", "ID_ADMIN"],
  ['A9 « pas su » vaut propriétaire', "export function poserProprietaireBarre(v) { proprietaireBarre = v === true; }", "export function poserProprietaireBarre(v) { proprietaireBarre = !!v; }"],
  ['A1 un site non prouvé au niveau 1', "export const sitesNiveau1 = (sites) => (Array.isArray(sites) ? SITES_ESPACE.filter((s) => sites.includes(s)) : []);", "export const sitesNiveau1 = (sites) => (Array.isArray(sites) ? SITES_ESPACE.filter((s) => sites.includes(s) || s === 'ebay') : []);"],
  ['A2 « Toutes » devient un espace', "    if (s.length !== 1) return null;", "    if (s.length < 1) return null;"],
  ['A5 l’espace empile entre ses onglets', "if (zoneApres !== 'n1' && zoneAvant === zoneApres) return 'remplacer';", "if (zoneApres !== 'n1' && zoneAvant === zoneApres) return 'empiler';"],
  ['A6 la barre sans plancher', "  for (const id of defaut) { if (l.length >= PLACES_MIN) break; if (!l.includes(id)) l.push(id); }", ""],
  ['A7 le rond toujours retiré', "export function ongletMessagesVisible() { return messagesDansBarre(page.ids); }", "export function ongletMessagesVisible() { return true; }"],
  ['A4 eBay · à traiter mal rangé', "agent: 'commandes'", "agent: 'offres'"],
  ['A3 l’onglet Retours revient', "    O('offres', 'esp.o.offres', 'sync', 'plat_ebay', 'offres'),\n", "    O('offres', 'esp.o.offres', 'sync', 'plat_ebay', 'offres'),\n    O('retours', 'esp.o.retours', 'undo', 'plat_ebay', 'agent'),\n"],
];

(async () => {
  const fichiers = lireSrc();
  const OC = path.join(__dirname, '..', 'src', 'ongletsChoix.js'); const oc = fs.readFileSync(OC, 'utf8');
  const r = [...(await juger(SRC)), ...jugerCatalogue(oc, fichiers)];
  for (const x of r) console.log((x.c ? '✅ ' : '❌ ') + x.m + (x.c || x.d === undefined ? '' : ' — ' + JSON.stringify(x.d)));
  let ko = r.filter((x) => !x.c).length;
  if (process.argv.includes('--prouve')) {
    const src = fs.readFileSync(SRC, 'utf8');
    for (const [nom, a, b] of MUTATIONS) {
      if (!src.includes(a)) { console.log('❌ mutation « ' + nom + ' » : texte introuvable'); ko++; continue; }
      const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'audit-espaces-')), 'espaces.js');
      fs.writeFileSync(f, src.replace(a, b));
      const rm = await juger(f);
      const rouge = rm.some((x) => !x.c);
      console.log((rouge ? '✅' : '❌') + ' mutation « ' + nom + ' » ⇒ ' + (rouge ? 'rouge' : 'RESTÉE VERTE'));
      if (!rouge) ko++;
    }
  }
  if (process.argv.includes('--prouve')) {
    for (const [nom, cible, a, b] of MUTATIONS_CAT) {
      const t0 = cible === 'src/ongletsChoix.js' ? oc : ((fichiers.find(([f]) => f === cible) || [])[1] || '');
      if (!t0.includes(a)) { console.log('❌ mutation « ' + nom + ' » : texte introuvable'); ko++; continue; }
      const rouge = jugerCatalogue(cible === 'src/ongletsChoix.js' ? oc.replace(a, b) : oc, fichiers.map(([f, t]) => [f, f === cible ? t.replace(a, b) : t])).some((x) => !x.c);
      console.log((rouge ? '✅' : '❌') + ' mutation « ' + nom + ' » ⇒ ' + (rouge ? 'rouge' : 'RESTÉE VERTE'));
      if (!rouge) ko++;
    }
  }
  console.log(ko ? `❌ audit-espaces : ${ko} rouge(s)` : '✅ audit-espaces : vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
