#!/usr/bin/env node
// scripts/audit-comptes-entreprise.cjs — LES COMPTES PRO RELIÉS À SON ENTREPRISE (22 déc. 2026, src/comptesEntreprise.js).
// Julien : « un compte pro est relié à une entreprise saisie UNE fois » ; « un compte particulier n'est jamais relié tout seul » ;
// « une vente d'un compte non relié n'entre jamais dans les chiffres de l'entreprise ».
// `--mutation=X` : relie-seul · non-relie-compte · passu-pro · rejoue · titre — chacune doit faire ROUGIR au moins un contrôle.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const ICI = path.resolve(__dirname, '..');
const mut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
let src = fs.readFileSync(path.join(ICI, 'src', 'comptesEntreprise.js'), 'utf8');
const muter = (a, b) => { if (!src.includes(a)) { console.error('mutation introuvable : ' + a); process.exit(2); } src = src.replace(a, b); };
if (mut === 'relie-seul') muter("if (parToucher !== true || ", "if (");
if (mut === 'non-relie-compte') muter("    if (!r.liens[k]) { horsC += c; continue; }\n", '');
if (mut === 'passu-pro') muter("if (type === 'pro') out.push", "if (type !== 'particulier') out.push");
if (mut === 'rejoue') muter('.filter((c) => c.cle && !r.vus[c.cle])', '.filter((c) => c.cle)');
if (mut === 'titre') muter("  if (l.plateforme === 'Vinted') return cleCompte('vinted', l.compteVinted);", "  if (l.plateforme === 'Vinted') return cleCompte('vinted', l.compteVinted || l.titre);");
if (mut === 'mois-non-relie') muter('      if (!r.liens[cleCompte(site, ref)]) continue;\n', '');
const tmp = path.join(os.tmpdir(), 'audit-comptes-entreprise-' + process.pid + '.mjs');
fs.writeFileSync(tmp, src);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  — ' + d : '')); } };
const J = JSON.stringify;
(async () => {
  const M = await import(tmp);
  const TV = { '111': 'particulier', '222': 'pro', '333': null, '444': 'pro' }, TE = { principal: 'pro', k2: 'particulier' };
  // Détection : LU pro seulement.
  const pros = M.comptesLusPro({ typesVinted: TV, typesEbay: TE }).map((c) => c.cle).sort();
  dit(J(pros) === J(['ebay:principal', 'vinted:222', 'vinted:444']), 'détection : seuls les comptes LUS pro (pas su 333 et particulier 111 écartés)', J(pros));
  dit(M.comptesLusPro({ typesVinted: undefined, typesEbay: null }).length === 0, 'en lecture / pas su ⇒ aucun compte pro');
  // Le moment : une fois.
  let reg = M.marquerVus(null, ['vinted:222'], 1);
  const aMontrer = M.comptesProAMontrer({ typesVinted: TV, typesEbay: TE, registre: reg }).map((c) => c.cle).sort();
  dit(J(aMontrer) === J(['ebay:principal', 'vinted:444']), 'moment : un compte déjà montré ne revient jamais', J(aMontrer));
  // Liaison : son toucher seul.
  let r0 = M.lierCompte(null, 'vinted:111', {});
  dit(!M.estRelie(r0, 'vinted', '111'), 'sans SON toucher, aucun compte n’est relié (particulier compris)', J(r0));
  r0 = M.lierCompte(null, 'vinted:222', { parToucher: false });
  dit(!M.estRelie(r0, 'vinted', '222'), 'un compte pro n’est jamais relié par une règle (parToucher faux)', J(r0));
  let r = M.lierCompte(null, 'vinted:222', { parToucher: true, maintenant: 5 });
  r = M.lierCompte(r, 'ebay:principal', { parToucher: true, maintenant: 6 });
  dit(M.estRelie(r, 'vinted', '222') && M.estRelie(r, 'ebay', 'principal') && !M.estRelie(r, 'vinted', '444'), 'plusieurs comptes (Vinted et eBay) reliés à LA même entreprise, sur son toucher');
  dit(!M.estRelie(M.lireRegistre({ liens: { 'vinted:444': { at: 1 } } }), 'vinted', '444'), 'un lien sans « toucher » écrit à la main est ignoré');
  // Les chiffres de l'entreprise.
  const L = [
    { plateforme: 'Vinted', sell: 100, compteVinted: '222' }, { plateforme: 'Vinted', sell: 40, compteVinted: '444' },
    { plateforme: 'Vinted', sell: 30, compteVinted: '111' }, { plateforme: 'eBay', sell: 55.5, compteEbay: 'principal' },
    { plateforme: 'eBay', sell: 20, compteEbay: 'k2' }, { plateforme: 'Vinted', sell: 70, titre: '222' }, { plateforme: 'Leboncoin', sell: 9 },
  ];
  const C = M.chiffresEntreprise(L, r);
  dit(C && C.caC === 15550 && C.n === 2, 'chiffres : seules les ventes des comptes RELIÉS (100 + 55,50)', J(C));
  dit(C && C.horsC === 4000 + 3000 + 2000 + 7000 + 900, 'une vente d’un compte non relié (pro 444, particulier, eBay k2) n’entre jamais dans l’entreprise', J(C));
  dit(C && C.sansCompte === 1, 'une vente sans compte lisible n’est pas devinée (jamais par son titre) : dite à part', J(C));
  dit(M.chiffresEntreprise(L, undefined) === null && M.chiffresEntreprise(L, null) === null, 'registre illisible ⇒ null (pas su), jamais 0');
  // Le mois publié.
  const E = { ym: '2027-01', par: { Vinted: { ca: 170 }, eBay: { ca: 75.5 } }, vinted: { '222': { n: 1, ca: 100 }, '444': { n: 1, ca: 40 }, '111': { n: 1, ca: 30 } }, ebay: { principal: { n: 1, ca: 55.5 }, k2: { n: 1, ca: 20 } } };
  const m = M.caEntrepriseDuMois(E, r);
  dit(m && m.caC === 15550 && !m.partiel, 'mois : CA de l’entreprise = comptes reliés seulement', J(m));
  const m2 = M.caEntrepriseDuMois({ ym: '2027-01', par: { Vinted: { ca: 170 } } }, r);
  dit(m2 && m2.partiel, 'mois sans détail par compte ⇒ « au moins », jamais complet', J(m2));
  dit(M.caEntrepriseDuMois(E, M.lireRegistre(null)) === null, 'aucun compte relié ⇒ rien à dire (null)');
  // L'écran : le moment n'écrit un lien que dans les gestes « relier ».
  const jsx = fs.readFileSync(path.join(ICI, 'src', 'vu', 'MomentPro.jsx'), 'utf8').replace(/\/\/.*$/gm, '');
  const appels = jsx.match(/lierCompte\((?:[^()]|\([^()]*\))*\)/g) || [];
  dit(appels.length >= 2 && appels.every((a) => /parToucher: true/.test(a)), 'MomentPro : chaque lien porte parToucher (gestes « Relier »)', J(appels));
  dit(/prefers-reduced-motion/.test(fs.readFileSync(path.join(ICI, 'src', 'vu', 'moment-pro.css'), 'utf8')), 'MomentPro : mouvement réduit respecté');
  dit(/'vrm_comptes_pro',/.test(fs.readFileSync(path.join(ICI, 'src', 'App.jsx'), 'utf8')), 'le registre est un réglage synchronisé (vu sur un appareil, vu partout)');
  try { fs.unlinkSync(tmp); } catch (_) {}
  console.log(`\n${ok}/${ok + ko} contrôles${mut ? ' (mutation ' + mut + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})();
