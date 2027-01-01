#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT « PREMIER LANCEMENT » (21 déc. 2026) — Bien démarrer en 4 étapes, et libérer la place d'un compte Vinted
// ═══════════════════════════════════════════════════════════════════════════
// Il EXÉCUTE les règles pures et lit le branchement :
//   P  le parcours : « Étape N sur 4 » = compte · extension · comptes · offre (22 déc. : l'offre après le premier résultat ; eBay seul : 3) ; l'étiquetage n'est plus
//      compté ; l'offre se juge sur le SERVEUR (pas su ⇒ jamais « fait », même avec un choix rangé ; une offre payante
//      choisie mais pas vue ⇒ « attente ») ; SON choix est rangé dans la position (reprise) ; ses données arrivent en
//      direct, un compteur pas lu reste « — » (jamais 0) ;
//   L  les places : une lecture ratée ⇒ pas su (aucun bouton, rien de libre) ; une place gelée compte comme prise ; la
//      route répond 200 / 404 / 503 selon la base, 503 = rien n'a changé ; gel de 7 jours ;
//   M  la migration 065 : écrite, gèle la place pour tout AUTRE compte, la prise saute les places gelées, rien n'est appliqué ;
//   R  la route : `liberer-place`, au nom de la SESSION (jamais d'un identifiant du corps), 12 fonctions au plus ;
//   B  le branchement : l'étape « offre » montée et lue par `lireAbonnement`, « Libérer » confirmé avant l'envoi,
//      PlacesComptes rendu sous « Comptes Vinted » ; T  les textes en cinq langues, « article » jamais « paire ».
//
//   node scripts/audit-premier-lancement.cjs                 tout
//   node scripts/audit-premier-lancement.cjs --prouve        chaque mutation (règle réaffaiblie) doit rougir
//   node scripts/audit-premier-lancement.cjs --arbre=DOSSIER juge un autre arbre (git archive <avant> | tar -x -C DOSSIER)
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
const argArbre = process.argv.find((a) => a.startsWith('--arbre='));
const RACINE = argArbre ? path.resolve(argArbre.slice(8)) : path.join(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

// ── --prouve : chaque mutation, appliquée dans l'arbre puis retirée, doit rendre l'audit ROUGE ─────────────
const MUTATIONS = [
  ['offre « pas su » avec un choix ⇒ fait', 'src/parcoursNouveau/regle.js', "if (!abo || typeof abo !== 'object') return { etat: 'passu', actuelle: null, voulue: choix || null };", "if (!abo || typeof abo !== 'object') return { etat: choix ? 'fait' : 'passu', actuelle: null, voulue: choix || null };"],
  ['offre payante choisie ⇒ fait sans paiement vu', 'src/parcoursNouveau/regle.js', "if (choix === 'extension' || choix === 'pro') return { etat: 'attente', actuelle, voulue: choix };", "if (choix === 'extension' || choix === 'pro') return { etat: 'fait', actuelle, voulue: choix };"],
  ['l’offre n’est plus une étape', 'src/parcoursNouveau/regle.js', "export const ETAPES_A_FAIRE = Object.freeze(['plateformes', 'extension', 'comptes', 'offre']);", "export const ETAPES_A_FAIRE = Object.freeze(['plateformes', 'extension', 'comptes', 'etiquetage']);"],
  ['le choix d’offre n’est pas rangé', 'src/parcoursNouveau/regle.js', "offre: OFFRES_PARCOURS.includes(v.offre) ? v.offre : null };", "offre: null };"],
  ['un compteur pas lu vaut 0', 'src/parcoursNouveau/regle.js', "const nombreOuNul = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);", "const nombreOuNul = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);"],
  ['places : lecture ratée ⇒ aucune place (au lieu de pas su)', 'api/_lib/places-offre.js', "if (!Array.isArray(places) || !Array.isArray(liberations)) return null;", "if (!Array.isArray(places) || !Array.isArray(liberations)) return { plafond, places: [], gelees: [], utilises: 0 };"],
  ['place gelée comptée libre', 'api/_lib/places-offre.js', "utilises: Math.min(plafond, tenues.length + gelees.length)", "utilises: Math.min(plafond, tenues.length)"],
  ['base muette ⇒ 200', 'api/_lib/places-offre.js', "return { status: 503, corps: { ok: false, erreur: 'pas-su' } };", "return { status: 200, corps: { ok: true, rang: 1 } };"],
  ['écran : pas su ⇒ liste vide (boutons)', 'src/abonnement/places.js', "if (!Array.isArray(c.places) || !Array.isArray(c.gelees)) return null;", "if (!Array.isArray(c.places) || !Array.isArray(c.gelees)) return { places: [], gelees: [] };"],
  ['gel ignoré pour les autres comptes', 'supabase/migrations/065-places-liberer.sql', "and l.rang = s.r and l.jusqua > pg_catalog.now() and l.compte <> p_compte)", "and l.rang = s.r and false)"],
  ['route au nom du corps', 'api/compte.js', "const r = reponseLiberation(await libererPlace(u.id, compte));", "const r = reponseLiberation(await libererPlace(corps.owner || u.id, compte));"],
  ['l’étape offre redessine sa propre liste', 'src/parcoursNouveau/Demarrage.jsx', "      <ChoixForfait x={abo && typeof abo === 'object' ? abo : null} choix={choix} onChoix={setChoix} actuelle={actuelle} geste={geste}", "      <Groupe>{['gratuit', 'extension', 'pro'].map((o) => <Rangee key={o} titre={o} onClick={() => setChoix(o)}/>)}</Groupe><ChoixForfait x={null} choix={choix} onChoix={setChoix} actuelle={actuelle} geste={geste}"],
  ['« pas su » marqué comme offre actuelle', 'src/parcoursNouveau/Demarrage.jsx', "const actuelle = offre.etat === 'fait' || offre.etat === 'afaire' || offre.etat === 'attente' ? (offre.actuelle || null) : null;", "const actuelle = offre.actuelle || 'gratuit';"],
  ['étiquetage du parcours : « qui » sans geste', 'src/etiquetage/EtiquetageReglage.jsx', "onClick={() => appliquer({ qui: 'vrm' })}", "onClick={onNumeros}"],
  ['le plein redevient la pilule blanche', 'src/parcoursNouveau/demarrage.css', "border-radius: 12px !important; box-shadow: none !important; text-decoration: none !important;\n  background: var(--n-plein) !important; color: var(--n-sur-plein) !important;", "border-radius: 27px !important; box-shadow: none !important; text-decoration: none !important;\n  background: var(--n-v3-actif) !important; color: var(--n-v3-sur-actif) !important;"],
  // (23 déc., ext-accueil) D : le pas-à-pas, trois étapes visibles, les premiers gestes, jamais réimposé.
  ['boutique posée ⇒ pas-à-pas encore montré', 'src/parcoursNouveau/regle.js', "  return (PAS_INSTALLATION[inst.mode] || []).slice();", "  return (PAS_INSTALLATION[inst.mode] || PAS_INSTALLATION.zip).slice();"],
  ['extension vue ⇒ pas-à-pas encore montré', 'src/parcoursNouveau/regle.js', "  if (!inst || (ext && (ext.etat === 'fait' || ext.etat === 'inutile'))) return [];", "  if (!inst) return [];"],
  ['toutes les étapes visibles', 'src/parcoursNouveau/regle.js', "montrees: reste.slice(0, VISIBLES_MAX)", "montrees: reste"],
  ['geste de l’extension sans extension', 'src/parcoursNouveau/regle.js', "(!d.ext || extensionLa === true)", "true"],
  ['« Plus tard » rouvre le parcours', 'src/parcoursNouveau/regle.js', "    if (v.plusTard) return false;\n    return true;", "    return true;"],
  ['le sommaire montre tout', 'src/parcoursNouveau/Demarrage.jsx', "{vis.montrees.map((e) => ({ e, i: aFaire.indexOf(e) }))", "{aFaire.map((e) => ({ e, i: aFaire.indexOf(e) }))"],
  ['le pas-à-pas n’est pas monté', 'src/parcoursNouveau/Demarrage.jsx', "      <PasAPas pas={pasInstallation(inst, ext)} nav={nom}/>\n", ""],
  ['un premier geste ne finit pas le parcours', 'src/ecrans/Feuilles.jsx', "      onGeste={(tab) => { save(CLE_PARCOURS_NOUVEAU, positionParcoursNouveau(load(CLE_PARCOURS_NOUVEAU, null), 'fin')); noterMesure('fini'); if (onFermer) onFermer('fin');", "      onGeste={(tab) => { if (onFermer) onFermer('plusTard');"],
  ['libérer sans confirmation', 'src/abonnement/PlacesComptes.jsx', "    if (!ok) return;\n    setOccupe(p.compte);", "    setOccupe(p.compte);"],
];
if (process.argv.includes('--prouve')) {
  let rates = 0;
  for (const [nom, f, avant, apres] of MUTATIONS) {
    const p = path.join(RACINE, f);
    const brut = fs.readFileSync(p, 'utf8');
    if (!brut.includes(avant)) { console.log(`  ✗ mutation introuvable : ${nom}`); rates++; continue; }
    fs.writeFileSync(p, brut.replace(avant, apres));
    let r;
    try { r = spawnSync(process.execPath, [__filename], { encoding: 'utf8' }); } finally { fs.writeFileSync(p, brut); }
    const rouge = r.status !== 0;
    console.log(`  ${rouge ? '✓' : '✗'} ${nom} ⇒ ${rouge ? 'rouge' : 'VERT (la règle ne la voit pas)'}`);
    if (!rouge) rates++;
  }
  console.log(`\n${MUTATIONS.length - rates}/${MUTATIONS.length} mutations rougissent`);
  process.exit(rates ? 1 : 0);
}

let verts = 0, rouges = 0;
const dit = (ok, quoi, detail = '') => { if (ok) { verts++; console.log('  ✓ ' + quoi); } else { rouges++; console.log('  ✗ ' + quoi + (detail ? ' — ' + detail : '')); } };
const charger = async (f) => { try { return await import(pathToFileURL(path.join(RACINE, f)).href + '?t=' + Date.now()); } catch (e) { return { __erreur: String(e && e.message || e) }; } };

(async () => {
  // ── P. LE PARCOURS ───────────────────────────────────────────────────────
  console.log('P · Bien démarrer en 4 étapes');
  const R = await charger('src/parcoursNouveau/regle.js');
  dit(!R.__erreur, 'la règle se charge', R.__erreur);
  const A = R.ETAPES_A_FAIRE || [];
  // (22 déc., premier résultat) L'offre passe en dernier, après le premier résultat (scripts/audit-premier-resultat.cjs).
  dit(A.join() === 'plateformes,extension,comptes,offre', 'quatre étapes : compte, extension, comptes, offre', A.join());
  dit(typeof R.etapesPourSites === 'function' && R.etapesPourSites(['ebay']).join() === 'plateformes,comptes,offre', 'eBay seul : 3 étapes (aucune extension)', R.etapesPourSites ? R.etapesPourSites(['ebay']).join() : '');
  dit(Array.isArray(R.ETAPES_NOUVEAU) && R.ETAPES_NOUVEAU.includes('offre') && R.ETAPES_NOUVEAU.includes('etiquetage'), 'l’étiquetage reste une page (rangée de « Tout est prêt »), l’offre en est une');
  const eo = typeof R.etatOffre === 'function' ? R.etatOffre : () => ({});
  dit(eo(undefined, 'gratuit').etat === 'encours', 'offre : en cours tant que le serveur n’a pas répondu');
  dit(eo(null, 'gratuit').etat === 'passu' && eo(null, 'pro').etat === 'passu', '« pas su » n’est jamais « fait », même avec un choix rangé');
  dit(eo({ plan: 'gratuit' }, null).etat === 'afaire', 'rien choisi ⇒ à faire (aucun succès supposé)');
  dit(eo({ plan: 'gratuit' }, 'gratuit').etat === 'fait' && eo({ plan: 'gratuit' }, 'gratuit').actuelle === 'gratuit', 'Gratuit choisi et serveur lu ⇒ fait');
  dit(eo({ plan: 'gratuit' }, 'extension').etat === 'attente', 'Extension choisie, paiement pas vu ⇒ attente');
  dit(eo({ plan: 'extension', actif: true }, 'extension').etat === 'fait' && eo({ plan: 'pro', essaiServeur: { plan: 'pro' } }, null).etat === 'fait', 'offre payante vivante (ou essai) vue par le serveur ⇒ fait');
  dit(eo({ plan: 'pro', actif: false }, 'pro').etat === 'attente', 'plan payant sans abonnement vivant ⇒ pas fait');
  // (1er janv.) ELITE aussi : un abonné Elite lisait « Ton offre actuelle » sur Gratuit, et son choix d'Elite n'était pas rangé.
  dit(eo({ plan: 'illimite', actif: true }, null).etat === 'fait' && eo({ plan: 'illimite', actif: true }, null).actuelle === 'illimite', 'Elite vivant vu par le serveur ⇒ fait, « ton offre actuelle » = Elite', JSON.stringify(eo({ plan: 'illimite', actif: true }, null)));
  dit(eo({ plan: 'gratuit' }, 'illimite').etat === 'attente', 'Elite choisi, paiement pas vu ⇒ attente');
  const posE = typeof R.positionApres === 'function' ? R.positionApres(null, 'offre', { offre: 'illimite' }) : null;
  dit(!!posE && R.lireParcoursNouveau(posE).offre === 'illimite', 'SON choix d’Elite est rangé et relu');
  const pos = typeof R.positionApres === 'function' ? R.positionApres(null, 'offre', { offre: 'extension', maintenant: Date.parse('2026-12-21T10:00:00Z') }) : null;
  const lu = pos && R.lireParcoursNouveau ? R.lireParcoursNouveau(pos) : null;
  dit(!!lu && lu.offre === 'extension', 'SON choix d’offre est rangé et relu (reprise sur un autre appareil)', JSON.stringify(lu));
  const pos2 = pos && R.positionApres(pos, 'offre', { offre: 'solo' });
  dit(!!pos2 && R.lireParcoursNouveau(pos2).offre === 'extension', 'une offre qui n’est pas vendue (15 €, solo) n’est jamais rangée');
  dit(!!lu && !lu.fini && R.parcoursNouveauAOuvrir && R.parcoursNouveauAOuvrir({ pret: true, proprietaire: false, valeur: pos }) === true, 'commencé, pas fini ⇒ il se rouvre à son étape');
  const fin = R.positionApres ? R.positionApres(pos, 'fin') : null;
  dit(!!fin && R.parcoursNouveauAOuvrir({ pret: true, proprietaire: false, valeur: fin }) === false, 'fini ⇒ plus jamais montré');
  const e = R.etatsEtapes ? R.etatsEtapes({ session: true, plateformes: { sites: ['vinted'] }, offreServeur: null, offre: 'gratuit' }) : {};
  dit(e.offre && e.offre.etat === 'passu', 'etatsEtapes lit l’offre sur `offreServeur` (pas su ⇒ pas su)', JSON.stringify(e.offre));
  const da = typeof R.donneesArrivees === 'function' ? R.donneesArrivees : () => undefined;
  dit(da(undefined) === null, 'données : arrivée pas lue ⇒ rien montré');
  const d1 = da({ etapes: [{ cle: 'vinted', etat: 'attente', detail: 'lecture' }] });
  dit(!!d1 && d1.annonces === null && d1.ventes === null && d1.achats === null && d1.etat === 'attente', 'lecture en cours ⇒ compteurs « — » (null), jamais 0', JSON.stringify(d1));
  const d2 = da({ etapes: [{ cle: 'vinted', etat: 'fait', n: 12, ventes: 3 }] });
  dit(!!d2 && d2.annonces === 12 && d2.ventes === 3 && d2.achats === null && d2.etat === 'fait', '« 12 annonces lues » : le chiffre LU de la première lecture', JSON.stringify(d2));

  // ── D. (23 déc., ext-accueil) LE TUTO D'INSTALLATION, TROIS ÉTAPES VISIBLES, LES PREMIERS GESTES ─────────────
  console.log('D · Pas-à-pas, trois étapes visibles, premiers gestes');
  const pas = typeof R.pasInstallation === 'function' ? R.pasInstallation : () => null;
  dit(JSON.stringify(pas({ mode: 'zip' }, { etat: 'afaire' })) === '["telecharger","dezipper","extensions","charger"]', 'zip (fiche de la boutique pas posée) ⇒ quatre pas en images');
  dit(JSON.stringify(pas({ mode: 'boutique' }, { etat: 'afaire' })) === '[]', 'fiche de la boutique posée ⇒ aucun pas (la boutique fait tout)');
  dit(JSON.stringify(pas({ mode: 'orion' }, { etat: 'afaire' })) === '["fichier","autoriser","revenir"]' && (pas({ mode: 'orion-app' }, { etat: 'afaire' }) || []).length === 3, 'Orion (iPhone) a son propre pas-à-pas');
  dit(JSON.stringify(pas({ mode: 'zip' }, { etat: 'fait' })) === '[]', 'extension VUE par le pont ⇒ le pas-à-pas se tait');
  const Lext = lire('src/extensionLien.js');
  dit(/export const EXTENSION_STORE_URL = '';/.test(Lext) && /export const ajoutParBoutique = /.test(Lext), 'UNE constante pour la fiche du Chrome Web Store (vide aujourd’hui) ; posée ⇒ boutique');
  const sv = typeof R.sommaireVisible === 'function' ? R.sommaireVisible : () => ({});
  const v0 = sv(['plateformes', 'offre', 'extension', 'comptes'], {});
  dit(v0.montrees && v0.montrees.length === 3 && v0.apres === 1, 'quatre à faire ⇒ trois visibles, « et 1 autre »', JSON.stringify(v0));
  const v1 = sv(['plateformes', 'offre', 'extension', 'comptes'], { plateformes: { etat: 'fait' }, offre: { etat: 'passu' } });
  dit(v1.faites && v1.faites.join() === 'plateformes' && v1.montrees.join() === 'offre,extension,comptes', 'faite ⇒ dite en une ligne ; « pas su » n’est jamais faite', JSON.stringify(v1));
  const pg = typeof R.premiersGestes === 'function' ? R.premiersGestes : () => [];
  const g1 = pg({ sites: ['vinted'], extensionLa: true }), g2 = pg({ sites: ['vinted'], extensionLa: false }), g3 = pg({ sites: ['ebay'] });
  dit(g1.length === 3 && g1.every((g) => g.tab), 'premiers gestes : trois au plus, chacun ouvre son écran', JSON.stringify(g1));
  dit(!g2.some((g) => g.cle === 'republier' || g.cle === 'favoris'), 'extension pas vue ⇒ aucun geste qui passe par elle', JSON.stringify(g2));
  dit(g3.some((g) => g.cle === 'ebay') && !g3.some((g) => g.cle === 'republier'), 'eBay seul ⇒ ses gestes, jamais ceux de Vinted', JSON.stringify(g3));
  const ao = typeof R.parcoursNouveauAOuvrir === 'function' ? R.parcoursNouveauAOuvrir : () => null;
  const base = { pret: true, proprietaire: false, premierJour: true };
  dit(ao({ ...base, valeur: { etape: 'extension', plusTard: new Date(Date.now() - 30 * 864e5).toISOString() } }) === false && ao({ ...base, valeur: { etape: 'pret', fini: true } }) === false,
    'fermé (« Plus tard ») ou fini ⇒ jamais rouvert seul, même un mois après');
  dit(ao({ ...base, valeur: { etape: 'comptes' } }) === true, 'commencé ⇒ repris à son étape (position dans le nuage)');
  const Dm = sansCommentaires(lire('src/parcoursNouveau/Demarrage.jsx')), Fe = sansCommentaires(lire('src/ecrans/Feuilles.jsx'));
  dit(/<PasAPas pas=\{pasInstallation\(inst, ext\)\}/.test(Dm) && /vis\.montrees\.map/.test(lire('src/parcoursNouveau/Demarrage.jsx')) && /premiersGestes\(/.test(Dm), 'l’écran monte le pas-à-pas, la fenêtre de trois, les gestes');
  dit(/onGeste=\{\(tab\) => \{ save\(CLE_PARCOURS_NOUVEAU, positionParcoursNouveau\([^)]*\), 'fin'\)\)/.test(Fe), 'un premier geste FINIT le parcours avant d’ouvrir l’écran (jamais réimposé)');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${l}/demarrage.js`);
    const manque = ['dm.pas.groupe', 'dm.pas.telecharger', 'dm.pas.dezipper', 'dm.pas.extensions', 'dm.pas.charger', 'dm.pas.fichier', 'dm.pas.autoriser', 'dm.pas.revenir', 'dm.pas.appstore', 'dm.pas.ouvrirVrm', 'dm.sommaire.faites', 'dm.sommaire.apres', 'dm.gestes.groupe', 'dm.gestes.expedier', 'dm.gestes.republier', 'dm.gestes.favoris', 'dm.gestes.ebay', 'dm.gestes.annonces'].filter((k) => !t.includes(`"${k}"`));
    dit(!manque.length, `${l} : les textes du pas-à-pas et des gestes`, manque.join(', '));
  }

  // ── L. LES PLACES ─────────────────────────────────────────────────────────
  console.log('L · Les places des comptes Vinted');
  const PO = await charger('api/_lib/places-offre.js');
  dit(!PO.__erreur, 'la règle serveur se charge', PO.__erreur);
  const ep = PO.etatPlaces || (() => undefined);
  const T0 = Date.parse('2026-12-21T12:00:00Z');
  dit(ep(null, [], 5, T0) === null && ep([], null, 5, T0) === null, 'une lecture ratée (065 absente, base muette) ⇒ pas su');
  const s1 = ep([{ compte: '111', rang: 1 }, { compte: '333', rang: 3 }], [{ rang: 2, compte: '222', jusqua: '2026-12-25T00:00:00Z' }, { rang: 4, compte: '444', jusqua: '2026-12-01T00:00:00Z' }], 5, T0);
  dit(!!s1 && !!s1.places && s1.places.length === 2 && s1.gelees.length === 1 && s1.gelees[0].rang === 2 && s1.utilises === 3, 'une place gelée compte comme prise ; un gel fini ne compte plus', JSON.stringify(s1));
  dit(PO.GEL_PLACE_JOURS === 7, 'gel de 7 jours (source : api/_lib/plan-offres.js)');
  const rl = PO.reponseLiberation || (() => ({}));
  const r200 = rl(2, T0);
  dit(r200.status === 200 && !!r200.corps && r200.corps.rang === 2 && Date.parse(r200.corps.libreLe) - T0 === 7 * 864e5, 'libérée ⇒ 200 avec la date où elle resservira');
  dit(rl(0).status === 404 && rl(null).status === 503 && rl(-1).status === 503 && rl(undefined).status === 503, 'pas de place ⇒ 404 ; pas su ⇒ 503 (rien n’a changé)');
  const PL = await charger('src/abonnement/places.js');
  const lp = PL.lignesPlaces || (() => 'x');
  dit(lp({ comptesVinted: null }) === undefined, 'sans limite (Tout VRM) ⇒ rien montré');
  dit(lp({ comptesVinted: { plafond: 5, utilises: 2, places: null, gelees: null } }) === null, 'écran : places pas lues ⇒ pas su, aucun bouton');
  const l2 = lp({ comptesVinted: { plafond: 5, places: [{ compte: '111', rang: 1 }], gelees: [{ rang: 2, jusqua: '2026-12-28T12:00:00Z' }] } }, [{ vinted_user_id: 111, login: 'julie_vend' }]);
  dit(!!l2 && !!l2.places && !!l2.places[0] && l2.places[0].nom === 'julie_vend' && !!l2.gelees && l2.gelees.length === 1, 'le nom vient de SES comptes ; la place gelée est dite avec sa date');
  const il = PL.issueLiberation || (() => ({}));
  dit(il(200, { ok: true, rang: 1, libreLe: 'x' }).issue === 'ok' && il(404, { erreur: 'pas-de-place' }).issue === 'aucune' && il(503, null).issue === 'ko' && il(200, {}).issue === 'ko', 'la réponse lue : ok · aucune · ko (un 200 sans rang n’est pas un succès)');

  // ── M. LA MIGRATION 065 ───────────────────────────────────────────────────
  console.log('M · Migration 065');
  const sql = lire('supabase/migrations/065-places-liberer.sql');
  dit(/create or replace function public\.vrm_compte_offre_liberer\(p_owner uuid, p_plateforme text, p_compte text, p_jours int\)/.test(sql), 'la fonction de libération existe (owner, compte, jours)');
  dit(/delete from public\.comptes_offre c where c\.owner = p_owner and c\.plateforme = p_plateforme and c\.compte = p_compte/.test(sql), 'elle ne libère que la place de CE compte de CE vendeur');
  dit(/l\.jusqua > pg_catalog\.now\(\) and l\.compte <> p_compte/.test(sql), 'la prise saute une place gelée pour tout AUTRE compte (le même peut la reprendre)');
  dit(/enable row level security/.test(sql) && /revoke all on function public\.vrm_compte_offre_liberer/.test(sql) && /to service_role/.test(sql), 'RLS sans politique, exécutable par service_role seul');
  dit(/PROPOSÉE/.test(sql) && /Annuler/.test(sql), 'écrite, pas appliquée (à coller par Julien après la 064), avec son retour arrière');
  dit(/pg_advisory_xact_lock\(pg_catalog\.hashtext\('vrm_comptes_offre:'/.test(sql.split('create or replace function public.vrm_compte_offre_liberer')[1] || ''), 'libérer et prendre sous le même verrou (aucune course)');

  // ── R. LA ROUTE ───────────────────────────────────────────────────────────
  console.log('R · La route');
  const cpt = sansCommentaires(lire('api/compte.js'));
  dit(/mode === 'liberer-place'\) return m === 'POST' \? routeLibererPlace\(req, res\)/.test(cpt), 'POST /api/compte?mode=liberer-place');
  const corpsRoute = (cpt.split('async function routeLibererPlace')[1] || '').split('\n}')[0];
  dit(/const u = await utilisateurDe\(req\);\s*if \(!u\) return repondre\(res, 401/.test(corpsRoute) && /libererPlace\(u\.id, compte\)/.test(corpsRoute), 'au nom du compte VRM de la SESSION (401 sans session)');
  dit(!/corps\.owner|corps\.uid|corps\.vendeur/.test(corpsRoute), 'aucun propriétaire lu dans le corps');
  const srv = lire('api/_lib/offres-serveur.js');
  dit(/rpc\/vrm_compte_offre_liberer/.test(srv) && /p_jours: GEL_PLACE_JOURS/.test(srv), 'le serveur passe le gel de la source à la base');
  dit(/places: places \? places\.places : null, gelees: places \? places\.gelees : null/.test(cpt), 'l’abonnement rend les places (null = pas su)');
  const fonctions = fs.readdirSync(path.join(RACINE, 'api')).filter((f) => /\.js$/.test(f) && !f.startsWith('_'));
  dit(fonctions.length <= 12, `12 fonctions api/ au plus (${fonctions.length})`);

  // ── B. LE BRANCHEMENT ─────────────────────────────────────────────────────
  console.log('B · Le branchement');
  const dem = sansCommentaires(lire('src/parcoursNouveau/Demarrage.jsx'));
  dit(/etape === 'offre' \? <PageOffre /.test(dem), 'la page « offre » est montée');
  // (21 déc., décision de Julien) UN dessin, UNE source : l'étape reprend le composant de Paramètres → Abonnement.
  const pageOffre = (dem.split('function PageOffre(')[1] || '').split('\nfunction ')[0];
  dit(/^import \{ ChoixForfait \} from '\.\.\/abonnement\/ChoixForfait\.jsx'/m.test(lire('src/parcoursNouveau/Demarrage.jsx')) && /<ChoixForfait /.test(pageOffre), 'l’étape offre REND le composant des offres (ChoixForfait), le même que l’Abonnement');
  dit(!/OFFRES_PARCOURS\.map|OFFRES_VENDUES\.map|<Rangee|<Groupe|PRIX_OFFRES_CENTIMES/.test(pageOffre), 'aucune liste d’offres à elle (ni rangées, ni prix recopiés)');
  dit(/actuelle=\{actuelle\}/.test(pageOffre) && /offre\.etat === 'fait' \|\| offre\.etat === 'afaire' \|\| offre\.etat === 'attente' \? \(offre\.actuelle/.test(pageOffre), 'l’offre lue par le serveur est une MARQUE sur sa carte, jamais sur « pas su »');
  // L'étiquetage du parcours : « Qui numérote ? » se CHOISIT ici (sans lien vers Numéros, la rangée ne menait nulle part).
  const etqR = lire('src/etiquetage/EtiquetageReglage.jsx');
  dit(/\{onNumeros \? \(/.test(etqR) && /'data-etiquetage-choix': 'qui:vrm'/.test(etqR) && /'data-etiquetage-choix': 'qui:moi'/.test(etqR) && /onClick=\{\(\) => appliquer\(\{ qui: 'vrm' \}\)\}/.test(etqR), 'étiquetage sans lien vers Numéros : les deux choix « qui » sont posés sur place');
  const cf = sansCommentaires(lire('src/abonnement/ChoixForfait.jsx'));
  dit(/\{actuelle === cle \? <p className="vf-actuelle" data-offre-actuelle="">\{tr\('forfait\.actuelle'\)\}<\/p> : null\}/.test(cf), '« Ton offre actuelle » est rendue par le composant');
  dit(/data-pl-donnees/.test(dem) && /DonneesEnDirect d=\{donnees\}/.test(dem), 'les données qui arrivent sont montrées sur l’étape Vinted');
  dit(/onPayer\(offreChoix\)/.test(dem) && !/checkout/.test(dem), 'une offre payante se paie sur l’écran Abonnement (CGV), jamais dans le parcours');
  dit((dem.match(/<Bouton variante="plein"/g) || []).length === 1 && (dem.match(/data-n-variante=(?:"plein"|\{plein\.secondaire \? 'teinte' : 'plein'\})/g) || []).length === 1 && (dem.match(/secondaire: /g) || []).length === 1 && /secondaire: zipDeja/.test(dem) && /\{plein\.href\s*\n?\s*\?/.test(dem), 'un seul plein par page (le lien OU le bouton ; zip déjà pris ⇒ il devient secondaire, 31 déc.)');
  const feu = sansCommentaires(lire('src/ecrans/Feuilles.jsx'));
  dit(/lireAbonnement\(\{ frais:/.test(feu) && /offreServeur, offre: pos \? pos\.offre : null/.test(feu), 'l’étape offre lit le SERVEUR (`lireAbonnement`) et SON choix rangé');
  dit(/onFermer\('pause'\)/.test(feu), 'payer ferme le parcours SANS l’écarter (il reprend à l’offre)');
  const reg = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
  dit(/\{c \? <PlacesIci x=\{x\} onRelire=\{onRelire\}\/> : null\}/.test(reg), '« Comptes qui ont une place » sous « Comptes Vinted »');
  dit(/mode=liberer-place/.test(reg) && /confirmer=\{askConfirm\}/.test(reg), 'Libérer : la route, après confirmation');
  const pc = sansCommentaires(lire('src/abonnement/PlacesComptes.jsx'));
  dit(/const ok = await confirmer\([\s\S]*?if \(!ok\) return;[\s\S]*?envoyer\(p\.compte\)/.test(pc), 'rien ne part sans SA confirmation');
  dit(/variante="(secondaire|discret)"/.test(pc) && !/variante="plein"|variante="primaire"/.test(pc), '« Libérer » n’est pas le plein de l’écran');

  // ── T. LES TEXTES ─────────────────────────────────────────────────────────
  console.log('T · Les textes');
  const langues = ['fr', 'en', 'es', 'it', 'de'];
  const cles = {};
  for (const l of langues) { const m = await charger(`src/i18n/langues/${l}/premierLancement.js`); cles[l] = m && m.default ? m.default : null; }
  const ref = cles.fr ? Object.keys(cles.fr) : [];
  dit(ref.length > 30, `les clés du premier lancement existent (${ref.length})`);
  for (const l of langues) dit(!!cles[l] && ref.every((k) => typeof cles[l][k] === 'string' && cles[l][k].trim()), `${l} : toutes les clés`);
  const utilisees = new Set([...(dem + pc + reg).matchAll(/tr\('(pl\.[\w.]+)'/g)].map((m) => m[1]));
  const manquent = [...utilisees].filter((k) => !ref.includes(k) && !k.endsWith('.'));
  dit(manquent.length === 0, 'chaque tr(\'pl.…\') utilisé existe', manquent.join(', '));
  dit(!Object.values(cles.fr || {}).some((v) => /\bpaires?\b/i.test(v)), '« article », jamais « paire »');
  for (const l of langues) { const s = lire(`src/i18n/langues/${l}.js`); dit(/\.\.\.ecran_premier_lancement,/.test(s), `${l}.js charge les textes`); }
  const css = lire('src/parcoursNouveau/demarrage.css');
  dit(/prefers-reduced-motion: reduce\) \{ \.pl-pouls/.test(css), 'le point qui respire se tait sous mouvement réduit');
  const regPlein = (css.match(/\.dm-pied \.n-bouton\[data-pn-plein\] \{[\s\S]*?\}/) || [''])[0];
  dit(/border-radius: 12px !important/.test(regPlein) && /background: var\(--n-plein\) !important; color: var\(--n-sur-plein\) !important/.test(regPlein) && !/v3-actif/.test(regPlein),
    'le plein du parcours = LE bouton plein de l’app (rayon 12, --n-plein / --n-sur-plein), plus la pilule blanche du v4');
  dit(!/border-radius: (?:1[3-9]|[2-9]\d|\d{3,})px/.test(css.replace(/[^{}]*\.(?:dm-num|dm-coche)\b[^{}]*\{[^}]*\}/g, '')), 'aucune pilule dans le parcours (aucun rayon au-delà de 12, ronds de coche exceptés)');
  dit(!/#(?:ff|f5|e5|d9)[0-9a-f]{4}\b|orange|#c0392b/i.test((css.split('premier lancement')[1] || '')), 'ni orange ni rouge ajouté');

  console.log(`\n${verts} verts, ${rouges} rouges`);
  process.exit(rouges ? 1 : 0);
})();
