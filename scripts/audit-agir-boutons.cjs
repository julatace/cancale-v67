#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « CHAQUE BOUTON D'ACTION PASSE LA PORTE » (1er déc., lot agir-connecte-partout) — node scripts/audit-agir-boutons.cjs
//  Julien : « Je peux agir que si l'extension est connectée dessus. Si elle n'est pas connectée, floute le bouton ou rends-le
//  impossible à appuyer, avec un petit message à côté : l'extension n'est pas connectée, tu ne peux pas agir. »
//
//  1. EXÉCUTE la ligne courte (src/agir/court.js) : chaque raison de la porte a SA famille, aucune n'est « ok », une
//     raison inconnue vaut « pas connectée », une extension trop ancienne n'est jamais dite « pas connectée » (§5) ;
//     les clés `agir.court.*` existent dans les 5 langues, courtes (≤ 6 mots).
//  2. EXÉCUTE `jugerCibles` (src/agir/porte.js) : 50 comptes aux mêmes noms, un seul connecté — un geste sur des cibles
//     toutes déconnectées est refusé, une seule cible connectée suffit, aucune cible = refusé (jamais « ok » par défaut).
//  3. L'INVENTAIRE : chaque bouton d'action de l'app (Vinted, Leboncoin, Vestiaire, eBay, À distance) est nommé ici avec
//     SA porte (le texte qui l'éteint d'avance). Un bouton dont la porte disparaît ⇒ rouge.
//  4. LES DÉPARTS : chaque appel qui fait partir un geste (`ouvrirPanneau(`, `envoyerGeste(`, `envoyerSerie(`,
//     `republierDansApp(`, `agirOuPanneau(`) est compté par fichier ; un appel NEUF non inventorié ⇒ rouge (il faut
//     l'ajouter ici avec la porte de SON bouton).
//  5. La phrase visible d'un bouton éteint est LA ligne courte (`PasConnectee` / `texteCourt`), jamais le paragraphe.
//  `--prouve` : chaque bouton de l'inventaire, porte retirée (copie de src/ dans un dossier temporaire), doit rougir.
//  `AGIR_SRC=<dossier src>` : lancer sur un autre arbre (origin/main : rouge, la ligne courte n'y existe pas).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const SRC = process.env.AGIR_SRC || path.join(RACINE, 'src');

// [nom, fichier, porte (texte exact qui éteint le bouton), remplacement qui RETIRE la porte (la mutation)]
const BOUTONS = [
  // (24 déc., train 7, etiquetage-app) Le N° du vendeur : retirer la photo-étiquette et poser le N° dans le champ choisi passent par
  // `envoyerGeste` seulement si la porte de CE compte dit oui (`agirMaintenant('vinted', a.uid, 'modifier', 'file')`).
  ['Étiquetage : retirer la photo-étiquette', 'etiquetage/EcranEtiquetage.jsx', "if (dp.action === 'retirer' && modifsVisite.current < MODIFS_PAR_VISITE && agirMaintenant('vinted', a.uid, 'modifier', 'file').ok && a.prix)", "if (dp.action === 'retirer' && modifsVisite.current < MODIFS_PAR_VISITE && a.prix)"],
  ['Étiquetage : poser le N° dans le titre ou la description', 'etiquetage/EcranEtiquetage.jsx', "if (valeur && reglage.ou !== 'vrm' && modifsVisite.current < MODIFS_PAR_VISITE && a.prix && agirMaintenant('vinted', a.uid, 'modifier', 'file').ok)", "if (valeur && reglage.ou !== 'vrm' && modifsVisite.current < MODIFS_PAR_VISITE && a.prix)"],
  // (23 déc., intégration IA) « Envoyer avec l'offre de X € » de la réponse proposée : éteint d'avance par la porte de CE compte.
  // (29 déc., revue messages n° 15) les états de l'offre sont une ligne d'état (plus dans le bouton) : la même porte, sur le geste seul.
  ['Réponse proposée : « Envoyer avec l’offre »', 'messages/ReponseProposee.jsx', "onClick={async () => { if (!vOffre.ok) return; await gesteOffre.faire(); }}", "onClick={async () => { await gesteOffre.faire(); }}"],
  ['Réponse proposée : bouton éteint', 'messages/ReponseProposee.jsx', "disabled={!vOffre.ok} onClick", "disabled={false} onClick"],
  // (9 déc., retirer-partout-auto) « Retirer pour moi » de la feuille « Retirée partout » : seulement les annonces que la porte permet.
  ['FeuilleRetrait : « Retirer pour moi »', 'retrait/FeuilleRetrait.jsx', 'return !!agirMaintenant(l.site, l.compte, p.geste, p.par).ok;', 'return true;'],
  ['BoutonAgir (Répondre, offres, contre-offre, faire une offre, Vestiaire, eBay…)', 'agir/Agir.jsx', "onClick={v.ok && !bloque ? onClick : undefined}", 'onClick={onClick}'],
  ['BoutonAgir : la ligne courte', 'agir/Agir.jsx', "raison={v.ok || decrit ? '' : <PasConnectee verdict={v}/>}", "raison={''}"],
  ['BoutonCibles (une sélection)', 'agir/Agir.jsx', "onClick={j.ok ? onClick : undefined} attrs={{ ...attrsPorte(j.verdict, site, geste)", 'onClick={onClick} attrs={{ ...attrsPorte({ ok: true }, site, geste)'],
  ['Composer « Répondre »', 'agir/Agir.jsx', "if (!v.ok) return (\n    <div className=\"vrm-agir-composer vrm-mp-compose vrm-mp-compose-ro\"", "if (false) return (\n    <div className=\"vrm-agir-composer vrm-mp-compose vrm-mp-compose-ro\""],
  ['Publier sur Leboncoin (bouton)', 'agir/Agir.jsx', "onClick={v.ok ? onClick : undefined}>{children}</button>{v.ok || sansRaison ? null : <PasConnectee verdict={v}/>}", 'onClick={onClick}>{children}</button>{null}'],
  ['« … dans l\'extension » (BoutonExtension)', 'BoutonExtension.jsx', "const ouvrir = (e) => { if (e && e.stopPropagation) e.stopPropagation(); if (!v.ok) return;", 'const ouvrir = (e) => { if (e && e.stopPropagation) e.stopPropagation();'],
  ['RangeeExtension', 'BoutonExtension.jsx', "indisponible={!v.ok} raison={phrase}", "indisponible={false} raison={phrase}"],
  ['Annonces : actions Vinted de la sélection', 'ecrans/AnnoncesEgalite.jsx', "if (comptes.length && !j.ok) return refusPorte(j.verdict);", ''],
  ['Annonces : pause Leboncoin', 'ecrans/AnnoncesEgalite.jsx', "return j.ok ? { ok: true } : refusPorte(j.verdict); } });", "return { ok: true }; } });"],
  // (14 déc., republier-main-cote — Julien : « quand tu appuies sur publier, tu choisis avec l'extension ou à la main ») « Republier »
  // (liste du jour, ancien écran, Studio, fiche, Actions) n'est plus éteint d'avance : il ouvre LE CHOIX, et c'est SA voie
  // « Avec l'extension » que la porte éteint (« à la main » ne demande pas l'extension). scripts/audit-republier-choix.cjs.
  // (15 déc., republier-modes) « Avec l'extension » devient « Automatique » : en ligne → brouillon (SA porte `republierBrouillon`
  // en plus) et en ligne → en ligne ; « Valider » un brouillon prêt (src/agir/BrouillonsAValider.jsx) passe la porte du compte.
  ['Choix « Republier » : la voie « Automatique »', 'agir/ChoixRepublier.jsx', "const autoOk = !!(ext && ext.ok && j.ok && peutEnvoyer);", "const autoOk = !!(ext && ext.ok && peutEnvoyer);"],
  ['Choix « Republier » : « Tout de suite » et « Laisser en brouillon »', 'agir/ChoixRepublier.jsx', "const choixOk = autoOk && jC.ok;", 'const choixOk = autoOk;'],
  ['Brouillon prêt : « Valider »', 'agir/BrouillonsAValider.jsx', "const ok = j.ok && !envoye;", 'const ok = !envoye;'],
  ['Choix « Republier » : la ligne courte et le geste', 'agir/ChoixRepublier.jsx', "<PasConnectee verdict={j.verdict}/>", "{null}"],
  // (18 déc., train) la raison de la porte se tait quand le groupe dit déjà la sienne (`gr.raison`) ; la porte, elle, éteint toujours.
  ['Annonces : gestes d\'un article (feuille)', 'natif/ecrans/Annonces.jsx', "indisponible={!!x.porte} raison={x.porte && !gr.raison ? x.porte.raison : ''} onClick={x.porte ? undefined :", "indisponible={false} raison={''} onClick={"],
  ['Annonces : gestes glissés (Baisser, Republier)', 'natif/ecrans/AnnoncesCartes.jsx', "e.stopPropagation(); if (x.porte) return;", 'e.stopPropagation();'],
  ['Republier N (plein)', 'natif/ecrans/RepublierPriorite.jsx', "const refus = j.ok && porte ? porte(j.compte) : null;", 'const refus = null;'],
  ['Republier UNE annonce', 'natif/ecrans/RepublierPriorite.jsx', "onClick={refus ? undefined : onClick}", 'onClick={onClick}'],
  ['Paires qui dorment (Republier, Baisser, Favoris)', 'natif/ecrans/PairesDorment.jsx', "onClick: g.ok ? faire : undefined, indisponible: !g.ok", 'onClick: faire, indisponible: false'],
  // (17 déc., articles-dorment) La SÉRIE d'une sélection (« Baisser N » → `envoyerSerie`) : la barre ne compte que les lignes que
  // la porte permet (`selectionPlan`), et l'écran repasse la porte ligne par ligne avant d'envoyer.
  ['Paires qui dorment : la série d\'une sélection (barre)', 'natif/ecrans/PairesDorment.jsx', "onClick: sel.par[k].length ? () => serie(k) : undefined,\n            indisponible: !sel.par[k].length,", "onClick: () => serie(k),\n            indisponible: false,"],
  ['Paires qui dorment : la série « Baisser N » repasse la porte', 'ecrans/AnnoncesEgalite.jsx', ".filter((l) => jugerPlan(l.site, l.compte, 'baisser', 'file').ok);", ';'],
  ['Offres sans réponse (rangée)', 'natif/ecrans/OffresSansReponse.jsx', "onClick={onOuvrir && !refus ? () => onOuvrir(l) : null}", 'onClick={onOuvrir ? () => onOuvrir(l) : null}'],
  ['À relancer (rangée)', 'natif/ecrans/RelancesVentes.jsx', "onClick={refus ? undefined : () => onRelancer && onRelancer(c.uid)}", 'onClick={() => onRelancer && onRelancer(c.uid)}'],
  ['Annonces : « Baisser à X € » (baisses proposées)', 'natif/ecrans/BaissesProposees.jsx', "onClick={v.ok ? () => onBaisser(p) : undefined}", 'onClick={() => onBaisser(p)}'],
  ['Annonces : « Baisser à X € » jugé par la porte', 'ecrans/AnnoncesEgalite.jsx', "juger={jugerBaisse} texteRaison={texteCourt}", 'texteRaison={texteCourt}'],
  // (22 déc., concurrents-vinted) Supprimer plusieurs annonces : chaque annonce repasse la porte de la file ; « Remettre en vente »
  // un retour : le toucher n'existe que si la porte `remettre` l'ouvre (sinon l'accompagnement d'avant).
  // (23 déc., train ext 17) « Garder celle-ci » d'une photo en double : LA porte avant d'ouvrir le panneau sur l'autre annonce.
  ['Annonces : « Garder celle-ci » (photo en double) par la porte', 'ecrans/AnnoncesEgalite.jsx', "if (!j.ok) { toast(texteCourt(j) || tr('agir.raison.lecture'), 'err'); return; }", ''],
  // (23 déc., ext 5.78x `lots`) « Envoyer le lot » : le bouton éteint d'avance par la porte (file `lot`), SA confirmation ensuite.
  ['Lots groupés : « Envoyer » éteint par la porte', 'lotsGroupes/LotsGroupes.jsx', "onEnvoyer={porte.ok ? () => envoyer(g) : undefined}", 'onEnvoyer={() => envoyer(g)}'],
  ['Annonces : supprimer plusieurs (chaque annonce par la porte)', 'ecrans/AnnoncesEgalite.jsx', "const cibles = toutes.filter((c) => agirMaintenant('vinted', c.compte, 'supprimer', 'file').ok);", 'const cibles = toutes;'],
  ['Retours : « Remettre en vente » en un toucher', 'ecrans/Comptabilite.jsx', "return j.ok && agirMaintenantC('vinted', j.uid, 'remettre', 'file').ok ? j : null;", 'return j.ok ? j : null;'],
  ['Ancien écran : gestes d\'une paire qui dort', 'ecrans/Comptabilite.jsx', "const porteNon = vP && !vP.ok ? vP : null;", 'const porteNon = null;'],
  ['Ancien écran : offres sans réponse', 'ecrans/Comptabilite.jsx', "porte={porteOffreSR}", ''],
  ['Ancien écran : actions de la sélection', 'ecrans/Comptabilite.jsx', "actions={jugees(cibles)}", 'actions={actions}'],
  ['Ma journée : supprimer de Leboncoin', 'ecrans/Comptabilite.jsx', "disabled={!!lbcSupprEnVol || !jgL.ok}", 'disabled={!!lbcSupprEnVol}'],
  ['Studio : Baisser', 'ecrans/Comptabilite.jsx', "onClick={jB.ok ? baisser : undefined}", 'onClick={baisser}'],
  // (6 déc., favoris-depuis-vrm) Le pilote des favoris : envoyer, pause, reprendre, arrêter, relancer — permis seulement quand la porte dit oui.
  // (1er janv. 2027) « Tout est conforme » d'un achat : la feuille de confirmation ne s'ouvre que porte ouverte.
  ['Achat : « Tout est conforme »', 'agir/ConfirmerAchat.jsx', '{ouverte && v.ok ? <Feuille', '{ouverte ? <Feuille'],
  ['Favoris pilotés depuis VRM', 'favorisPilote/pilote.js', "const ok = !!(porte && porte.ok);", 'const ok = true;'],
  ['Ventes : À relancer (porte passée)', 'ecrans/Comptabilite.jsx', "porte={(uid) => { const v = agirMaintenantC('vinted'", "porteX={(uid) => { const v = agirMaintenantC('vinted'"],
  // (15 déc., relier-en-vente) Après SON lien vers un article vendu : « Supprimer l'annonce Leboncoin / eBay » du parcours
  // (App.jsx `ACTIONS_LIAISON.supprimerAnnonce` ⇒ `supprimerLbcAgir`, panneau sinon) — la porte du compte de CETTE annonce.
  ['Relier : supprimer l\'annonce d\'un article vendu', 'LiaisonSites.jsx', "const ok = !site || j.ok;", 'const ok = true;'],
  ['Leboncoin : Supprimer', 'AnnoncesLeboncoin.jsx', "onClick={j.ok?()=>onSupprimer(", 'onClick={(()=>onSupprimer('],
  // (18 déc., train, #2259) + « En file » lu dans la file : déjà en file ⇒ éteint aussi ; la porte (`vP.ok`) reste.
  ['Publier ailleurs : Leboncoin / Vestiaire', 'PublierAilleurs.jsx', "const bloque = c.manques.some((m) => m.bloque) || !vP.ok || !!c.enFile;", 'const bloque = c.manques.some((m) => m.bloque) || !!c.enFile;'],
  // (18 déc., train, #2181) Actions groupées : chaque article coché passe la porte (`agirMaintenant`, au nom du compte de SON annonce) ;
  // « Lancer » n'envoie que les commandes des articles admis (`envoyerSerie` ×2 : baisser, masquer).
  ['Actions groupées : Baisser · Masquer', 'agir/ActionsGroupees.jsx', "const juger = (site, compte, geste) => agirMaintenant(site, compte, geste, 'file');", "const juger = () => ({ ok: true });"],
  // (23 déc., train ext 16, ext. 5.778 `pausetout`) « Tout mettre en pause » / « Reprendre » de Mes comptes : UNE commande par la porte
  // (`BoutonAgir`, geste pauseTout, par la file) — éteinte et dite si l'extension de ce compte ne le sait pas.
  ['Mes comptes : Tout mettre en pause · Reprendre', 'agir/PauseTout.jsx', '<BoutonAgir site="vinted" compte={compte} geste="pauseTout" par="file"', '<button type="button" data-compte={compte}'],
  ['Sneakers : lien du panneau', 'sneakers/FeuilleSneakers.jsx', "<BoutonCibles key={x.site + x.compte}", '<Bouton key={x.site + x.compte}'],
  ['Prix partout : la rangée du panneau', 'PrixPartout.jsx', "onClick={vP.ok ? () => ouvrirPanneau(cible) : undefined}", 'onClick={() => ouvrirPanneau(cible)}'],
  ['Messages eBay : Envoyer', 'ecrans/FilsTous.jsx', '<BoutonAgir site="ebay"', '<BoutonNatif site="ebay"'],
  ['eBay : Modifier l\'annonce', 'ecrans/Ebay.jsx', "disabled={supprimee || !vE.ok}", 'disabled={supprimee}'],
  ['eBay : Faire une offre', 'ecrans/Ebay.jsx', "data-offre-ouvrir={it.itemId} disabled={!vE.ok}", 'data-offre-ouvrir={it.itemId} disabled={false}'],
  // (23 déc., vinted-ebay-archi) « Supprimer d'eBay » n'est plus rendu sur une annonce supprimée (fiche à un état) : sa porte est `!vE.ok`.
  ['eBay : Supprimer d\'eBay', 'ecrans/Ebay.jsx', "data-ebay-supprimer={it.itemId} disabled={saving || !vE.ok}", 'data-ebay-supprimer={it.itemId} disabled={saving}'],
  ['À distance : Accepter', 'aDistance/EcranADistance.jsx', "{...pDist(vAcc)}", ''],
  ['À distance : Refuser', 'aDistance/EcranADistance.jsx', "{...pDist(vRef)}", ''],
  ['À distance : Contre-offre', 'aDistance/EcranADistance.jsx', "{...pDist(vCon)}", ''],
  ['À distance : Répondre', 'aDistance/EcranADistance.jsx', "{...pDist(vRep, site, 'repondre', !texte.trim())}", "indisponible={!texte.trim()}"],
  ['À distance : Prix', 'aDistance/EcranADistance.jsx', "onClick={vPx.ok ? () => setPrixOuvert(true) : undefined}", 'onClick={() => setPrixOuvert(true)}'],
  ['À distance : Masquer', 'aDistance/EcranADistance.jsx', "onClick={vMq.ok ? masquer : undefined}", 'onClick={masquer}'],
  ['À distance : Republier', 'aDistance/EcranADistance.jsx', "onClick={republier} indisponible={!vRp.ok}", 'onClick={republier} indisponible={false}'],
  ['À distance : Bordereau', 'aDistance/EcranADistance.jsx', "{...pDist(vBd)}", ''],
  // (3 déc., train) « Supprimer sur Vinted » de Republier à la main (main, 2 déc.) : la voie « tout de suite » (envoyerGeste)
  // seulement si la porte de CE compte dit oui, sinon différée (file, sa confirmation « sans retour » dans les deux cas).
  // (5 déc., fin-1569) « Partout » (main, 3 déc.) : la feuille d'un geste montre UNE rangée par site ; une case que la porte
  // de CE compte refuse est éteinte (`celluleGeste` → « eteint »), sans onClick, avec SA ligne courte.
  ['Partout : la rangée d\'un site dans la feuille d\'un geste', 'GestesPartout.jsx', "if (c.sorte === 'eteint') return <Rangee", "if (false) return <Rangee"],
  // (7 déc., #1843) « Modifier les articles » : seules partent les annonces dont la porte de CE compte (file) dit oui ;
  // « Enregistrer » est éteint, avec sa raison, quand aucune ne le peut.
  ['Modifier les articles : Enregistrer', 'agir/ModifierAnnonces.jsx', "const partent = lignes.filter((x) => x.v.ok && x.ch.args && !x.ch.erreur);", "const partent = lignes.filter((x) => x.ch.args && !x.ch.erreur);"],
  ['Republier à la main : supprimer maintenant', 'republierMain.js', "return porte && porte.ok === true ? 'ext' : 'differe';", "return 'ext';"],
  // (9 déc., mode-vacances) « Mode vacances partout » : le départ et le retour n'envoient au nom d'un compte Vinted que si la
  // porte de CE compte (file) dit oui ; la rangée « Mettre en vacances » d'un compte est éteinte sinon.
  ['Mode vacances partout : départ Vinted', 'vacances/VacancesPartout.jsx', "porteOk: agirMaintenant('vinted', uid, 'vacances', 'file').ok", 'porteOk: true'],
  ['Mode vacances partout : retour Vinted', 'vacances/VacancesPartout.jsx', "if (!agirMaintenant('vinted', uid, 'vacances', 'file').ok) continue;", ''],
  // (11 déc., decisions-expliquees — décision de Julien) « Annuler » d'une annonce masquée, dans l'île du haut : éteint (raison dite) si la porte dit non.
  ['Île « VRM a décidé » : « Annuler » (remettre en vue)', 'decisions/DecisionsPorte.jsx', 'return v.ok ? { ok: true, faire } : { ok: false, faire, court: texteCourt(v), long: texteRaison(v) };', 'return { ok: true, faire };'],
  ['Mode vacances partout : un compte', 'vacances/VacancesPartout.jsx', 'onClick={v.ok ? () => onEnvoyer(uid) : undefined}', 'onClick={() => onEnvoyer(uid)}'],
  // (23 déc., train ext 15) La relance des favoris au retour des vacances n'envoie au nom d'un compte que si la porte dit oui.
  ['Mode vacances partout : relance des favoris au retour', 'vacances/VacancesPartout.jsx', ".filter((u) => !_relanceEnVol.has(u) && agirMaintenant('vinted', u, 'favoris', 'file').ok)", '.filter((u) => !_relanceEnVol.has(u))'],
  // (11 déc., echecs-rassurants) La bulle du robot après un geste raté : « Reprendre » / « Réessayer » rouvre le panneau de
  // l'extension SEULEMENT si la porte (par le panneau) dit oui ; sinon bouton éteint et la ligne courte (« Connecter » excepté).
  // (24 déc., ile-en-haut) Le retour passe par l'ÎLE (`ileDesRetours`) : le geste est `eteint` (aucun départ) tant que la porte dit non,
  // sa raison courte à côté ; la porte est lue par retour (`VerdictRetour`).
  ['Île du retour : Reprendre / Réessayer', 'retourAction/RetoursAction.jsx', "eteint: !libre, raison: libre ? '' : (verdict && verdict.court) || ''", "eteint: false, raison: ''"],
  ['Île du retour : la porte', 'retourAction/RetoursAction.jsx', "const libre = x.r.geste === 'connecter' || !!(verdict && verdict.ok);", 'const libre = true;'],
  ['Île du retour : la porte lue par retour', 'retourAction/RetoursAction.jsx', "const ok = r.geste === 'connecter' || !!(v && v.ok);", 'const ok = true;'],
  // (22 déc., cloud-annonces) « Remettre en vente » du Cloud : envoyé seulement si la porte de CE compte dit oui.
  ['Cloud : « Remettre en vente »', 'cloud/FeuilleCloud.jsx', 'const ok = j.ok && !envoi;', 'const ok = !envoi;'],
  // (24 déc., propositions-101 G10) « Remettre X € » d'un prix à vérifier : BoutonAgir (porte de CE compte, geste modifier par la file), SA confirmation d'abord.
  ['Prix à vérifier : « Remettre X € »', 'PrixAVerifier.jsx', '<BoutonAgir site="vinted" compte={x.uid} geste="modifier" par="file" taille="compact" bloque={!!envoyes[x.id]} onClick={() => remettre(x)}', '<button type="button" onClick={() => remettre(x)}'],
  // (28 déc., controle-ebay) « Vinted ≠ eBay » : corriger le côté Vinted n'envoie la commande `modifier` (file) que si la porte
  // de CE compte dit oui ; sinon la ligne dit SA raison et rien ne part.
  ['eBay contrôle : corriger le côté Vinted', 'ebay/ControleEbay.jsx', "if (!v || !v.ok) { setIssues((o) => ({ ...o, [k]: { err: v && v.cle ? tr(v.cle, v.vars || {}) : '—' } })); return; }", ''],
];
// Les départs comptés par fichier (src/agir/porte.js et src/ouvrirPanneau.js, qui les DÉFINISSENT, sont hors compte). Un appel
// neuf ⇒ ce nombre change ⇒ rouge : inventorier son bouton (BOUTONS) puis mettre le compte à jour.
const DEPARTS = {
  'agir/ConfirmerAchat.jsx': 1,   /* (1er janv. 2027) « Tout est conforme » : porte de CE compte (`achatConfirmer`), SA confirmation */
  'etiquetage/EcranEtiquetage.jsx': 2,   /* (24 déc.) le N° du vendeur : retirer la photo-étiquette, poser le N° (porte de CE compte) */
  'AimesVestiaire.jsx': 1, 'App.jsx': 3,   /* (29 déc., revue Menu) « Automatismes » du Menu ouvre l'écran de l'app : plus de départ dans EcransRares */ 'GestesPartout.jsx': 5, 'BoutonExtension.jsx': 2, 'OffresVestiaire.jsx': 2, 'PrixPartout.jsx': 3, 'agir/Agir.jsx': 13, 'agir/BaisseSerie.jsx': 1, 'agir/ModifierAnnonces.jsx': 1, 'agir/BrouillonsAValider.jsx': 1,
  'ecrans/AnnoncesEgalite.jsx': 9,   /* (23 déc.) « Garder celle-ci » (photo en double) ouvre le panneau, porte d'abord */   /* (22 déc.) supprimer plusieurs annonces, une à une */   /* (17 déc.) la série « Baisser N » des articles qui dorment */ 'ecrans/GestesDifferes.js': 1,   /* (17 déc., demarrage-leger) « Retirer partout » (retirerUnSiteRA) déplacé d'App.jsx tel quel */ 'ecrans/Comptabilite.jsx': 13,   /* (22 déc.) « Remettre en vente » un retour */   /* (14 déc.) « Republier » : le choix (src/agir/ChoixRepublier.jsx) ; (17 déc.) + `envoyer` de la feuille (republierDansApp, la porte) */ 'ecrans/Feuilles2.jsx': 2, 'ecrans/Leboncoin.jsx': 3, 'ecrans/Reglages.jsx': 1, 'retrait/FeuilleRetrait.jsx': 1,
  'facturePro/EnvoiConversation.jsx': 1, 'messages/ReponseProposee.jsx': 1,   /* (23 déc.) « Envoyer avec l'offre » ; (28 déc.) UN appel, donné à src/messages/offrePuisMessage.js : l'offre, puis le message une fois l'offre faite */ 'favorisPilote/ProgrammesFond.jsx': 1,   /* (28 déc.) SON programme déjà confirmé (« Programmer »), la même porte `peutAgir` */ 'agir/ActionsGroupees.jsx': 2, 'agir/PauseTout.jsx': 1, 'lotsGroupes/LotsGroupes.jsx': 1,   /* (23 déc.) « Envoyer le lot » (envoyerGeste, la porte) */   /* (23 déc.) Tout mettre en pause · Reprendre (envoyerGeste, la porte) */ 'favorisPilote/PiloteFavoris.jsx': 2, 'sneakers/FeuilleSneakers.jsx': 1,
  'vacances/VacancesPartout.jsx': 4, 'retourAction/RetoursAction.jsx': 1, 'decisions/DecisionsPorte.jsx': 1, 'cloud/FeuilleCloud.jsx': 1,
  'ebay/ControleEbay.jsx': 1,   /* (28 déc.) « Vinted ≠ eBay » : corriger le côté Vinted (porte de CE compte, file) */
  'PrixAVerifier.jsx': 1,   /* (24 déc.) « Remettre X € » d'un prix à vérifier (BoutonAgir, confirmé) */
};
const RE_DEPART = /\b(ouvrirPanneau|envoyerGeste|envoyerSerie|republierDansApp|agirOuPanneau)[A-Z]?\(/g;   // un alias d'import (`envoyerGesteC`) compte aussi

if (process.argv.includes('--prouve')) {
  const base = spawnSync(process.execPath, [__filename], { encoding: 'utf8' });
  let rate = base.status === 0 ? 0 : 1;
  console.log(`${base.status === 0 ? '✅' : '❌'} code tel quel : ${base.status === 0 ? 'vert' : 'ROUGE\n' + base.stdout.split('\n').filter((l) => l.includes('❌')).join('\n')}`);
  const tmp = fs.mkdtempSync(path.join(RACINE, '.agir-boutons-mut-'));
  try {
    const dst = path.join(tmp, 'src');
    fs.cpSync(path.join(RACINE, 'src'), dst, { recursive: true });
    for (const [nom, fic, a, b] of BOUTONS) {
      const f = path.join(dst, fic); const s0 = fs.readFileSync(f, 'utf8');
      if (!s0.includes(a)) { console.log(`❌ mutation « ${nom} » : porte introuvable`); rate++; continue; }
      fs.writeFileSync(f, s0.replace(a, b));
      const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, AGIR_SRC: dst } });
      fs.writeFileSync(f, s0);
      const rouges = String(r.stdout).split('\n').filter((l) => l.includes('❌'));
      const bon = r.status !== 0 && rouges.length > 0; if (!bon) rate++;
      console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » (porte retirée) : ${bon ? 'rouge — ' + rouges[0].trim().slice(0, 140) : 'RESTE VERTE'}`);
    }
    // Un départ neuf sans bouton inventorié : rouge.
    const f = path.join(dst, 'ecrans/FilsTous.jsx'); const s0 = fs.readFileSync(f, 'utf8');
    fs.writeFileSync(f, s0 + "\nexport const _neuf = () => ouvrirPanneau({ site: 'vinted', page: 'prix' });\n");
    const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, AGIR_SRC: dst } });
    const bon = r.status !== 0; if (!bon) rate++;
    console.log(`${bon ? '✅' : '❌'} mutation « départ neuf non inventorié » : ${bon ? 'rouge' : 'RESTE VERTE'}`);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  process.exit(rate ? 1 : 0);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 300) : '')); };
const lire = (rel) => { try { return fs.readFileSync(path.join(SRC, rel), 'utf8'); } catch (_) { return ''; } };
// Commentaires retirés (§6.4) : une porte écrite en commentaire n'éteint rien.
const sansCommentaires = (s) => s.replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

(async () => {
  // ── 1. La ligne courte ──────────────────────────────────────────────────────────────────────────────────────────────
  let K = null;
  try { K = await import(path.join(SRC, 'agir', 'court.js')); } catch (e) { dit(false, 'la ligne courte existe (src/agir/court.js)', e && e.message); }
  const raisons = [...new Set([...lire('i18n/langues/fr/agir.js').matchAll(/"agir\.raison\.([^"]+)"/g)].map((m) => m[1]))];
  if (K) {
    const sans = raisons.filter((r) => !K.familleCourte({ ok: false, raison: r }));
    dit(raisons.length > 20 && !sans.length, `chaque raison de la porte (${raisons.length}) a sa ligne courte`, sans.join(', '));
    dit(K.familleCourte({ ok: true }) === '' && K.cleCourte({ ok: true }) === '', 'un geste permis n\'a aucune ligne');
    dit(K.familleCourte({ ok: false, raison: 'inconnue-xyz' }) === 'connexion' && K.familleCourte(null) === '', 'une raison inconnue vaut « pas connectée » (jamais « ok »)');
    const fam = (r) => K.familleCourte({ ok: false, raison: r });
    dit(['aucune', 'pas-ouvert', 'autre-compte', 'ici-absente'].every((r) => fam(r) === 'connexion'), 'pas d\'onglet sur ce compte ⇒ « Extension pas connectée sur ce compte »');
    dit(fam('retard') === 'maj' && fam('depassee') === 'maj' && fam('lecture') === 'lecture' && fam('captcha') === 'pause' && fam('ebay-jeton') === 'ebay',
      'jamais un mensonge : trop ancienne ⇒ « à mettre à jour », lecture ⇒ « vérification », captcha ⇒ « en pause », eBay ⇒ « eBay pas connecté »');
    for (const l of ['fr', 'en', 'es', 'it', 'de']) {
      const s = lire(`i18n/langues/${l}/agir.js`);
      const manque = K.FAMILLES_COURTES.filter((f) => !new RegExp(`"agir\\.court\\.${f}":\\s*"[^"]+"`).test(s));
      const longues = [...s.matchAll(/"agir\.court\.[^"]+":\s*"([^"]+)"/g)].map((m) => m[1]).filter((t) => t.split(/\s+/).length > 6);
      dit(!manque.length && !longues.length, `${l} : les lignes courtes existent et tiennent en 6 mots`, [...manque, ...longues].join(' · '));
    }
    const fr = lire('i18n/langues/fr/agir.js');
    dit(/"agir\.court\.connexion":\s*"Extension pas connectée sur ce compte"/.test(fr), 'fr : « Extension pas connectée sur ce compte » (les mots de Julien)');
  }

  // ── 2. jugerCibles : 50 comptes aux mêmes noms, un seul connecté ──────────────────────────────────────────────────────
  try {
    const Porte = await import(path.join(SRC, 'agir', 'porte.js'));
    const T = Date.now(); const MOI = '0f0e0d0c-0000-4000-8000-000000000001';
    const UIDS = Array.from({ length: 50 }, (_, i) => String(52000001 + i)); const A = UIDS[0];
    const caps = { messagerie: '5.135.0', republierpage: '5.277.0', baisseprix: '5.336.0', masquercarte: '5.409.0', favoris: '5.217.0', adistance: '5.436.0', agirtout: '5.450.0', favorisdistance: '5.453.1', commande: '5.129.0', lbcsupprime: '5.291.0', lbcinterface: '5.416.0' };
    Porte.poserFaitsAgir({ maintenant: T, attendue: '5.453.1', capacites: caps, telephone: false, brancheEnCours: false, moi: { id: MOI, email: 'x@y.z' },
      ext: { present: true, appelsFinis: true, installeeIci: true, version: '5.453.1', plusieurs: [], perime: false, etat: { ok: true, vrm: { connecte: true, user_id: MOI, email: 'x@y.z' }, vinted: { uid: A, login: 'boutique' }, ici: { appareil: 'aaaaaaaaaaaaaaaa' } } },
      presences: [{ id: 'aaaaaaaaaaaaaaaa', atMs: T - 20000, allume: true, ver: '5.453.1', nav: 'chrome', sys: 'mac', comptes: [{ site: 'vinted', id: A, nom: 'boutique' }] }],
      appareils: [], toutArrete: null, ebay: {}, noms: { vinted: Object.fromEntries(UIDS.map((u) => [u, 'boutique'])) } });
    const autres = UIDS.slice(1).map((u) => ({ site: 'vinted', compte: u }));
    const gestes = ['republier', 'baisser', 'masquer', 'repondre', 'offre', 'favoris'];
    const libres = gestes.filter((g) => Porte.jugerCibles(autres, g).ok);
    dit(!libres.length, '49 comptes déconnectés aux mêmes noms : chaque geste est refusé d\'avance', libres.join(', '));
    const refuse = Porte.jugerCibles(autres, 'republier');
    dit(refuse.verdict && refuse.verdict.raison && K && K.familleCourte(refuse.verdict) === 'connexion', 'le refus dit « Extension pas connectée sur ce compte »', refuse.verdict && refuse.verdict.raison);
    dit(Porte.jugerCibles([...autres, { site: 'vinted', compte: A }], 'republier').ok, 'une sélection qui contient le compte connecté : le geste est permis');
    dit(!Porte.jugerCibles([], 'republier').ok && !Porte.jugerCibles([{ site: 'vinted', compte: '' }], 'republier').ok, 'aucune cible (ou compte inconnu) : refusé, jamais « ok » par défaut');
    Porte.poserFaitsAgir(null);
    dit(!Porte.jugerCibles([{ site: 'vinted', compte: A }], 'republier').ok, 'faits pas encore posés (« pas su ») : refusé');
  } catch (e) { dit(false, 'jugerCibles s\'exécute (src/agir/porte.js)', e && e.message); }

  // ── 3. L'inventaire ────────────────────────────────────────────────────────────────────────────────────────────────
  const cache = {};
  const src = (f) => (cache[f] != null ? cache[f] : (cache[f] = sansCommentaires(lire(f))));
  for (const [nom, fic, porte] of BOUTONS) dit(src(fic).includes(porte), `${nom} : éteint d'avance par la porte (${fic})`, 'porte introuvable : « ' + porte.slice(0, 90) + ' »');
  // Chaque porte d'un bouton qui DIT sa raison montre la ligne courte, pas le paragraphe.
  const AG = src('agir/Agir.jsx'), BE = src('BoutonExtension.jsx');
  dit(/export function PasConnectee\(/.test(AG) && /data-agir-pc=\{familleCourte\(v\)\}/.test(AG), '`PasConnectee` : LE composant de la ligne courte (data-agir-pc)');
  dit(/raison=\{sansRaison \? '' : <PasConnectee verdict=\{v\}\/>\}/.test(BE) && /<PasConnectee verdict=\{v\}\/>\}<\/span>;/.test(BE), 'BoutonExtension : la ligne courte, la phrase longue en infobulle');
  dit(!/raison=\{[^}]*texteRaison\(v\)/.test(AG) && !/raison=\{[^}]*texteRaison\(v\)/.test(BE), 'aucun bouton de la porte ne montre le paragraphe (`texteRaison`) comme raison visible');

  // ── 4. Les départs ─────────────────────────────────────────────────────────────────────────────────────────────────
  const marcher = (d, out = []) => { for (const x of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, x.name); if (x.isDirectory()) { if (x.name !== 'i18n') marcher(p, out); } else if (/\.(jsx?|mjs)$/.test(x.name)) out.push(p); } return out; };
  const comptes = {};
  for (const p of marcher(SRC)) {
    const rel = path.relative(SRC, p).split(path.sep).join('/');
    if (rel === 'agir/porte.js' || rel === 'ouvrirPanneau.js') continue;
    const s = sansCommentaires(fs.readFileSync(p, 'utf8')).replace(/(export )?(async )?function (ouvrirPanneau|envoyerGeste|envoyerSerie|republierDansApp|agirOuPanneau)[A-Z]?\(/g, '');
    const n = (s.match(RE_DEPART) || []).length;
    if (n || DEPARTS[rel] != null) comptes[rel] = n;
  }
  const ecarts = Object.keys({ ...comptes, ...DEPARTS }).filter((f) => (comptes[f] || 0) !== (DEPARTS[f] || 0)).map((f) => `${f} : ${comptes[f] || 0} (inventaire : ${DEPARTS[f] || 0})`);
  dit(!ecarts.length, 'chaque départ d\'un geste (panneau, file) est inventorié — un appel neuf demande SON bouton gardé', ecarts.join(' · '));

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
