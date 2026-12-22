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
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const MUTATIONS = {
  // la règle des sites
  'un-site-onglets': ['src/ongletsChoix.js', "return s.length >= 2 ? 'parSite' : 'aucun';", "return s.length >= 1 ? 'parSite' : 'aucun';"],
  'site-pas-utilise': ['src/ongletsChoix.js', "(regleOngletsSites(ctx) === 'parSite' ? [...ctx.sites] : [])", "(regleOngletsSites(ctx) === 'parSite' ? [...SITES_ONGLETS] : [])"],
  'passu-promet': ['src/ongletsChoix.js', "(regleOngletsSites(ctx) === 'parSite' ? [...ctx.sites] : [])", "(regleOngletsSites(ctx) !== 'aucun' ? [...(ctx.sites || SITES_ONGLETS)] : [])"],
  'site-dans-barre': ['src/ongletsChoix.js', 'export const ongletPermis = (id) => !SITES_ONGLETS.includes(id);', 'export const ongletPermis = (id, ctx = contexte) => !SITES_ONGLETS.includes(id) || regleOngletsSites(ctx) !== \'aucun\';'],
  'place-perdue': ['src/ongletsChoix.js', '  if (retire) for (const id of ONGLETS_DEFAUT) if (!vus.includes(id)) vus.push(id);\n', ''],
  'pose-garde': ['src/ongletsChoix.js', 'if (ongletPermis(id)) vus.push(id); else retire = true;', 'vus.push(id);'],
  'catalogue-tout': ['src/ongletsChoix.js', '!ids.includes(id) && ongletPermis(id));', '!ids.includes(id));'],
  'ebay-chasse-argent': ['src/ongletsChoix.js', 'export const defautDe = (ctx = contexte) => (void ctx, ONGLETS_DEFAUT);', 'export const defautDe = (ctx = contexte) => (ctx && ctx.ebay === true ? ONGLETS_DEFAUT_EBAY : ONGLETS_DEFAUT);'],
  'modifier-ajoute': ['src/onglets/edition.js', "  if (!ongletConnu(id) || !ongletPermis(id) || ids.includes(id)) return false;", "  if (!ongletConnu(id) || ids.includes(id)) return false;"],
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
  // (22 déc., plateformes-visuel) l'onglet eBay ne recopie plus les listes : en ligne et ventes ⇒ l'écran commun filtré sur eBay
  'ebay-liste-copiee': ['src/ecrans/EspaceEbay.jsx', "if (!ici && ((p === 'annonces'", "if (false && ((p === 'annonces'"],
  'ebay-sans-filtre': ['src/ecrans/EspaceEbay.jsx', "try { choisirPlateformeDe(ecran, 'ebay'); }", "try { void ecran; }"],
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
  for (const f of ['src/sitesUtilises.js', 'src/ongletsChoix.js', 'src/onglets/edition.js', 'src/annoncesEnLignePub.js', 'src/ecrans/EspaceEbay.jsx']) src[f] = lire(f);
  const manque = Object.keys(src).filter((f) => src[f] == null);
  dit(!manque.length, 'les règles existent (preuves des sites, barre, « Modifier », publication « en ligne »)', manque);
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
  const pE = ecr('src/onglets/edition.js', src['src/onglets/edition.js'].replace("from '../ongletsChoix.js'", `from '../${path.basename(cOnglets)}'`));
  const pA = ecr('src/annoncesEnLignePub.js', src['src/annoncesEnLignePub.js']);
  let S, O, E, A;
  try { [S, O, E, A] = await Promise.all([pS, pO, pE, pA].map((p) => import(pathToFileURL(p).href))); }
  catch (e) { dit(false, 'les règles se chargent', String(e && e.message)); fin(); }
  dit(typeof S.sitesUtilises === 'function' && typeof O.regleOngletsSites === 'function' && typeof O.ongletPermis === 'function' && typeof O.sitesEspaces === 'function', 'la règle des onglets de site existe (`sitesUtilises`, `regleOngletsSites`, `ongletPermis`)');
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
  const POSEE = (ids) => ({ v: 1, barre: ids, rev: 1, at: 1 });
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
    const attendus = [];   // les sites permis DANS LA BARRE : aucun
    dit(SITES.every((x) => !O.ongletPermis(x, ctx)), `${T} P3b aucun site dans la barre`);
    // La barre par défaut (rien posé) : la même pour tous, Argent compris.
    const d = O.barreDe(null, ctx);
    const dAtt = ['journee', 'paires', 'ventes', 'achats', 'compta'];
    dit(JSON.stringify(d.ids) === JSON.stringify(dAtt) && !d.plus, `${T} P4 barre par défaut ${dAtt.join(' · ')}`, d);
    // La barre de Julien (posée avec Vinted) : gardée seulement si Vinted est permis ; sinon la barre d'aujourd'hui, sans « Plus ».
    const b = O.barreDe(POSEE(['journee', 'paires', 'ventes', 'vinted']), ctx);
    const bAtt = attendus.includes('vinted') ? { ids: ['journee', 'paires', 'ventes', 'vinted'], plus: true } : { ids: ['journee', 'paires', 'ventes', 'achats', 'compta'], plus: false };
    dit(JSON.stringify(b.ids) === JSON.stringify(bAtt.ids) && b.plus === bAtt.plus, `${T} P5 barre posée « … · Vinted » ⇒ ${bAtt.ids.join(' · ')}${bAtt.plus ? ' + Plus' : ''}`, b);
    // Une barre posée avec deux sites : chacun gardé seulement s'il est permis.
    const b2 = O.barreDe(POSEE(['journee', 'leboncoin', 'vinted', 'ebay']), ctx);
    const gardes = ['leboncoin', 'vinted', 'ebay'].filter((s) => attendus.includes(s));
    dit(['leboncoin', 'vinted', 'ebay'].every((s) => b2.ids.includes(s) === gardes.includes(s)) && b2.ids.length >= 4, `${T} P6 barre posée avec trois sites ⇒ gardés : ${gardes.join(', ') || 'aucun'}`, b2);
    // « Plus » et « Modifier » n'offrent que les sites permis.
    const hb = O.horsBarre(['journee', 'paires', 'ventes', 'achats'], ctx).filter((id) => SITES.includes(id));
    dit(hb.length === 0, `${T} P7 « Modifier » n’offre aucun site`, hb);
    O.poserContexteOnglets({ ebay: p.ebay, sites });
    const ajout = E.peutAjouter(['journee', 'paires', 'ventes'], 'vinted');
    dit(ajout === attendus.includes('vinted'), `${T} P8 « Modifier » ${attendus.includes('vinted') ? 'peut' : 'ne peut pas'} ajouter Vinted`, ajout);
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
  dit(/useSitesBarre\(\{ vinted: !accountsLoaded \? undefined : baseKO \? null : vintedAccounts, lus: sitesLus, ebay: comptesEbay \}\)/.test(app) && /poserContexteOnglets\(\{ sites \}\)/.test(app),
    'A5 l’app pose les sites PROUVÉS (comptes Vinted lus, sonde des données, registre eBay) dans la règle de la barre');
  // (22 déc., plateformes-visuel — Julien : « un seul jeu d'onglets avec un choix de plateforme ») L'onglet eBay ne recopie aucune
  // liste : « En ligne » et « Ventes » ouvrent l'écran COMMUN avec SON filtre posé sur eBay (comme src/ecrans/EspaceSite.jsx).
  const ee = (src['src/ecrans/EspaceEbay.jsx'] || '').replace(/\/\/[^\n]*/g, '');
  dit(/if \(!ici && \(\(p === 'annonces' && \(!sous \|\| sous === 'enligne'\)\) \|\| p === 'ventes'\)\)/.test(ee) && /choisirPlateformeDe\(ecran, 'ebay'\)/.test(ee) && /'\?tab=' \+ ecran/.test(ee),
    'A6 l’onglet eBay : en ligne et ventes ⇒ l’écran commun (Annonces, Ventes) filtré sur eBay, jamais une copie de la liste');
  const es = (lire('src/ecrans/EspaceSite.jsx') || '').replace(/\/\/[^\n]*/g, '');
  dit(/choisirPlateformeDe\(ou\.section, site\)/.test(es), 'A7 l’écran d’un site : ses listes ouvrent l’écran commun filtré (`choisirPlateformeDe`)');
  fin();
})();
