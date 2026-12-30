#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  UNE ÉTIQUETTE DE BOUTIQUE N'EST PAS UN N° (<etiquette-partagee-regle>, 30 déc.)
//
//  Julien : ses annonces Picsou finissent toutes par « Regardez mes autres annonces: #Df35_picsou ». La lecture du N° écrit prenait
//  « #Df35 » pour un numéro (le tiret bas n'arrêtait pas la lecture) — « DF35 » sur chacune, un faux N° partagé.
//   E1  « #Df35_picsou » : AUCUN N° lu (app, src/numeroEcrit.js) ; « #Df35 », « N° 35 », « #B12 » restent des N°
//   E2  trois annonces d'un compte qui portent toutes « #Df35_picsou » : aucune ne reçoit « DF35 » (aperçu de l'app)
//   E3  le même N° bien écrit (« Réf 12 ») sur TROIS annonces d'un compte : une étiquette, aucune ne le reçoit ; sur DEUX : un
//       doublon à vérifier (le bloc rouge, jamais tu) ; deux comptes différents ne se mélangent pas
//   E4  l'extension : SA copie de la lecture (background.js, le vrai fond en vm ; vrm-tampon-app.js) ne lit aucun N° dans
//       « #Df35_picsou », et lit « #Df35 »
//  `--src <arbre>` : juge un autre arbre (le code d'avant : rouge). Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 400) : '')); } };
const DESC = (t) => `${t}\nTrès bon état, envoi rapide.\nRegardez mes autres annonces: #Df35_picsou`;
(async () => {
  const N = await import('file://' + path.join(RACINE, 'src', 'numeroEcrit.js'));
  console.log('E1 · la lecture');
  const l1 = N.lireNumeroEcrit({ titre: 'BD inventée T3', description: DESC('BD inventée T3 EO') });
  dit(l1.etat !== 'lu', '« #Df35_picsou » en fin de description : aucun N° lu', JSON.stringify(l1));
  dit(N.lireNumeroTexte('Regardez: #Df35', 'description').etat === 'lu' && N.lireNumeroTexte('Fin\nN° 35', 'description').cle === '35' && N.lireNumeroTexte('Fin\n#B12', 'description').cle === 'B12', '« #Df35 », « N° 35 », « #B12 » restent lus', '');
  dit(N.lireNumeroTexte('Fin\n#Df35picsou', 'description').etat !== 'lu' && N.lireNumeroTexte('Fin\n#12é', 'description').etat !== 'lu', 'un numéro collé à un mot n’est jamais un N°', '');
  console.log('E2 · trois annonces « #Df35_picsou »');
  const lignes = (descs, compte = '111') => descs.map((d, i) => ({ id: String(500 + i), site: 'vinted', titre: 'BD ' + i, compte, lecture: N.lireNumeroEcrit({ titre: 'BD ' + i, description: d }), connu: '', refuse: '', numerotable: true, presente: true }));
  const a2 = N.apercuNumeroEcrit(lignes([DESC('A'), DESC('B'), DESC('C')]));
  dit(a2.lignes.every((l) => l.etat !== 'a-poser' && !l.numero && !/DF35/i.test(String(l.lu))), 'aucune des trois ne reçoit « DF35 »', JSON.stringify(a2.lignes.map((l) => [l.etat, l.lu, l.numero])));
  console.log('E3 · le même N° sur plusieurs annonces');
  const d = (n) => `Article ${n}\nRéf 12`;
  const a3 = N.apercuNumeroEcrit(lignes([d(1), d(2), d(3)]));
  dit(a3.lignes.every((l) => l.etat !== 'a-poser' && !l.numero), '« Réf 12 » sur trois annonces du compte : une étiquette, aucune ne la reçoit', JSON.stringify(a3.lignes.map((l) => [l.etat, l.numero])));
  const a4 = N.apercuNumeroEcrit(lignes([d(1), d(2)]));
  dit(a4.lignes.every((l) => l.etat === 'a-poser') && JSON.stringify(a4).includes('12') && (a4.doublons || a4.doubles || []).length >= 1, 'sur DEUX annonces : un doublon à vérifier (le bloc rouge), jamais tu', JSON.stringify({ e: a4.lignes.map((l) => l.etat), d: a4.doublons || a4.doubles }));
  const mix = [...lignes([d(1), d(2)], '111'), ...lignes([d(3)], '222').map((l) => ({ ...l, id: '900' }))];
  dit(N.etiquettesPartagees(mix).size === 0, 'deux comptes différents ne se mélangent pas (2 + 1 ≠ 3)', '');
  console.log('E4 · la copie de l’extension');
  const { faireFond } = require(path.join(__dirname, '_fond-vm.cjs'));
  const f = faireFond({ src: path.join(RACINE, 'vinted-sync-extension', 'background.js'), lignes: {}, store: {} });
  const vm = require('vm'); const dans = (x) => { try { return vm.runInContext(x, f.ctx); } catch (_) { return null; } };
  const V = dans('typeof VRM_NUMERO_ECRIT !== "undefined" ? VRM_NUMERO_ECRIT : null');
  const lx = V ? V.lireNumeroTexte(DESC('A'), 'description') : null;
  dit(lx && lx.etat !== 'lu', 'background.js : « #Df35_picsou » ⇒ aucun N° (le vrai fond)', JSON.stringify(lx));
  const g = dans('typeof GARDES_APP !== "undefined" ? GARDES_APP : null'); const lg = g && g.lireNumeroEcrit ? g.lireNumeroEcrit({ titre: 'BD', description: DESC('A') }) : null;
  dit(lg && lg.etat !== 'lu', 'background.js (règles de l’app recopiées) : aucun N° sur « #Df35_picsou »', JSON.stringify(lg));
  const tp = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'vrm-tampon-app.js'), 'utf8');
  dit(!/\(\?!\[0-9A-Za-z\]\)\/i/.test(tp) && /0-9A-Za-z_À-ÿ/.test(tp), 'vrm-tampon-app.js : la même lecture que l’app (le tiret bas arrête un N°)', '');
  console.log(`\n${ko ? '❌' : '✅'} audit-numero-etiquette-partagee : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
