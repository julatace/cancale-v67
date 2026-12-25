// (20 déc., bancs-prix-20-25) LES PRIX DES OFFRES, LUS DE LA SOURCE UNIQUE — jamais recopiés dans un banc.
// La source : api/_lib/plan-offres.js (`PRIX_EXTENSION_CENTIMES`, `PRIX_PRO_CENTIMES` ; 21 déc. : plus de Solo) et les LIMITES (`LIMITES_OFFRES`) et api/_lib/plan-regle.js
// (`MOIS_PAYES_ANNUEL`). Ces fichiers sont des modules ES : on lit leur TEXTE (un banc .cjs ne peut pas les
// importer de façon synchrone) et on refuse de deviner — une constante introuvable arrête le banc.
// Les textes suivent la forme écrite par le serveur (api/compte.js) : « 20,00 € / mois », « 200,00 € / an ».
'use strict';
const fs = require('fs');
const path = require('path');

const racine = path.join(__dirname, '..', '..');
const lire = (f) => fs.readFileSync(path.join(racine, f), 'utf8');
const constante = (texte, nom, f) => {
  const m = new RegExp(`export const ${nom}\\s*=\\s*(\\d+)\\s*;`).exec(texte);
  if (!m) throw new Error(`_prix-offres : ${nom} introuvable dans ${f}`);
  return Number(m[1]);
};

const offres = lire('api/_lib/plan-offres.js');
const regle = lire('api/_lib/plan-regle.js');
const EXTENSION_CENTIMES = constante(offres, 'PRIX_EXTENSION_CENTIMES', 'api/_lib/plan-offres.js');   // (21 déc.) l'offre Extension
const PRO_CENTIMES = constante(offres, 'PRIX_PRO_CENTIMES', 'api/_lib/plan-offres.js');
// (22 déc., 19 h 45) 24,99 € et les montants ANNUELS écrits dans la source (99,99 / 199,99 / 249,99 € : plus « 10 × le mois »).
const ILLIMITE_CENTIMES = constante(offres, 'PRIX_ILLIMITE_CENTIMES', 'api/_lib/plan-offres.js');
const EXTENSION_AN_CENTIMES = constante(offres, 'PRIX_EXTENSION_ANNUEL_CENTIMES', 'api/_lib/plan-offres.js');
const PRO_AN_CENTIMES = constante(offres, 'PRIX_PRO_ANNUEL_CENTIMES', 'api/_lib/plan-offres.js');
const ILLIMITE_AN_CENTIMES = constante(offres, 'PRIX_ILLIMITE_ANNUEL_CENTIMES', 'api/_lib/plan-offres.js');
const MOIS_PAYES_ANNUEL = constante(regle, 'MOIS_PAYES_ANNUEL', 'api/_lib/plan-regle.js');
// (21 déc. soir) La durée de l'essai, lue de SA source (api/_lib/essai-regle.js) : un banc ne sert jamais un 7 inventé.
const ESSAI_JOURS = constante(lire('api/_lib/essai-regle.js'), 'ESSAI_JOURS', 'api/_lib/essai-regle.js');

// 2000 ⇒ « 20,00 » (deux décimales, virgule, comme le serveur).
const virgule = (c) => `${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')}`;
// 2000 ⇒ « 20(?:,00)? » : un motif qui accepte « 20 € » et « 20,00 € » (la page d'accueil écrit l'un ou l'autre).
const motif = (c) => (c % 100 === 0 ? `${c / 100}(?:,00)?` : virgule(c).replace(',', '\\,'));
// 2000 ⇒ « €20.00 » (anglais).
const anglais = (c) => `€${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}`;

const fabrique = (centimes, intervalle) => ({
  centimes,
  montant: centimes / 100,
  virgule: virgule(centimes),
  motif: motif(centimes),
  anglais: anglais(centimes),
  texte: `${virgule(centimes)} € / ${intervalle === 'year' ? 'an' : 'mois'}`,
  prix: { montant: centimes / 100, devise: 'eur', intervalle },
});

const EXTENSION = fabrique(EXTENSION_CENTIMES, 'month');
const PRO = fabrique(PRO_CENTIMES, 'month');
const ILLIMITE = fabrique(ILLIMITE_CENTIMES, 'month');
const EXTENSION_AN = fabrique(EXTENSION_AN_CENTIMES, 'year');
const PRO_AN = fabrique(PRO_AN_CENTIMES, 'year');
const ILLIMITE_AN = fabrique(ILLIMITE_AN_CENTIMES, 'year');
const MOIS_OFFERTS = 12 - MOIS_PAYES_ANNUEL;

// (24 déc., ebay-lancement) eBay ouvert à tous ? LU de la source unique (api/_lib/plateformes-ouvertes.js
// `PLATEFORMES_POUR_TOUS`) : ouvert ⇒ les textes « eBay bientôt » tombent (forme `@ebayOuvert`). Jamais deviné.
const plateformes = lire('api/_lib/plateformes-ouvertes.js');
const mpt = /const PLATEFORMES_POUR_TOUS\s*=\s*Object\.freeze\(\[([^\]]*)\]\)/.exec(plateformes);
if (!mpt) throw new Error('_prix-offres : PLATEFORMES_POUR_TOUS introuvable dans api/_lib/plateformes-ouvertes.js');
const EBAY_OUVERT = /['"]ebay['"]/.test(mpt[1]);

// (21 déc.) Les limites de chaque offre, lues dans le TEXTE de la source (un objet littéral simple, JSON-compatible
// une fois les clés citées) : comptesVinted, republications, favoris (par mois), offresJour, kops, crm, app.
const LIMITES = (() => {
  const m = /export const LIMITES_OFFRES\s*=\s*Object\.freeze\(\{([\s\S]*?)\n\}\);/.exec(offres);
  if (!m) throw new Error('_prix-offres : LIMITES_OFFRES introuvable dans api/_lib/plan-offres.js');
  const r = {};
  for (const l of m[1].matchAll(/(\w+)\s*:\s*Object\.freeze\(\{([^}]*)\}\)/g)) {
    r[l[1]] = JSON.parse('{' + l[2].replace(/\/\/[^\n]*/g, '').replace(/(\w+)\s*:/g, '"$1":').replace(/'/g, '"').replace(/,\s*$/, '') + '}');
  }
  if (!r.gratuit || !r.extension || !r.pro) throw new Error('_prix-offres : LIMITES_OFFRES illisible');
  return r;
})();

module.exports = { ESSAI_JOURS, EXTENSION, PRO, ILLIMITE, EXTENSION_AN, PRO_AN, ILLIMITE_AN, LIMITES, MOIS_OFFERTS, MOIS_PAYES_ANNUEL, EBAY_OUVERT, virgule, motif, anglais };
