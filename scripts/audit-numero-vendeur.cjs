#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'ÉTIQUETAGE DU VENDEUR ET L'OFFRE EXTENSION (22 déc. 2026, lot extension-etiquetage)
//  Julien : « on met l'étiquetage de la personne » (SON N° dans le titre, la description ou sur la dernière photo),
//  « pour tous les abonnements à part le gratuit », « l'extension à 10 € […] il y aura pas le filigrane ».
//  (23 déc., refait sur la grille du train app 6 — 9,99 € = tout VRM SANS IA) AUCUNE règle d'offre ajoutée : l'étiquetage suit
//  le droit « N° de rangement » de `droitsDuPlan`, l'IA suit `iaPermise` (plan-regle.js) par la porte unique de l'app.
//  Données INVENTÉES (dépôt public). EXÉCUTE la règle et LIT le code (commentaires retirés) :
//    P · les portes : `etiquetagePermis` LUE dans `droitsDuPlan` (Gratuit non, Extension et au-dessus oui, pas su non) ; l'IA
//        de la lecture photo par `iaPermise` (porte `iaPermiseParOffre`) : fermée ⇒ le moteur d'image n'est PAS appelé ;
//        aucune liste d'offres recopiée dans le lot ; `iaAnnoncePermis` / `iaAnnonceOffre` n'existent plus ;
//    O · l'aperçu : « etiquetage » net à l'Extension, flouté au Gratuit ; photo-étiquette seulement si l'extension SAIT la
//        retirer (capacité dans EXT_CAPACITES) ; aucun montant à l'écran ;
//    R · la règle du N° (src/etiquetage/numeroVendeur.js) : « Veste #A45 » ⇒ A45 ; deux N° ⇒ question ; photo lue par un
//        FAUX moteur d'image ⇒ SKU lu ; lecture douteuse ⇒ question ; N° saisi jamais écrasé ; doublon de SON N° ⇒ alerte ;
//        photo-étiquette sûre ⇒ retirée, les autres intactes et dans l'ordre ; doute ⇒ question, rien retiré ; jamais la
//        première ni la seule ; Gratuit ⇒ rien ; « titre » ⇒ seul le titre change, dans la limite de Vinted ;
//    N · SON N° n'entre jamais dans le pool de VRM (aucune clé de numéros de VRM écrite par le lot) ;
//    I · le bordereau tamponne SON N° (ou celui de VRM, au choix), seulement si l'offre le permet.
//  (La partie extension — retirer la photo, `retirerPhoto` à distance — est au train ext 15 et a son contrôle là-bas.)
//  `--mutation` (§6.1) : chaque mutation, une à la fois sur une copie, doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const sansCommentaires = (t) => String(t || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

const FICHIERS = ['api/_lib/plan-regle.js', 'api/_lib/plan-offres.js', 'api/_lib/plateformes-ouvertes.js', 'src/abonnement/offresApp.js', 'src/abonnement/etatAbonnement.js',
  'src/etiquetage/numeroVendeur.js', 'src/etiquetage/lirePhoto.js', 'src/etiquetage/numeroVendeurApp.js', 'src/etiquetage/EcranEtiquetage.jsx', 'src/ecrans/Impression.js',
  'src/iaNavigateur.js', 'src/numeroEcrit.js', 'src/impression/tampons.js', 'src/depensesTicket.js', 'package.json'];
// Les clés des numéros de VRM (le pool append-only, les fiches) : le lot ne doit en écrire AUCUNE.
const CLES_VRM = /annonce_numeros|num_pool|used_numeros|numeros_pool|vrm_slots|vinted_pairs_lost|vinted_nums_physiques/;

async function charger(racine, f) { return import(pathToFileURL(path.join(racine, f)).href + '?t=' + Date.now() + Math.random()); }

async function juger(racine) {
  const res = [];
  const dit = (ok, m, d) => res.push({ ok: !!ok, m, d: d == null ? '' : (typeof d === 'string' ? d : JSON.stringify(d)) });
  const lire = (f) => { try { return fs.readFileSync(path.join(racine, f), 'utf8'); } catch (_) { return ''; } };

  // ── P · les portes ─────────────────────────────────────────────────────────
  let P = null, NV0 = null;
  try { P = await charger(racine, 'api/_lib/plan-regle.js'); } catch (e) { dit(false, 'P0 · plan-regle se charge', e.message); }
  try { NV0 = await charger(racine, 'src/etiquetage/numeroVendeur.js'); } catch (e) { dit(false, 'P0 · numeroVendeur se charge', e.message); }
  const eP = NV0 && typeof NV0.etiquetagePermis === 'function' ? NV0.etiquetagePermis : () => 'absente';
  dit(eP('gratuit') === false && eP(undefined) === false, 'P1 · Gratuit et offre pas sue ⇒ pas d’étiquetage');
  // (24 déc., essentiel-extension) À 9,99 € l'app est l'extension seule : l'écran Étiquetage (le N° VRM) suit l'app complète (P3) ;
  // SON N° au bordereau reste permis par `numeroImprime` (I1).
  dit(['pro', 'illimite', 'solo'].every((p) => eP(p) === true) && eP(null) === true && eP('extension') === false, 'P2 · 19,99 € et au-dessus, l’ancien Solo, abonnement pas exigé ⇒ étiquetage ; 9,99 € (extension seule) ⇒ non');
  dit(P && P.droitsDuPlan && ['gratuit', 'extension', 'pro', 'illimite', 'solo', null].every((p) => eP(p) === (P.droitsDuPlan(p).app === 'complete')),
    'P3 · `etiquetagePermis` = l’app complète de `droitsDuPlan`, plan par plan (aucune ligne d’offre à lui ; 24 déc. : le N° VRM est fermé à 9,99, SON N° reste)');
  const nvS = sansCommentaires(lire('src/etiquetage/numeroVendeur.js'));
  dit(/export const etiquetagePermis = \(plan\) => \{ if \(plan === undefined\) return false; try \{ return droitsDuPlan\(plan\)\.app === 'complete'; \}/.test(nvS), 'P4 · la porte est LUE dans `droitsDuPlan` (source)');
  const iP = P && typeof P.iaPermise === 'function' ? P.iaPermise : () => 'absente';
  dit(iP('extension') === false && iP('gratuit') === false && iP(null) === false && iP('pro') === true && iP('illimite') === true, 'P5 · `iaPermise` (le train, non touché) : 9,99 € et Gratuit sans IA');
  // L'IA de la lecture photo : la porte de l'offre, jamais une liste.
  let LP0 = null; try { LP0 = await charger(racine, 'src/etiquetage/lirePhoto.js'); } catch (e) { dit(false, 'P6 · lirePhoto se charge', e.message); }
  if (LP0) {
    let appels = 0;
    const iaF = async () => { appels++; return { etat: 'lu', numero: 'SKU-7731', texte: 'SKU-7731', etiquetteSeule: true, confiance: 0.96, moteur: 'ia' }; };
    const txt = async () => ({ etat: 'lu', texte: 'SKU-7731', confiance: 0.7, etiquetteSeule: false, moteur: 'tesseract' });
    const ferme = await LP0.lirePhotoNumero('data:image/png;base64,AAAA', { moteurs: { ia: iaF, texte: txt }, ia: false });
    const n0 = appels;
    const ouvert = await LP0.lirePhotoNumero('data:image/png;base64,AAAA', { moteurs: { ia: iaF, texte: txt }, ia: true });
    dit(n0 === 0 && ferme && ferme.etiquetteSeule !== true && appels === 1 && ouvert && ouvert.etiquetteSeule === true,
      'P6 · IA fermée par l’offre ⇒ le moteur d’image n’est PAS appelé (texte seul, jamais « étiquette seule ») ; ouverte ⇒ appelé', { n0, appels, ferme, ouvert });
    const sansPorte = await LP0.lirePhotoNumero('data:image/png;base64,AAAA', { moteurs: { ia: iaF, texte: txt } });
    dit(appels === 1 && sansPorte && sansPorte.etiquetteSeule !== true, 'P7 · par défaut (porte de l’app pas posée = pas su) ⇒ IA fermée', { appels });
  }
  const lpS = sansCommentaires(lire('src/etiquetage/lirePhoto.js'));
  dit(/export async function lirePhotoNumero\(dataUrl, \{ moteurs = MOTEURS, ia = iaPermiseParOffre\(\) \} = \{\}\)/.test(lpS) && /const a = ia === true && moteurs\.ia \? await moteurs\.ia\(dataUrl\) : null;/.test(lpS),
    'P8 · `lirePhotoNumero` lit la porte `iaPermiseParOffre` (← `iaPermise`) avant le moteur d’image');
  const ecrS0 = sansCommentaires(lire('src/etiquetage/EcranEtiquetage.jsx'));
  dit(/const ia = iaPermiseParOffre\(\);/.test(ecrS0) && /await lirePhotoNumero\(du, \{ ia \}\)/.test(ecrS0) && /'data-etq-ia': ia \? '1' : '0'/.test(ecrS0),
    'P9 · l’écran Étiquetage lit `iaPermise` (porte de l’app), la passe à la lecture et le DIT');
  const lotTxt = ['src/etiquetage/numeroVendeur.js', 'src/etiquetage/lirePhoto.js', 'src/etiquetage/numeroVendeurApp.js', 'src/etiquetage/EcranEtiquetage.jsx'].map((x) => sansCommentaires(lire(x))).join('\n');
  dit(!/'(?:illimite|pro|solo|extension|gratuit)'/.test(lotTxt) && !/PLAN_[A-Z]+|RANG_OFFRE|OFFRE_MINIMALE|PLANS_[A-Z_]+/.test(lotTxt),
    'P10 · aucune liste d’offres recopiée dans le lot (ni nom de plan, ni table de rang ; « toutes » y est le réglage des photos)');
  const pr = sansCommentaires(lire('api/_lib/plan-regle.js'));
  dit(!fs.existsSync(path.join(racine, 'src/abonnement/iaAnnonceOffre.js')) && !/iaAnnoncePermis|etiquetageVendeurPermis|creationAnnoncePermis|iaEnLignePermis/.test(pr),
    'P11 · ni `iaAnnoncePermis` ni `iaAnnonceOffre` (aucune règle d’offre IA de plus dans plan-regle)');

  // ── O · l'aperçu de l'écran ────────────────────────────────────────────────
  let OA = null; try { OA = await charger(racine, 'src/abonnement/offresApp.js'); } catch (e) { dit(false, 'O0 · offresApp se charge', e.message); }
  if (OA) {
    const ext = { ok: true, obligatoire: true, proprietaire: false, acces: true, plan: 'extension', statut: 'active' };
    const gra = { ok: true, obligatoire: true, proprietaire: false, acces: false, plan: 'gratuit' };
    dit(!OA.apercuDeLEcran(ext, 'etiquetage').actif && OA.apercuDeLEcran(gra, 'etiquetage').actif, 'O1 · « etiquetage » net à l’Extension, en aperçu au Gratuit (la règle du train, non touchée)');
  }
  // O8 (22 déc., reprise) : la photo-étiquette ne part que si l'extension SAIT la retirer (capacité présente dans EXT_CAPACITES).
  dit(/hasOwnProperty\.call\(EXT_CAPACITES \|\| \{\}, 'retirerphotoetiquette'\) && extSait\('retirerphotoetiquette'\) === 'ok'/.test(ecrS0)
    && /!\(deja\[k\] && deja\[k\]\.photoRetiree\) && retraitPhotoSu\(\)\) \{/.test(ecrS0), 'O8 · photo-étiquette : rien ne part tant que l’extension ne sait pas la retirer (capacité absente ⇒ rien)');
  const ecr = lire('src/etiquetage/EcranEtiquetage.jsx'), ecrS = sansCommentaires(ecr);
  dit(ecr && !/prix\(|monnaie\(|€|montant|benefice|bénéfice/i.test(ecrS.replace(/prixAvant|prixDe|a\.prix/g, '')), 'O3 · l’écran Étiquetage ne montre aucun montant (ni €, ni bénéfice)');

  // ── R · la règle du N° ─────────────────────────────────────────────────────
  let R = null, LP = null;
  try { R = await charger(racine, 'src/etiquetage/numeroVendeur.js'); } catch (e) { dit(false, 'R0 · numeroVendeur.js se charge', e.message); }
  try { LP = await charger(racine, 'src/etiquetage/lirePhoto.js'); } catch (e) { dit(false, 'R0 · lirePhoto.js se charge', e.message); }
  if (R) {
    const reg = R.lireReglageNumeroVendeur(null);
    const a1 = R.numeroDuVendeur({ titre: 'Veste Carhartt #A45', description: 'Très bon état.' }, reg);
    dit(a1.etat === 'lu' && a1.valeur === 'A45', 'R1 · « Veste Carhartt #A45 » ⇒ A45', a1);
    const a2 = R.numeroDuVendeur({ titre: 'Veste #A45', description: 'Réf 46' }, reg);
    dit(a2.etat === 'question' && a2.choix.length === 2, 'R2 · deux N° différents ⇒ une question (rien de posé)', a2);
    const a3 = R.numeroDuVendeur({ titre: 'Nike Air Max 90 taille 42', description: 'Portées deux fois.' }, reg);
    dit(a3.etat === 'rien', 'R3 · un titre sans N° (« taille 42 ») ⇒ rien', a3);
    const a4 = R.numeroDuVendeur({ titre: 'Jean Levi’s 501', description: '' }, { ...reg, prefixes: ['SKU-'] });
    dit(a4.etat === 'rien', 'R4 · « 501 » (un modèle) n’est pas un N° sans marque');
    const d1 = R.decisionNumeroVendeur({ lecture: { etat: 'lu', valeur: 'A46', cle: 'A46', sources: ['titre'] }, actuel: { valeur: 'A45', manuel: true } });
    dit(d1.action === 'garder' && d1.valeur === 'A45', 'R5 · un N° saisi à la main n’est jamais écrasé', d1);
    const d2 = R.decisionNumeroVendeur({ lecture: { etat: 'lu', valeur: 'A46', cle: 'A46', sources: ['titre'] }, actuel: { valeur: 'A45', manuel: false } });
    dit(d2.action === 'question', 'R6 · un N° lu différent de celui rangé ⇒ question', d2);
    // Le FAUX moteur d'image : rien d'un vrai modèle, juste la forme de sa réponse.
    if (LP) {
      const ia = async () => ({ etat: 'lu', numero: 'SKU-7731', texte: 'SKU-7731', etiquetteSeule: true, confiance: 0.96, moteur: 'ia' });
      const ph = await LP.lirePhotoNumero('data:image/png;base64,AAAA', { moteurs: { ia, texte: async () => null }, ia: true });
      const a5 = R.numeroDuVendeur({ titre: 'Veste', description: '', photo: ph }, reg);
      dit(a5.etat === 'lu' && a5.valeur === 'SKU-7731' && a5.sources.includes('photo'), 'R7 · une photo au SKU fictif, lue par le faux moteur ⇒ SKU lu', { ph, a5 });
      const flou = async () => ({ etat: 'lu', texte: 'A45', confiance: 0.6, etiquetteSeule: false, moteur: 'tesseract' });
      const ph2 = await LP.lirePhotoNumero('data:image/png;base64,AAAA', { moteurs: { ia: async () => null, texte: flou } });
      const a6 = R.numeroDuVendeur({ titre: 'Veste', description: '', photo: ph2 }, reg);
      dit(a6.etat === 'question' && a6.raison === 'photoDouteuse', 'R8 · une lecture douteuse ⇒ « N° lu : A45 ? », rien posé', a6);
      const ph3 = await LP.lirePhotoNumero('data:image/png;base64,AAAA', { moteurs: { ia: async () => { throw new Error('x'); }, texte: async () => { throw new Error('y'); } } });
      dit(!ph3 || ph3.etat !== 'lu', 'R9 · aucun moteur ⇒ rien lu (jamais une IA en ligne)', ph3);
    }
    const lu = { etat: 'lu', numero: 'A45', texte: 'A45', confiance: 0.95, etiquetteSeule: true, moteur: 'ia' };
    const ok = { ...reg, retirerPhotoAccord: '2026-12-22T09:00:00.000Z' };
    const p1 = R.decisionPhotoEtiquette({ photos: ['11', '12', '13', '14'], id: '14', lecturePhoto: lu, reglage: ok, permis: true });
    dit(p1.action === 'retirer' && JSON.stringify(p1.reste) === '["11","12","13"]', 'R10 · photo-étiquette sûre ⇒ retirée, les autres intactes et dans l’ordre', p1);
    const p1b = R.decisionPhotoEtiquette({ photos: ['11', '14', '12'], id: '14', lecturePhoto: lu, reglage: ok, permis: true });
    dit(p1b.action === 'retirer' && JSON.stringify(p1b.reste) === '["11","12"]', 'R10b · au milieu : l’ordre des autres gardé', p1b);
    const p2 = R.decisionPhotoEtiquette({ photos: ['11', '12'], id: '12', lecturePhoto: { ...lu, etiquetteSeule: false }, reglage: ok, permis: true });
    dit(p2.action === 'question', 'R11 · un doute (article peut-être visible) ⇒ question, aucune photo retirée', p2);
    const p3 = R.decisionPhotoEtiquette({ photos: ['11'], id: '11', lecturePhoto: lu, reglage: ok, permis: true });
    const p4 = R.decisionPhotoEtiquette({ photos: ['11', '12'], id: '11', lecturePhoto: lu, reglage: ok, permis: true });
    dit(p3.action === 'garder' && p4.action === 'garder', 'R12 · jamais la seule photo, jamais la première', { p3, p4 });
    const p5 = R.decisionPhotoEtiquette({ photos: ['11', '12'], id: '12', lecturePhoto: lu, reglage: ok, permis: false });
    dit(p5.action === 'rien', 'R13 · Gratuit (offre qui ne le permet pas) ⇒ rien', p5);
    const p6 = R.decisionPhotoEtiquette({ photos: ['11', '12'], id: '12', lecturePhoto: lu, reglage: reg, permis: true });
    dit(p6.action === 'confirmer', 'R14 · la PREMIÈRE fois : sa confirmation avant tout retrait', p6);
    const m1 = R.modificationNumero({ titre: 'Veste Carhartt', description: 'Belle veste.', valeur: 'A45', reglage: { ...reg, ou: 'titre' } });
    dit(m1 && Object.keys(m1).join() === 'titre' && /A45/.test(m1.titre), 'R15 · « Aussi dans le titre » ⇒ seul le titre change', m1);
    const m2 = R.modificationNumero({ titre: 'x'.repeat(98), description: '', valeur: 'A45', reglage: { ...reg, ou: 'titre' } });
    dit(!m2 || m2.titre.length <= 100, 'R16 · le titre reste dans la limite de Vinted (100)', m2 && m2.titre.length);
    const m3 = R.modificationNumero({ titre: 'Veste #A45', description: '', valeur: 'A45', reglage: { ...reg, ou: 'titre' } });
    const m4 = R.modificationNumero({ titre: 'Veste', description: 'd', valeur: 'A45', reglage: reg });
    dit(m3 === null && m4 === null, 'R17 · N° déjà présent, ou « Dans VRM seulement » ⇒ aucune modification', { m3, m4 });
    const db = R.doublonsNumeroVendeur([{ id: '1', site: 'vinted', valeur: 'A45', presente: true }, { id: '2', site: 'vinted', valeur: 'a45', presente: true }, { id: '3', site: 'vinted', valeur: 'A46', presente: true }, { id: '4', site: 'vinted', valeur: 'A46', presente: false }]);
    dit(db.length === 1 && db[0].ids.length === 2, 'R18 · deux annonces présentes au même N° ⇒ alerte ; une absente ne compte pas', db);
    const n1 = R.numeroImprime({ choix: 'vendeur', numeroVrm: '12', numeroVendeur: 'A45', permis: true });
    const n2 = R.numeroImprime({ choix: 'vendeur', numeroVrm: '12', numeroVendeur: 'A45', permis: false });
    const n3 = R.numeroImprime({ choix: 'vrm', numeroVrm: '12', numeroVendeur: 'A45', permis: true });
    dit(n1.quoi === 'vendeur' && n1.valeur === 'A45' && n2.quoi === 'vrm' && n3.quoi === 'vrm', 'R19 · « Quel numéro imprimer » : le sien si permis, sinon celui de VRM', { n1, n2, n3 });
  }

  // ── N · jamais dans le pool de VRM ─────────────────────────────────────────
  const lot = ['src/etiquetage/numeroVendeur.js', 'src/etiquetage/lirePhoto.js', 'src/etiquetage/numeroVendeurApp.js', 'src/etiquetage/EcranEtiquetage.jsx'].map((x) => sansCommentaires(lire(x))).join('\n');
  const saves = [...lot.matchAll(/\bsave\(\s*([^,]+),/g)].map((m) => m[1].trim());
  dit(saves.length > 0 && saves.every((k) => k === 'CLE_REGLAGE_NUMERO_VENDEUR' || k === 'CLE_NUMEROS_VENDEUR') && !CLES_VRM.test(lot),
    'N1 · le lot n’écrit que ses deux clés (réglage, SES numéros) : jamais le pool ni les N° de VRM', saves);
  dit(!/doublonsAReattribuer|prochainLibre/.test(lot), 'N2 · le lot ne touche ni `doublonsAReattribuer` ni `prochainLibre`');

  // ── I · le bordereau ───────────────────────────────────────────────────────
  const imp = sansCommentaires(lire('src/ecrans/Impression.js'));
  dit(/numeroImprime\(\{ choix: [^}]*permis: etiquetagePermisIci\(\) \}\)/.test(imp) && /if \(nv\.quoi === 'vendeur'\)/.test(imp), 'I1 · le tampon prend SON N° par `numeroImprime`, permis par l’offre');

  return res;
}

const MUTATIONS = [
  ['M1 étiquetage ouvert au Gratuit', 'src/etiquetage/numeroVendeur.js', "return droitsDuPlan(plan).app === 'complete';", 'return true;'],
  ['M2 offre pas sue ⇒ étiquetage', 'src/etiquetage/numeroVendeur.js', 'if (plan === undefined) return false; ', ''],
  ['M3 la lecture photo ignore la porte IA', 'src/etiquetage/lirePhoto.js', 'const a = ia === true && moteurs.ia ?', 'const a = moteurs.ia ?'],
  ['M4 IA ouverte par défaut', 'src/etiquetage/lirePhoto.js', 'ia = iaPermiseParOffre() }', 'ia = true }'],
  ['M5 l’écran force l’IA', 'src/etiquetage/EcranEtiquetage.jsx', 'await lirePhotoNumero(du, { ia })', 'await lirePhotoNumero(du, { ia: true })'],
  ['M6 une liste d’offres recopiée', 'src/etiquetage/lirePhoto.js', 'export const CONFIANCE_DETECTEUR', "export const PLANS_IA = ['pro', 'illimite'];\nexport const CONFIANCE_DETECTEUR"],
  ['M7 deux N° : le premier gagne', 'src/etiquetage/numeroVendeur.js', "if (distincts.length > 1) return { etat: 'question',", "if (distincts.length > 99) return { etat: 'question',"],
  ['M8 la saisie écrasée', 'src/etiquetage/numeroVendeur.js', "if (a && a.manuel === true) return { action: 'garder', valeur: a.valeur };", ''],
  ['M9 la première photo retirable', 'src/etiquetage/numeroVendeur.js', "if (i === 0) return { ok: false, raison: 'premiere' };", ''],
  ['M10 retrait sans « étiquette seule »', 'src/etiquetage/numeroVendeur.js', "if (!p || p.etat !== 'lu' || !p.etiquetteSeule || p.confiance < SEUIL_ETIQUETTE) return false;", "if (!p || p.etat !== 'lu') return false;"],
  ['M11 lecture douteuse acceptée', 'src/etiquetage/numeroVendeur.js', 'if (deLaPhoto.length && ph.confiance < SEUIL_LECTURE) douteux = true;', ''],
  ['M12 sans confirmation la 1re fois', 'src/etiquetage/numeroVendeur.js', "if (!r.retirerPhotoAccord) return { action: 'confirmer', reste: plan.reste, retiree: plan.retiree };", ''],
  ['M13 le lot écrit le pool', 'src/etiquetage/EcranEtiquetage.jsx', 'save(CLE_NUMEROS_VENDEUR, n);', "save(CLE_NUMEROS_VENDEUR, n); save('vinted_annonce_numeros', n);"],
  ['M14 doublon compté absent', 'src/etiquetage/numeroVendeur.js', 'l.id == null || l.presente === false ||', 'l.id == null ||'],
  ['M15 le titre déborde', 'src/etiquetage/numeroVendeur.js', 'TITRE_MAX_VINTED = 100', 'TITRE_MAX_VINTED = 1000'],
  ['M16 photo retirée sans la capacité', 'src/etiquetage/EcranEtiquetage.jsx', "!(deja[k] && deja[k].photoRetiree) && retraitPhotoSu()) {", "!(deja[k] && deja[k].photoRetiree)) {"],
  ['M17 le bordereau sans l’offre', 'src/ecrans/Impression.js', 'permis: etiquetagePermisIci() });', 'permis: true });'],
  ['M19 un nom de plan dans le lot', 'src/etiquetage/numeroVendeurApp.js', 'if (x.proprietaire === true) return null;', "if (x.proprietaire === true) return 'pro';"],
  ['M18 l’écran ne dit pas l’IA', 'src/etiquetage/EcranEtiquetage.jsx', "'data-etq-ia': ia ? '1' : '0'", "'data-etq-ia': '1'"],
];

(async () => {
  const res = await juger(RACINE);
  let rouges = 0;
  for (const r of res) { if (!r.ok) rouges++; console.log(`${r.ok ? '✅' : '❌'} ${r.m}${r.d && !r.ok ? ' — ' + r.d : ''}`); }
  console.log(`\n${rouges ? '❌' : '✅'} audit-numero-vendeur : ${res.length - rouges} vert(s), ${rouges} rouge(s)`);
  if (process.argv.includes('--mutation') || process.argv.includes('--prouve')) {
    let tenues = 0;
    for (const [nom, fic, de, vers] of MUTATIONS) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-nv-'));
      for (const x of FICHIERS) { if (!fs.existsSync(path.join(RACINE, x))) continue; fs.mkdirSync(path.dirname(path.join(tmp, x)), { recursive: true }); fs.copyFileSync(path.join(RACINE, x), path.join(tmp, x)); }
      // les dépendances des modules chargés (lues telles quelles)
      // les traductions (src/abonnement/etatAbonnement.js lit la langue) : un lien, jamais muté
      try { fs.symlinkSync(path.join(RACINE, 'src/i18n'), path.join(tmp, 'src/i18n'), 'dir'); } catch (_) { /* déjà là */ }
      const p = path.join(tmp, fic); const t = fs.readFileSync(p, 'utf8');
      if (!t.includes(de)) { console.log(`❌ ${nom} : le texte à muter n'existe plus`); rouges++; fs.rmSync(tmp, { recursive: true, force: true }); continue; }
      fs.writeFileSync(p, t.replace(de, vers));
      const r = await juger(tmp);
      const ko = r.filter((x) => !x.ok).map((x) => x.m.split(' · ')[0]);
      if (ko.length) { tenues++; console.log(`✅ ${nom} ⇒ rouge (${[...new Set(ko)].join(', ')})`); } else { rouges++; console.log(`❌ ${nom} ⇒ resté VERT`); }
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    console.log(`\n${tenues === MUTATIONS.length ? '✅' : '❌'} mutations : ${tenues}/${MUTATIONS.length} rougissent l'audit`);
  }
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
