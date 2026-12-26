#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LES RÈGLES DE L'ÉCRAN « E-MAILS » DANS L'EXTENSION (26 déc.)
//  `vinted-sync-extension/vrm-mails-regles.js` est une COPIE REFABRIQUÉE PAR CE SCRIPT — jamais modifiée à la main
//  (CLAUDE.md §5 : une règle, un propriétaire). L'onglet « E-mails » du panneau (vrm-mails.js) n'écrit AUCUNE règle :
//   · ce qu'un e-mail veut dire, son code, sa date limite, ses liens par identité (src/boiteEmails.js, src/journalEmail.js) ;
//   · son rang dans le tri (api/_lib/boite-email.js `rangEmail`) — la même que le filtre du serveur ;
//   · relier sa boîte : messageries, étapes, liens, code de confirmation, e-mail d'essai (src/relierMaBoite.js, src/adresseReception.js) ;
//   · le cadre isolé du message d'origine (src/cadreEmail.js) ;
//   · les MOTS de l'app, dans ses cinq langues (src/i18n/langues/*), seulement les familles de clés lues par ces règles.
//  Sans option : VÉRIFIE que la copie est à jour (rouge sinon). `--recopie` : la réécrit. `--src <arbre>` : juge un autre arbre.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const i = process.argv.indexOf('--src'), RACINE = i > 0 ? path.resolve(process.argv[i + 1]) : path.join(__dirname, '..');
const SORTIE = path.join(RACINE, 'vinted-sync-extension', 'vrm-mails-regles.js');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const FICHIERS = ['emailsMail.js', 'emails.js'];
// Les clés embarquées : ce que les règles et la vue lisent, rien de plus.
const GARDEES = /^(?:bm\.|je\.|relier\.(?!reglages|mes\.|feuille|compte)|mail\.(?:panne|compris|code|copier|point|retirerAvant|montant|origine|rienPerdu|toutLu|dateNonLue|cadreTitre|vide\.(?:rechercheDetail|effacer|relierDetail))|emails\.(?:eMailSans|imagesBloquees|1ImageBloquee|afficherImages|extraitVrmGarde|texteGardeDans|mentionsExpediteur|envoyerAvant|chercherEMail|copie|marquerNonLu|toutMarquerLu|articleCodeSuivi)$)/;
async function dictionnaires() {
  const d = {};
  for (const l of LANGUES) {
    d[l] = {};
    for (const f of FICHIERS) { const m = await import(pathToFileURL(path.join(RACINE, 'src/i18n/langues', l, f)).href); for (const [k, v] of Object.entries(m.default)) if (GARDEES.test(k)) d[l][k] = v; }
  }
  // Une clé pareille au français n'est écrite qu'une fois.
  for (const l of LANGUES.slice(1)) for (const k of Object.keys(d[l])) if (JSON.stringify(d[l][k]) === JSON.stringify(d.fr[k])) delete d[l][k];
  return d;
}
async function fabriquer() {
  const entree = [
    "export { dateEmail, groupesParJour, ligneEmail, gesteAmbre, carteHeros, gestesEmail, lireCorps, codeSurLigne, adresseLisible, enClair, expediteurLisible, monogramme, ceQueVrmAFait, titreSimple, jourCourt, lieuLisible, siteExpediteur } from './src/boiteEmails.js';",
    "export { RANGS_TRI, rangEmail } from './api/_lib/boite-email.js';",
    "export { TUILES, AUTRES, NOM_MESSAGERIE, filDuParcours, ecranCourant, compteEtapes, repriseLue, varianteDe } from './src/relierMaBoite.js';",
    "export { NOM_FOURNISSEUR, codeAMontrer, lienConfirmationSur, nouveauCodeEssai, sujetEssai, lienEssai, etatEssai, etatFiltre, parFiltre } from './src/adresseReception.js';",
    "export { FILTRE_VENTE } from './src/relierBoite.js';",
    "export { videoTuto } from './src/tutoVideo.js';",
    "export { REGLES_A_POSER, reglesLues, basculerRegle } from './src/tutoBoite.js';",
    "export { marque } from './src/plateformes/marques.js';",
    "export { documentCadre } from './src/cadreEmail.js';",
    "export { tr } from './src/i18n/index.js';",
  ].join('\n');
  const D = await dictionnaires();
  // Le module de langue de l'app, réduit : la langue est celle du panneau (VRM_UI), les textes ceux embarqués ici.
  const I18N = `const D = ${JSON.stringify(D)};
const LOC = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };
export const langueCourante = () => { try { const l = globalThis.VRM_UI && globalThis.VRM_UI.langue(); return D[l] ? l : 'fr'; } catch (_) { return 'fr'; } };
export const localeCourante = () => LOC[langueCourante()];
const remplir = (s, v) => String(s).replace(/\\{(\\w+)\\}/g, (m, k) => (v && v[k] != null ? String(v[k]) : m));
export const tr = (cle, v) => { let e = D[langueCourante()][cle]; if (e == null) e = D.fr[cle]; if (e == null) return cle; if (typeof e === 'object') e = e[new Intl.PluralRules(localeCourante()).select(Number(v && v.n) || 0)] || e.other; return remplir(e, v); };
export const trOu = (cle, repli, v) => { if (langueCourante() === 'fr') return remplir(repli, v); const t = tr(cle, v); return t === cle ? remplir(repli, v) : t; };`;
  // « article », jamais « paire » : les mots du vendeur sont ceux d'« autre », comme partout dans l'extension (vrm-mots.js).
  const PV = await import(pathToFileURL(path.join(RACINE, 'src/profilVendeur.js')).href), MOTS_ARTICLE = `export const motsVendeur = () => (${JSON.stringify(PV.motsArticle('autre'))});`;
  const esbuild = require(path.join(__dirname, '..', 'node_modules', 'esbuild'));
  const r = await esbuild.build({ stdin: { contents: entree, resolveDir: RACINE, sourcefile: 'mails-regles-entree.js', loader: 'js' },
    absWorkingDir: RACINE, bundle: true, format: 'iife', globalName: '__vrmMailsRegles', write: false, legalComments: 'none', charset: 'utf8', target: 'es2019', minifyWhitespace: false, treeShaking: true, pure: ['Object.freeze', 'Object.defineProperties'],
    plugins: [{ name: 'langue', setup(b) { b.onResolve({ filter: /i18n\/index\.js$/ }, () => ({ path: 'langue', namespace: 'vrm' })); b.onLoad({ filter: /^langue$/, namespace: 'vrm' }, () => ({ contents: I18N, loader: 'js' })); b.onResolve({ filter: /profilVendeur\.js$/ }, () => ({ path: 'mots', namespace: 'vrm' })); b.onLoad({ filter: /^mots$/, namespace: 'vrm' }, () => ({ contents: MOTS_ARTICLE, loader: 'js' })); } }] });
  return '// vrm-mails-regles.js — COPIE REFABRIQUÉE de src/boiteEmails.js, src/journalEmail.js, src/relierMaBoite.js, src/adresseReception.js,\n'
    + '// src/cadreEmail.js et api/_lib/boite-email.js (et de leurs mots, src/i18n) par scripts/recopier-mails-extension.cjs --recopie.\n'
    + '// NE PAS MODIFIER ICI (§5 : une règle, un propriétaire).\n' + r.outputFiles[0].text;
}
module.exports = { fabriquer, SORTIE };
if (require.main === module) (async () => {
  let texte; try { texte = await fabriquer(); } catch (e) { console.log('❌ ' + (e && e.message)); process.exit(1); }
  if (process.argv.includes('--recopie')) { fs.writeFileSync(SORTIE, texte); console.log('✅ vrm-mails-regles.js refabriqué (' + Math.round(texte.length / 1024) + ' Ko)'); return; }
  let actuel = null; try { actuel = fs.readFileSync(SORTIE, 'utf8'); } catch (_) {}
  const ok = actuel === texte;
  console.log(`  ${ok ? '✅' : '❌'} vrm-mails-regles.js est la copie à jour des règles de l'app${ok ? '' : ' : lancer node scripts/recopier-mails-extension.cjs --recopie'}`);
  process.exit(ok ? 0 : 1);
})();
