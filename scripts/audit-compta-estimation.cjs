#!/usr/bin/env node
// ══ audit-compta-estimation — chaque année dit où en est la lecture des dates, l'estimation au mois de la vente ══
// (13 déc., lot compta-estimation — décision de Julien, « Corrige tout ») Récit : docs/passation/2026-12-13-compta-estimation.md.
// EXÉCUTE la vraie règle (src/estimationVersement.js, src/aDaterAnnee.js) sur des ventes INVENTÉES, et vérifie :
//   E1  tout pas encore daté : l'année n'est plus vide, tout est « estimation », « 0 datée sur N » ;
//   E2  en partie daté : datées + estimées = le total, la part estimée À PART (centimes et nombre) ;
//   E3  tout daté : rien d'estimé, « N ventes datées » ;
//   E4  une vente estimée passe à sa vraie date dès qu'elle est lue (elle quitte l'estimation de son mois de vente) ;
//   E5  seules les ventes VINTED sont estimées : Leboncoin/eBay à dater ⇒ jamais estimés, l'année devient « au moins » ;
//   E6  une date de vente illisible n'est placée nulle part (jamais devinée) ;
//   E7  URSSAF : `estimeSurMois` donne l'estimation de la période À CÔTÉ ; la règle du montant à déclarer
//       (previsionUrssaf, montantPeriodeUrssaf, la copie serveur) et le registre n'en lisent RIEN ;
//   E8  la publication (Ventes) bâtit l'estimation sur `aDater` de `ventesDeclarables` (annulées, retours, PAS_UNE_VENTE
//       et comptes exclus n'y sont jamais) ; l'écran lit la règle (un propriétaire) et l'affiche avec ses data-*.
// Un banc ne meurt pas, il rapporte : chaque contrôle est imprimé, le code de sortie dit s'il y a du rouge.
'use strict';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const RACINE = path.resolve(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return null; } };
const sansCommentaires = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
let rouges = 0, verts = 0;
const ok = (cond, msg) => { if (cond) { verts += 1; console.log('✅ ' + msg); } else { rouges += 1; console.log('❌ ' + msg); } };

(async () => {
  let R, A;
  try {
    R = await import(pathToFileURL(path.join(RACINE, 'src/estimationVersement.js')).href);
    A = await import(pathToFileURL(path.join(RACINE, 'src/aDaterAnnee.js')).href);
  } catch (e) { ok(false, 'src/estimationVersement.js se charge (' + e.message + ')'); return fin(); }
  ok(typeof R.estimationAnnee === 'function' && typeof R.estimationParMois === 'function' && typeof R.estimeSurMois === 'function' && typeof R.dateesParAnnee === 'function',
    'la règle expose estimationAnnee, estimationParMois, dateesParAnnee, estimeSurMois');

  // Des ventes INVENTÉES (jamais une donnée réelle : le dépôt est public).
  const ts = (s) => Date.parse(s);
  const vente = (i, jour, eur, plateforme = 'Vinted') => ({ id: 'tx' + i, plateforme, eur, dateVente: jour + 'T12:00:00Z', titre: 'Article ' + i });
  const ventes2025 = [
    vente(1, '2025-03-10', 40), vente(2, '2025-03-22', 55.5), vente(3, '2025-06-02', 30),
    vente(4, '2025-06-15', 72.25), vente(5, '2025-11-30', 18),
  ];
  // La publication telle que l'écran Ventes l'écrit (src/ecrans/Comptabilite.jsx) : mois DATÉS au versement + aDater.
  const publier = (datees, aDater, extra = {}) => {
    const mois = {};
    for (const l of datees) { const k = l.ym; const m = mois[k] || (mois[k] = { ym: k, n: 0, ca: 0 }); m.n += 1; m.ca = Math.round((m.ca + l.eur) * 100) / 100; }
    const Q = A.aDaterParAnnee(aDater);
    const ad = { n: aDater.length, ca: aDater.reduce((t, l) => t + l.eur, 0), annees: Q.annees, estMois: R.estimationParMois(aDater), dateesAnnees: R.dateesParAnnee(datees) };
    return { mois: Object.values(mois), aDater: ad, sources: { Vinted: 'lu' }, ...extra };
  };
  const somme = (L) => Math.round(L.reduce((t, l) => t + l.eur, 0) * 100);

  // E1 — tout pas encore daté : l'année 2025 n'est plus vide.
  {
    const L = publier([], ventes2025);
    const E = R.estimationAnnee(L, 2025);
    ok(E && E.dateC === 0 && E.estC === somme(ventes2025) && E.estN === 5, `E1 rien de daté : 2025 = ${E && E.estC} c estimés sur 5 ventes (attendu ${somme(ventes2025)})`);
    ok(E && E.totalC === E.estC && E.dateesN === 0 && E.totalN === 5, 'E1 « 0 vente datée sur 5 » : dateesN 0, totalN 5, le total EST l’estimation');
    ok(E && E.mois[2].estC === 9550 && E.mois[2].estN === 2 && E.mois[5].estC === 10225 && E.mois[10].estC === 1800, 'E1 chaque vente au mois où elle a été VENDUE (mars 95,50 · juin 102,25 · nov. 18)');
    ok(E && E.mois[2].dateC === null, 'E1 un mois sans rien de daté dit « pas de daté » (null), jamais 0 daté');
    ok(E && !E.partiel, 'E1 seules des ventes Vinted : pas « au moins »');
  }
  // E2 — en partie daté.
  const lues = [{ ...ventes2025[0], ym: '2025-03', tsVente: ts('2025-03-10T12:00:00Z') }, { ...ventes2025[1], ym: '2025-04', tsVente: ts('2025-03-22T12:00:00Z') }];
  {
    const reste = ventes2025.slice(2);
    const L = publier(lues, reste);
    const E = R.estimationAnnee(L, 2025);
    ok(E && E.dateC === 9550 && E.estC === somme(reste) && E.estN === 3, `E2 en partie : daté ${E && E.dateC} c, estimé ${E && E.estC} c (3 ventes), à part`);
    ok(E && E.totalC === E.dateC + E.estC && E.dateesN === 2 && E.totalN === 5, 'E2 « 2 ventes datées sur 5 » et total = daté + estimé');
    ok(E && E.mois[3].dateC === 5550 && E.mois[3].estN === 0, 'E2 la vente lue est au mois de son VERSEMENT (avril), plus dans l’estimation');
  }
  // E3 — tout daté.
  {
    const toutes = ventes2025.map((l) => ({ ...l, ym: l.dateVente.slice(0, 7) }));
    const L = publier(toutes, []);
    const E = R.estimationAnnee(L, 2025);
    ok(E && E.estC === 0 && E.estN === 0 && E.complet && E.dateesN === 5 && E.totalC === somme(ventes2025), 'E3 tout daté : rien d’estimé, complet, 5 datées');
  }
  // E4 — une vente estimée passe à sa vraie date dès qu'elle est lue.
  {
    const avant = R.estimationAnnee(publier([], ventes2025), 2025);
    const lue = { ...ventes2025[4], ym: '2026-01', tsVente: ts('2025-11-30T12:00:00Z') };
    const apres = publier([lue], ventes2025.slice(0, 4));
    const E25 = R.estimationAnnee(apres, 2025), E26 = R.estimationAnnee(apres, 2026);
    ok(avant.mois[10].estC === 1800 && E25.mois[10].estC === 0 && E25.estN === 4, 'E4 lue : elle quitte l’estimation de novembre 2025');
    ok(E26 && E26.dateC === 1800 && E26.estC === 0, 'E4 lue : elle compte au mois de son versement (janvier 2026), datée');
  }
  // E5 — seules les ventes Vinted sont estimées.
  {
    const aDater = [...ventes2025, vente(9, '2025-05-05', 99, 'Leboncoin'), { ...vente(10, '2025-05-06', 120, 'eBay'), tsVente: ts('2025-05-06T12:00:00Z') }];
    const L = publier([], aDater);
    const E = R.estimationAnnee(L, 2025);
    ok(E && E.estC === somme(ventes2025) && E.estN === 5 && E.autresN === 2, `E5 Leboncoin et eBay à dater ne sont jamais estimés (estimé ${E && E.estC} c, autres ${E && E.autresN})`);
    ok(E && E.partiel, 'E5 une autre plateforme à dater ⇒ l’année est « au moins » (partielle)');
    ok(E && E.mois[4].estN === 0 && E.mois[4].estC === 0, 'E5 mai (Leboncoin, eBay) : rien d’estimé');
    ok(E && E.totalN === 7, 'E5 le compte des ventes de l’année les inclut (« datées sur 7 »)');
  }
  // E6 — date de vente illisible.
  {
    const M = R.estimationParMois([{ id: 'x', plateforme: 'Vinted', eur: 50, dateVente: '' }, { id: 'y', plateforme: 'Vinted', eur: null, dateVente: '2025-01-01' }]);
    ok(Object.keys(M).length === 0, 'E6 date illisible ou montant pas su : placée nulle part (jamais devinée, jamais 0)');
    ok(R.estimationAnnee(null, 2025) === null, 'E6 aucune publication ⇒ null (pas su), jamais une année à 0');
    const vieille = { mois: [{ ym: '2025-03', n: 1, ca: 40 }], aDater: { annees: { 2025: { n: 2, ca: 60, par: { Vinted: { n: 2, ca: 60 } } } } } };
    const Ev = R.estimationAnnee(vieille, 2025);
    ok(Ev && Ev.dateesN === null && Ev.totalN === null && Ev.mois[2].estC === null, 'E6 publication d’avant ce lot : « pas su » (null) pour les datées et les mois, jamais 0');
  }
  // E7 — URSSAF.
  {
    const L = publier(lues, ventes2025.slice(2));
    const S = R.estimeSurMois(L, ['2025-06']);
    ok(S && S.c === 10225 && S.n === 2, `E7 estimeSurMois(juin 2025) = ${S && S.c} c sur ${S && S.n} ventes`);
    ok(R.estimeSurMois({ mois: [] }, ['2025-06']) === null, 'E7 publication sans estMois ⇒ null (pas su)');
    const interdit = /estMois|estimeSurMois|estimationAnnee|estimationVersement/;
    for (const f of ['src/previsionUrssaf.js', 'api/_lib/urssaf-regle.js', 'src/moisBoucle.js', 'src/exportUrssaf.js', 'src/calendrierFiscal.js', 'src/clotureAnnee.js']) {
      const s = lire(f);
      if (s == null) continue;
      ok(!interdit.test(sansCommentaires(s)), `E7 ${f} (montant à déclarer, registre, exports) ne lit aucune estimation`);
    }
    const app = sansCommentaires(lire('src/App.jsx') || '');
    const corps = (nom) => { const i = app.indexOf('const ' + nom + ' ='); if (i < 0) return null; const j = app.indexOf('\nconst ', i + 10); return app.slice(i, j < 0 ? undefined : j); };
    for (const nom of ['montantPeriodeUrssaf', 'demanderDeclaration', 'caDeclarableParMois']) {
      const b = corps(nom);
      ok(b != null && !interdit.test(b) && !/aDater\.(ca|annees|estMois|parMois|parMoisCa)\b|aDater\[/.test(b), `E7 ${nom} (App.jsx) n’additionne ni l’estimation ni le montant des ventes à dater`);
    }
    const compta = sansCommentaires(lire('src/ecrans/Compta.jsx') || '');
    // (17 déc., urssaf-accompagne) Le guide « Déclarer » : l'estimation est dite sur la ligne des ventes à dater (étape 2),
    // jamais additionnée au montant (étape 1 = P.ca strict).
    // (28 déc., Julien : « enlève les ventes sans date de versement ») La rangée Vinted « à dater » est retirée : l'estimation (et le
    // nombre de ventes en lecture) est dite sous le montant, sur la ligne de couverture — toujours À CÔTÉ, jamais additionnée.
    const v4 = sansCommentaires(lire('src/natif/ecrans/DeclarerGuide.jsx') || '');
    ok(/estime: enLectureV \? \{ c: est \? Number\(est\.c\)/.test(compta) && /const est = mesure \? estimeSurMois\(ligne, mois(?:Montant)?\) : null/.test(compta) && /const ca = P\.etat === 'lu' && !resteInconnu \? P\.ca : null/.test(compta)
      && /'data-urssaf-estime-c': String\(D\.estime\.c\)/.test(v4), 'E7 Déclarer dit l’estimation de la période À CÔTÉ (data-urssaf-estime-c, sous le montant)');
    ok(/data-prevision-ca-v4=\{cts\(D\.ca\)\}/.test(v4) && /data-dg-ca=\{cts\(D\.ca\)\}/.test(v4) && !/est\b[^\n]*\+\s*D\.ca|D\.ca\s*\+/.test(v4), 'E7 guide : le montant reste D.ca (strict), l’estimation sur sa propre ligne');
  }
  // E8 — publication et écran.
  {
    const pub = sansCommentaires(lire('src/ecrans/Comptabilite.jsx') || '');
    ok(/const \{ lignes, aDater, ecartees \} = declarables;/.test(pub) && /ad\.estMois = estimationParMois\(aDater\);/.test(pub) && /ad\.dateesAnnees = dateesParAnnee\(lignes\);/.test(pub),
      'E8 la publication bâtit l’estimation sur aDater de ventesDeclarables (finalisées seulement, comptes choisis)');
    const app = lire('src/App.jsx') || '';
    ok(/if \(exclu && exclu\(o\)\) \{ exclues \+= 1; continue; \}/.test(app), 'E8 ventesDeclarables écarte un compte exclu avant toute liste');
    const ecran = sansCommentaires(lire('src/composants/CaParAnnee.jsx') || '');
    ok(/from '\.\.\/estimationVersement\.js'/.test(ecran) && !/\.reduce\([^)]*eur/.test(ecran), 'E8 l’écran lit la règle (un propriétaire), sans recalcul');
    ok(/data-cest-est-c/.test(ecran) && /data-cest-datees/.test(ecran) && /data-cest-total-n/.test(ecran) && /cest\.dontEstimes/.test(ecran), 'E8 chaque année porte ses data-* (centimes, nombres) et « dont … estimés »');
    ok(!/encaiss/i.test(ecran) && !/encaiss/i.test(lire('src/i18n/langues/fr/comptaEstimation.js') || ''), 'E8 jamais « encaissé »');
    const fr = lire('src/i18n/langues/fr/comptaEstimation.js') || '';
    ok(/pas encore datée/.test(fr) && /garde un onglet vinted\.fr ouvert/.test(fr) && /lecture en cours/.test(fr), 'E8 le vocabulaire de CarteSeuilsVinted (« pas encore datées ») et le geste (« garde un onglet vinted.fr ouvert »)');
    ok(!/\bpaire/i.test(fr), 'E8 « article », jamais « paire »');
    const montee = sansCommentaires(lire('src/ecrans/Compta.jsx') || '');
    ok(/<CaParAnnee\/>/.test(montee), 'E8 la carte est rendue sur Argent (<CaParAnnee/>)');
  }
  fin();
})();

function fin() {
  console.log(`\n${rouges ? '❌' : '✅'} audit-compta-estimation : ${verts} verts, ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
}
