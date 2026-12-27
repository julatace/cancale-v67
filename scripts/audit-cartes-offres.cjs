#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT : LES NOMS ET LES CARTES D'OFFRES DISENT LES DROITS RÉELS (26 déc. 2026)
//   node scripts/audit-cartes-offres.cjs            node scripts/audit-cartes-offres.cjs --prouve
// ════════════════════════════════════════════════════════════════════════════
//   N1 UNE source des noms (api/_lib/plan-offres.js NOMS_OFFRES : Starter, Pro, Elite) : dictionnaires des 5 langues, OFFRES, e-mails ;
//   N2 les anciens noms (« Essentiel », « Tout VRM 2 plateformes »…) ne reviennent dans aucun texte servi à un client ;
//   N3 les clés techniques et celles de Stripe n'ont pas bougé ;
//   C1 chaque ligne de chaque carte, comparée à la règle du serveur (droitsDuPlan, LIMITES_OFFRES, droitsIa) : coche, croix, nombre ;
//   C2 la même liste, dans le même ordre, sur chaque carte ; 8 lignes au plus ;
//   C3 9,99 € : automatisations « sur Vinted » seulement (le serveur les ferme sur eBay), jamais « toutes » ;
//   C4 les textes des cartes en 5 langues, mêmes {variables}, même nombre de **gras** ;
//   C5 les quatre surfaces montrent CE composant (accueil, /tarifs, Paramètres, inscription) ; aucun prix écrit dedans.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const { sansCommentaires } = require('./_sans-commentaires.cjs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const imp = (p) => import(pathToFileURL(path.join(R, p)).href);
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 500) : '')); };

if (process.argv.includes('--prouve')) {
  const M = [
    ['un nom changé dans une langue', 'src/i18n/langues/de-accueil.js', '"offres.nom.extension": "Starter"', '"offres.nom.extension": "Basis"'],
    ['ancien nom revenu', 'src/i18n/langues/fr/offres2025.js', '"plans20.passerPro": "Passer à Pro"', '"plans20.passerPro": "Passer à Tout VRM"'],
    ['clé Stripe renommée', 'api/_lib/plan-offres.js', "OFFRES_VENDUES = Object.freeze(['gratuit', 'extension',", "OFFRES_VENDUES = Object.freeze(['gratuit', 'starter',"],
    ['Starter dit « toutes » les automatisations', 'src/abonnement/lignesCartes.js', "DROITS.appComplete(plan) ? 'autos.toutes' : 'autos.vinted'", "'autos.toutes'"],
    ['compta promise à Starter', 'src/abonnement/lignesCartes.js', 'aussi && !DROITS[aussi](plan) ? false : DROITS[droit](plan)', "id === 'compta' ? true : DROITS[droit](plan)"],
    ['un nombre écrit à la main', 'src/abonnement/lignesCartes.js', "L('comptes.n', { n: v.comptes })", "L('comptes.n', { n: 10 })"],
    ['la croix devient une coche', 'src/abonnement/lignesCartes.js', 'ok: !!v,', 'ok: true,'],
    ['le texte de Starter perd « Vinted »', 'src/i18n/langues/fr/cartesOffres.js', 'Automatisations **Vinted seulement**', 'Automatisations **sans limite**'],
    ['l’inscription redessine ses offres', 'src/abonnement/ChoixForfait.jsx', '<CartesOffres x={x}', '<Autres x={x}'],
  ];
  let n = 0;
  for (const [nom, f, a, b] of M) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'cartes-offres-'));
    for (const x of ['api', 'src', 'public/legal', 'public/aide']) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true });
    for (const x of ['package.json', 'public/llms.txt']) fs.copyFileSync(path.join(R, x), path.join(t, x));
    const s = fs.readFileSync(path.join(t, f), 'utf8');
    if (!s.includes(a)) { console.log(`❌ « ${nom} » : texte visé absent`); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(path.join(t, f), s.replace(a, b));
    let rouge = false; try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, stdio: 'pipe' }); } catch (_) { rouge = true; }
    console.log((rouge ? '✅ ' : '❌ ') + `mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'vert'}`); if (rouge) n++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(`${n}/${M.length} mutations attrapées`); process.exit(n === M.length ? 0 : 1);
}

(async () => {
  const O = await imp('api/_lib/plan-offres.js'), P = await imp('api/_lib/plan-regle.js'), LC = await imp('src/abonnement/lignesCartes.js'), CM = await imp('api/_lib/cycle-mails.js');
  const dico = {}; for (const l of LANGUES) dico[l] = { ...(await imp(`src/i18n/langues/${l}-accueil.js`)).default, ...(await imp(`src/i18n/langues/${l}/cartesOffres.js`)).default };
  const N = O.NOMS_OFFRES || {};
  dit(N.extension === 'Starter' && N.pro === 'Pro' && N.illimite === 'Elite' && O.OFFRES.extension.nom === N.extension && O.OFFRES.pro.nom === N.pro && O.OFFRES.illimite.nom === N.illimite, 'N1 la source : Starter (9,99 €), Pro (19,99 €), Elite (24,99 €)', JSON.stringify(N));
  const f1 = LANGUES.flatMap((l) => ['extension', 'pro', 'illimite'].flatMap((k) => ['offres.nomCourt.' + k, ...(k === 'illimite' ? ['offres.nom.illimite@ebayOuvert'] : ['offres.nom.' + k])].filter((c) => dico[l][c] !== N[k]).map((c) => `${l} ${c} = ${dico[l][c]}`)));
  dit(f1.length === 0, 'N1 les 5 dictionnaires disent les noms de la source', f1.join(' | '));
  dit(CM.nomOffre('extension') === 'VRM Starter' && CM.nomOffre('pro') === 'VRM Pro' && CM.nomOffre('illimite') === 'VRM Elite' && CM.nomOffre('x') === 'VRM', 'N1 les e-mails : « VRM Starter », « VRM Pro », « VRM Elite » ; plan inconnu ⇒ « VRM »');
  // N2 : les anciens NOMS dans les textes servis (« tout VRM », en minuscules, décrit ce que l'offre ouvre : permis).
  const VIEUX = /\bEssentiel(?!l)\b|(?:l’offre|Passer à|passe à|Avec|dans|Dans|Offre) Tout VRM\b|Tout VRM 2 plateformes|All of VRM, 2|(?:Switch to|With|the|in) All of VRM\b|Todo VRM 2|(?:Cambiar a|Con|plan) Todo VRM\b|Tutto VRM 2|(?:Passa a|Con|piano) Tutto VRM\b|Ganz VRM, 2|VRM komplett|Tarif Ganz VRM|\bEsencial\b|Basis-Tarif/;
  const f2 = [];
  const voir = (f, t) => { t.split('\n').forEach((l, i) => { const m = VIEUX.exec(l); if (m && !/visuels\.modele|20[,.]00\s?€|€20\.00/.test(l)) f2.push(`${f}:${i + 1} ${m[0]}`); }); };
  const parcourir = (d) => { for (const x of fs.readdirSync(path.join(R, d))) { const p = d + '/' + x; if (fs.statSync(path.join(R, p)).isDirectory()) parcourir(p); else if (/\.(jsx?|html)$/.test(x)) voir(p, /\.jsx?$/.test(x) ? sansCommentaires(lire(p)) : lire(p)); } };
  parcourir('src'); parcourir('api'); parcourir('public/aide'); voir('public/llms.txt', lire('public/llms.txt'));
  dit(f2.length === 0, 'N2 plus aucun ancien nom d’offre dans l’app, le serveur, l’aide et llms.txt', f2.slice(0, 12).join(' | '));
  dit(JSON.stringify(O.OFFRES_VENDUES) === '["gratuit","extension","pro","illimite"]' && P.planDuPrix && ['vrm_extension_mensuel', 'vrm_illimite_mensuel'].every((k) => lire('api/_lib/plan-regle.js').includes(k.replace(/_mensuel$/, ''))), 'N3 les clés (extension, pro, illimite) et celles de Stripe (vrm_*) inchangées');

  const PLANS = O.OFFRES_VENDUES; const lignes = Object.fromEntries(PLANS.map((p) => [p, LC.lignesCarte(p, { iaEnLigne: true })]));
  const paye = (p) => P.droitsIa({ abonnement: { plan: p, statut: 'active', fin_periode: '9999-12-31T00:00:00Z' } });
  const attendu = (p) => {
    const L = O.LIMITES_OFFRES[p], d = P.droitsDuPlan(p), ia = paye(p);
    return { comptes: [true, L.comptesVinted], republier: [true, L.republications], favoris: [true, L.favoris], autos: [d.automatismes === true, null], nego: [typeof d.negociation === 'boolean' ? d.negociation : P.iaPermise(p), null],
      compta: [d.compta === true && d.stock === true, null], ia: [ia.annonces > 0, ia.annonces || null], partout: [P.offreOuvre(p, 'plusieursPlateformes') === true, null] };
  };
  const f3 = [];
  for (const p of PLANS) { const a = attendu(p); for (const l of lignes[p]) { const [ok, n] = a[l.id] || []; if (l.ok !== ok) f3.push(`${p} ${l.id} : ${l.ok} (serveur ${ok})`); const dit1 = l.vars.n ?? l.vars.a ?? null; if (ok && dit1 !== (n ?? null)) f3.push(`${p} ${l.id} : ${dit1} (serveur ${n})`); if (l.vars.r != null && l.vars.r !== paye(p).reponses) f3.push(`${p} réponses ${l.vars.r}`); } }
  dit(f3.length === 0, `C1 ${PLANS.length} offres × ${lignes.pro.length} lignes = la règle du serveur`, f3.join(' | '));
  dit(PLANS.every((p) => lignes[p].map((l) => l.id).join() === lignes.pro.map((l) => l.id).join()) && lignes.pro.length <= 8, 'C2 la même liste, le même ordre, 8 lignes au plus');
  const auto = lignes.extension.find((l) => l.id === 'autos');
  dit(auto.cle === 'co.l.autos.vinted' && LANGUES.every((l) => /Vinted/.test(dico[l][auto.cle])) && P.porteeApp('extension', 'ebay') !== P.porteeApp('pro', 'ebay'), 'C3 9,99 € : « automatisations Vinted seulement », dans les 5 langues', JSON.stringify(auto));
  dit(PLANS.filter((p) => p !== 'extension').every((p) => lignes[p].find((l) => l.id === 'autos').cle === (p === 'gratuit' ? 'co.l.autos.non' : 'co.l.autos.toutes')), 'C3 « toutes » : Pro et Elite seulement');
  const cles = Object.keys((await imp('src/i18n/langues/fr/cartesOffres.js')).default); const vars = (s) => JSON.stringify([(String(s).match(/\{\w+\}/g) || []).sort(), (String(s).match(/\*\*/g) || []).length % 2]);
  const f4 = LANGUES.flatMap((l) => cles.filter((k) => !dico[l][k] || vars(dico[l][k]) !== vars(dico.fr[k])).map((k) => `${l}:${k}`));
  const manque = PLANS.flatMap((p) => lignes[p]).filter((l) => !(l.cle in dico.fr)).map((l) => l.cle);
  dit(f4.length === 0 && manque.length === 0, `C4 ${cles.length} textes × 5 langues, mêmes {variables}`, [...f4, ...manque].join(', '));
  const S = (f) => sansCommentaires(lire(f));
  dit(/<CartesOffres lien=/.test(S('src/Accueil.jsx')) && /<CartesOffres lien=/.test(S('src/abonnement/OffresV3.jsx')) && /<OffresV3 /.test(S('src/tarifs/Tarifs.jsx')) && /<CartesOffres x=\{x\}/.test(S('src/abonnement/ChoixForfait.jsx')) && /<CartesOffres x=\{x\}/.test(S('src/abonnement/OffresVitrine.jsx'))
    && /<ChoixForfait /.test(S('src/ecrans/Reglages.jsx')) && /<ChoixForfait /.test(S('src/parcoursNouveau/Demarrage.jsx')), 'C5 accueil, /tarifs, Paramètres et inscription : le même composant');
  dit(!/\b(9|19|24)[,.]99\b|\b(999|1999|2499)\b/.test(S('src/abonnement/CartesOffres.jsx') + S('src/abonnement/lignesCartes.js') + LANGUES.map((l) => lire(`src/i18n/langues/${l}/cartesOffres.js`)).join('')), 'C5 aucun montant écrit dans les cartes ni leurs textes');
  console.log(ko ? `\n❌ ${ko} en échec` : '\n✅ audit-cartes-offres : vert'); process.exit(ko ? 1 : 0);
})();
