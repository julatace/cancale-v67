#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'ÉTIQUETAGE DU VENDEUR ET L'OFFRE EXTENSION (22 déc. 2026, lot extension-etiquetage)
//  Julien : « on met l'étiquetage de la personne » (SON N° dans le titre, la description ou sur la dernière photo),
//  « pour tous les abonnements à part le gratuit », « l'extension à 10 € […] il y aura pas le filigrane ».
//  Données INVENTÉES (dépôt public). EXÉCUTE la règle et LIT le code (commentaires retirés) :
//    P · les portes de plan, une ligne chacune : `extension` ⇒ étiquetage oui, création d'annonce oui, filigrane NON,
//        IA en ligne NON ; `gratuit` ⇒ rien ; offre pas sue ⇒ rien ; Tout VRM / Illimité ⇒ filigrane ;
//    O · l'aperçu : à l'Extension, l'écran « etiquetage » et LA BASE de l'app (Ventes SANS total, Annonces, Bordereaux —
//        22 déc., Julien : « tu vois tes ventes mais t'as pas la somme ») s'ouvrent ; Aujourd'hui, Argent, Stock, Achats… restent
//        floutés ; le Gratuit inchangé ;
//    R · la règle du N° (src/etiquetage/numeroVendeur.js) : « Veste #A45 » ⇒ A45 ; deux N° ⇒ question ; photo lue par un
//        FAUX moteur d'image ⇒ SKU lu ; lecture douteuse ⇒ question ; N° saisi jamais écrasé ; doublon de SON N° ⇒ alerte ;
//        photo-étiquette sûre ⇒ retirée, les autres intactes et dans l'ordre ; doute ⇒ question, rien retiré ; jamais la
//        première ni la seule ; Gratuit ⇒ rien ; « titre » ⇒ seul le titre change, dans la limite de Vinted ;
//    N · SON N° n'entre jamais dans le pool de VRM (aucune clé de numéros de VRM écrite par le lot) ;
//    F · le filigrane fermé à l'offre sue Gratuit / Extension (`cleMarqueVendeur`, l'ajout de photos d'un dossier) ;
//    I · le bordereau tamponne SON N° (ou celui de VRM, au choix), seulement si l'offre le permet ;
//    X · l'extension retire SEULEMENT la photo demandée (bloc exécuté), jamais la première ni la seule ; la commande
//        « modifier » d'à distance accepte `retirerPhoto`.
//  `--mutation` (§6.1) : chaque mutation, une à la fois sur une copie, doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const sansCommentaires = (t) => String(t || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

const FICHIERS = ['api/_lib/plan-regle.js', 'src/abonnement/offresApp.js', 'src/etiquetage/numeroVendeur.js', 'src/etiquetage/lirePhoto.js',
  'src/etiquetage/numeroVendeurApp.js', 'src/etiquetage/EcranEtiquetage.jsx', 'src/ecrans/Impression.js', 'src/App.jsx', 'src/enAttente/PhotosArticle.jsx',
  'vinted-sync-extension/background.js', 'src/aDistance.js', 'src/natif/ecrans/Ventes.jsx', 'src/abonnement/etatAbonnement.js', 'src/abonnement/iaAnnonceOffre.js', 'src/atelier/Atelier.jsx'];
// Les clés des numéros de VRM (le pool append-only, les fiches) : le lot ne doit en écrire AUCUNE.
const CLES_VRM = /annonce_numeros|num_pool|used_numeros|numeros_pool|vrm_slots|vinted_pairs_lost|vinted_nums_physiques/;

async function charger(racine, f) { return import(pathToFileURL(path.join(racine, f)).href + '?t=' + Date.now() + Math.random()); }

async function juger(racine) {
  const res = [];
  const dit = (ok, m, d) => res.push({ ok: !!ok, m, d: d == null ? '' : (typeof d === 'string' ? d : JSON.stringify(d)) });
  const lire = (f) => { try { return fs.readFileSync(path.join(racine, f), 'utf8'); } catch (_) { return ''; } };

  // ── P · les portes de plan ─────────────────────────────────────────────────
  let P = null; try { P = await charger(racine, 'api/_lib/plan-regle.js'); } catch (e) { dit(false, 'P0 · plan-regle se charge', e.message); }
  const f = (n) => (P && typeof P[n] === 'function' ? P[n] : () => 'absente');
  const eV = f('etiquetageVendeurPermis'), fP = f('filigranePermis'), cA = f('creationAnnoncePermis'), iA = f('iaEnLignePermis');
  dit(eV('extension') === true && cA('extension') === true && fP('extension') === false && iA('extension') === false,
    'P1 · `extension` ⇒ étiquetage oui, création d’annonce oui, filigrane non, IA en ligne non');
  dit(eV('gratuit') === false && cA('gratuit') === false && fP('gratuit') === false && iA('gratuit') === false, 'P2 · `gratuit` ⇒ ni étiquetage, ni création d’annonce, ni filigrane, ni IA en ligne');
  dit(eV(undefined) === false && fP(undefined) === false, 'P3 · offre pas sue ⇒ rien n’est ouvert');
  dit(['solo', 'pro', 'illimite'].every((p) => eV(p) === true && fP(p) === true && cA(p) === true) && iA('pro') === true && iA('illimite') === true && iA('solo') === false,
    'P4 · Tout VRM / Illimité (et l’ancien Solo) : étiquetage et filigrane ; l’IA en ligne réservée à Tout VRM (pro) et Illimité');
  const dx = P && P.droitsDuPlan ? P.droitsDuPlan('extension') : null, dg = P && P.droitsDuPlan ? P.droitsDuPlan('gratuit') : null;
  dit(dx && dx.etiquetage === true && dx.filigrane === false && dx.creationAnnonce === true && dx.iaEnLigne === false && dg && dg.etiquetage === false && dg.filigrane === false,
    'P5 · `droitsDuPlan` dit les mêmes droits (extension / gratuit)', { dx, dg });
  dit(P && P.decisionGeste && P.decisionGeste('gratuit', 'bordereau', {}) && P.decisionGeste('gratuit', 'bordereau', {}).permis !== false, 'P6 · le bordereau n’est jamais refusé (Gratuit compris) — rien de neuf fermé');

  // P7 (22 déc., décision de Julien : « 9,99 € = une plateforme, illimitée, SANS IA », l'IA du navigateur comprise) : l'IA
  // du navigateur dans la création d'annonce est réservée à `toutes` (id `pro`) et `illimite` ; la création manuelle reste.
  const iN = f('iaAnnoncePermis');
  dit(iN('pro') === true && iN('toutes') === true && iN('illimite') === true && ['gratuit', 'extension', 'solo', null, undefined].every((p) => iN(p) === false)
    && ['extension', 'solo'].every((p) => cA(p) === true),
    'P7 · IA du navigateur (création d’annonce) : `toutes`/`illimite` seuls ; 9,99 (`solo`), Extension, Gratuit, pas su ⇒ non ; la création manuelle reste ouverte');
  const dsolo = P && P.droitsDuPlan ? P.droitsDuPlan('solo') : null, dpro = P && P.droitsDuPlan ? P.droitsDuPlan('pro') : null;
  dit(dx && dx.iaAnnonce === false && dsolo && dsolo.iaAnnonce === false && dpro && dpro.iaAnnonce === true, 'P8 · `droitsDuPlan` dit la même chose (iaAnnonce)', { dx: dx && dx.iaAnnonce, dsolo: dsolo && dsolo.iaAnnonce, dpro: dpro && dpro.iaAnnonce });
  let IO = null; try { IO = await charger(racine, 'src/abonnement/iaAnnonceOffre.js'); } catch (e) { dit(false, 'P9 · iaAnnonceOffre se charge', e.message); }
  const io = IO && IO.iaAnnonceDansOffre ? IO.iaAnnonceDansOffre : () => 'absente';
  dit(io({ plan: 'solo', statut: 'active' }) === false && io({ plan: 'extension', statut: 'active' }) === false && io({ plan: 'pro', statut: 'active' }) === true
    && io({ plan: 'illimite', statut: 'active' }) === true && io(null) === false && io(undefined) === false && io({ plan: 'pro', droits: { iaAnnonce: false }, statut: 'active' }) === false,
    'P9 · côté app : 9,99 / Extension / pas su ⇒ aide IA muette ; Tout VRM / Illimité ⇒ ouverte ; les droits du serveur décident');
  const at = lire('src/atelier/Atelier.jsx').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');   // (lignes de commentaire retirées ; le retrait des blocs /* */ mange ce fichier)
  dit(/if \(!iaAnnonceDansOffre\(abonnementPublie\(\)\)\) \{ if \(vivant\) setIa\(\(o\) => \(\{ \.\.\.o, etat: 'absente' \}\)\); return; \}/.test(at),
    'P10 · l’Atelier tait l’IA du navigateur hors de l’offre (avant même de la sonder)');

  // ── O · l'aperçu de l'écran ────────────────────────────────────────────────
  const oa = sansCommentaires(lire('src/abonnement/offresApp.js'));
  dit(/ECRANS_ETIQUETAGE = Object\.freeze\(\['etiquetage'\]\)/.test(oa)
    && /if \(plan === 'extension' && ECRANS_ETIQUETAGE\.includes\(String\(tab \|\| ''\)\) && etiquetageVendeurPermis\(plan\)\) return \{ actif: false, raison: null \};/.test(oa),
    'O1 · à l’Extension SEUL l’écran « etiquetage » sort de l’aperçu (aucun autre écran ajouté)');
  dit(!/ECRANS_ETIQUETAGE = Object\.freeze\(\[[^\]]*,/.test(oa), 'O2 · la liste des écrans ouverts par l’étiquetage ne contient QUE « etiquetage »');
  const ecrS0 = sansCommentaires(lire('src/etiquetage/EcranEtiquetage.jsx'));
  // O4-O6 (22 déc., reprise) : la BASE de l'app de l'offre Extension — exécutée (apercuDeLEcran, totauxPermis), Ventes lue.
  let OA = null; try { OA = await charger(racine, 'src/abonnement/offresApp.js'); } catch (e) { dit(false, 'O0 · offresApp se charge', e.message); }
  if (OA) {
    const ext = { ok: true, obligatoire: true, proprietaire: false, acces: true, plan: 'extension', statut: 'active' };
    const gra = { ok: true, obligatoire: true, proprietaire: false, acces: false, plan: 'gratuit' };
    const BASE = ['ventes', 'annonces', 'vinted_annonces', 'cat_bord', 'etiquetage'];
    const FERMES = ['journee', 'achats', 'compta', 'comptabilite', 'stats', 'dashboard', 'messages', 'inventory', 'stockvinted', 'garage', 'ebay', 'espace_ebay', 'espace_vestiaire', 'leboncoin', 'litiges', 'sales'];
    dit(BASE.every((t) => !OA.apercuDeLEcran(ext, t).actif) && FERMES.every((t) => OA.apercuDeLEcran(ext, t).actif && OA.apercuDeLEcran(ext, t).raison === 'extension'),
      'O4 · Extension : Ventes, Annonces, Bordereaux, Étiquetage NETS ; Aujourd’hui, Argent, Stock, Achats, Messages, eBay, Vestiaire… en aperçu',
      { nets: BASE.filter((t) => OA.apercuDeLEcran(ext, t).actif), ouverts: FERMES.filter((t) => !OA.apercuDeLEcran(ext, t).actif) });
    dit(BASE.every((t) => OA.apercuDeLEcran(gra, t).actif), 'O5 · Gratuit : Ventes, Annonces, Bordereaux restent en aperçu');
    const tP = typeof OA.totauxPermis === 'function' ? OA.totauxPermis : () => 'absente';
    dit(tP(ext) === false && tP({ ...ext, proprietaire: true }) === true && tP({ plan: 'pro' }) === true && tP({ plan: 'solo' }) === true && tP(null) === true && tP(undefined) === true,
      'O6 · `totauxPermis` : jamais à l’Extension ; Une plateforme, Toutes, le propriétaire et « pas su » : comme avant');
  }
  // O8 (22 déc., reprise) : la photo-étiquette ne part que si l'extension SAIT la retirer (capacité présente dans EXT_CAPACITES).
  dit(/hasOwnProperty\.call\(EXT_CAPACITES \|\| \{\}, 'retirerphotoetiquette'\) && extSait\('retirerphotoetiquette'\) === 'ok'/.test(ecrS0)
    && /!\(deja\[k\] && deja\[k\]\.photoRetiree\) && retraitPhotoSu\(\)\) \{/.test(ecrS0), 'O8 · photo-étiquette : rien ne part tant que l’extension ne sait pas la retirer (capacité absente ⇒ rien)');
  const ven = sansCommentaires(lire('src/natif/ecrans/Ventes.jsx'));
  dit(/const margeTxt = marge == null \|\| !totauxPermis\(abonnementPublie\(\)\) \? '' :/.test(ven), 'O7 · la fiche d’une vente ne montre pas le bénéfice à l’Extension (`totauxPermis`)');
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
      const ph = await LP.lirePhotoNumero('data:image/png;base64,AAAA', { moteurs: { ia, texte: async () => null } });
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

  // ── F · le filigrane fermé ─────────────────────────────────────────────────
  const app = sansCommentaires(lire('src/App.jsx'));
  dit(/function cleMarqueVendeur\(\) \{\s*\{ const p = planFiligraneIci\(\); if \(p !== undefined && !filigranePermis\(p\)\) return null; \}/.test(app),
    'F1 · `cleMarqueVendeur` (la clé du filigrane) rend null à l’offre sue Gratuit / Extension, AVANT de lire ou tirer une clé');
  dit(/function planFiligraneIci\(\) \{ const x = abonnementPublie\(\);[^\n]*x\.proprietaire === true\) return 'pro'; return x\.plan === undefined \? null : x\.plan; \}/.test(app), 'F2 · le plan lu est celui publié par le serveur');
  const pa = sansCommentaires(lire('src/enAttente/PhotosArticle.jsx'));
  dit(/const marque = pF !== undefined && !filigranePermis\(pF\) \? \{ type: 'aucune' \} : marqueAPoser\(/.test(pa), 'F3 · une photo ajoutée à un dossier n’est pas filigranée à l’Extension');

  // ── I · le bordereau ───────────────────────────────────────────────────────
  const imp = sansCommentaires(lire('src/ecrans/Impression.js'));
  dit(/numeroImprime\(\{ choix: [^}]*permis: etiquetagePermisIci\(\) \}\)/.test(imp) && /if \(nv\.quoi === 'vendeur'\)/.test(imp), 'I1 · le tampon prend SON N° par `numeroImprime`, permis par l’offre');

  // ── X · l'extension ────────────────────────────────────────────────────────
  const bg = lire('vinted-sync-extension/background.js');
  const m = bg.match(/  if \(c\.retirerPhoto != null\) \{\n([\s\S]*?)\n  \}\n  if \(!Object\.keys\(apres\)\.length\) return \{ refus: 'rien' \};/);
  if (!m) dit(false, 'X1 · le bloc « retirerPhoto » de `corpsModifPage` est trouvé');
  else {
    const corps = new Function('c', 'photos', 'avant', 'apres', 'base', m[1] + '\n return null;');
    const essai = (ids, rid) => { const photos = ids.map((id) => ({ id, orientation: 0 })), base = { assigned_photos: photos }, av = {}, ap = {}; const r = corps({ retirerPhoto: rid }, photos, av, ap, base); return r || { reste: base.assigned_photos.map((p) => String(p.id)), ap }; };
    const x1 = essai([11, 12, 13], '13'), x2 = essai([11, 13, 12], '13'), x3 = essai([11, 12], '11'), x4 = essai([11], '11'), x5 = essai([11, 12], '99');
    dit(JSON.stringify(x1.reste) === '["11","12"]' && JSON.stringify(x2.reste) === '["11","12"]' && x1.ap.photoRetiree === '13', 'X1 · l’extension retire SEULEMENT la photo demandée, l’ordre des autres gardé (bloc exécuté)', { x1, x2 });
    dit(x3.refus === 'photoProtegee' && x4.refus === 'photoProtegee' && x5.refus === 'photoAbsente', 'X2 · jamais la première ni la seule ; une photo absente ⇒ rien ne part', { x3, x4, x5 });
  }
  dit(/if \(apres\.photoRetiree != null\) \{ const ph = photosDuBrouillonLu\(it\); if \(!ph \|\| ph\.some\(\(p\) => String\(p\.id\) === String\(apres\.photoRetiree\)\)\) e\.push\('photos'\); \}/.test(bg),
    'X3 · « fait » seulement RELU : la photo n’est plus sur l’annonce relue');
  const ad = sansCommentaires(lire('src/aDistance.js'));
  dit(/rph != null \? \{ retirerPhoto: rph \} : \{\}/.test(ad) && /if \(rph != null && !\/\^\[1-9\]\\d\{0,14\}\$\/\.test\(rph\)\) return \{ refus: 'arguments' \};/.test(ad), 'X4 · à distance : `retirerPhoto` validé (un identifiant), transmis');
  return res;
}

const MUTATIONS = [
  ['M1 filigrane ouvert à l’Extension', 'api/_lib/plan-regle.js', "plan !== PLAN_GRATUIT && plan !== PLAN_EXTENSION;", 'plan !== PLAN_GRATUIT;'],
  ['M2 étiquetage ouvert au Gratuit', 'api/_lib/plan-regle.js', 'export const etiquetageVendeurPermis = (plan) => plan !== undefined && plan !== PLAN_GRATUIT;', 'export const etiquetageVendeurPermis = (plan) => plan !== undefined;'],
  ['M3 IA en ligne dans l’Extension', 'api/_lib/plan-regle.js', "plan === PLAN_PRO || plan === 'illimite';", "plan === PLAN_PRO || plan === 'illimite' || plan === PLAN_EXTENSION;"],
  ['M4 l’aperçu ouvre Ventes à l’Extension', 'src/abonnement/offresApp.js', "Object.freeze(['etiquetage'])", "Object.freeze(['etiquetage', 'ventes'])"],
  ['M5 deux N° : le premier gagne', 'src/etiquetage/numeroVendeur.js', "if (distincts.length > 1) return { etat: 'question',", "if (distincts.length > 99) return { etat: 'question',"],
  ['M6 la saisie écrasée', 'src/etiquetage/numeroVendeur.js', "if (a && a.manuel === true) return { action: 'garder', valeur: a.valeur };", ''],
  ['M7 la première photo retirable', 'src/etiquetage/numeroVendeur.js', "if (i === 0) return { ok: false, raison: 'premiere' };", ''],
  ['M8 retrait sans « étiquette seule »', 'src/etiquetage/numeroVendeur.js', "if (!p || p.etat !== 'lu' || !p.etiquetteSeule || p.confiance < SEUIL_ETIQUETTE) return false;", "if (!p || p.etat !== 'lu') return false;"],
  ['M9 lecture douteuse acceptée', 'src/etiquetage/numeroVendeur.js', 'if (deLaPhoto.length && ph.confiance < SEUIL_LECTURE) douteux = true;', ''],
  ['M10 sans confirmation la 1re fois', 'src/etiquetage/numeroVendeur.js', "if (!r.retirerPhotoAccord) return { action: 'confirmer', reste: plan.reste, retiree: plan.retiree };", ''],
  ['M11 le lot écrit le pool', 'src/etiquetage/EcranEtiquetage.jsx', 'save(CLE_NUMEROS_VENDEUR, n);', "save(CLE_NUMEROS_VENDEUR, n); save('vinted_annonce_numeros', n);"],
  ['M12 filigrane non gardé', 'src/App.jsx', "{ const p = planFiligraneIci(); if (p !== undefined && !filigranePermis(p)) return null; }", ''],
  ['M13 l’extension retire la première', 'vinted-sync-extension/background.js', "if (i === 0 || photos.length < 2) return { refus: 'photoProtegee' };", "if (photos.length < 2) return { refus: 'photoProtegee' };"],
  ['M14 doublon compté absent', 'src/etiquetage/numeroVendeur.js', 'l.id == null || l.presente === false ||', 'l.id == null ||'],
  ['M16 l’Extension voit le Stock', 'src/abonnement/offresApp.js', "Object.freeze(['ventes', 'annonces', 'vinted_annonces', 'cat_bord'])", "Object.freeze(['ventes', 'annonces', 'vinted_annonces', 'cat_bord', 'inventory'])"],
  ['M17 l’Extension voit les totaux', 'src/abonnement/offresApp.js', "return x.plan !== 'extension';", 'return true;'],
  ['M18 le bénéfice montré à l’Extension', 'src/natif/ecrans/Ventes.jsx', "marge == null || !totauxPermis(abonnementPublie()) ? '' :", "marge == null ? '' :"],
  ['M19 Ventes fermée à l’Extension', 'src/abonnement/offresApp.js', "  if (plan === 'extension' && ECRANS_BASE_EXTENSION.includes(String(tab || ''))) return { actif: false, raison: null };\n", ''],
  ['M20 photo retirée sans la capacité', 'src/etiquetage/EcranEtiquetage.jsx', "!(deja[k] && deja[k].photoRetiree) && retraitPhotoSu()) {", "!(deja[k] && deja[k].photoRetiree)) {"],
  ['M21 9,99 ⇒ IA ouverte', 'api/_lib/plan-regle.js', "export const iaAnnoncePermis = (plan) => plan === PLAN_PRO || plan === 'toutes' || plan === 'illimite';", "export const iaAnnoncePermis = (plan) => plan === PLAN_PRO || plan === 'toutes' || plan === 'illimite' || plan === PLAN_SOLO;"],
  ['M22 app : 9,99 ⇒ IA ouverte', 'src/abonnement/iaAnnonceOffre.js', "Object.freeze(['pro', 'toutes', 'illimite'])", "Object.freeze(['pro', 'toutes', 'illimite', 'solo'])"],
  ['M23 Atelier sans la porte', 'src/atelier/Atelier.jsx', "if (!iaAnnonceDansOffre(abonnementPublie())) {", "if (false) {"],
  ['M15 le titre déborde', 'src/etiquetage/numeroVendeur.js', 'TITRE_MAX_VINTED = 100', 'TITRE_MAX_VINTED = 1000'],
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
      for (const x of FICHIERS) { fs.mkdirSync(path.dirname(path.join(tmp, x)), { recursive: true }); fs.copyFileSync(path.join(RACINE, x), path.join(tmp, x)); }
      // les dépendances des modules chargés (lues telles quelles)
      for (const x of ['api/_lib/plan-offres.js', 'src/numeroEcrit.js', 'src/impression/tampons.js', 'src/depensesTicket.js', 'src/iaNavigateur.js', 'package.json']) {
        if (fs.existsSync(path.join(RACINE, x))) { fs.mkdirSync(path.dirname(path.join(tmp, x)), { recursive: true }); fs.copyFileSync(path.join(RACINE, x), path.join(tmp, x)); }
      }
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
