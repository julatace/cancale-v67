#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// audit-combien-declare — la page publique « Combien je déclare ? » dit ce que dit l'app, rien d'autre (15 déc. 2026).
//          node scripts/audit-combien-declare.cjs [--racine=<arbre>] [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
//   R1  la règle de la page (src/declare/regleDeclare.js) IMPORTE les règles de l'app : profil fiscal, frais par site,
//       DAC7, URSSAF (la copie refabriquée api/_lib/urssaf-regle.js), seuils ;
//   R2  aucun nombre de seuil ni de taux n'est écrit dans la page (règle, écran, textes) : 203 100, 85 000, 93 500,
//       2 000, 30 ventes, 12,4 %… viennent de l'app ;
//   C1–C24 des cas : la page rend EXACTEMENT ce que rendent les fonctions de l'app (cotisations, DAC7 aux bornes, seuils
//       aux bornes, taux par défaut et proposés, frais, statut jamais deviné, total partiel « au moins » et nommé) ;
//   F1  eBay et Vestiaire (aucun barème vérifié) ne sont JAMAIS calculés par un barème ; Vinted et Leboncoin citent
//       leur source DATÉE ;
//   T1  les textes : « information, pas un conseil fiscal », UN bouton plein « Remplir tout seul avec VRM » (l'inscription),
//       l'aide neutre = celle de l'app, « rien à l'URSSAF » = la phrase de l'app, jamais « paire », jamais « versement » ;
//       5 langues ;
//   T2  une phrase VISIBLE de 8 mots au plus (fr) : le reste vit sous « Pourquoi ? » (clés `.pq` et textes repliés) ;
//   A1  (15 déc., Julien : « ça ne doit pas demander le relevé ») AUCUN champ « reçu d'après ton relevé » : ni saisie, ni
//       règle, ni texte ; ce qu'on touche vient du barème vérifié du site, sinon il est DIT non calculé ;
//   A2  dans l'app, Argent → Déclarer décompose le montant de la période PAR SITE, lu dans la ligne publiée
//       (src/declare/declareSites.js), chaque site à sa marque ; un site pas lu ⇒ « — » et son écran ; aucun champ ;
//   P1  la page est servie : la route (src/main.jsx), la réécriture (vercel.json), le plan du site, le titre et la
//       description posés ; aucune 13e fonction api/ ;
//   P2  rien ne part : ni requête, ni stockage, ni suivi.
// `--prouve` : chaque mutation doit rendre l'audit ROUGE.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const ARGS = process.argv.slice(2);
const RACINE = path.resolve((ARGS.find((a) => a.startsWith('--racine=')) || '').slice(9) || path.join(__dirname, '..'));
const REGLE = 'src/declare/regleDeclare.js';
const PAGE = 'src/declare/CombienDeclare.jsx';
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// Le miroir d'un autre module (même fermeture des imports).
function miroirDe(racine, lire, depart) {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-cd-'));
  fs.writeFileSync(path.join(dest, 'package.json'), '{"type":"module"}');
  const vus = new Set(); const file = [depart];
  while (file.length) {
    const rel = file.pop(); if (vus.has(rel)) continue; vus.add(rel);
    const src = lire(rel); if (!src) continue;
    fs.mkdirSync(path.dirname(path.join(dest, rel)), { recursive: true }); fs.writeFileSync(path.join(dest, rel), src);
    for (const m of src.matchAll(/(?:^|\n)\s*(?:import|export)\s[^'"]*?from\s+'(\.[^']+)'/g)) file.push(path.posix.normalize(path.posix.join(path.posix.dirname(rel), m[1].split('?')[0])));   // `?copie-page` : le MÊME fichier
  }
  return dest;
}
// Recopie la règle et tout ce qu'elle importe (fermeture des imports relatifs) dans un dossier neuf, mutation appliquée.
function miroir(racine, lire) {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-cd-'));
  fs.writeFileSync(path.join(dest, 'package.json'), '{"type":"module"}');
  const vus = new Set();
  const file = [REGLE];
  while (file.length) {
    const rel = file.pop();
    if (vus.has(rel)) continue; vus.add(rel);
    const src = lire(rel);
    if (!src) continue;
    fs.mkdirSync(path.dirname(path.join(dest, rel)), { recursive: true });
    fs.writeFileSync(path.join(dest, rel), src);
    for (const m of src.matchAll(/(?:^|\n)\s*(?:import|export)\s[^'"]*?from\s+'(\.[^']+)'/g)) file.push(path.posix.normalize(path.posix.join(path.posix.dirname(rel), m[1].split('?')[0])));   // `?copie-page` : le MÊME fichier
  }
  return dest;
}

async function verifier(racine, { muet = false, mutation = null } = {}) {
  const lire = (p) => {
    let s; try { s = fs.readFileSync(path.join(racine, p), 'utf8'); } catch (_) { s = ''; }
    return mutation && mutation[p] ? mutation[p](s) : s;
  };
  const echecs = [];
  const ko = (code, msg) => echecs.push(`${code} ${msg}`);
  const ok = (c, code, msg) => { if (!c) ko(code, msg); };

  const regleSrc = lire(REGLE), pageSrc = lire(PAGE);
  if (!regleSrc || !pageSrc) { ko('R0', `${!regleSrc ? REGLE : PAGE} absent`); }

  // ── R1 : les règles viennent de l'app ──
  const r = sansCommentaires(regleSrc);
  for (const [mod, noms] of [["'../profilFiscal.js'", ['profilFiscal', 'tauxMicro']], ["'../ouVendre.js'", ['fraisVintedSelon', 'FRAIS_LEBONCOIN', 'toucheSur', 'SOURCES_FRAIS']],
    ["'../seuilsAnnee.js'", ['verdictDac7', 'DAC7']], ["'../microEntreprise.js'", ['jaugeSeuils', 'seuilsDe']], ["'../../api/_lib/urssaf-regle.js'", ['aPayerUrssaf', 'tauxDe']]]) {
    // (16 déc.) `?copie-page` (vite.config.js) : la page emporte SA copie du MÊME fichier de l'app — toujours ce fichier.
    const modRe = mod.slice(0, -1).replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + "(?:\\?copie-page)?'";
    const imp = (r.match(new RegExp(`import \\{([^}]*)\\} from ${modRe}`)) || [])[1] || '';
    for (const n of noms) ok(new RegExp(`\\b${n}\\b`).test(imp), 'R1', `${REGLE} n’importe pas ${n} de ${mod}`);
  }
  ok(/aPayerUrssaf\(/.test(r) && /verdictDac7\(/.test(r) && /jaugeSeuils\(/.test(r) && /profilFiscal\(/.test(r) && /toucheSur\(/.test(r), 'R1', 'la règle de la page n’appelle pas les règles de l’app');
  const urssafCopie = lire('api/_lib/urssaf-regle.js');
  ok(/NE RIEN MODIFIER ICI À LA MAIN/.test(urssafCopie) && /audit-rappel-urssaf\.cjs --recopie/.test(urssafCopie), 'R1', 'api/_lib/urssaf-regle.js n’est plus la copie refabriquée de l’app');

  // ── R2 : aucun nombre de seuil ni de taux écrit dans la page ──
  const INTERDITS = ['203100', '203 100', '85000', '85 000', '93500', '93 500', '2000', '2 000', '200000', '29579', '12.4', '12,4', '13.4', '13,4', '12.3', '12,3', '6.3', '6,3', '9.3', '9,3', '6.2', '9.225'];
  const nombres = (s) => [...s.matchAll(/(?<![\w.#-])\d[\d.,  ]*\d|(?<![\w.#-])\d(?![\w])/g)].map((m) => m[0].replace(/[  ]/g, ' ').trim());
  for (const [f, s] of [[REGLE, r], [PAGE, sansCommentaires(pageSrc)]]) {
    const vus = nombres(s.replace(/'[^'\n]*'|"[^"\n]*"/g, (q) => (/\d{2,}/.test(q) && !/^['"](?:\/|#|https?:)/.test(q) ? q : "''")));
    const mauvais = vus.filter((n) => INTERDITS.includes(n) || INTERDITS.includes(n.replace(/ /g, '')) || n === '30' || n === '50');
    ok(!mauvais.length, 'R2', `${f} écrit un seuil ou un taux en dur : ${[...new Set(mauvais)].join(', ')}`);
  }
  for (const lg of LANGUES) {
    const t = lire(`src/i18n/langues/${lg}/declare.js`);
    const mauvais = INTERDITS.filter((n) => n.length > 3 && t.includes(n)).concat(/\b30 (ventes|sales|ventas|vendite|Verkäuf)/.test(t) ? ['30 ventes'] : []);
    ok(!mauvais.length, 'R2', `textes ${lg} : un seuil ou un taux écrit en dur (${mauvais.join(', ')}) — il doit venir de l’app par une {variable}`);
  }

  // ── C : la page = l'app, sur des cas ──
  let R = null, APP = null;
  if (regleSrc) {
    const dossier = miroir(racine, lire);
    try {
      R = await import(pathToFileURL(path.join(dossier, REGLE)).href);
      APP = {
        u: await import(pathToFileURL(path.join(racine, 'api/_lib/urssaf-regle.js')).href),
        p: await import(pathToFileURL(path.join(racine, 'src/profilFiscal.js')).href),
        s: await import(pathToFileURL(path.join(racine, 'src/seuilsAnnee.js')).href),
        m: await import(pathToFileURL(path.join(racine, 'src/microEntreprise.js')).href),
        o: await import(pathToFileURL(path.join(racine, 'src/ouVendre.js')).href),
      };
    } catch (e) { ko('C0', `la règle de la page ne se charge pas : ${e.message}`); }
    finally { try { fs.rmSync(dossier, { recursive: true, force: true }); } catch (_) {} }
  }
  if (R && APP) {
    const J = new Date(2026, 11, 15);
    const calc = (statut, sites, taux = '') => R.calculDeclare({ statut, sites, taux, maintenant: J });
    const S = APP.m.seuilsDe(2026, 'vente');
    const eurC = (c) => (c / 100).toFixed(2).replace('.', ',');
    // C1 statut jamais deviné
    const c1 = calc(null, { vinted: { n: '40', montant: '3000' } });
    ok(c1.profil.etat === 'aChoisir' && !c1.urssaf && !c1.seuils && !c1.profil.dac7, 'C1', 'sans statut choisi, quelque chose est calculé');
    const c2 = calc('inconnu', { vinted: { n: '40', montant: '3000' } });
    ok(c2.profil.etat === 'inconnu' && !c2.urssaf && !c2.profil.dac7, 'C2', '« je ne sais pas » calcule quelque chose');
    ok(JSON.stringify(c2.profil.aide) === JSON.stringify(APP.p.AIDE_NEUTRE), 'C2', 'l’aide neutre n’est pas celle de l’app');
    // C3 particulier : rien à l'URSSAF, DAC7 oui
    const c3 = calc('particulier', { vinted: { n: '12', montant: '450' } });
    ok(!c3.urssaf && c3.profil.dac7 === true && c3.profil.urssaf === false, 'C3', 'particulier : l’URSSAF est calculée ou DAC7 manque');
    // C4 taux par défaut = l'app
    ok(R.TAUX_PROPOSES[0].taux === APP.u.TAUX_URSSAF_DEFAUT && R.TAUX_PROPOSES[0].taux === APP.p.tauxMicro({ activite: 'vente' }), 'C4', 'le taux par défaut n’est pas celui de l’app');
    ok(R.TAUX_PROPOSES[1].taux === APP.p.tauxMicro({ activite: 'vente', liberatoire: true }) && R.TAUX_PROPOSES[2].taux === APP.p.tauxMicro({ activite: 'vente', acre: 'avant' }) && R.TAUX_PROPOSES[3].taux === APP.p.tauxMicro({ activite: 'vente', acre: 'apres' }), 'C4', 'un taux proposé n’est pas composé par l’app');
    // C5–C10 cotisations = aPayerUrssaf, sur des montants variés
    const casMicro = [['1000', '', 1000], ['1234,56', '', 1234.56], ['0,01', '', 0.01], ['99999,99', '13,4', 99999.99], ['5000', '6.3', 5000], ['85000,01', '', 85000.01]];
    casMicro.forEach(([m, t, ca], i) => {
      const x = calc('micro', { leboncoin: { n: '3', montant: m } }, t);
      const tx = t ? Number(t.replace(',', '.')) : APP.u.TAUX_URSSAF_DEFAUT;
      ok(x.urssaf && x.urssaf.ca === ca && x.urssaf.aPayer === APP.u.aPayerUrssaf(ca, tx) && x.urssaf.partiel === false, `C${5 + i}`, `micro ${m} € à ${t || 'défaut'} : ${x.urssaf && x.urssaf.aPayer} ≠ ${APP.u.aPayerUrssaf(ca, tx)}`);
    });
    // C11 taux hors bornes : dit, jamais remplacé en silence
    const c11 = calc('micro', { leboncoin: { n: '1', montant: '100' } }, '60');
    ok(c11.urssaf && c11.urssaf.tauxErreur && c11.urssaf.aPayer == null, 'C11', 'un taux de 60 % est accepté ou remplacé en silence');
    ok(APP.u.tauxDe('60') === APP.u.TAUX_URSSAF_DEFAUT, 'C11', 'la borne du taux a changé dans l’app : relire la page');
    // C12–C15 DAC7 aux bornes = verdictDac7
    for (const [i, n, m] of [[12, String(APP.s.DAC7.ventes), '10'], [13, String(APP.s.DAC7.ventes - 1), '10'], [14, '1', eurC(APP.s.DAC7.centimes)], [15, '1', eurC(APP.s.DAC7.centimes + 1)]]) {
      const x = calc('particulier', { vinted: { n, montant: m } });
      const att = APP.s.verdictDac7({ n: Number(n), centimes: APP.o.centimesPrix(m) }).verdict;
      ok(x.lignes[0].dac7 && x.lignes[0].dac7.verdict === att, `C${i}`, `DAC7 ${n} ventes, ${m} € : ${x.lignes[0].dac7 && x.lignes[0].dac7.verdict} ≠ ${att}`);
    }
    ok(calc('particulier', { vinted: { n: '1', montant: eurC(APP.s.DAC7.centimes) } }).lignes[0].dac7.verdict === 'sous', 'C14', '2 000,00 € pile n’atteint pas DAC7');
    // C16 DAC7 : une moitié manquante n'est jamais « sous »
    const c16 = calc('particulier', { vinted: { n: '3' } });
    ok(c16.lignes[0].dac7 && c16.lignes[0].dac7.verdict === null, 'C16', 'DAC7 « sous » sans le montant');
    // C17–C19 seuils aux bornes = jaugeSeuils
    for (const [i, ca, champ, attendu] of [[17, S.tvaBase + 0.01, 'tva', 'base_depasse'], [18, S.tvaMajore + 0.01, 'tva', 'majore_depasse'], [19, S.plafondVente + 0.01, 'plafond', 'depasse']]) {
      const x = calc('micro', { leboncoin: { n: '1', montant: ca.toFixed(2).replace('.', ',') } });
      ok(x.seuils && x.seuils[champ].etat === attendu && x.seuils[champ].seuil === (champ === 'tva' ? S.tvaBase : S.plafondVente), `C${i}`, `${ca} € : ${champ} ${x.seuils && x.seuils[champ].etat} ≠ ${attendu}`);
    }
    const c20 = calc('micro', { leboncoin: { n: '1', montant: String(S.tvaBase) } });
    ok(c20.seuils && c20.seuils.tva.etat !== 'base_depasse' && c20.seuils.tva.majore === S.tvaMajore, 'C20', 'le seuil de TVA pile est dit dépassé');
    // C21 total partiel : « au moins », le site nommé, jamais compté à 0
    const c21 = calc('micro', { leboncoin: { n: '1', montant: '100' }, ebay: { n: '2', montant: '300' } });
    ok(c21.urssaf && c21.urssaf.partiel && c21.urssaf.manquent.join() === 'ebay' && c21.urssaf.ca === 100 && c21.seuils && c21.seuils.partiel, 'C21', 'un site aux frais inconnus est compté ou tu');
    // C22 (A1) aucun relevé : un « reçu » glissé dans la saisie n'est JAMAIS lu ; eBay reste non calculé, nommé, « au moins »
    const c22 = calc('micro', { ebay: { n: '2', montant: '300', recu: '270,40' } });
    ok(c22.urssaf && c22.urssaf.partiel && c22.urssaf.ca === null && c22.urssaf.manquent.join() === 'ebay' && c22.lignes[2].touche.etat === 'inconnu', 'C22', 'un montant « reçu d’après le relevé » est encore lu');
    // C23 Vinted d'un micro-entrepreneur : SON compte (particulier ou Pro) ; rien de choisi ⇒ pas su, jamais deviné
    const c23 = calc('micro', { vinted: { n: '2', montant: '300' } });
    ok(c23.lignes[0].touche.etat === 'inconnu' && JSON.stringify(c23.lignes[0].frais) === JSON.stringify(APP.o.fraisVintedSelon(null)), 'C23', 'le compte Vinted d’un micro-entrepreneur est deviné');
    const c23p = R.calculDeclare({ statut: 'micro', sites: { vinted: { n: '2', montant: '300' } }, compteVinted: 'particulier', maintenant: J });
    const c23r = R.calculDeclare({ statut: 'micro', sites: { vinted: { n: '2', montant: '300' } }, compteVinted: 'pro', maintenant: J });
    ok(c23p.urssaf && c23p.urssaf.ca === 300 && !c23p.urssaf.partiel && JSON.stringify(c23r.lignes[0].frais) === JSON.stringify(APP.o.fraisVintedSelon('pro')) && c23r.lignes[0].touche.etat === 'inconnu', 'C23', 'le compte Vinted choisi n’est pas la règle de l’app (particulier : sans frais ; Pro : non vérifié)');
    // C25 particulier sur Vinted et Leboncoin : reçu = montant (aucuns frais vendeur), sans rien demander
    const c25 = calc('particulier', { vinted: { n: '3', montant: '120,50' }, leboncoin: { n: '1', montant: '40' } });
    ok(c25.lignes[0].touche.cTouche === 12050 && c25.lignes[1].touche.cTouche === 4000, 'C25', 'Vinted (particulier) ou Leboncoin : ce qu’on touche n’est pas le montant des ventes');
    // C24 saisies illisibles : dites, rien calculé
    const c24 = calc('micro', { leboncoin: { n: '2,5', montant: 'abc' } });
    ok(c24.erreur && c24.lignes[1].erreurs.n && c24.lignes[1].erreurs.montant, 'C24', 'une saisie illisible n’est pas dite');

    // ── F1 : frais ──
    for (const site of ['ebay', 'vestiaire']) {
      ok(!(APP.o.SOURCES_FRAIS[site] || []).some((s) => s.url), 'F1', `${site} a maintenant une source vérifiée : relire la page`);
      for (const st of ['particulier', 'micro', 'societe']) {
        const x = calc(st, { [site]: { n: '2', montant: '300' } });
        const l = x.lignes.find((y) => y.site === site);
        ok(l.touche.etat === 'inconnu' && l.touche.raison === 'nonVerifie', 'F1', `${site} (${st}) : un barème non vérifié est calculé`);
      }
    }
    ok(JSON.stringify(R.fraisDuSite('leboncoin', 'micro')) === JSON.stringify(APP.o.FRAIS_LEBONCOIN) && JSON.stringify(R.fraisDuSite('vinted', 'particulier')) === JSON.stringify(APP.o.fraisVintedSelon('particulier')), 'F1', 'les frais Vinted/Leboncoin ne sont pas ceux de l’app');
    for (const site of ['vinted', 'leboncoin']) ok((APP.o.SOURCES_FRAIS[site] || []).every((s) => s.url && /^\d{4}-\d{2}-\d{2}$/.test(s.releve || '')), 'F1', `${site} : source sans adresse ou sans date`);
  }
  const page = sansCommentaires(pageSrc);
  ok(/SOURCES_FRAIS\[/.test(page) && /<Source /.test(page), 'F1', 'la page ne cite pas la source datée des frais');

  // ── T : textes ──
  const T = {};
  for (const lg of LANGUES) {
    const s = lire(`src/i18n/langues/${lg}/declare.js`);
    try { T[lg] = s ? (await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(s))).default : null; } catch (_) { T[lg] = null; }
    ok(!!T[lg], 'T1', `textes ${lg} absents`);
    ok(new RegExp(`import ${lg} from '\\.\\./i18n/langues/${lg}/declare\\.js'`).test(page), 'T1', `la page ne charge pas les textes ${lg}`);
  }
  const cles = [...new Set([...page.matchAll(/\btr\(\s*[`']([^`'$]+)[`']/g)].map((m) => m[1]))].filter((k) => k.startsWith('cd.'));
  for (const k of ['cd.statut.particulier', 'cd.statut.micro', 'cd.statut.societe', 'cd.statut.inconnu', 'cd.inconnu.1', 'cd.inconnu.2', 'cd.inconnu.3', 'cd.taux.standard', 'cd.src.plafond', 'cd.src.tva', 'cd.titrePage', 'cd.description']) if (!cles.includes(k)) cles.push(k);
  for (const lg of LANGUES) if (T[lg]) for (const k of cles) ok(String(T[lg][k] || '').trim() !== '', 'T1', `${lg} : « ${k} » manquant`);
  const fr = T.fr || {};
  ok(/pas un conseil fiscal/.test(fr['cd.mention'] || '') && /tr\('cd\.mention'\)/.test(page), 'T1', 'la mention « information, pas un conseil fiscal » manque');
  const pleins = (page.match(/className="[^"]*\bcd-plein\b/g) || []).length;
  ok(/className="cd-plein" href="\/\?inscription"[^>]*>\{tr\('cd\.essayer'\)\}/.test(page) && /Remplir tout seul avec VRM/.test(fr['cd.essayer'] || '') && pleins === 1, 'T1', `le bouton plein « Remplir tout seul avec VRM » vers l’inscription manque, ou il y a ${pleins} boutons pleins (un seul)`);
  // ── P1 (16 déc., budget-vitesse) la page emporte SA copie des fichiers de l'app (`?copie-page`) : un import sans la
  //    marque les partagerait avec App, que Rollup découperait alors en un morceau commun téléchargé à CHAQUE ouverture
  //    de l'app (+2 Ko, Ventes au-dessus de son budget en CI).
  {
    const vite = lire('vite.config.js') || '';
    const nus = [...(pageSrc + '\n' + regleSrc).matchAll(/from\s+'(\.\.\/[^']+)'/g)].map((m) => m[1]).filter((s) => !/^\.\.\/i18n\//.test(s) && !/^\.\/|declare\//.test(s) && !/\?copie-page$/.test(s));
    ok(!nus.length, 'P1', `la page importe des fichiers de l’app sans \`?copie-page\` (partagés avec App) : ${nus.join(', ')}`);
    ok(/const copiePage = \(\) =>/.test(vite) && /plugins: \[[^\]]*\bcopiePage\(\)/.test(vite), 'P1', 'vite.config.js ne pose plus le greffon `copiePage`');
  }
  // ── V1 (15 déc., coordinateur) : AUCUN vert sur la page — en VRM le vert est réservé à une hausse (5 déc.) ; « sans frais »,
  //    « sous les seuils », « gratuit » sont des capsules NEUTRES. Commentaires retirés avant de chercher.
  {
    const css = (lire('src/declare/declare.css') || '').replace(/\/\*[\s\S]*?\*\//g, '');
    ok(!/--n-vert|ton="vert"|ton: 'vert'|data-ton="vert"/.test(page) && !/--n-vert|\[data-ton="vert"\]/.test(css), 'V1', 'du vert sur la page (réservé à une hausse) : capsules neutres');
    ok(/"cd\.micro\.manque": "\{sites\} non compté"/.test(lire('src/i18n/langues/fr/declare.js') || ''), 'V1', '« Sans eBay » sous le grand chiffre : écrire « eBay non compté »');
  }
  // ── A1 : aucun relevé demandé ──
  ok(!/['"`]recu['"`]|-recu\b|cd\.ventes\.recu|releve['"]/.test(page) && !/\brecu\b|\breleve\b/.test(r), 'A1', 'la page ou sa règle demande encore « ce que tu as reçu, d’après ton relevé »');
  for (const lg of LANGUES) if (T[lg]) for (const [k, v] of Object.entries(T[lg])) {
    if (/relev[ée]|statement|extracto|estratto|Auszug|Kontoauszug/i.test(String(v))) ko('A1', `${lg} : « ${k} » parle d’un relevé à poser`);
  }
  // ── T2 : une phrase visible de 8 mots au plus (le reste sous « Pourquoi ? ») ──
  const REPLIES = new Set(['cd.titrePage', 'cd.description', 'cd.inconnu.1', 'cd.inconnu.2', 'cd.inconnu.3', 'cd.particulier.urssaf', 'cd.societe', 'cd.micro.recu', 'cd.dac7.regle', 'cd.src.plafond', 'cd.src.tva', 'cd.source']);
  for (const [k, v] of Object.entries(fr)) {
    if (REPLIES.has(k) || /\.pq$/.test(k)) continue;
    const mots = String(v).replace(/\{[^}]+\}/g, 'X').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
    if (mots.length > 8) ko('T2', `« ${k} » montre ${mots.length} mots (8 au plus ; le reste sous « Pourquoi ? »)`);
  }
  for (const k of REPLIES) if (!['cd.titrePage', 'cd.description', 'cd.source', 'cd.src.plafond', 'cd.src.tva'].includes(k)) {
    const enPq = k.startsWith('cd.inconnu.')
      ? /<Pq>\{\[1, 2, 3\]\.map\(\(i\) => <p key=\{i\}>\{tr\(`cd\.inconnu\.\$\{i\}`\)/.test(page)
      : new RegExp(`<Pq[^>]*>(?:(?!</Pq>)[\\s\\S]){0,400}tr\\(\\s*'${k.replace(/\./g, '\\.')}'`).test(page);
    ok(enPq, 'T2', `« ${k} » est un texte long : il doit être sous « Pourquoi ? »`);
  }
  if (APP) {
    ok([1, 2, 3].every((i) => fr[`cd.inconnu.${i}`] === APP.p.AIDE_NEUTRE[i - 1]), 'T1', 'l’aide neutre en français n’est pas celle de l’app (AIDE_NEUTRE)');
    const phrase = APP.p.profilFiscal({ regime: 'particulier' }).phrase || '';
    ok(/rien à déclarer à l’URSSAF/i.test(phrase) && /Rien à déclarer à l’URSSAF/.test(fr['cd.particulier.urssaf'] || ''), 'T1', '« rien à l’URSSAF » du particulier n’est plus la phrase de l’app');
  }
  for (const [k, v] of Object.entries(fr)) if (/\bpaires?\b/i.test(v)) ko('T1', `« ${k} » dit « paire »`);
  // (15 déc., Julien) La date qui compte est celle où l'argent est REÇU (commande finalisée, argent dans le porte-monnaie),
  // jamais le virement vers la banque : aucun « versement » dans les textes — pas même « versement libératoire » (16 déc. : « impôt libératoire », « option libératoire »).
  const VERSEMENT = { fr: /\bvers(ement|é|ée|és|e)\b/i, en: /\bpay(out|s out|ing out)\b|\bpaid out\b/i, es: /\bd[ií]a del pago\b|\blo que pagan\b/i, it: /\bversament|\bversano\b/i, de: /Auszahlung|ausgezahlt/i };
  for (const lg of LANGUES) if (T[lg]) for (const [k, v] of Object.entries(T[lg])) if (VERSEMENT[lg].test(String(v))) ko('T1', `${lg} : « ${k} » parle de versement (la date est celle où l’argent est reçu)`);
  ok(/document\.title = tr\('cd\.titrePage'\)/.test(page) && /meta\[name="description"\]/.test(page) && /tr\('cd\.description'\)/.test(page), 'P1', 'le titre ou la description de la page ne sont pas posés');

  // ── A2 : dans l'app (Argent → Déclarer), le même montant SITE PAR SITE, lu sur chaque site, rien à saisir ──
  try {
    const DS = await import(pathToFileURL(path.join(miroirDe(racine, lire, 'src/declare/declareSites.js'), 'src/declare/declareSites.js')).href);
    const ligne = { mois: [{ ym: '2026-11', ca: 150, n: 3, par: { Vinted: { n: 2, ca: 100 }, Leboncoin: { n: 1, ca: 50 } } }, { ym: '2026-12', ca: 30.5, n: 1, par: { Vinted: { n: 1, ca: 30.5 } } }, { ym: '2026-10', ca: 999, n: 9, par: { Vinted: { n: 9, ca: 999 } } }],
      sources: { Vinted: 'lu', Leboncoin: 'lu', eBay: 'pasSu', Vestiaire: 'lu' } };
    const s = DS.sitesDeclarer({ ligne, yms: ['2026-11', '2026-12'] }) || [];
    const de = (p) => s.find((x) => x.site === p);
    ok(de('Vinted') && de('Vinted').centimes === 13050 && de('Vinted').n === 3 && de('Leboncoin') && de('Leboncoin').centimes === 5000, 'A2', 'Par site : les mois de la période ne sont pas sommés par site (ou un mois hors période compte)');
    ok(de('eBay') && de('eBay').etat === 'pasLu' && de('eBay').centimes === null, 'A2', 'Par site : un site pas lu vaut 0 ou disparaît (il doit dire « — »)');
    ok(!de('Vestiaire'), 'A2', 'Par site : un site lu sans vente montre une rangée « 0 € »');
    ok(s.filter((x) => x.etat === 'lu').reduce((a, x) => a + x.centimes, 0) === Math.round((150 + 30.5) * 100), 'A2', 'Par site : la somme des sites n’est pas le montant de la période');
    ok(DS.sitesDeclarer({ ligne: null, yms: ['2026-11'] }) === null, 'A2', 'Par site : sans ligne publiée, un résultat est inventé');
  } catch (e) { ko('A2', `src/declare/declareSites.js ne se charge pas : ${e.message}`); }
  // (17 déc., urssaf-accompagne) Le montant par site vit dans le guide « Déclarer » (étape 1, replié sous le montant).
  const compta = sansCommentaires(lire('src/ecrans/Compta.jsx')), guideDg = sansCommentaires(lire('src/natif/ecrans/DeclarerGuide.jsx'));
  ok(/sites: P\.etat === 'lu' \? \(?sitesDeclarer\(\{ ligne, yms: moisMontant \}\)/.test(compta) && /const moisMontant = mois\.filter\(/.test(compta)   /* (29 déc., revue argent-declarer) les mois du montant (notés « déclaré » retirés) */ && /\{sites\.length \? <>/.test(guideDg) && /data-dg-site=\{s\.site\}/.test(guideDg) && /<(?:LogoSite|MarqueSite) site=/.test(guideDg), 'A2', 'Argent → Déclarer ne montre pas le montant par site (lu dans la ligne publiée, chaque site à sa marque)');
  { const bloc = (guideDg.match(/<ul className=\{?[^>]*n-dg-sites[\s\S]*?<\/ul>/) || [''])[0];
    ok(bloc && !/<input|Champ|onChange/.test(bloc), 'A2', 'Par site : un champ à remplir est apparu dans l’app'); }

  // ── P1 : servie ──
  const main = lire('src/main.jsx');
  ok(/import\('\.\/declare\/CombienDeclare\.jsx'\)/.test(main) && /if \(pageDeclare\(\)\) return/.test(main) && /\\\/combien-je-declare\\\/\?\$/.test(main), 'P1', 'src/main.jsx ne sert pas /combien-je-declare');
  let vercel = null; try { vercel = JSON.parse(lire('vercel.json')); } catch (_) {}
  ok(!!vercel && (vercel.rewrites || []).some((x) => x.source === '/combien-je-declare' && x.destination === '/combien-je-declare.html')  /* (21 déc., landing-seo) SA page : index.html bâti + sa tête */, 'P1', 'vercel.json ne réécrit pas /combien-je-declare');
  ok(/<loc>https:\/\/vrm\.center\/combien-je-declare<\/loc>/.test(lire('public/sitemap.xml')), 'P1', 'le plan du site n’a pas la page');
  const nApi = (() => { try { return fs.readdirSync(path.join(racine, 'api')).filter((f) => /\.js$/.test(f)).length; } catch (_) { return 99; } })();
  ok(nApi <= 12, 'P1', `${nApi} fonctions api/ (plafond 12)`);

  // ── P2 : rien ne part ──
  for (const [f, s] of [[REGLE, r], [PAGE, page]]) ok(!/\b(fetch|sendBeacon|XMLHttpRequest|localStorage|sessionStorage|indexedDB|suivreVisites|document\.cookie)\b/.test(s), 'P2', `${f} envoie ou range ce qui est saisi`);

  if (!muet) {
    for (const e of echecs) console.log('  ✗ ' + e);
    console.log(echecs.length ? `audit-combien-declare : ${echecs.length} échec(s)` : 'audit-combien-declare : OK (règles de l’app importées, 26 cas identiques, aucun relevé demandé, un seul plein, textes courts, sources datées, 5 langues, servie, rien ne part)');
  }
  return echecs;
}

const MUTATIONS = [
  ['un seuil écrit en dur', { [REGLE]: (s) => s.replace("const annee = maintenant.getFullYear();", "const annee = maintenant.getFullYear(); const PLAFOND = 203100;") }],
  ['un taux par défaut écrit à la main', { [REGLE]: (s) => s.replace("Object.freeze({ id: 'standard', taux: tauxMicro({ activite: 'vente' }) })", "Object.freeze({ id: 'standard', taux: 12.8 })") }],
  ['eBay calculé sans barème vérifié', { [REGLE]: (s) => s.replace("return { regle: 'inconnu', raison: 'nonVerifie' };", "return { regle: 'aucune' };") }],
  ['statut deviné (micro par défaut)', { [REGLE]: (s) => s.replace("const regime = statut === 'inconnu' || !STATUTS.includes(statut) ? null : statut;", "const regime = statut === 'inconnu' || !STATUTS.includes(statut) ? 'micro' : statut;") }],
  ['Vinted du micro supposé particulier', { [REGLE]: (s) => s.replace("fraisVintedSelon(statut === 'particulier' ? 'particulier' : COMPTES_VINTED.includes(compteVinted) ? compteVinted : null)", "fraisVintedSelon('particulier')") }],
  ['le champ « reçu d’après ton relevé » revient', { [PAGE]: (s) => s.replace("valeur={v.montant || ''}", "valeur={v.montant || ''}/><Champ id={`cd-${l.site}-recu`} label={tr('cd.ventes.n')} valeur={v.recu || ''} onChange={poser(l.site, 'recu')}") }],
  ['la règle relit le relevé', { [REGLE]: (s) => s.replace("const n = lireNombre(s.n), m = lireMontant(s.montant);", "const n = lireNombre(s.n), m = lireMontant(s.recu || s.montant);") }],
  ['un second bouton plein', { [PAGE]: (s) => s.replace('<a href="/tarifs">', '<a className="cd-plein" href="/tarifs">') }],
  ['un texte visible trop long', { 'src/i18n/langues/fr/declare.js': (s) => s.replace('"Choisis ton statut pour commencer."', '"Choisis ton statut pour commencer : rien n’est calculé avant, rien du tout."') }],
  ['le texte long sorti du « Pourquoi ? »', { [PAGE]: (s) => s.replace("<Pq><p>{tr('cd.societe')}</p></Pq>", "<p>{tr('cd.societe')}</p>") }],
  ['site inconnu compté à 0', { [REGLE]: (s) => s.replace("const manquent = utilises.filter((l) => !l.touche || l.touche.cTouche == null).map((l) => l.site);", 'const manquent = [];') }],
  ['taux hors bornes remplacé en silence', { [REGLE]: (s) => s.replace("return v != null && tauxDe(String(v)) === v ? { v } : ERREUR;", 'return { v: tauxDe(String(v)) };') }],
  ['DAC7 « sous » avec une moitié manquante', { [REGLE]: (s) => s.replace('manque: n.v == null || m.v == null', 'manque: false') }],
  ['cotisations recalculées à la main', { [REGLE]: (s) => s.replace('aPayer: ca != null && tx.v != null ? aPayerUrssaf(ca, tx.v) : null', 'aPayer: ca != null && tx.v != null ? Math.round(ca * tx.v) / 100 : null') }],
  ['une capsule repasse au vert', { [PAGE]: (s) => s.replace("return { ton: 'gris', cle: 'cd.frais.aucuns'", "return { ton: 'vert', cle: 'cd.frais.aucuns'") }],
  ['« Sans eBay » revient', { 'src/i18n/langues/fr/declare.js': (s) => s.replace('"cd.micro.manque": "{sites} non compté"', '"cd.micro.manque": "Sans {sites}"') }],
  ['un import de l’app partagé avec App', { [REGLE]: (s) => s.replace("from '../seuilsAnnee.js?copie-page'", "from '../seuilsAnnee.js'") }],
  ['mention retirée', { [PAGE]: (s) => s.replace("{tr('cd.mention')}", '') }],
  ['lien vers VRM retiré', { [PAGE]: (s) => s.replace(`href="/?inscription" data-cta="inscription-declare">{tr('cd.essayer')}`, `href="/" data-cta="inscription-declare">{tr('cd.essayer')}`) }],
  ['un seuil écrit dans les textes', { 'src/i18n/langues/fr/declare.js': (s) => s.replace('{n} ventes ou plus de {montant}', '30 ventes ou plus de 2 000 €') }],
  ['Par site : un site pas lu compté à 0', { 'src/declare/declareSites.js': (s) => s.replace("out.push({ site: p, etat: 'pasLu', n: null, centimes: null }); continue;", "out.push({ site: p, etat: 'lu', n: 0, centimes: 0 }); continue;") }],
  ['Par site : retiré d’Argent → Déclarer', { 'src/natif/ecrans/DeclarerGuide.jsx': (s) => s.replace('{sites.length ? <>', '{false ? <>') }],
  ['source des frais non citée', { [PAGE]: (s) => s.replace('.map((x) => <Source key={x.url} s={x}/>)', '.map(() => null)') }],
  ['page non servie', { 'vercel.json': (s) => s.replace('"source": "/combien-je-declare"', '"source": "/combien-declare"') }],
  ['la page range la saisie', { [PAGE]: (s) => s.replace('const poser = (site, champ) => (v) =>', 'const poser = (site, champ) => (v) => (localStorage.setItem(site, v), 0) ||') }],
  ['« versement » revient dans un texte', { 'src/i18n/langues/fr/declare.js': (s) => s.replace('compté le jour où l’argent est reçu', 'compté au jour du versement') }],
  ['« paire » dans un texte', { 'src/i18n/langues/fr/declare.js': (s) => s.replace('Je vends mes propres affaires', 'Je vends mes propres paires') }],
];

(async () => {
  const echecs = await verifier(RACINE);
  if (ARGS.includes('--prouve')) {
    if (echecs.length) { console.log('--prouve : l’audit doit d’abord être vert'); process.exit(1); }
    let rouges = 0;
    for (const [nom, mut] of MUTATIONS) {
      const e = await verifier(RACINE, { muet: true, mutation: mut });
      if (e.length) rouges++; else console.log(`  ✗ la mutation « ${nom} » laisse l’audit VERT`);
    }
    console.log(`--prouve : ${rouges}/${MUTATIONS.length} mutations rendent l’audit rouge`);
    process.exit(rouges === MUTATIONS.length ? 0 : 1);
  }
  process.exit(echecs.length ? 1 : 0);
})();
