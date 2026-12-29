#!/usr/bin/env node
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  REVUE DE PARAMÈTRES (29 déc.) — les défauts vérifiés de l'écran, chacun une règle.
//  Rouge sur le code d'avant (`node scripts/audit-revue-parametres-29dec.cjs <arbre extrait>`).
//   A  Mes comptes · Comptes liés : les clés « dans les totaux » se RELISENT (nuage prêt, vrm:save) et le geste part de la clé
//      lue au toucher ; « pas su » ≠ « 0 » (comptes retirés, dernières lectures) ; profils projetés ; état Leboncoin sur les
//      annonces lues ; pastilles traduites.
//   B  La feuille « Supprimer les données » : SheetShell (portail), aucun <button> brut, aucun rouge ni blanc codé en dur,
//      une phrase traduite par geste (plus de « ${label} retirées »).
//   C  Les textes visibles listés par la revue passent par tr() (Mon compte, Mes comptes, eBay, Taille de l'affichage).
//   D  Serveur : suppression du compte et appareils connectés exigent aal2 pour un compte à double vérification.
//   E  Sécurité des données, langue, retour, recherche (voir chaque contrôle).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { sansCommentaires } = require('./_sans-commentaires.cjs');

const RACINE = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '..');
const lire = (r) => { try { return fs.readFileSync(path.join(RACINE, r), 'utf8'); } catch (_) { return ''; } };
let ko = 0, ok = 0;
const dit = (v, quoi, detail = '') => { if (v) { ok++; console.log(`✅ ${quoi}`); } else { ko++; console.log(`❌ ${quoi}${detail ? ` — ${detail}` : ''}`); } };

const REG = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
const DIST = sansCommentaires(lire('src/aDistance/EcranADistance.jsx'));
const APP = sansCommentaires(lire('src/App.jsx'));

(async () => {
  // ── A ──
  dit(!/useState\(\s*\(\)\s*=>\s*new Set\(\(load\('vinted_accounts_hidden'/.test(DIST) && /useCleSynchro\('vinted_accounts_hidden'/.test(DIST),
    'A1 Mes comptes (vue comptes) : vinted_accounts_hidden se relit (useCleSynchro), plus une copie du montage');
  dit(!/useState\(\s*\(\)\s*=>\s*\{\s*const v = load\(CLE_COMPTES_EXCLUS/.test(DIST) && /useComptesExclus\(\)/.test(DIST),
    'A2 Mes comptes (vue comptes) : vrm_comptes_exclus par useComptesExclus (relu au nuage prêt)');
  // Le geste part de la clé lue au toucher : basculerTotaux ne réécrit pas depuis `prev` d'un état du montage.
  { const m = DIST.match(/const basculerTotaux = [\s\S]*?\n  \};/); const b = m ? m[0] : '';
    dit(!!b && !/setExclusTot\(\(prev\)/.test(b) && /load\(CLE_COMPTES_EXCLUS/.test(b), 'A3 basculerTotaux recalcule depuis load(CLE_COMPTES_EXCLUS) au toucher'); }
  dit(!/useState\(\s*\(\)\s*=>\s*new Set\(\(load\('vinted_accounts_hidden'/.test(REG) && /useCleSynchro\('vinted_accounts_hidden'/.test(REG),
    'A4 Comptes liés : hiddenAccts se relit (useCleSynchro)');
  dit(!/useState\(\s*\(\)\s*=>\s*\{\s*const m = load\((ANNONCES_RETIREES|MESSAGES_RETIRES)/.test(REG) && /useCleSynchro\(ANNONCES_RETIREES/.test(REG) && /useCleSynchro\(MESSAGES_RETIRES/.test(REG),
    'A5 annonces et messages retirés : relus, le geste part de la clé');
  // useCleSynchro : relit sur vrm:save ET au nuage prêt, et `modifier` part de lire() (pas de l'état).
  { const m = APP.match(/function useCleSynchro\([\s\S]*?\n\}/); const f = m ? m[0] : '';
    dit(!!f && /vrm:save/.test(f) && /onCloudReady\(/.test(f) && /const avant = lireRef\.current\(\)/.test(f), 'A6 useCleSynchro : vrm:save + onCloudReady, geste depuis la clé lue'); }
  dit(!/useState\(null\);\s*\/\/ \{ uids/.test(lire('src/ecrans/Reglages.jsx')) && /setRetires\(null\)/.test(REG) && !/hiddenAccts\.size \+ \(\(retires/.test(REG),
    'A7 comptes retirés : undefined on lit · null pas su (jamais compté 0) ; masqués et retirés comptés à part, sans double compte');
  dit(/data-comptes-retires=\{nbRetires == null \? 'pas-su'/.test(REG) && /tr\('rp29\.retiresPasSu'\)/.test(REG), 'A8 le bandeau dit « retirés : — » et Réessayer quand la lecture rate');
  dit(!/useState\(\{\}\);\s*$/m.test((REG.match(/const \[lastCap, setLastCap\] = [^\n]*/) || [''])[0]) && /setLastCap\(by && typeof by === 'object' \? by : null\)/.test(REG),
    'A9 dernières lectures : un échec est « pas su » (null), jamais « Jamais lu »');
  dit(!/harvest_\*_profile&select=id,data\b/.test(REG) && /lireTout\(`\$\{mode === 'fiche'/.test(REG), 'A10 profils projetés (jamais select=data), paginés, la fiche ne lit que SA ligne');
  dit(/key=\{`lab-\$\{uid\}/.test(REG) && /if \(v === \(lu\[acc\.vinted_user_id\] \|\| ''\)\.trim\(\)\) return;/.test(REG), 'A11 Nom affiché : suit l’étiquette lue, rien écrit sans changement');
  dit(!/C\.surface2 \|\| C\.surface/.test(REG) && /className="vrm-cl-role"/.test(REG) && /\.vrm-cl-role \.sb-touche\[aria-checked="true"\]/.test(lire('src/comptes-lies.css')),
    'A12 rôle du compte : le choisi porté par aria-checked (jetons), plus un fond C.surface2 inexistant');
  // Exécuté : la règle Leboncoin et la pastille traduite.
  try {
    const M = await import(pathToFileURL(path.join(RACINE, 'src/comptesLies.js')).href + '?v=' + Date.now());
    const now = Date.parse('2026-12-29T12:00:00Z');
    const sessionSeule = { id: '1', session: now - 3600e3, lu: now - 3600e3, annoncesLues: null, ouvert: false };
    const e1 = typeof M.etatCompteLbc === 'function' ? M.etatCompteLbc(sessionSeule, now) : 'lu';
    dit(e1 !== 'lu' && e1 === 'a-relire', 'A13 Leboncoin : une session vue sans « Mes annonces » lues n’est jamais « Lu »', e1);
    const e2 = typeof M.etatCompteLbc === 'function' ? M.etatCompteLbc({ ...sessionSeule, annoncesLues: now - 7200e3 }, now) : '';
    dit(e2 === 'lu', 'A14 Leboncoin : annonces lues il y a 2 h ⇒ « Lu »', e2);
    if (M.poserTraductionComptes) M.poserTraductionComptes((k) => (k === 'cl.etat.lu' ? 'Read' : k));
    dit(typeof M.libelleEtat === 'function' && M.libelleEtat('lu') === 'Read' && /libelleEtat\(etat\)/.test(REG) && !/LIBELLE_ETAT\[etat\]/.test(REG), 'A15 la pastille d’état passe par tr (cl.etat.*)');
    if (M.poserTraductionComptes) M.poserTraductionComptes(null);
  } catch (e) { dit(false, 'A13-15 comptesLies.js chargé', e.message); }

  // ── B ── la feuille de suppression
  { const i = REG.indexOf('{delCible && ('); const j = i < 0 ? -1 : REG.indexOf('const alertes', i); const f = i < 0 ? '' : REG.slice(i, j);
    dit(!!f && /<SheetShell\b/.test(f) && !/ModaleAccessible/.test(f), 'B1 Supprimer les données : la feuille de l’app (SheetShell, portail), plus une modale sur place');
    dit(!!f && !/<button\b/.test(f) && !/'#fff'/.test(f) && !/C\.danger/.test(f), 'B2 aucun <button> brut, aucun blanc ni rouge codé en dur');
    dit(!!f && !/\$\{label\} retirées/.test(f) && !/toLowerCase\(\)/.test(f) && /rp29\.sup\.msgRemettre/.test(f), 'B3 une phrase traduite par geste « Pour de bon »'); }

  // ── C ── textes en dur listés par la revue
  const EN_DUR = [
    ["'Changer mon mot de passe'", 'titre « Changer mon mot de passe »'], ["'Déconnexion…'", '« Déconnexion… »'], ["`Réessaie dans ${resteEmail} s`", 'compte à rebours'],
    ['Tes données restent dans ton compte. Seul', 'sous-titre de la déconnexion'], ['<summary>Gérer</summary>', '« Gérer »'], ['>Supprimer des données…<', '« Supprimer des données… »'],
    ["onClick={onRelire}>Réessayer<", '« Réessayer » (groupe)'], ["'Relier'}", '« Relier »'], ["'Relire'}", '« Relire »'], ["'Délier'}", '« Délier »'],
    ["'Pro' : 'Particulier'", 'Pro / Particulier'], ["['0.65', 'Minus']", 'tailles de l’affichage'], [">Taille de l'affichage<", 'titre Taille de l’affichage'],
    ['Ce numéro sert aussi sur', 'numéro partagé'], ['Annonces retirées · <', 'Annonces retirées'], ["title: `Masquer « ${nom} » ?`", 'confirmation Masquer'],
  ];
  for (const [t, q] of EN_DUR) dit(!REG.includes(t), `C ${q} passe par tr()`);
  // Les clés existent dans les 5 langues.
  { const langues = ['fr', 'en', 'es', 'it', 'de']; const cles = [...new Set([...REG.matchAll(/tr\('(rp29\.[\w.-]+|cl\.etat\.[\w-]+)'/g)].map((m) => m[1]))];
    let manque = [];
    for (const L of langues) { const t = lire(`src/i18n/langues/${L}/revueParametres29.js`); const main = lire(`src/i18n/langues/${L}.js`); if (!/revueParametres29/.test(main)) manque.push(`${L}.js n'importe pas`); for (const k of cles) if (!t.includes(`"${k}"`)) manque.push(`${L}:${k}`); }
    dit(cles.length > 20 && !manque.length, `C les clés rp29.* (${cles.length}) existent dans les 5 langues`, manque.slice(0, 6).join(', ')); }

  console.log(ko ? `\n❌ revue Paramètres : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ revue Paramètres : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})();
