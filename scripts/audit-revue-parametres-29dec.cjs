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

  // ── E ── Sécurité des données, langue, navigation
  { const m = REG.match(/const sondeJetons = [\s\S]*?\}\)\(\);/); const f = m ? m[0] : REG;
    dit(/Array\.isArray\(j\) \? j\.length > 0 : null/.test(f) && !/length > 0 \? true : null/.test(f) && /signal: delai\(\)/.test(f), 'E1 jetons Vinted : la règle de sondeLectureSansCompte (200 + [] = fermée, lignes = ouverte, autre = pas su), bornée à 8 s'); }
  dit(/ok=\{s\.mailAuto == null \? null : s\.mailAuto === false\}/.test(REG) && /rp29\.sec\.creationAuto/.test(REG), 'E2 création de compte : la confirmation exigée a la coche ; l’immédiate est l’alerte, avec le geste');
  dit(!/setExt\(await vmrAuthEtat\(\)\)/.test(REG) && /const delai = \(\) => signalDelai\(8000\);/.test(REG), 'E3 sondes en parallèle bornées à 8 s ; l’état de l’extension demandé à part');
  { const I = sansCommentaires(lire('src/i18n/index.js')); const m = I.match(/export async function choisirLangue[\s\S]*?\n\}/); const f = m ? m[0] : '';
    dit(!!f && f.indexOf('await appliquerLangue') > -1 && f.indexOf('await appliquerLangue') < f.indexOf('ranger(') && /if \(!ok\) return false;/.test(f), 'E4 langue : chargée d’abord, rangée seulement si elle s’est posée'); }
  dit(/avantMesComptes \? retourMesComptes : sousReglages/.test(APP), 'E5 Mes comptes ouvert d’ailleurs : le retour ramène d’où l’on vient');
  { const m = REG.match(/const allerARangee = \(id\) => \{[\s\S]*?\n  \};/); const f = m ? m[0] : '';
    dit(!!f && /PARENT_V4\[id\]/.test(f) && /allerAuReglage\(id\)/.test(f) && /ouvrirSous\(parent\)/.test(f), 'E6 recherche : une rangée de sous-page ouvre sa sous-page (ou son panneau)'); }
  dit(/catParentRef\.current = cat &&/.test(REG) && /if \(parent && String\(c \|\| ''\)\.startsWith\('site-'\)\)/.test(REG) && /quitterVers\('vintedaccounts'\)/.test(REG) && /__vrmCategorieRetour/.test(REG),
    'E7 retour : Réglages <site> ramène à Plateformes ; Mes comptes et Organisation rendent la catégorie ouverte');
  dit(/m\.has\('export'\)/.test(REG) && /'data-derniere-sauvegarde': d\.t \?/.test(REG), 'E8 v4 : la date de la dernière sauvegarde reste dite (valeur de « Exporter »)');
  { const V4 = lire('src/parametres/categoriesV4.js'); const C2 = lire('src/parametres/categories.js');
    dit(/cle: 'automatismes'[^\n]*onClick: \(\) => setTab\('automatisations'\)/.test(REG) && !/VALEUR_V4 = \{ extension: 'automatisations-ext'/.test(V4) && !/extension: 'automatisations-ext'/.test(C2),
      'E9 « Automatismes N » ouvre l’écran qui porte ce nombre ; la valeur d’Extension se lit sur une rangée présente'); }
  dit(/preuve\.cas === 'oauth-ancien' && i === 0 && !\(recente \|\| champMdp\) \? 'primaire'/.test(REG), 'E10 Fermer mon compte : un seul bouton plein');
  { const ko2 = ['fr', 'en', 'es', 'it', 'de'].filter((L) => { const m = lire(`src/i18n/langues/${L}.js`).match(/"reglages\.apparence\.desc": "([^"]*)"/); return !m || /soir|evening|noche|sera|abends/i.test(m[1]); });
    dit(!ko2.length, 'E11 Apparence : la phrase ne promet plus « le soir » (5 langues)', ko2.join(',')); }
  dit(!/tr\('mfa2\.refuseMsg', \{ msg: r\.json\.msg/.test(REG) && /erreurAuthLisible\(r\.json\.msg/.test(REG), 'E12 double vérification : jamais la phrase brute du service');
  dit(!/k === 'prudence' \? cadenceV4\(\)/.test(REG), 'E13 « Prudence » ne dit plus une cadence absente de sa page');
  dit(/data-sec-verdict="" style=\{\{fontSize:12/.test(REG), 'E14 verdict de Sécurité des données à 12 px (échelle)');

  // ── F ── Mineurs : journal, MFA, apparence, textes
  { const J = lire('src/journalVrmPlus.js');
    dit(/export const debutJourParis/.test(J) && /debutJourParis\(jourParis\(maintenant - 6 \* 86400000\)\)/.test(J) && /data-journal-emails-limite/.test(REG), 'F1 journal : les e-mails lus depuis minuit (Paris) ; « Tout » nomme la limite des 7 jours'); }
  dit(!/dateJourFr\(new Date\(e\.at\)\)/.test(REG) && /timeZone: 'Europe\/Paris' \}\); \} catch \(_\) \{ return ''; \} \};\nconst surIphone/.test(REG) && /month: 'long', timeZone: 'Europe\/Paris'/.test(REG), 'F2 journal, appareils, état lu : au jour et à l’heure de Paris');
  dit(!/label=\{tr\('parrain\.etapes\.titre'\)\}>\{tr\('mfa2\.offPhrase'\)/.test(REG) && !/data-mfa-liste="" style=\{\{marginTop:10,border/.test(REG), 'F3 MFA : le « Pourquoi ? » a sa clé, la liste n’est plus une boîte dans la carte');
  dit(/surIphone\(\) \? 'mfa2\.etape1' : 'rp29\.mfa\.etape1Neutre'/.test(REG), 'F4 MFA : une consigne neutre hors iPhone');
  dit(/data-mfa-portee=""/.test(REG), 'F5 MFA : la portée dite (la connexion à l’app, pas encore la base)');
  dit((REG.match(/ORDRE_APPARENCE\.concat/g) || []).length === 2 && /titre=\{nomApparence\(m\)\}/.test(REG), 'F6 Apparence : un ordre et un nom, pilules et panneau');
  dit(/d\.status !== 404/.test(REG) && /r\.introuvable\) \{ setCours\(null\)/.test(REG), 'F7 MFA : un facteur en attente expiré ferme l’étape du QR');
  dit(/<DoubleVerification onEtat=\{surMfa\}\/>/.test(REG), 'F8 la rangée « Double vérification » suit l’état lu par son panneau');
  dit(!/padding:'10px 12px', fontSize:17, letterSpacing:4/.test(REG), 'F9 champ du code à 6 chiffres : 44 px');
  { const durs = ["'Actualiser'", "Relier la boîte de ${login}", "est déjà relié à un autre compte VRM", "réglages n'ont pas pu être lus", "Base muette pour", "paid: 'Payée'", "Stripe n'a pas répondu", "'Pas de connexion. Réessaie", "je ne sais pas si ton offre a changé", ": 'En cours'"].filter((t) => REG.includes(t));
    dit(!durs.length, 'F10 textes restants par tr() (Mes comptes, réglages pas lus, factures, abonnement, journal)', durs.join(' | ')); }
  dit(!/k === 'prudence' \? cadenceV4/.test(REG), 'F11 (rappel E13)');

  console.log(ko ? `\n❌ revue Paramètres : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ revue Paramètres : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})();
