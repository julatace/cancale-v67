#!/usr/bin/env node
// ── scripts/audit-espaces.cjs — LES RÈGLES DES ESPACES DE SITE (23 déc. 2026, navigation « comme Boursorama ») ─────────────────────
// Exécute src/navigation/espaces.js (module pur) et juge chaque règle de la décision de Julien :
//   A1 niveau 1 = Ma journée · sites PROUVÉS · Stock · Argent ; aucun site ⇒ Ma journée · Stock · Argent ; 3 sites ⇒ Stock cède ;
//   A2 un espace par site prouvé seulement ; « pas su » ⇒ aucun espace ; « Toutes » avec un seul site ⇒ CE site ;
//   A3 Vinted : Annonces · Ventes · Achats · Messages · Favoris et offres ; eBay : Annonces · Commandes · Messages · Offres · Retours ;
//   A4 eBay · Ventes : chaque section allume SON onglet ; Messages · zone favoris ⇒ Vinted · Favoris et offres ;
//   A5 historique : même espace ⇒ remplacer ; niveau 1 → espace ⇒ empiler ; espace → niveau 1 ⇒ la règle d'avant ;
//   A6 SA barre : 3 à 5 places, un site prouvé après le choix entre, un site perdu sort, téléphone ≠ ordinateur, « Rétablir » ;
//   A7 le rond Messages : retiré seulement si un onglet Messages est dans la barre en cours ;
//   A8 le dernier onglet : celui de SA barre, sinon le premier.
//   A9 « Admin » dans SA barre : le propriétaire seul (catalogue ET barre rangée).
// `--prouve` : chaque règle réaffaiblie (le texte du module modifié) doit faire rougir l'audit.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const SRC = path.join(__dirname, '..', 'src', 'navigation', 'espaces.js');

async function juger(fichier) {
  const E = await import('file://' + fichier + '?t=' + Date.now() + Math.random());
  const r = [];
  const dit = (c, m, d) => r.push({ c: !!c, m, d });
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  dit(eq(E.barreN1Defaut(['vinted', 'ebay']), ['journee', 'vinted', 'ebay', 'garage', 'compta']), 'A1 Vinted + eBay : Ma journée · Vinted · eBay · Stock · Argent');
  dit(eq(E.barreN1Defaut([]), ['journee', 'garage', 'compta']), 'A1 aucun site : Ma journée · Stock · Argent');
  dit(eq(E.barreN1Defaut(['ebay']), ['journee', 'ebay', 'garage', 'compta']), 'A1 eBay seul : Ma journée · eBay · Stock · Argent');
  dit(eq(E.barreN1Defaut(['vinted', 'ebay', 'leboncoin']), ['journee', 'vinted', 'ebay', 'leboncoin', 'compta']), 'A1 trois sites : Stock cède, Argent reste');
  dit(E.espaceCourant({ tab: 'ventes', sub: 'ebay.offres', sites: ['vinted'] }) === null, 'A2 eBay non prouvé : aucun espace eBay');
  dit(E.espaceCourant({ tab: 'annonces', sub: 'vinted', sites: null }) === null, 'A2 « pas su » : aucun espace');
  dit(eq(E.espaceCourant({ tab: 'ventes', sub: 'toutes', sites: ['vinted'] }), { site: 'vinted', onglet: 'ventes' }), 'A2 Toutes les ventes, Vinted seul : l’espace Vinted');
  dit(E.espaceCourant({ tab: 'ventes', sub: 'toutes', sites: ['vinted', 'ebay'] }) === null, 'A2 Toutes les ventes, deux sites : le niveau 1');
  dit(eq(E.barreEspaceDefaut('vinted'), ['annonces', 'ventes', 'achats', 'messages', 'favoris']), 'A3 Vinted : ses cinq onglets');
  dit(eq(E.barreEspaceDefaut('ebay'), ['annonces', 'commandes', 'messages', 'offres', 'retours']), 'A3 eBay : ses cinq onglets');
  dit(eq(E.espaceCourant({ tab: 'ventes', sub: 'ebay.offres', sites: ['ebay'] }), { site: 'ebay', onglet: 'offres' }), 'A4 eBay · offres ⇒ Offres');
  dit(eq(E.espaceCourant({ tab: 'ventes', sub: 'ebay.agent', sites: ['ebay'] }), { site: 'ebay', onglet: 'retours' }), 'A4 eBay · à traiter ⇒ Retours et litiges');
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
  E.poserProprietaireBarre(false);
  return r;
}

const MUTATIONS = [
  ['A9 « Admin » pour tous', "...(proprietaireBarre ? [ID_ADMIN] : [])", "ID_ADMIN"],
  ['A9 « pas su » vaut propriétaire', "export function poserProprietaireBarre(v) { proprietaireBarre = v === true; }", "export function poserProprietaireBarre(v) { proprietaireBarre = !!v; }"],
  ['A1 un site non prouvé au niveau 1', "export const sitesNiveau1 = (sites) => (Array.isArray(sites) ? SITES_ESPACE.filter((s) => sites.includes(s)) : []);", "export const sitesNiveau1 = (sites) => (Array.isArray(sites) ? SITES_ESPACE.filter((s) => sites.includes(s) || s === 'ebay') : []);"],
  ['A2 « Toutes » devient un espace', "    if (s.length !== 1) return null;", "    if (s.length < 1) return null;"],
  ['A5 l’espace empile entre ses onglets', "if (zoneApres !== 'n1' && zoneAvant === zoneApres) return 'remplacer';", "if (zoneApres !== 'n1' && zoneAvant === zoneApres) return 'empiler';"],
  ['A6 la barre sans plancher', "  for (const id of defaut) { if (l.length >= PLACES_MIN) break; if (!l.includes(id)) l.push(id); }", ""],
  ['A7 le rond toujours retiré', "export function ongletMessagesVisible() { return messagesDansBarre(page.ids); }", "export function ongletMessagesVisible() { return true; }"],
  ['A4 eBay · à traiter mal rangé', "agent: 'retours'", "agent: 'commandes'"],
];

(async () => {
  const r = await juger(SRC);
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
  console.log(ko ? `❌ audit-espaces : ${ko} rouge(s)` : '✅ audit-espaces : vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
