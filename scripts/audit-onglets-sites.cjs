#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « onglets-sites » (19 déc.) — Julien : « pour les personnes qui ont que Vinted, faire un truc global ; pour les personnes
//  qui ont plusieurs plateformes, des onglets de plateforme » ; et « dans l'onglet Vinted je ne vois que 2 annonces en ligne ».
//  Exécute les VRAIES règles (src/sitesUtilises.js, src/ongletsChoix.js, src/onglets/edition.js, src/annoncesEnLignePub.js) sur la
//  MATRICE DES PROFILS — Vinted seul 1 compte, Vinted seul 5 comptes, Vinted + Leboncoin, Leboncoin seul, les quatre sites,
//  nouveau vendeur sans rien, eBay seul, « pas su » — et vérifie pour chacun : la barre par défaut, une barre posée qui portait
//  un site, ce que « Modifier » et « Plus » offrent. Puis la publication « en ligne » d'Annonces (le « 2 » de Julien).
//  `--prouve` : chaque mutation doit rendre ce contrôle rouge (code 1). `--arbre=<dossier>` : juger un autre arbre (le code
//  d'avant doit être rouge). Récit : docs/passation/2026-12-19-onglets-sites.md.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');   // (24 déc.) la barre : src/navigation/espaces.js (l'ancienne barre au choix et src/onglets/edition.js sont retirées)
const { pathToFileURL } = require('url');

const MUTATIONS = {
  // la règle des sites
  'un-site-onglets': ['src/ongletsChoix.js', "return s.length >= 2 ? 'parSite' : 'aucun';", "return s.length >= 1 ? 'parSite' : 'aucun';"],
  'site-pas-utilise': ['src/ongletsChoix.js', "(regleOngletsSites(ctx) === 'parSite' ? [...ctx.sites] : [])", "(regleOngletsSites(ctx) === 'parSite' ? [...SITES_ONGLETS] : [])"],
  'passu-promet': ['src/ongletsChoix.js', "(regleOngletsSites(ctx) === 'parSite' ? [...ctx.sites] : [])", "(regleOngletsSites(ctx) !== 'aucun' ? [...(ctx.sites || SITES_ONGLETS)] : [])"],
  // (24 déc., un seul catalogue) la barre du niveau 1 (src/navigation/espaces.js) : les sites PROUVÉS seulement
  'n1-site-pas-prouve': ['src/navigation/espaces.js', "export const sitesNiveau1 = (sites) => (Array.isArray(sites) ? SITES_ESPACE.filter((s) => sites.includes(s)) : []);", "export const sitesNiveau1 = (sites) => (Array.isArray(sites) ? [...SITES_ESPACE] : []);"],
  'n1-passu-promet': ['src/navigation/espaces.js', "export const sitesNiveau1 = (sites) => (Array.isArray(sites) ? SITES_ESPACE.filter((s) => sites.includes(s)) : []);", "export const sitesNiveau1 = (sites) => (Array.isArray(sites) ? SITES_ESPACE.filter((s) => sites.includes(s)) : [...SITES_ESPACE]);"],
  'sites-ecrases': ['src/ongletsChoix.js', "Object.prototype.hasOwnProperty.call(c, 'sites')\n    ?", "true\n    ?"],
  // les preuves
  'souhait-preuve': ['src/sitesUtilises.js', "    if (lus[site] === true) s.push(site);\n    else if (lus[site] !== false) return null;", '    s.push(site);'],
  'lus-partiel-non': ['src/sitesUtilises.js', "    else if (lus[site] !== false) return null;", "    else if (lus[site] === null) return null;"],
  'vinted-passu-non': ['src/sitesUtilises.js', '  if (!Array.isArray(vinted)) return null;', '  vinted = vinted || [];'],
  'ebay-implicite': ['src/sitesUtilises.js', "ebay.some((c) => c && typeof c === 'object' && !c.implicite)", "ebay.some((c) => c && typeof c === 'object')"],
  'ebay-passu-non': ['src/sitesUtilises.js', "  else if (lus.ebay !== false || relie === null) return null;", ''],
  // la publication « en ligne » d'Annonces
  'pub-autre-compte': ['src/annoncesEnLignePub.js', "  if (owner && String(pub.owner || '') !== String(owner)) return null;\n", ''],
  'pub-sans-age': ['src/annoncesEnLignePub.js', '  if (!(maintenant - (Number(pub.at) || 0) < PUB_ENLIGNE_MAX_MS)) return null;\n', ''],
  'pub-site-manquant-zero': ['src/annoncesEnLignePub.js', '    if (manque.includes(site)) continue;\n', ''],
  'aconfirmer-double': ['src/annoncesEnLignePub.js', " && !ann.some((x) => EN_VENTE.has(x.etat))) n++;", ') n++;'],
};
const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const arbre = path.resolve((arg.find((a) => a.startsWith('--arbre=')) || '').split('=')[1] || path.join(__dirname, '..'));
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m, ...arg.filter((a) => a.startsWith('--arbre='))], { encoding: 'utf8' });
    const bon = r.status === 1;
    console.log(`${bon ? '✅' : '❌'} mutation « ${m} » ${bon ? 'vire au rouge' : 'reste verte (code ' + r.status + ')'}`);
    if (bon) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}
let rouges = 0, verts = 0;
const dit = (ok, quoi, detail) => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail !== undefined ? '\n     ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 500) : ''}`); };
const lire = (rel) => { try { return fs.readFileSync(path.join(arbre, rel), 'utf8'); } catch (_) { return null; } };
const tmp = [];
const fin = () => { for (const f of tmp) { try { fs.unlinkSync(f); } catch (_) {} } console.log(`\n${verts} verts, ${rouges} rouges.`); process.exit(rouges ? 1 : 0); };

(async () => {
  const src = {};
  for (const f of ['src/sitesUtilises.js', 'src/ongletsChoix.js', 'src/navigation/espaces.js', 'src/annoncesEnLignePub.js']) src[f] = lire(f);
  const manque = Object.keys(src).filter((f) => src[f] == null);
  dit(!manque.length, 'les règles existent (preuves des sites, contexte, barre du niveau 1, publication « en ligne »)', manque);
  if (manque.length) fin();
  if (mut) {
    const m = MUTATIONS[mut]; if (!m) { console.log('mutation inconnue'); process.exit(2); }
    if (!src[m[0]].includes(m[1])) { console.log('ancre de mutation introuvable : ' + mut); process.exit(2); }
    src[m[0]] = src[m[0]].replace(m[1], m[2]);
  }
  // Les copies vivent dans src/ du dépôt (React se résout depuis node_modules), sous un nom à part, effacées à la fin.
  const R0 = path.join(__dirname, '..');
  const nom = (f) => path.join(R0, path.dirname(f), `.audit-os-${process.pid}-${path.basename(f, '.js')}.mjs`);
  const cOnglets = nom('src/ongletsChoix.js');
  const ecr = (f, txt) => { const p = nom(f); fs.writeFileSync(p, txt); tmp.push(p); return p; };
  const pS = ecr('src/sitesUtilises.js', src['src/sitesUtilises.js']);
  const pO = ecr('src/ongletsChoix.js', src['src/ongletsChoix.js']);
  const pE = ecr('src/navigation/espaces.js', src['src/navigation/espaces.js']);
  const pA = ecr('src/annoncesEnLignePub.js', src['src/annoncesEnLignePub.js']);
  let S, O, E, A;
  try { [S, O, E, A] = await Promise.all([pS, pO, pE, pA].map((p) => import(pathToFileURL(p).href))); }
  catch (e) { dit(false, 'les règles se chargent', String(e && e.message)); fin(); }
  dit(typeof S.sitesUtilises === 'function' && typeof O.regleOngletsSites === 'function' && typeof E.catalogueBarre === 'function' && typeof O.sitesEspaces === 'function', 'la règle des onglets de site existe (`sitesUtilises`, `regleOngletsSites`, `ongletPermis`)');
  if (typeof S.sitesUtilises !== 'function' || typeof O.regleOngletsSites !== 'function') fin();

  // ── LA MATRICE DES PROFILS ──
  const acc = (n) => Array.from({ length: n }, (_, i) => ({ vinted_user_id: String(9000 + i), login: 'compte_' + i }));
  const IMPL = [{ ref: 'principal', implicite: true }];
  const RELIE = [{ ref: 'principal', principal: true, pseudo: 'vendeur_ebay' }];
  const rien = { leboncoin: false, vestiaire: false, ebay: false };
  const PROFILS = [
    { nom: 'Vinted seul, 1 compte', in: { vinted: acc(1), lus: rien, ebay: IMPL }, sites: ['vinted'], regle: 'aucun', ebay: false },
    { nom: 'Vinted seul, 5 comptes', in: { vinted: acc(5), lus: rien, ebay: IMPL }, sites: ['vinted'], regle: 'aucun', ebay: false },
    { nom: 'Vinted + Leboncoin', in: { vinted: acc(2), lus: { ...rien, leboncoin: true }, ebay: IMPL }, sites: ['leboncoin', 'vinted'], regle: 'parSite', ebay: false },
    { nom: 'Leboncoin seul', in: { vinted: [], lus: { ...rien, leboncoin: true }, ebay: IMPL }, sites: ['leboncoin'], regle: 'aucun', ebay: false },
    { nom: 'les quatre sites', in: { vinted: acc(11), lus: { leboncoin: true, vestiaire: true, ebay: true }, ebay: RELIE }, sites: ['ebay', 'leboncoin', 'vestiaire', 'vinted'], regle: 'parSite', ebay: true },
    { nom: 'nouveau, rien', in: { vinted: [], lus: rien, ebay: IMPL }, sites: [], regle: 'aucun', ebay: false },
    { nom: 'eBay seul (relié)', in: { vinted: [], lus: rien, ebay: RELIE }, sites: ['ebay'], regle: 'aucun', ebay: true },
    { nom: 'pas su (comptes Vinted pas lus)', in: { vinted: undefined, lus: rien, ebay: IMPL }, sites: null, regle: 'passu', ebay: false },
    { nom: 'pas su (sonde des sites ratée)', in: { vinted: acc(1), lus: null, ebay: IMPL }, sites: null, regle: 'passu', ebay: false },
    { nom: 'pas su (sonde Vestiaire pas revenue)', in: { vinted: acc(1), lus: { leboncoin: false, ebay: false }, ebay: IMPL }, sites: null, regle: 'passu', ebay: false },
    { nom: 'pas su (registre eBay pas lu, aucune donnée eBay)', in: { vinted: acc(1), lus: rien, ebay: undefined }, sites: null, regle: 'passu', ebay: false },
  ];
  const SITES = ['ebay', 'leboncoin', 'vestiaire', 'vinted'];
  for (const p of PROFILS) {
    const T = `[${p.nom}]`;
    const sites = S.sitesUtilises(p.in);
    dit(JSON.stringify(sites) === JSON.stringify(p.sites), `${T} P1 sites prouvés ${JSON.stringify(p.sites)}`, sites);
    const ctx = { ebay: p.ebay, sites };
    dit(O.regleOngletsSites(ctx) === p.regle, `${T} P2 règle « ${p.regle} »`, O.regleOngletsSites(ctx));
    // (19 déc., + audit de design §1.4 : « Argent doit rester dans la barre ») la BARRE ne porte jamais un site, quel que soit le profil ;
    // les espaces de site sont le groupe « Sites » (Plus, colonne), pour qui vend sur deux sites ou plus.
    const espaces = O.sitesEspaces(ctx);
    const attEsp = p.regle === 'parSite' ? p.sites : [];
    dit(JSON.stringify(espaces) === JSON.stringify(attEsp), `${T} P3 groupe « Sites » : ${JSON.stringify(attEsp)}`, espaces);
    // ⚠️ (23 déc., navigation « comme Boursorama » ; 24 déc., un seul catalogue : src/navigation/espaces.js) La barre du NIVEAU 1 :
    // Ma journée · chaque site PROUVÉ · Stock · Argent (24 déc. : rien d'autre de mélangé) ; un site non prouvé n'y est jamais (ni par défaut, ni posé, ni proposé),
    // « pas su » ⇒ aucun site promis.
    // l'ordre fixe des sites du niveau 1 (Vinted d'abord) ; au-delà de 5 places, Stock cède, puis les sites en trop — jamais Argent.
    const ORDRE_N1 = ['vinted', 'ebay', 'leboncoin', 'vestiaire'];
    const prouves = Array.isArray(sites) ? ORDRE_N1.filter((x) => sites.includes(x)) : [];
    const d = E.barreN1Defaut(sites);
    // (24 déc., Julien) Ma journée · sites · Stock · Argent, 5 places au plus : les sites en trop au Menu (Stock et Argent restent).
    // (27 déc., Julien : « Ne doit pas avoir leboncoin et collectif de repos » … « Proposer ») Leboncoin et Vestiaire, même prouvés, sont au Menu.
    // Un vendeur qui n'a QUE ces sites les garde.
    const devant = prouves.filter((x) => x === 'vinted' || x === 'ebay');
    const dAtt = ['journee', ...(devant.length ? devant : prouves).slice(0, 2), 'garage', 'compta'];
    dit(JSON.stringify(d) === JSON.stringify(dAtt), `${T} P4 barre du niveau 1 par défaut ${dAtt.join(' · ')}`, d);
    const cat = E.catalogueBarre('n1', sites).filter((id) => SITES.includes(id));
    dit(JSON.stringify(cat) === JSON.stringify(prouves), `${T} P5 « Modifier la barre » n’offre que les sites prouvés (${prouves.join(', ') || 'aucun'})`, cat);
    const b2 = E.barreDe({ v: 1, tel: { n1: { ids: ['journee', 'leboncoin', 'vinted', 'ebay'], connus: SITES } } }, { sites }).ids;
    dit(['leboncoin', 'vinted', 'ebay'].every((x) => b2.includes(x) === prouves.includes(x)) && b2.length >= Math.min(3, dAtt.length), `${T} P6 barre posée avec trois sites ⇒ gardés : ${['leboncoin', 'vinted', 'ebay'].filter((x) => prouves.includes(x)).join(', ') || 'aucun'}`, b2);
  }
  // Le contexte : chaque champ se pose seul (eBay ne remet pas les sites à « pas su », et l'inverse).
  O.poserContexteOnglets({ ebay: false, sites: null });
  O.poserContexteOnglets({ sites: ['vinted'] }); O.poserContexteOnglets({ ebay: true });
  const c = O.contexteOnglets();
  dit(c.ebay === true && JSON.stringify(c.sites) === '["vinted"]', 'C1 poser eBay garde les sites, poser les sites garde eBay', c);
  O.poserContexteOnglets({ ebay: false, sites: null });

  // ── LA PUBLICATION « EN LIGNE » D'ANNONCES (le « 2 annonces en ligne ») ──
  // Le cas mesuré chez Julien (anonymisé, inventé à sa forme) : un gros compte pas relu depuis 27 h (59 « à confirmer »), deux petits
  // relus aujourd'hui (1 + 1 en ligne), une annonce masquée et une en pause (dans « En ligne » d'Annonces).
  const art = (etats) => ({ annonces: etats.map(([site, etat]) => ({ site, etat })) });
  const articles = [...Array.from({ length: 59 }, () => art([['vinted', 'aconfirmer']])), art([['vinted', 'enligne']]), art([['vinted', 'enligne']]),
    art([['vinted', 'masquee']]), art([['vinted', 'pause']]), art([['vinted', 'aconfirmer'], ['vinted', 'enligne']]), art([['leboncoin', 'enligne'], ['vinted', 'aconfirmer']])];
  dit(A.aConfirmerParSite(articles, 'vinted') === 60 && A.aConfirmerParSite(articles, 'leboncoin') === 0, 'A1 « à confirmer » : sans annonce en vente sur CE site (60 Vinted ; 0 Leboncoin)', [A.aConfirmerParSite(articles, 'vinted'), A.aConfirmerParSite(articles, 'leboncoin')]);
  const T0 = Date.UTC(2026, 11, 19, 17);
  const compte = { vinted: { enligne: 5 }, leboncoin: { enligne: 1 }, ebay: { enligne: 7 }, vestiaire: { enligne: 0 } };
  const p = A.pubEnLigne({ compte, articles, manque: ['ebay'], owner: 'moi', maintenant: T0 });
  dit(p.parSite.vinted.enligne === 5 && p.parSite.vinted.aconfirmer === 60 && !p.parSite.ebay && p.parSite.vestiaire.enligne === 0, 'A2 publiée : le nombre du segment « En ligne » d’Annonces par site, ses « à confirmer » ; un site pas lu n’est pas publié', p.parSite);
  const L = (pub, site, o) => A.lirePubEnLigne(pub, site, { owner: 'moi', maintenant: T0, ...(o || {}) });
  dit(JSON.stringify(L(p, 'vinted')) === '{"enligne":5,"aconfirmer":60}' && L(p, 'ebay') === null && L(null, 'vinted') === undefined
    && L(p, 'vinted', { owner: 'autre' }) === null && L(p, 'vinted', { maintenant: T0 + 13 * 3600e3 }) === null,
    'A3 lue : la valeur ; site pas lu, autre compte VRM, plus de 12 h ⇒ pas su (null) ; rien publié ⇒ on lit (undefined)', { a: L(p, 'vinted'), b: L(p, 'ebay') });
  // Ni l'onglet ni la coque ne recomptent : l'écran d'un site lit `nombresEspace`, qui lit cette publication (audit-espace-carre E32).
  const ae = (lire('src/ecrans/AnnoncesEgalite.jsx') || '').replace(/\/\/[^\n]*/g, '');
  dit(/publierEnLigne\(pubEnLigne\(\{ compte: comptesBruts/.test(ae), 'A4 l’écran Annonces publie SES nombres (`comptesBruts`, sans filtre de marque, site ni compte)');
  const app = (lire('src/App.jsx') || '').replace(/\/\/[^\n]*/g, '');
  dit(/useSitesBarre\(\{ vinted: !accountsLoaded \? undefined : baseKO \? null : vintedAccounts, lus: (?:sitesLus|lusOuverts), ebay: (?:comptesEbay|ouvertesPf\.includes\('ebay'\) \|\| !Array\.isArray\(comptesEbay\) \? comptesEbay : \[\]) \}\)/.test(app) && /poserContexteOnglets\(\{ sites \}\)/.test(app),
    'A5 l’app pose les sites PROUVÉS (comptes Vinted lus, sonde des données, registre eBay) dans la règle de la barre');
  fin();
})();
