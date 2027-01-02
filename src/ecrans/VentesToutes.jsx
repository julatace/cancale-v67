// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { useHeureDonnees } from '../heureDonnees.js';
import { tsLigne } from '../abonnement/offresApp.js';   // (20 déc.) la date d'une vente, pour l'aperçu d'un ancien abonné (nette avant sa fin)
import { cibleRangVente } from '../cibleNotif.js';   // (31 déc., v19) une notification ouvre SA vente
import { filtreVentesVersStatuts, statutsVersFiltreVentes, FILTRE_VENTES_DEFAUT } from '../repriseSynchro.js';
import { souvenir, retenir } from '../memoireEcrans.js';
import { motEtatVente, categorieVente } from '../ventesEcran.js';
import { statutEnLitige } from '../litiges.js';   // (27 déc.) la case « Litiges »
import React from 'react';
import { versionMemoire } from '../versionDonnees.js';
import { retourParTransaction } from '../retoursStock.js';
// (29 déc., revue « ventes ») une vente dont la TRANSACTION dit le retour (440 — la règle des retours, src/retoursStock.js) est un retour,
// même remboursée ensuite : rangée dans « Retours », jamais dans « Annulées » (src/ventesAnnulees.js `R.retourVinted`).
const retourVintedTxn = (o) => retourParTransaction(o, etatTxn);
// (29 déc., revue « ventes ») le dernier état des factures Pro (par vendeur) : la colonne Facture ne s'insère plus en retard à chaque visite.
const PRO_F_DERNIER = { qui: null, v: null };
import { formaterMontantEbay } from '../montantsEbay.js';
import { prendreVue, enTeteSession } from '../App.jsx';   // (8 déc.) départs et ventes « à vérifier » publiés (src/departVente.js)
import { montant } from '../format.js';
import { L, PAS_SU } from '../libelles.js';
import { AccVide } from '../ui/Accompagne.jsx';
import { vcVenteAnnulee, numVcVente, montantRecuVc, dateVenteVc, dateVersementVc, departsVc } from '../../api/_lib/vestiaire-regle.js';
import { compteDeVente } from '../../api/_lib/comptes-exclus.js';
import { lienCommande as lienCommandeMarche } from '../../api/_lib/ebay-marches-table.js';
import { photoArticle, photosVenteVintedCandidates } from '../photosArticles.js';
import { ouExtensionIci } from '../navigateurExtension.js';
import { signaturePlan, reglePlanCourante } from '../abonnement/planVentes.js';
import { venteAutreHorsPlan } from '../../api/_lib/plan-regle.js';
import { VentesAutresHorsPlan } from '../abonnement/PlansSoloPro.jsx';
import { LogoTransporteur } from '../PastilleTransporteur.jsx';
import { transporteurDuColis } from '../transporteursVisuels.js';
import { ordreRecent, nbSansDate, debutSansDate } from '../ordreRecent.js';
import { ouvrirLigne, fermerLigne, lireLigne, attrsFicheLigne, abonner, ligneOuverte } from '../ficheLigne.js';
import { ParcoursEnvoi } from '../SuiviEnvoi.jsx';   // (31 déc., v19-ventes)
import DansFiche from '../DansFiche.jsx';
import { LiensVente } from '../natif/ecrans/liensVente.jsx';   // (31 déc.) « Annonce » et « Achat » dans la fiche d'une vente de « Toutes »
import { LogoSite } from '../SelecteurSites.jsx';
import { LogoSite as LogoSiteN } from '../natif/LogoSite.jsx';   // (10 déc. après-midi) le logo de la colonne Site du tableau (le même que À envoyer)
import { nomCompteVente, identiteCompteVente } from '../plateformes.js';
import * as Natif from '../natif/index.js';
import { usePasLus, useFiltreSites, useFiltreComptes, CachesParFiltre } from '../natif/FiltrePlateformes.jsx';
import { TOUTES as TOUTES_PLATEFORMES, optionsSites, sitesEffectifs, filtrerSites, optionsComptes, comptesEffectifs, filtrerComptes } from '../filtrePlateforme.js';
import { tr, date as dateLoc, localeCourante } from '../i18n/index.js';
import { useMontreesVentes } from '../litiges/montresVentes.js';
import { useSommes } from '../abonnement/ChiffreFerme.jsx';
import { DEPS_COMPTA_ART, BoutonImprimerVc, AUTH, etatTxn, Bouton, C, CelluleFactureVente, DEPS_FACTURE, Icon, LigneSansDate, NET_VENTES, PhotoVinted, RELIER_VENTES, SUPABASE_URL, VentesTableau, aLaDemande, aLaDemandeDiscret, classifyOrderStatus, commandeEbayEngagee, compteEcarte, compteVenteEbay, compteVenteLbc, departsCarte, etapeVente, extractBrand, fetchEmailBordereaux, ilYaCourt, lbcAnnulee, lbcFinalisee, lireDatesLbc, load, marcheEbayDeRef, montantCommandeLu, montantRecuEbay, nomCompteEbay, numLigneEbay, numeroLbcIdentite, numerosVcEffectifs, sbAuth, useAnnuaireLbc, useVcLocal, useVueSession, useVentesVestiaireBrut, ventesVcDeMemo } from '../App.jsx';
import { ParcoursAuthenticite } from '../ebay/AuthenticiteEbay.jsx';
import { VentePerso } from '../comptaJuste/ComptaJuste.jsx';   // (24 déc., compta-restes, 165) « Affaire personnelle » aussi pour eBay et Leboncoin   // (9 déc., ebay-europe) vendue → authentificateur → acheteur, lu dans la commande

// ⟦← App.jsx #2⟧
// ⟦→ ecrans/FichePaire.jsx #2⟧
import { etatVenteVc } from '../etatVenteVc.js';   // (15 nov.) l'état d'une vente Vestiaire en mots (jamais « IN_PROGRESS »)
import { texteEtatVc } from '../etatVenteVcTexte.js';
// ⟦← App.jsx #3⟧
import { photoVentePubliee, useVersionPhotosVentes } from "../ventes/photosVentesPub.js";
import { PLATEFORMES_BIENTOT_PUBLIC, estBientotIci } from "../plateformesOuvertesApp.js";
import { numeroVentePublie, useVersionNumerosVentes } from "../ventes/numerosVentesPub.js";   // (15 déc., ventes-iphone) le N° de chaque vente Vinted
// ⟦← App.jsx #4⟧
import { transporteurDeVente, quandEnvoye, rangerEnvoyes, filtresTransporteurs, filtrerEnvoyes, nomEnvoye, INCONNU as TRANSP_INCONNU, raisonInconnu, compterRaisons, libelleTransp, transporteurDeLigne, transporteurParTx, txDeLigne, tuilesTransporteursConnus, pourquoiSansTransporteur, resumePasLus } from "../colisEnvoyes.js";
import { ventesAnnulees } from "../ventesAnnulees.js";   // (22 nov.) les ventes annulées, toutes plateformes : UNE règle
import { etatCommandeEbay } from "../../api/_lib/ebay-etat-commande.js";
// ⟦← App.jsx #5⟧
import BandeTerminees from "../ventes/BandeTerminees.jsx";   // (31 déc., v19-ventes) les chiffres de « Terminées »
import { avecReception, calculerBande, debutPeriode, dansPeriode, periodeVoisine, situer } from "../ventes/bandeTerminees.js";
import { usePeriodeVue, choisirPeriode } from "../ventes/periodeVue.js";
import SousVente, { TitreVente } from "../ventes/SousVente.jsx";
import { useLotsVentes } from '../ventes/lotsVentes.js';
import { PileLot, TitreLot } from '../natif/ArticlesLot.jsx';   // (1er janv. 2027) un lot : ses photos, ses deux articles
import { useRetoursSuivis, nombreRetours } from '../ventes/retoursSuivisSites.js';
import { useLitigesEbay, avecLitiges, LitigesEbayAVoir } from '../ventes/litigesEbayVides.jsx';
import { useCartesRetours, useReclamationsVues, filtresDeLaDerniereFois } from '../ventes/cartesRetours.js';
import { gardeFiltre } from '../ventes/SelonFiltreVentes.jsx';
import { publierNombresListeVentes } from "../ventes/nombresListeVentes.js";
import { quatreCases, caseVente } from "../ventes/quatreCases.js";   // (10 déc. après-midi) les quatre cases de Ventes : UNE règle

// ⟦← App.jsx #1⟧
// (21 nov., ventes-lisibles) Terminées au téléphone : la rangée native de Ventes (vignette 64, titre entier, l'achat en un toucher).
import { ListeGroupee, LigneListe } from '../natif/v3.jsx';   // (10 déc., bugs iPhone) la liste du téléphone en rangées v4
import { titreTaille } from '../natif/v4.jsx';
import { AttenteSuite } from '../Squelette.jsx';   // (27 déc.) la liste qui se lit garde la forme du démarrage, à sa place
const FiltreSeulVentes = aLaDemandeDiscret(() => import('../natif/ecrans/VentesTableau.jsx').then((m) => ({ default: m.FiltreSeul })));
// ⟦← App.jsx #6⟧
// (1er déc., « Vestiaire nickel », repris le 5 déc. — #1576) Le tout des ventes Vestiaire (en cours · finalisées · annulées, vendu,
// bénéfice, à venir) : en tête de Ventes → Toutes quand le filtre de plateforme est sur Vestiaire (ou Vestiaire seul site vendu).
const ResumeVentesVcParesseux = aLaDemande(() => import('./Vestiaire.jsx').then((m) => ({ default: m.ResumeVentesVc })));

// ── VENTES · « TOUTES » : LA LISTE MÉLANGÉE, SANS RIEN FUSIONNER ────────────
// Chaque ligne est UNE vente lue sur SON site, sous SON identité : la
// transaction Vinted (`transaction_id`), la transaction Leboncoin (`txId`), la
// commande eBay (`orderId`), la vente Vestiaire (sa clé). Deux paires au même
// titre sur deux sites = deux lignes (§5 : jamais par ressemblance). Le N° n'est
// écrit que quand une IDENTITÉ le donne (SKU eBay, lien ou référence Leboncoin,
// référence Vestiaire) — un blanc plutôt qu'un faux.
// Les sources sont celles que la coque lit déjà, avec leurs trois états
// (`undefined` en cours · `null` pas su · lu) : un site illisible est NOMMÉ
// (« rien lu » ≠ « rien »), un compte Vinted écarté par son choix n'y entre pas
// (`compteEcarte`, la même règle que l'écran Ventes). Les montants Vestiaire ne
// sont pas écrits : on ne sait pas si c'est le prix ou ce que Vestiaire verse.
// Une ligne ouvre l'écran de SON site (une vente eBay : sa commande).
// (9 nov., Solo par plateforme) En Solo, une vente Leboncoin / eBay / Vestiaire d'un compte qui
// n'est pas le compte vendeur CHOISI de sa plateforme sort de cette liste (et des totaux,
// `useExcluAutre`) et se montre en APERÇU dessous (`VentesAutresHorsPlan`) — jamais supprimée ;
// son colis à envoyer est DIT et reste dans Colis. La règle : `venteAutreHorsPlan`
// (api/_lib/plan-regle.js) sur l'identité que la vente PORTE (`compteDeVente`).
const horsPlanAutre = (plateforme, v) => venteAutreHorsPlan(reglePlanCourante(), plateforme, compteDeVente(plateforme, v));
// ⟦← App.jsx #7⟧
// (2 déc., ebay-parite — budget de démarrage ; 5 déc., fin-1649 : porté ici depuis App.jsx) Les règles eBay de Ventes · Toutes
// (src/ebayPariteVentes.js) arrivent À LA DEMANDE : tant qu'elles ne sont pas là (quelques ms), une vente eBay dit l'état
// d'`etatCommandeEbay` et son montant « — » (pas su), jamais le prix brut ; la liste se redessine à leur arrivée.
const _epv = { m: null, p: null };
function useEbayPariteVentes() {
  const [m, setM] = React.useState(_epv.m);
  React.useEffect(() => { if (m) return undefined; let vivant = true;
    (_epv.p || (_epv.p = import('../ebayPariteVentes.js'))).then((x) => { _epv.m = x; if (vivant) setM(x); }, () => { _epv.p = null; });
    return () => { vivant = false; }; }, [m]);
  return m;
}
// (31 déc., v18-lotapp3) La fiche d'une vente ouverte depuis « Toutes » au téléphone portait « Achat — » sans aucun geste, et
// « Ses gestes dans Ventes · Vinted » ne menait qu'à la liste : une vente VUE PAR E-MAIL ne pouvait pas être reliée. Elle porte
// maintenant LES MÊMES rangées que la fiche de Ventes (`LiensVente` : « Annonce · Reliée / En attente », « Achat · Relier un achat /
// Relié ») — la règle de Ventes (`RELIER_VENTES`, par SON n° de transaction). « Relier un achat » ouvre LE tableau sur elle ; « Relié »
// le montre (délier, changer). Rendu seulement quand SA fiche est ouverte (`DansFiche`), jamais calculé pour les 60 rangées.
function LiensDansFiche({ l }) {
  const a0 = RELIER_VENTES.de ? RELIER_VENTES.de(l) : null;
  const an = l && l.site === 'vinted' && RELIER_VENTES.annonceDe ? RELIER_VENTES.annonceDe(l) : '';
  if (!a0 && !an) return null;
  const sortir = (f) => (typeof f === 'function' ? () => { fermerLigne(); f(); } : null);
  const a = a0 ? { ...a0, ouvrir: sortir(a0.ouvrir), voir: sortir(a0.voir) } : null;
  return <LiensVente r={{ cle: l.cle, titre: l.titre || '', annonce: an, achat: a }} Icon={Icon}/>;
}
// Le transporteur d'une vente de la liste : celui que Colis dit pour SA transaction (toutes ses sources), sinon le bordereau de la ligne. Jamais deviné.
const transporteurLigne = (l) => (l && l.site === 'vinted' && NET_VENTES.transporteur && NET_VENTES.transporteur(l.id)) || (l && l.tr && l.tr.cle ? l.tr : null);
// (31 déc., v19-ventes) LA PISTE DE LA VENTE OUVERTE (du dépôt à l'argent reçu, avec les dates lues) dans SA fiche, au téléphone et à l'ordinateur.
// Calculée pour la seule fiche ouverte.
function PisteVenteOuverte() {
  const x = React.useSyncExternalStore(abonner, ligneOuverte, ligneOuverte);
  if (!x || x.contexte !== 'vente' || x.site !== 'vinted' || !x.tx || !NET_VENTES.parcours) return null;
  const p = NET_VENTES.parcours(x.tx);
  const faits = p ? p.parcours.etapes.filter((e) => e.etat === 'fait') : [];
  if (!faits.length) return null;
  // Rien de lu que l'argent (un vieux colis) : UNE ligne, pas quatre étapes « pas encore su ».
  if (faits.length === 1 && faits[0].cle === 'argent') return <DansFiche cle={x.cle} place="actions" seulementFiche><div data-vn-parcours={'v:' + x.tx}><div data-envoi-parcours={x.tx} data-envoi-groupe="argent"><div data-envoi-etape="argent" data-envoi-etat="fait" data-envoi-t={faits[0].t != null ? String(faits[0].t) : ''}>
    <Natif.Groupe><Natif.Rangee titre={tr('fd.h.verse')} valeur={faits[0].t != null ? dateLoc(faits[0].t, { day: 'numeric', month: 'long', year: 'numeric' }) : ''}/></Natif.Groupe></div></div></div></DansFiche>;
  return <DansFiche cle={x.cle} place="actions" seulementFiche><div data-vn-parcours={'v:' + x.tx}><ParcoursEnvoi parcours={p.parcours} transporteur={p.transporteur} lien={p.lien} cle={x.tx}/></div></DansFiche>;
}
// (1er janv., bancs-4) LES MÊMES rangées à l'ORDINATEUR : la branche du tableau ne les posait pas — la fiche d'une vente sans article disait
// « relie son achat, dans les actions ci-dessous » au-dessus d'une carte vide. Calculées pour la seule fiche ouverte.
function LiensVenteOuverte({ lignes, cleDe }) {
  const x = React.useSyncExternalStore(abonner, ligneOuverte, ligneOuverte);
  if (!x || x.contexte !== 'vente') return null;
  const l = (lignes || []).find((y) => cleDe(y) === x.cle);
  return l ? <DansFiche cle={x.cle} place="actions" seulementFiche><LiensDansFiche l={l}/></DansFiche> : null;
}
function VentesToutes({ sites: sitesTous, seulSite = null, ventesVinted, ventesKO, comptes, panelOff, lbcVentes, lbcLu, ebayTous, onOuvrir, onPro, seulesAnnulees = false, caseListe = '', ventesEmail = null, onGererEbay = null, compteSeul = false, versements = null }) {
  // (10 déc. après-midi — Julien : « ventes annulées, en cours, litige, retour ; retour va avec litige ») `caseListe` : la liste
  // réduite à UNE case (src/ventes/quatreCases.js) — 'terminees' · 'annulees' · 'retours' ; '' : toutes. `seulesAnnulees` : l'ancien nom.
  const caseL = caseListe || (seulesAnnulees ? 'annulees' : '');
  const sites = seulSite || sitesTous;   // (26 déc.) l'espace d'un site n'en montre qu'un (`seulSite`) ; ailleurs, tous les sites présents
  const dansCase = (l) => !caseL || caseVente(l) === caseL;
  const EPV = useEbayPariteVentes();
  const [versionRelier, majRelier] = React.useReducer((n) => n + 1, 0);
  const ventesVcResume = ventesVcDeMemo(useVentesVestiaireBrut());   // (1er déc.) la liste partagée (N° par identité), pour le tout Vestiaire
  React.useEffect(() => { window.addEventListener('vrm:relier-ventes', majRelier); return () => window.removeEventListener('vrm:relier-ventes', majRelier); }, []);
  // (19 nov., Ventes « comme avant ») La liste d'avant pour tout le monde (les rangées A du 17 nov. sont retirées).
  // (8 nov.) Les départs prouvés chez le transporteur : la ligne d'une vente Vestiaire partie se redessine.
  const vcLocDep = useVcLocal();
  const voit = (s) => !sites || sites.has(s);
  // (9 nov., Ma journée v2 — Julien : « il manque les transporteurs à côté de chaque vente ») LE
  // TRANSPORTEUR D'UNE VENTE VINTED : par SON bordereau (le MÊME n° de transaction), la règle de Colis
  // (`transporteurDeVente`, src/colisEnvoyes.js) — le transporteur nommé dans l'e-mail du bordereau, puis
  // la forme propre de son n°. Jamais par titre ; rien lu ⇒ rien posé. Les bordereaux : ceux que Colis
  // vient de lire (mémoire de l'écran), sinon la même lecture légère (métadonnées seules, jamais le PDF).
  const sommesV = useSommes(AUTH.user?.id || '') === 'oui';   // (1er janv.) le NET d'une vente est un calcul : hors offre, la colonne n'existe pas
  const [bordsT, setBordsT] = React.useState(() => souvenir('emailBords', AUTH.user?.id) || null);
  React.useEffect(() => {
    if (!voit('vinted') || bordsT) return undefined;
    let vivant = true;
    fetchEmailBordereaux().then((v) => { if (vivant && Array.isArray(v)) setBordsT(v); }).catch(() => {});
    return () => { vivant = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sites && sites.has('vinted')]);
  const bordTParTx = React.useMemo(() => {
    const m = {};
    for (const b of (bordsT || [])) { if (b && b.transaction && !m[String(b.transaction)]) m[String(b.transaction)] = b; }
    return m;
  }, [bordsT]);
  // (5 nov.) Le compte de CHAQUE vente, toutes plateformes (`nomCompteVente`).
  const annLbc = useAnnuaireLbc();
  // (29 déc., revue « ventes ») la lecture de Vestiaire (l'objet entier des ventes) est GARDÉE 3 min par vendeur (src/memoireEcrans.js) :
  // revenir sur Ventes remonte avec elle — plus de « Vestiaire : lecture en cours… » ni de nombres « pas sus » à chaque visite ;
  // relue seulement quand elle est périmée ou que l'extension dit « maj vestiaire ».
  const [vc, setVc] = React.useState(() => souvenir('vcVentesT', AUTH.user?.id));   // undefined en cours · null pas su · objet
  React.useEffect(() => {
    if (!voit('vestiaire')) return undefined;
    let vivant = true;
    const deja = souvenir('vcVentesT', AUTH.user?.id) !== undefined;
    const lire = async () => {
      try {
        const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=in.(vc_ventes,vc_listings)&select=id,ventes:data->ventes,liens:data->liens,lectures:data->lectures`, { headers: sbAuth() });
        if (!r.ok) throw new Error('lecture');
        const j = await r.json();
        if (!Array.isArray(j)) throw new Error('forme');
        const par = Object.fromEntries(j.map((x) => [x.id, x]));
        const v = { ventes: (par.vc_ventes && par.vc_ventes.ventes) || null, liens: (par.vc_listings && par.vc_listings.liens) || {}, lectures: (par.vc_ventes && par.vc_ventes.lectures) || {} };
        retenir('vcVentesT', AUTH.user?.id, v);
        if (vivant) setVc(v);
      } catch (_) { if (vivant) setVc((x) => (x === undefined ? null : x)); }   // une relecture ratée garde la lecture d'avant (« rien lu » ≠ « rien »)
    };
    if (!deja) lire();
    const f = (e) => { const x = e && e.detail; if (x && x.type === 'maj' && x.quoi === 'vestiaire') lire(); };
    window.addEventListener('vrm:ext', f);
    return () => { vivant = false; window.removeEventListener('vrm:ext', f); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sites && sites.has('vestiaire')]);
  const sigPlanT = signaturePlan();
  const versionPhotos = useVersionPhotosVentes();   // (25 nov., ventes-rangee) une photo publiée par Ventes redessine la liste
  const versionNums = useVersionNumerosVentes();   // (15 déc., ventes-iphone) un N° publié par Ventes aussi
  const toutesLignes = React.useMemo(() => {
    const out = [];
    const ts = (d) => { const t = Date.parse(d || ''); return Number.isFinite(t) ? t : null; };
    const euro = (n) => (n == null || !isFinite(Number(n))) ? null : Number(n);
    if (voit('vinted') && Array.isArray(ventesVinted)) {
      const masques = new Set((load('vinted_accounts_hidden', []) || []).map(String));
      const labels = load('vinted_account_labels', {}) || {};
      const shipDone = load('vinted_ship_done', {}) || {};
      for (const o of ventesVinted) {
        const uid = String((o && o._acc && o._acc.vinted_user_id) || '');
        if (!o || compteEcarte(uid, masques, panelOff)) continue;
        const tx = String(o.transaction_id != null ? o.transaction_id : o.id);
        out.push({ cle: 'vinted:' + tx, site: 'vinted', id: tx, titre: o.title || '(sans titre)', t: ts(o.date),
          prix: euro(o.price && typeof o.price === 'object' ? o.price.amount : o.price), devise: (o.price && o.price.currency_code) || 'EUR',
          ...(() => { const e = etapeVente(o, { poste: (x) => !!shipDone[String(x.transaction_id)] }); const litige = statutEnLitige(o.status); return { etat: litige ? tr('vq.litige1') : e.label, doute: e.doute || null, litige }; })(),   // (8 déc.) `doute` : la vente « à vérifier » (`douteEnvoi`)
          compte: labels[uid] || (o._acc && o._acc.login) || '', compteCle: uid ? 'vinted:' + uid : '',
          // (15 déc., ventes-iphone — Julien : « numéros partout ») le N° de SA transaction, publié par Ventes (`numeroVente`, identité
          // seulement) ; `numPasSu` : les sources du N° pas encore lues (aucune plaque), jamais « N° ? » avant de savoir.
          ...(() => { const nv = numeroVentePublie(tx); return { num: nv || '', numPasSu: nv == null }; })(), photo: photosVenteVintedCandidates(o)[0] || photoVentePubliee(tx) || null,   // (25 nov.) sinon la photo de SES sources, publiée par Ventes
          // (21 nov.) « Marque · T42 » sur la rangée (affichage seulement : jamais une identité).
          marque: (o.brand_title || o.brand || extractBrand(String(o.title || '')) || ''), taille: typeof o.size_title === 'string' ? o.size_title : '',
          tr: bordTParTx[tx] ? transporteurDeVente({ bord: bordTParTx[tx] }) : null,
          // (29 nov., lot factures-acheteur) la conversation de CETTE vente (« Envoyer la facture » dans la conversation).
          conv: o.conversation_id != null ? String(o.conversation_id) : '' });
      }
    }
    if (voit('leboncoin') && lbcLu === true) {
      const liens = load('vrm_lbc_liens', {}) || {};
      const dates = lireDatesLbc();
      for (const v of ((lbcVentes && lbcVentes.ventes) || [])) {
        // (22 nov.) Une vente Leboncoin ANNULÉE (vendeur prouvé) n'est plus cachée : elle est rangée sous « Annulées ».
        if (!v || v.isSeller !== true) continue;
        const id = String(v.txId || v.id || v.itemId || '');
        if (!id) continue;
        out.push({ hp: horsPlanAutre('leboncoin', v) ? compteDeVente('leboncoin', v) : null, cle: 'leboncoin:' + id, site: 'leboncoin', id, titre: v.title || '(sans titre)', t: ts(v.dateVente) ?? ts(v.txId ? dates[v.txId] : null),
          prix: v.price != null ? euro(Number(v.price) / 100) : null, devise: 'EUR',
          etat: lbcAnnulee(v) ? 'Annulée' : lbcFinalisee(v) ? 'Finalisée' : 'En cours', compte: compteVenteLbc(v, null, annLbc) || '', compteCle: identiteCompteVente('leboncoin', v) ? 'leboncoin:' + identiteCompteVente('leboncoin', v) : '', num: numeroLbcIdentite(v, null, liens), photo: photoArticle(v) || null,
          annonce: v.itemId != null ? String(v.itemId) : null, marque: extractBrand(String(v.title || '')) || '',
          tr: transporteurDuColis({ declare: v.deliveryMethod || v.deliveryLabel || '' }), brut: v });
      }
    }
    if (voit('ebay') && ebayTous && Array.isArray(ebayTous.items)) {
      for (const c of ebayTous.items) {
        if (!c || !c.orderId) continue;
        const li = (c.lineItems || [])[0] || {};
        // (1er déc., ebay-parite) Comme une vente Vinted : l'ÉTAT dit le geste (« À expédier » ⇒ « À envoyer », puis « Expédiée »)
        // — avant, toute commande engagée disait « Payée » — et le MONTANT est ce que la vente rapporte (`montantRecuEbay`, §5) ;
        // frais inconnus ou autre devise ⇒ « — » et la raison sur la rangée, jamais le prix brut présenté comme reçu.
        const ag = EPV ? EPV.argentVenteEbayLigne(c, { recu: montantRecuEbay, devise: marcheEbayDeRef(c._compte).devise }) : { prix: null, devise: 'EUR', vendu: null, deviseVendu: 'EUR', raison: '' };
        out.push({ hp: horsPlanAutre('ebay', c) ? compteDeVente('ebay', c) : null, cle: 'ebay:' + c.orderId, site: 'ebay', id: String(c.orderId), compteRef: c._compte, titre: li.title || 'Commande eBay', t: ts(c.creationDate),
          prix: ag.prix, devise: ag.devise, vendu: ag.vendu, deviseVendu: ag.deviseVendu, ...(ag.raison && commandeEbayEngagee(c) ? { detail: tr('ebpar.raison.' + ag.raison, { devise: ag.autreDevise || '' }) } : {}),
          etat: EPV ? EPV.etatVenteEbayLigne(c, { etat: etatCommandeEbay, engagee: commandeEbayEngagee }) : (etatCommandeEbay(c).label || 'Annulée ou remboursée'), compte: compteVenteEbay(c, null) || '', compteCle: identiteCompteVente('ebay', c) ? 'ebay:' + identiteCompteVente('ebay', c) : '', num: numLigneEbay(c, li) || '', photo: photoArticle(li) || photoArticle(c) || null,
          // (21 nov.) L'achat d'une vente eBay (sa commande, l'annonce de sa ligne) : « Relier » et « Prix d'achat » sur la rangée.
          ordre: c, brut: c, annonce: li.legacyItemId != null ? String(li.legacyItemId) : null, marque: extractBrand(String(li.title || '')) || '' });
      }
    }
    if (voit('vestiaire') && vc && vc.ventes) {
      const partisVc = departsVc({ ...vc, departs: departsCarte() }, null, { toutes: true });   // (4 déc.) le statut de chaque ligne, comme le panneau
      for (const [id, v] of Object.entries(vc.ventes)) {
        if (!v) continue;
        // (6 nov., onglets A) Le montant de la ligne = celui que « vendu » compte (`montantRecuVc`, ce que
        // Vestiaire te verse) ; pas sûr ⇒ rien d'écrit. Avant : la ligne était muette (203,23 € comptés
        // dans la carte du haut, aucun montant sur la vente).
        const recuVc = montantRecuVc(v);
        out.push({ hp: horsPlanAutre('vestiaire', v) ? compteDeVente('vestiaire', v) : null, cle: 'vestiaire:' + id, site: 'vestiaire', id, titre: v.titre || v.title || 'Vente Vestiaire', t: ts(v.date) ?? ts(v.premiereVue),
          // (15 nov.) L'état PAR SES ÉTAPES (`etatVenteVc`, la règle de l'écran Vestiaire) : jamais le code de Vestiaire
          // (« IN_PROGRESS » s'écrivait ici tel quel) ; « à expédier » = l'état le plus frais (`aExpedierVc`).
          prix: recuVc && recuVc.eur != null ? recuVc.eur : null, devise: 'EUR', etat: (() => { const ev = etatVenteVc(v, { lectures: vc.lectures || null, depart: partisVc.get(String(id)) || null }); return /^aExpedier/.test(ev.cle) ? L.aEnvoyer : texteEtatVc(ev); })(), compte: nomCompteVente('vestiaire', v, {}),
          num: numVcVente(v, vc.liens, numerosVcEffectifs()), photo: photoArticle(v) || null, tr: transporteurDuColis({ declare: v.transporteur || '', suivi: v.suivi || '' }),
          marque: String(v.marque || v.brand || '') || extractBrand(String(v.titre || v.title || '')) || '', brut: { ...v, id } });
      }
    }
    // (11 déc., ventes-email-plateformes) Les ventes Leboncoin / eBay SÛRES connues PAR E-MAIL seulement (api/_lib/ventes-email-sites.js :
    // aucune capture du même n°, sinon la capture gagne) sont des ventes : chacune est dans UNE case et dans « Toutes » (avant, la case
    // « En cours » et « Toutes » les ignoraient alors que VENDU les compte). Les « à confirmer » et « en double ? » restent hors totaux.
    // Une vente Vestiaire déjà dans `vc_ventes` n'est jamais parmi les sûres (la capture gagne) : pas de double. Identité :
    // `site:n° de commande` lu dans l'e-mail (sinon la clé de la ligne e-mail) — jamais le titre.
    if (ventesEmail && Array.isArray(ventesEmail.sures)) {
      // (29 déc., revue e-mails #0) + les sûres de plus de 60 jours : VENDU les compte, la liste les montre (« En cours », jamais « à envoyer »).
      for (const x of [...ventesEmail.sures, ...(Array.isArray(ventesEmail.anciennes) ? ventesEmail.anciennes : [])]) {
        if (!x || x.issue !== 'sure') continue;   // pas `voit` : une vente reçue par e-mail rend son site présent (eBay sans compte relié, par ex.)
        // (28 déc., v18-defauts) … sauf un site FERMÉ à ce compte (« Bientôt ») : ni ici ni sous « À expédier » (Comptabilite `voitSite`).
        if (estBientotIci(x.site)) continue;
        out.push({ cle: x.site + ':' + (x.commande || ('email:' + x.cle)), site: x.site, id: x.commande || x.cle, titre: x.titre || tr('vem.sansTitre', { site: ({ ebay: 'eBay', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' })[x.site] || x.site }),
          t: Number.isFinite(x.t) ? x.t : null, prix: x.eur != null ? x.eur : null, devise: 'EUR',
          // Rien ne prouve l'envoi : « À envoyer » ; reçue par le site ou versée (`parti`) ⇒ « En cours » (l'étape exacte n'est pas lue).
          etat: x.parti ? 'En cours' : L.aEnvoyer, detail: tr('vem.recue'), compte: '', compteCle: '', num: '', photo: null, marque: extractBrand(String(x.titre || '')) || '', parEmail: true });
      }
    }
    // La plus récente d'abord, TOUS COMPTES ET SITES MÉLANGÉS ; une vente sans date lue va à la fin
    // (jamais datée au hasard). La règle unique (src/ordreRecent.js, lot AJ du 9 nov.).
    return ordreRecent(out, (l) => l.t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sites, ventesVinted, panelOff, lbcVentes, lbcLu, ebayTous, vc, annLbc, vcLocDep.departsCle, bordTParTx, sigPlanT, versionPhotos, versionNums, EPV, ventesEmail, versionMemoire()]);   // (8 déc.) + les départs et doutes publiés
  // (22 nov., Julien : « les ventes annulées pour chaque plateforme doivent être comptabilisées ») LES ANNULÉES de cette
  // liste, par IDENTITÉ (`site:n°`), d'après la règle commune (src/ventesAnnulees.js — chaque plateforme par SA règle).
  // Chaque ligne annulée porte son motif (`annul`) ; au téléphone elles sont rangées dans UN groupe replié « Annulées ».
  const annulParCle = React.useMemo(() => {
    const A = ventesAnnulees({
      vinted: voit('vinted') && Array.isArray(ventesVinted) ? ventesVinted : [], lbc: voit('leboncoin') && lbcLu === true ? ((lbcVentes && lbcVentes.ventes) || []) : [],
      ebay: voit('ebay') && ebayTous && Array.isArray(ebayTous.items) ? ebayTous.items : [], vestiaire: voit('vestiaire') && vc && vc.ventes ? Object.entries(vc.ventes).filter(([, v]) => v).map(([id, v]) => ({ ...v, id })) : [],
      R: { annuleeVinted: (o) => classifyOrderStatus(o.status) === 'cancelled', montantVinted: montantCommandeLu, lbcAnnulee, etatEbay: etatCommandeEbay, vcVenteAnnulee, dateVenteVc, retourVinted: retourVintedTxn },
    });
    const SITE = { Vinted: 'vinted', Leboncoin: 'leboncoin', eBay: 'ebay', Vestiaire: 'vestiaire' };
    return new Map(A.lignes.map((x) => [SITE[x.plateforme] + ':' + x.id, x]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sites, ventesVinted, lbcVentes, lbcLu, ebayTous, vc, versionMemoire()]);   // (29 déc.) + les états relus des transactions (440)
  // (15 déc., ventes-iphone) UNE vente = UNE clé (`site:n°`) partout : les pilules des sites comptaient chaque ligne, les cases
  // (quatreCases) chaque clé une fois — une clé vue deux fois faisait « Tous » ≠ la somme des cases. La première vue reste.
  const suivisR = useRetoursSuivis(), suivisVus = suivisR && voit('ebay') ? suivisR : undefined;   // (1er janv. 2027) les retours eBay que les cartes suivent
  const idsRetour = React.useMemo(() => new Set(suivisVus ? suivisVus.rangs.map((r) => r.id).filter(Boolean) : []), [suivisVus]);
  const lignesTous = React.useMemo(() => { const vus = new Set(); return toutesLignes.filter((l) => { if (l.hp || l.cle == null) return false; const k = String(l.cle); if (vus.has(k)) return false; vus.add(k); return true; }).map((l) => (l.site === 'ebay' && idsRetour.has(String(l.id)) ? { ...l, retourSuivi: true } : l)).map((l) => { const x = annulParCle.get(l.cle); return x ? { ...l, annul: { motif: x.motif, sorte: x.sorte }, detail: ['passu', 'remboursee'].includes(x.motif) ? '' : tr('annul.motif.' + x.motif) } : l; }); }, [toutesLignes, annulParCle, idsRetour]);
  // (25 nov., « un filtre avec toutes les plateformes et par plateforme dans les onglets ») « Terminées » suit LE filtre de
  // l'onglet Ventes (le même choix qu'« À envoyer » et « En route », retenu sur cet appareil) : chaque site PRÉSENT, son logo,
  // son nombre ; la règle : src/filtrePlateforme.js (la ligne porte SON site, posé par SA lecture).
  // (5 déc., Julien : « On ne peut sélectionner par plate-forme nulle part » — « on ne voit pas en fonction du compte ou de la
  // plateforme ») LA BARRE PLATEFORMES · COMPTES (src/natif/FiltrePlateformes.jsx `BarreSitesComptes`), choix multiples, la MÊME
  // qu'« À envoyer » et « En route » (le même choix retenu), au téléphone ET à l'ordinateur. Un compte exclu n'a aucune ligne
  // (`compteEcarte` plus haut) : il n'apparaît jamais ; un site pas lu dit « — pas lu », jamais 0.
  const [choixS, poserSites] = useFiltreSites('ventes');
  const [choixCs, poserComptes] = useFiltreComptes('ventes', AUTH.user?.id || '');
  const pasLusP = usePasLus('ventes');   // (3 déc.) les sites pas lus : « — pas lu », jamais 0
  const estAnnulee = (l) => !!(l && l.annul && l.annul.sorte === 'annulee');
  // Les nombres de la barre : ceux de la liste MONTRÉE (sous « Annulées », les annulées seulement).
  const baseSC = React.useMemo(() => (caseL ? lignesTous.filter(dansCase) : lignesTous), [lignesTous, caseL]);   // eslint-disable-line react-hooks/exhaustive-deps
  const optionsS = React.useMemo(() => optionsSites(baseSC, { pasLus: pasLusP }), [baseSC, pasLusP]);
  const sitesP = sitesEffectifs(choixS.join(','), optionsS);
  const lignesP = React.useMemo(() => filtrerSites(lignesTous, sitesP), [lignesTous, sitesP.join(',')]);   // eslint-disable-line react-hooks/exhaustive-deps
  const optionsC = React.useMemo(() => optionsComptes(caseL ? lignesP.filter(dansCase) : lignesP), [lignesP, caseL]);   // eslint-disable-line react-hooks/exhaustive-deps
  const tousComptesT = React.useMemo(() => optionsComptes(lignesTous), [lignesTous]);
  const comptesP = comptesEffectifs(choixCs, tousComptesT);
  const filtreSC = sitesP.length > 0 || comptesP.length > 0;
  const effP = sitesP.length === 1 ? sitesP[0] : TOUTES_PLATEFORMES;
  // Vestiaire choisi dans le filtre, ou Vestiaire SEUL site vendu.
  const seulVc = lignesTous.length > 0 && lignesTous.every((l) => l && l.site === 'vestiaire');
  const resumeVc = (!caseL || caseL === 'terminees') && (effP === 'vestiaire' || seulVc) && Array.isArray(ventesVcResume) && ventesVcResume.length ? <ResumeVentesVcParesseux liste={ventesVcResume}/> : null;
  // (27 nov., Julien : rendre au téléphone le filtre « Compte » du tableau) UNE règle avec l'ordinateur (src/filtrePlateforme.js :
  // le compte que SA lecture a posé sur la ligne, jamais le titre) ; « Tous les comptes » par défaut ; retenu PAR VENDEUR sur cet
  // appareil, comme le site. À l'ordinateur, le tableau garde SON filtre (état de l'écran, inchangé) : ce choix ne s'applique pas.
  const ordiT = Natif.useOrdinateur();
  // (29 nov., lot factures-acheteur) La colonne « Facture » : seulement chez un vendeur qui a un compte Pro (e-mail Vinted Pro,
  // profil « professionnel ») ou une fiche « Ma facture » avec SIRET ; la cellule ne paraît que sur une vente de ces comptes.
  const [proF, setProF] = React.useState(() => (PRO_F_DERNIER.qui === (AUTH.user?.id || '') ? PRO_F_DERNIER.v : null));   // (29 déc.) remonte avec le dernier état connu
  // (24 déc., vitesse) `etatFacturePro` seul (src/facturePro/donnees.js) : plus tout FacturePro (≈ 43 Ko) à chaque ouverture de Ventes.
  React.useEffect(() => { if (compteSeul) return undefined; let vivant = true; import('../facturePro/donnees.js').then((m) => m.etatFacturePro(DEPS_FACTURE)).then((x) => { if (x) { PRO_F_DERNIER.qui = AUTH.user?.id || ''; PRO_F_DERNIER.v = x; } if (vivant) setProF(x); }).catch(() => {}); return () => { vivant = false; }; }, []);
  const factureDe = proF && (proF.siret || proF.comptes.size || proF.tx.size) ? (l, forme = 'cellule') => {
    const ok = l.site === 'vinted' ? (proF.comptes.has(String(l.compteCle || '').replace(/^vinted:/, '')) || proF.tx.has(String(l.id))) : proF.siret;
    return ok ? <CelluleFactureVente ligne={l} deps={DEPS_FACTURE} forme={forme}/> : (forme === 'cellule' ? <span data-fa-vide=""/> : null);
  } : null;
  const lignesF = React.useMemo(() => filtrerComptes(lignesP, comptesP), [lignesP, comptesP.join('|')]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (5 déc.) « Annulées » : la MÊME liste réduite aux commandes annulées (règle src/ventesAnnulees.js, jamais une absence).
  // (31 déc., v19-ventes) « Terminées » : la période choisie filtre la liste ET sa bande (src/ventes/bandeTerminees.js) — les nombres se vérifient dessous.
  const periodeV = usePeriodeVue();
  const surTerminees = caseL === 'terminees';
  const depuisV = surTerminees ? debutPeriode(periodeV) : null;
  const jourV = new Date().toDateString();   // la période suit le jour, pas chaque rendu
  // (1er janv. 2027) … et la période compte le jour où l'ARGENT est arrivé, pas celui de la vente : la dernière somme reçue en haut.
  const lignesCase = React.useMemo(() => { const L0 = caseL ? lignesF.filter(dansCase) : lignesF; return surTerminees ? ordreRecent(L0.map((l) => avecReception(l, { versements, dateVc: dateVersementVc })), (l) => l.recuT ?? l.t) : L0; }, [lignesF, caseL, versements]);   // eslint-disable-line react-hooks/exhaustive-deps
  const lignes = React.useMemo(() => (depuisV == null ? lignesCase : lignesCase.filter((l) => dansPeriode(l, depuisV))), [lignesCase, periodeV, surTerminees, jourV]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (5 déc.) La barre Plateformes · Comptes n'est plus posée ici : Ventes (src/natif/ecrans/Ventes.jsx) la pose TOUT EN HAUT de l'écran,
  // avec les entrées que cette liste publie (src/ventes/nombresListeVentes.js).
  // Au téléphone : la liste d'abord (sans les annulées), puis le groupe « Annulées » (les annulations, pas les retours :
  // un retour a déjà son groupe « Retours et litiges »).
  // (4 déc., lot reprise-ecrans-natif — banc reprise-ecrans) LE FILTRE DE VENTES REVIENT, sur n'importe quel appareil (11 nov.) :
  // « À envoyer · En transit · Finalisées · Annulées » d'avant (`ventes-filtre`, synchronisé pour le compte, dit par le bandeau
  // avec « Effacer ») est le filtre « Statut » de « Toutes » — les cases du tableau (ordinateur), un choix au téléphone. La
  // catégorie d'une vente est celle de son étiquette (`categorieVente`, src/ventesEcran.js), la même que le tableau.
  const [vFiltre, setVFiltre] = useVueSession('ventes-filtre', FILTRE_VENTES_DEFAUT);
  // (8 déc.) Ma journée « N ventes à vérifier sur Vinted › » : la demande (`averifier`) est prise ICI, à l'ouverture ou à `vrm:vue`.
  React.useEffect(() => {
    const prendre = () => { if (prendreVue('averifier')) setVFiltre('averifier'); };
    prendre();
    const f = () => setTimeout(prendre, 0);
    window.addEventListener('vrm:vue', f);
    return () => window.removeEventListener('vrm:vue', f);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const statutsV = filtreVentesVersStatuts(vFiltre);
  const catDe = (l) => (l.annul && l.annul.sorte === 'annulee' ? 'annulee' : categorieVente(l.etat ? motEtatVente(l.etat) : ''));
  // (8 déc.) « À vérifier » (Ma journée « N ventes à vérifier sur Vinted › ») : les ventes `douteEnvoi`, par leur n°.
  const garderStatut = (l) => (vFiltre === 'averifier' ? !!l.doute : !statutsV.length || statutsV.includes(catDe(l)));
  // (27 déc.) Un retour ou un litige déjà montré par SA carte, au-dessus (même n° de transaction) : pas une seconde rangée.
  const dejaHaut = useMontreesVentes(), cleHaut = caseL === 'retours' ? [...dejaHaut].sort().join() : '';
  const lignesTel = React.useMemo(() => (caseL ? (cleHaut ? lignes.filter((l) => !dejaHaut.has(l.site === 'vinted' ? String(l.id) : l.site + ':' + l.id)) : lignes) : lignes.filter((l) => !estAnnulee(l) && garderStatut(l))), [lignes, vFiltre, caseL, cleHaut]);   // eslint-disable-line react-hooks/exhaustive-deps
  const lignesAnnul = React.useMemo(() => (caseL ? [] : lignes.filter((l) => estAnnulee(l) && garderStatut(l))), [lignes, vFiltre, caseL]);   // eslint-disable-line react-hooks/exhaustive-deps
  const optionsStatutTel = [{ cle: FILTRE_VENTES_DEFAUT, libelle: tr('tableau.tousStatuts') },
    ...[['aexpedier', 'envoyer'], ['transit', 'route'], ['finalisees', 'terminee'], ['annulees', 'annulee']].map(([cle, c]) => ({ cle, libelle: tr('tableau.vente.' + c) }))];
  // Plusieurs statuts cochés à l'ordinateur : le téléphone le DIT (une entrée de plus), jamais un filtre caché.
  if (vFiltre === 'averifier') optionsStatutTel.push({ cle: 'averifier', libelle: tr('envoi.doute.label') });
  if (!optionsStatutTel.some((o) => o.cle === vFiltre) && statutsV.length) optionsStatutTel.push({ cle: vFiltre, libelle: statutsV.map((c) => tr('tableau.vente.' + c)).join(', ') });
  const filtreStatutTel = { cle: 'statut', libelle: tr('tableau.statut'), valeur: optionsStatutTel.some((o) => o.cle === vFiltre) ? vFiltre : FILTRE_VENTES_DEFAUT, onChange: setVFiltre, options: optionsStatutTel };
  const [nAnnul, setNAnnul] = React.useState(30);
  const lignesHorsPlan = React.useMemo(() => toutesLignes.filter((l) => l.hp), [toutesLignes]);
  // (lot AJ) Où commencent les ventes sans date lue (en bas), et combien : dit une fois.
  const sansDateT = React.useMemo(() => ({ i: debutSansDate(lignesTel, (x) => x.recuT ?? x.t), n: nbSansDate(lignesTel, (x) => x.recuT ?? x.t) }), [lignesTel]);
  const [n, setN] = React.useState(60);
  // (19 nov. soir) Le tableau de l'ordinateur : ses filtres et l'heure de la dernière lecture des ventes reçue.
  const [filtreT, setFiltreT] = React.useState({ site: 'tous', compte: '', periode: 'tout' });
  const [majLeT, setMajLeT] = React.useState(undefined);
  const lueVinted = useHeureDonnees('ventes');   // (31 déc., v19-vrai) « Mis à jour il y a … » : l'heure où Vinted a été LU, pas celle de la relecture par l'app
  React.useEffect(() => { if (Array.isArray(ventesVinted)) setMajLeT(Date.now()); else if (ventesVinted === null) { const c = seulSite == null && sitesTous && sitesTous.size === 1 && sitesTous.has('ebay') && ebayTous && Array.isArray(ebayTous.lignes) ? ebayTous.lignes.map((x) => Number(x.ligne && x.ligne.capturedAt) || Date.parse((x.ligne && x.ligne.capturedAt) || '')).filter((t) => t > 0) : []; setMajLeT(c.length ? Math.min(...c) : null); /* (1er janv.) l'espace eBay : l'heure de SA lecture, plus « Pas encore lu » */ } }, [ventesVinted, lbcVentes, ebayTous]);
  const sansDateV = depuisV == null ? 0 : lignesCase.filter((l) => situer(l, depuisV) === 'passu').length;
  const bandeV = React.useMemo(() => (surTerminees ? calculerBande(lignes.filter((l) => !(NET_VENTES.horsTotaux && NET_VENTES.horsTotaux(l))), (l) => (NET_VENTES.de ? NET_VENTES.de(l) : null)) : null), [lignes, surTerminees, versionRelier, versionMemoire()]);   // eslint-disable-line react-hooks/exhaustive-deps
  const NOM = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
  // Ce que chaque site a pu lire : dit UNE fois, en tête (jamais un « 0 » inventé).
  const etats = [];
  if (voit('vinted')) {
    if (ventesVinted === undefined) etats.push(['vinted', 'lecture', 'Vinted : lecture en cours…']);
    else if (ventesVinted === null) etats.push(['vinted', 'pas-su', 'Vinted : ventes pas lues — rien n’est perdu, réessaie dans un moment.']);
    // (1er nov., vendeur neuf) Aucun compte relié : ce n'est pas « aucune vente »,
    // c'est « rien lu » — le geste, comme les autres sites (« jamais lu »).
    else if (Array.isArray(comptes) && comptes.length === 0 && !(Array.isArray(ventesVinted) && ventesVinted.length)) etats.push(['vinted', 'jamais', `Vinted : aucun compte relié — installe l’extension VRM ${ouExtensionIci()}, puis ouvre vinted.fr une fois connecté.`]);
    else if (ventesKO && ventesKO.length) {
      const labels = load('vinted_account_labels', {}) || {};
      const noms = ventesKO.map((u) => labels[u] || ((comptes || []).find((a) => String(a.vinted_user_id) === String(u)) || {}).login || ('#' + u));
      etats.push(['vinted', 'partiel', `Vinted : ventes de ${noms.join(', ')} pas lues — elles manquent ici.`]);
    }
  }
  if (voit('leboncoin')) {
    if (lbcLu === undefined) etats.push(['leboncoin', 'lecture', 'Leboncoin : lecture en cours…']);
    else if (lbcLu === null) etats.push(['leboncoin', 'pas-su', 'Leboncoin : ventes pas lues — rien n’est perdu, réessaie dans un moment.']);
    else if (lbcVentes && lbcVentes.maj) etats.push(['leboncoin', 'lu', `Leboncoin : lu ${ilYaCourt(lbcVentes.maj)}.`]);
    else etats.push(['leboncoin', 'jamais', 'Leboncoin : jamais lu — ouvre « Mes transactions » sur leboncoin.fr avec l’extension.']);
  }
  if (voit('ebay')) {
    if (ebayTous === undefined) etats.push(['ebay', 'lecture', 'eBay : lecture en cours…']);
    else if (ebayTous === null) etats.push(['ebay', 'pas-su', 'eBay : commandes pas lues — rien n’est perdu, réessaie dans un moment.']);
    else if (ebayTous.illisibles && ebayTous.illisibles.length) etats.push(['ebay', 'partiel', `eBay : commandes de ${ebayTous.illisibles.map(nomCompteEbay).join(', ')} pas lues — elles manquent ici.`]);
  }
  if (voit('vestiaire')) {
    if (vc === undefined) etats.push(['vestiaire', 'lecture', 'Vestiaire : lecture en cours…']);
    else if (vc === null) etats.push(['vestiaire', 'pas-su', 'Vestiaire : ventes pas lues — rien n’est perdu, réessaie dans un moment.']);
    else if (!vc.ventes) etats.push(['vestiaire', 'jamais', 'Vestiaire : jamais lu — ouvre tes ventes sur Vestiaire avec l’extension.']);
  }
  // « aujourd'hui », « hier », sinon le jour (l'année seulement si elle manque : en janvier, « 30 déc. » suffit).
  const jour = (t) => {
    if (t == null) return 'date pas lue';
    const d = new Date(t), h = new Date(); const j0 = new Date(h.getFullYear(), h.getMonth(), h.getDate()).getTime();
    if (t >= j0 && t < j0 + 86400000) return 'aujourd’hui';
    if (t >= j0 - 86400000 && t < j0) return 'hier';
    return d.toLocaleDateString(localeCourante(), d.getFullYear() === h.getFullYear() || (t < h.getTime() && h.getTime() - t < 300 * 86400000) ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
  };
  // Une devise étrangère est DITE (« 12,50 £ » sur un compte eBay en livres), jamais convertie ; l'euro par `montant()`.
  const dit = (n, d) => (d && d !== 'EUR' ? formaterMontantEbay(Number(n).toFixed(2), d) : montant(n, { devise: 'EUR' }));
  // (29 déc., revue « ventes ») `prix`, `nomSite` et les lignes du tableau gardent leur IDENTITÉ d'un rendu à l'autre : le tableau de
  // travail (VentesTableau → TableauTravail) ne refait ni ses rangées ni son tri, et « Voir plus » ne se replie plus sous le curseur.
  const prix = React.useCallback((l) => (l.prix == null ? '' : dit(l.prix, l.devise)), []);   // eslint-disable-line react-hooks/exhaustive-deps
  const nomSiteT = React.useCallback((x) => NOM[x] || x, []);
  const enCours = etats.some((e) => e[1] === 'lecture');
  // (5 déc.) Les nombres du segmenté (« Toutes », « Annulées ») : ceux de la liste filtrée ; une lecture en cours ⇒ pas su (null).
  // (10 déc. après-midi) LES QUATRE CASES (src/ventes/quatreCases.js) : chaque vente dans UNE case, la somme = « Toutes » ; les
  // ventes « En cours » qui ne sont ni à envoyer ni en route (« Payée », mot « annulée » sans preuve…) sont publiées (`autres`) :
  // Ventes les dit sous En cours, jamais cachées.
  const Q = React.useMemo(() => quatreCases(lignesF), [lignesF]);
  const nToutesSC = enCours ? null : Q.total, nAnnulSC = enCours ? null : Q.n.annulees;
  // (11 déc.) TOUTES les lignes de la case En cours sont publiées (avant : seulement celles dont l'état n'était ni « à envoyer » ni « en
  // route ») : Ventes retire celles qu'il MONTRE déjà comme rangées (par identité `site:n°`) et dit le reste sous En cours. Avant, une
  // vente « Livrée » (catégorie route) absente des rangées En route n'était ni montrée ni comptée : la somme des cases (168) ne
  // faisait pas « Toutes » (180) — banc ventes-tableau Q. `emailBloc` : la vente SÛRE reçue par e-mail, montrée dans son groupe.
  const autresTousSC = React.useMemo(() => Q.cours
    .map((l) => ({ cle: l.cle, site: l.site, titre: l.titre || '', photo: typeof l.photo === 'string' && l.photo ? l.photo : null, etat: l.etat ? motEtatVente(l.etat) : '', prix: prix(l), eur: l.devise === 'EUR' ? l.prix : null, autreDevise: l.prix != null && l.devise !== 'EUR' ? { v: l.prix, devise: l.devise } : null, horsTotaux: !!(NET_VENTES.horsTotaux && NET_VENTES.horsTotaux(l)), t: l.t, aVerifier: Q.aVerifier.includes(l),
      emailBloc: !!l.parEmail && l.etat === L.aEnvoyer })), [Q]);   // eslint-disable-line react-hooks/exhaustive-deps
  const autresSC = enCours ? null : autresTousSC;
  // (2 janv. 2027) Les litiges ouverts chez eBay (réclamations, paiements, cas), lus depuis TOUS les onglets : la case dit le même nombre
  // partout, et « aucun » ne se dit qu'une fois eux aussi lus. Filtrés comme les cartes (site, compte).
  const cartesR = useCartesRetours(), reclamR = useReclamationsVues(), gardeR = gardeFiltre(sitesP, comptesP, tousComptesT);
  const reliesE = voit('ebay') && ebayTous && Array.isArray(ebayTous.lignes) ? ebayTous.lignes.filter((x) => x && x.ligne && x.compte).map((x) => ({ ref: String(x.compte.ref || 'principal'), nom: x.compte.pseudo || '' })) : [];
  const nomLitE = (ref) => (reliesE.find((x) => x.ref === ref) || {}).nom || '', litVuE = (x) => gardeR({ site: 'ebay', compte: nomLitE(x.compte) });
  const [litLusE, relireLitE] = useLitigesEbay({ qui: AUTH.user?.id || '', comptes: reliesE.map((x) => x.ref), lire: true, entetes: enTeteSession });
  const litE = !reliesE.some((x) => litVuE({ compte: x.ref })) ? { lignes: [], ko: [] } : litLusE ? { lignes: litLusE.lignes.filter(litVuE), ko: litLusE.ko.filter(litVuE) } : undefined;
  const nCartesR = nombreRetours(Q.retours, suivisVus, gardeR);
  const resteVideR = caseL === 'retours' && nCartesR === 0 && !lignes.length && !enCours && etats.every((e) => e[1] === 'lu' || (e[1] === 'jamais' && PLATEFORMES_BIENTOT_PUBLIC.includes(e[0]))) && !!cartesR && cartesR.etat === 'lu' && !cartesR.n;
  const rienR = resteVideR && !!litE && !litE.lignes.length && !litE.ko.length && !reclamR;
  const nRetoursSC = avecLitiges(nCartesR, litE, new Set([...Q.retours.filter((l) => l.site === 'ebay').map((l) => String(l.id)), ...(suivisVus ? suivisVus.rangs.filter(gardeR).map((r) => r.id) : [])]));
  // (11 déc., ventes-vide — capture de Julien : les quatre cases à « — » alors que des ventes, dont celles connues par e-mail, étaient
  // là) §5 « Les chiffres » : un total partiel se dit « au moins », le manque NOMMÉ ; jamais « — » quand des ventes sont connues, jamais un
  // total complet quand un site manque. `manqueSC` : les sites que la liste dit déjà en lecture, pas lus ou lus en partie (`visibles`,
  // plus bas : la MÊME source que sa phrase). `provisoireSC` : pendant une lecture en cours, les nombres de ce qui EST lu (au moins un site
  // au moins une vente connue) — les champs « complets » restent `null` (en cours), comme avant.
  const etatsSC = !sitesP.length ? etats : etats.filter((e) => sitesP.includes(e[0]));
  const manqueSC = [...new Set(etatsSC.filter((e) => e[1] === 'lecture' || e[1] === 'pas-su' || e[1] === 'partiel').map((e) => e[0]))];
  // « Au moins 0 » ne se dit jamais (§5) : sans aucune vente connue, rien de provisoire (« en cours », comme avant).
  const provisoireSC = enCours && Q.total > 0 ? { toutes: Q.total, annulees: Q.n.annulees, cours: Q.n.cours, terminees: Q.n.terminees, retours: nRetoursSC, autres: autresTousSC } : null;
  const cleManqueSC = manqueSC.join(',');
  React.useEffect(() => { publierNombresListeVentes({ toutes: nToutesSC, annulees: nAnnulSC, cours: enCours ? null : Q.n.cours, terminees: enCours ? null : Q.n.terminees, retours: enCours ? null : nRetoursSC, autres: autresSC,
    barre: { sites: optionsS, comptes: optionsC, tousComptes: tousComptesT, total: baseSC.length }, manque: manqueSC, provisoire: provisoireSC }); }, [nToutesSC, nAnnulSC, nRetoursSC, Q, enCours, autresSC, optionsS, optionsC, tousComptesT, baseSC.length, cleManqueSC, !!provisoireSC]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Le garde-fou : les ventes À ENVOYER que le filtre cache (un oubli de filtre ne fait jamais rater un envoi).
  const nCachesSC = filtreSC && (!caseL) ? lignesTous.filter((l) => !estAnnulee(l) && (l.etat === L.aEnvoyer || motEtatVente(l.etat) === L.aEnvoyer)).length - lignesF.filter((l) => !estAnnulee(l) && (l.etat === L.aEnvoyer || motEtatVente(l.etat) === L.aEnvoyer)).length : 0;
  const cachesSC = <CachesParFiltre n={nCachesSC} cle="envoyer" onToutVoir={() => { poserSites([]); poserComptes([]); }}/>;
  // (5 nov., revue 2.14) Ce qui n'appelle aucun geste aujourd'hui ne s'écrit plus en
  // phrases permanentes : « jamais lu » (un site pas encore ouvert avec l'extension)
  // se replie en UNE ligne, le geste dedans ; « lu il y a… » ne se redit plus (la
  // fraîcheur vit dans la coque, revue 2.30). Une lecture en cours, ratée ou partielle
  // reste écrite, en clair : elle change ce que la liste veut dire.
  // (25 nov.) Sous un site choisi (filtre par plateforme), seul l'état de lecture de CE site est dit.
  const etatsF = !sitesP.length ? etats : etats.filter((e) => sitesP.includes(e[0]));
  const visibles = etatsF.filter((e) => e[1] === 'lecture' || e[1] === 'pas-su' || e[1] === 'partiel');
  // (27 déc., Julien : « tu dois être fixe ») Au téléphone, « … : lecture en cours » se dit SOUS la liste : posées au-dessus, ces lignes la
  // poussaient puis la laissaient remonter quand chaque site avait répondu. Une lecture ratée ou partielle reste en tête.
  const visiblesHaut = visibles.filter((e) => e[1] !== 'lecture'), visiblesBas = visibles.filter((e) => e[1] === 'lecture');
  const sansCompteVinted = etats.some((e) => e[0] === 'vinted' && e[1] === 'jamais');
  // Aucun compte Vinted et aucune vente : l'état vide dit déjà ce geste — le repli ne le redit pas.
  // (26 déc.) Un site encore fermé (« Arrive bientôt ») et jamais lu n'a pas la tête de l'écran : sa ligne repliée passe SOUS la liste.
  const jamais = etatsF.filter((e) => e[1] === 'jamais' && !(e[0] === 'vinted' && lignes.length === 0));
  const NOMS_SITES = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
  const listeNoms = (l) => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1];
  // (26 nov., bancs natifs) Les sites JAMAIS lus (« rien lu » ne vaut pas « rien », §5), en UNE ligne repliée : la même au
  // téléphone et à l'ordinateur — le tableau de « Terminées » disait « 4 ventes » sans dire que Leboncoin n'avait jamais été lu.
  const enBas = jamais.length > 0 && jamais.every((e) => PLATEFORMES_BIENTOT_PUBLIC.includes(e[0]));
  const repliJamais = jamais.length > 0 ? (
        <details className="vrm-toutes-repli" data-toutes-repli={jamais.map((e) => e[0]).join(',')}>
          <summary className="vrm-toutes-repli-tete"><span className="vrm-toutes-repli-txt">{listeNoms(jamais.map((e) => NOMS_SITES[e[0]] || e[0]))} : pas encore {jamais.length > 1 ? 'lus' : 'lu'}</span><span className="vrm-toutes-repli-chevron" aria-hidden="true">›</span></summary>
          <div className="vrm-toutes-repli-corps">
            {jamais.map(([s, k, txt]) => <p key={s} data-toutes-etat-site={s} data-etat={k}>{txt.replace(' : jamais lu — ', ' : ')}</p>)}
          </div>
        </details>
  ) : null;
  // L'état d'une vente : le mot retenu (« À envoyer », « En route »), et l'ambre
  // seulement quand il y a un geste à faire (un colis à envoyer, §7).
  const geste = (l) => l.etat === L.aEnvoyer || motEtatVente(l.etat) === L.aEnvoyer || String(l.etat || '').startsWith(tr('commande.statut.a_verifier'));   // (4 déc.) « à vérifier » attend aussi SON geste
  // (17 nov., lot vitesse-cache — Julien : « ouvrir une vente ça prend du temps, ça bug ») Toucher une vente VINTED
  // ouvre SA fiche (HoteFicheLigne, src/ficheLigne.js), désignée par SON n° de transaction — jamais le titre. Avant, le
  // toucher redessinait tout l'écran Vinted (2 000 ventes : 3 s avant la première image, 15 s de calcul au téléphone)
  // et ne montrait même pas la vente touchée. Leboncoin, Vestiaire, eBay : leur écran, comme avant.
  const ficheToutes = (l) => (l.site === 'vinted' && l.id ? attrsFicheLigne({ contexte: 'vente', site: 'vinted', tx: l.id, cle: l.cle, photo: typeof l.photo === 'string' ? l.photo : '', titre: l.titre || '', prix: prix(l), sous: l.etat ? motEtatVente(l.etat) : '' }) : {});
  // Toucher une vente : SA fiche (Vinted), sinon l'écran de son site — le même chemin au téléphone et à l'ordinateur.
  // (29 nov., finitions-29 — bug mesuré) Toucher une vente eBay, Leboncoin ou Vestiaire de « Toutes » ne faisait RIEN : eBay
  // menait à `ebay_ventes` ⇒ Ventes (l'écran « Commandes » d'eBay est Ventes natif depuis le 20 nov.), Leboncoin et Vestiaire
  // posaient un sous-écran que Ventes natif ne montre plus. Elle ouvre maintenant SA fiche ici : ce qui a été lu (compte, état,
  // N°), son montant tel que la ligne le compte (eBay : Vendu · Pour toi = l'argent REÇU, `montantRecuEbay` ; Leboncoin : le
  // prix de vente ; Vestiaire : ce que Vestiaire verse, `montantRecuVc`), « Ouvrir la commande sur eBay » et « La fiche de
  // l'article » (son N°). Aucune règle neuve : les montants sont ceux de la rangée.
  const [venteEbay, setVenteEbay] = React.useState(null);
  // (9 déc., lot vestiaire-vente-parfaite) « Voir la vente » de la feuille « Nouvelle vente » (src/ecrans/VenteArrivee.jsx) :
  // la vente demandée PAR SON IDENTITÉ (`vestiaire:{productId}`), ouverte dès que sa ligne est là (dans les 60 s).
  const lignesRef = React.useRef([]);
  const ouvrirRef = React.useRef(() => {});   // le geste de « Toutes » lui-même (Vinted compris, 28 déc.)
  const ouvrirDemandee = React.useCallback(() => {
    if (compteSeul) return false;   // (29 déc.) l'instance cachée ne prend jamais la vente demandée (rien n'y est dessiné)
    let d = null; try { d = window.__vrmVenteAOuvrir; } catch (_) { d = null; }
    if (!d || !d.cle || !(Date.now() - Number(d.at) < 60000)) return false;
    const l = (lignesRef.current || []).find((x) => x && x.cle === d.cle);
    if (!l) return false;
    try { window.__vrmVenteAOuvrir = null; } catch (_) {}
    ouvrirRef.current(l);
    return true;
  }, []);
  lignesRef.current = lignesTous;
  React.useEffect(() => { ouvrirDemandee(); }, [lignesTous, ouvrirDemandee]);
  React.useEffect(() => { const f = () => { ouvrirDemandee(); }; window.addEventListener('vrm:ouvrir-vente', f); return () => window.removeEventListener('vrm:ouvrir-vente', f); }, [ouvrirDemandee]);
  const ouvrirToutes = (l) => { const a = ficheToutes(l); if (a['data-fiche-ligne']) { const el = document.createElement('div'); for (const [k, v] of Object.entries(a)) el.setAttribute(k, v); const x = lireLigne(el); if (x) ouvrirLigne(x); return; }
    if (l && ((l.site === 'ebay' && l.ordre) || l.site === 'leboncoin' || l.site === 'vestiaire')) { setVenteEbay(l); return; } onOuvrir(l); };
  ouvrirRef.current = ouvrirToutes;
  const feuilleEbay = venteEbay ? (() => {
    const l = venteEbay; const eb = l.site === 'ebay'; let recu = null; if (eb) { try { recu = montantRecuEbay(l.ordre); } catch (_) { recu = null; } }
    const pourToi = recu && Number.isFinite(recu.eur) ? montant(recu.eur) : '—';
    let lien = ''; if (eb) { try { lien = lienCommandeMarche(marcheEbayDeRef(l.compteRef), l.id) || ''; } catch (_) { lien = ''; } }
    return (
      <Natif.Feuille ouverte titre={l.titre || ''} onFermer={() => setVenteEbay(null)} attrs={{ 'data-toutes-fiche-vente': l.site, ...(eb ? { 'data-toutes-fiche-ebay': l.id } : {}) }}>
        <Natif.Groupe>
          <Natif.Rangee titre={l.compte || NOM[l.site] || l.site} sousTitre={[NOM[l.site] || l.site, l.etat ? motEtatVente(l.etat) : '', l.num ? 'N° ' + l.num : ''].filter(Boolean).join(' · ')}/>
          {l.site !== 'vestiaire' ? (() => { const v = eb ? (l.vendu != null ? dit(l.vendu, l.deviseVendu) : '') : prix(l);   // (1er déc.) eBay : le prix des articles, à part de ce qui est reçu
            return <Natif.Rangee titre={tr('vv.fiche.vendu')} valeur={v || '—'} valeurForte={!eb} attrs={{ 'data-toutes-vendu': v || '' }}/>; })() : null}
          {eb ? <Natif.Rangee titre={tr('vv.fiche.pourToi')} valeur={pourToi} valeurForte attrs={{ 'data-toutes-pour-toi': recu && Number.isFinite(recu.eur) ? String(recu.eur) : '' }}/> : null}
          {/* (12 déc., vestiaire-finitions) La rangée montre ce que Vestiaire verse (`montantRecuVc`, ce que « vendu » compte) ; la
              fiche ajoute « Vendu » = le prix de vente LU (`prixVente`, clé `sellerPrice`, en euros) quand il l'est — jamais l'un sous le nom de l'autre. */}
          {l.site === 'vestiaire' && l.brut && l.brut.prixVente && typeof l.brut.prixVente.valeur === 'number' && String(l.brut.prixVente.devise || '').toUpperCase() === 'EUR'
            ? <Natif.Rangee titre={tr('vv.fiche.vendu')} valeur={montant(l.brut.prixVente.valeur)} attrs={{ 'data-toutes-vendu': montant(l.brut.prixVente.valeur) }}/> : null}
          {l.site === 'vestiaire' ? <Natif.Rangee titre={tr('vv.fiche.pourToi')} valeur={prix(l) || '—'} valeurForte attrs={{ 'data-toutes-pour-toi': prix(l) || '' }}/> : null}
          {/* (9 déc., lot vestiaire-vente-parfaite) La date de vente, l'envoi et le transporteur, tels que la ligne les a lus. */}
          {l.site === 'vestiaire' ? <Natif.Rangee titre={tr('vv.fiche.vendueLe')} valeur={l.t != null ? dateLoc(l.t, { day: 'numeric', month: 'long', year: 'numeric' }) : '—'} attrs={{ 'data-toutes-vendue-le': l.t != null ? String(l.t) : '' }}/> : null}
          {l.site === 'vestiaire' ? <Natif.Rangee titre={tr('vv.fiche.envoi')} valeur={l.etat ? motEtatVente(l.etat) : '—'} attrs={{ 'data-toutes-envoi': l.etat || '' }}/> : null}
          {l.site === 'vestiaire' && l.brut && l.brut.transporteur ? <Natif.Rangee titre={tr('vv.fiche.transporteur')} valeur={String(l.brut.transporteur)}/> : null}
        </Natif.Groupe>
        {/* (9 déc.) LE BORDEREAU dans la vente : le PDF que l'extension a rapatrié (`vc_label_{produit}`), tamponné du N° et du
            titre au clic (`BoutonImprimerVc`, la fonction de Vinted et Leboncoin) — jamais un bordereau acheté par VRM. */}
        {l.site === 'vestiaire' && l.brut && l.brut.bordereau && l.brut.bordereau.id ? <div className="vrm-toutes-bord" data-toutes-bordereau={l.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, margin: '4px 0 12px' }}>
          <BoutonImprimerVc v={{ ...l.brut, id: l.id, num: l.num || '', titre: l.titre }} grand/>
        </div> : null}
        {eb ? <ParcoursAuthenticite order={l.ordre}/> : null}
        {/* (24 déc., compta-restes, 165) « Affaire personnelle » : par l'IDENTITÉ que compte le CA déclaré (`ventesDeclarables`) —
            eBay `ebay:{commande}`, Leboncoin `lbc:{txId}` (jamais l'annonce ni un titre). Sans n° de transaction Leboncoin : rien. */}
        {(() => { const tx = eb ? String(l.id || '') : l.site === 'leboncoin' && l.brut && l.brut.txId != null ? String(l.brut.txId) : '';
          return tx ? <div className="vrm-toutes-perso" style={{ margin: '4px 0 12px' }}><VentePerso depuis={{ contexte: 'vente', site: l.site, tx }} d={DEPS_COMPTA_ART}/></div> : null; })()}
        {lien || l.num || (eb && onGererEbay) ? <Natif.Groupe>
          {eb && onGererEbay ? <Natif.Rangee icone={<Icon name="box" size={22}/>} titre={tr('verre2.eb.gerer')} fin="chevron" onClick={() => { setVenteEbay(null); onGererEbay(l); }} attrs={{ 'data-vn-geste': 'gerer-ebay' }}/> : null}
          {lien ? <Natif.Rangee icone={<Icon name="doc" size={22}/>} titre={tr('ebayLiv.commande')} href={lien} fin="chevron" attrs={{ 'data-vn-geste': 'commande-ebay' }}/> : null}
          {l.num ? <Natif.Rangee icone={<Icon name="info" size={22}/>} titre={tr('vn.g.fiche')} fin="chevron" onClick={() => { setVenteEbay(null); try { window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: String(l.num) })); } catch (_) {} }} attrs={{ 'data-vn-geste': 'fiche' }}/> : null}
        </Natif.Groupe> : null}
      </Natif.Feuille>
    );
  })() : null;
  // (21 nov., ventes-lisibles) L'ACHAT de chaque vente (Relier, prix d'achat), toutes plateformes : les règles de la section des
  // colis de Ventes (`RELIER_VENTES.de`, src/App.jsx Comptabilite) — Vinted par SON n° de transaction, les autres par leur identité.
  const achatToutes = (l) => (l && l.id != null && RELIER_VENTES.de ? RELIER_VENTES.de(l) : null);
  // (19 nov. soir, NATIF.md §2 bis) À l'ordinateur : le TABLEAU DE TRAVAIL (src/natif/ecrans/VentesTableau.jsx) — les MÊMES
  // lignes, la même étiquette d'état, le même ordre ; ce qui change : Statut à compteurs, colonnes, tri, sélection, et
  // « Imprimer les bordereaux » des ventes cochées (le chemin `imprimerLot` des colis, `vrm:imprimer-choix`).
  const bande = surTerminees && (ordiT || enCours || lignes.length || !lignesCase.length || depuisV == null) ? <BandeTerminees b={lignesF.length || !enCours ? bandeV : null} sansDate={sansDateV} enCours={enCours || (depuisV != null && versements === undefined && lignesCase.some((l) => l.site === 'vinted'))} periode={periodeV} ordinateur={ordiT} onCompleter={NET_VENTES.completer ? () => NET_VENTES.completer() : null}/> : null;
  // Une période vide le dit, et rend tout d'un toucher.
  // (1er janv. 2027) Le 1er du mois, « Ce mois » est vide : la période voisine qui a des ventes est proposée, avec leur nombre.
  const voisine = surTerminees && !enCours && depuisV != null && !lignes.length ? periodeVoisine(lignesCase, periodeV) : null;
  const videPeriode = voisine ? <div className="vrm-toutes-vide vco-vide" data-vco-vide="" data-vco-voisine={voisine.p} data-vco-voisine-n={String(voisine.n)}>
    <p className="vrm-toutes-vide-titre">{tr('vco.vide.' + periodeV)}</p>
    <div className="vco-vide-gestes"><Bouton variante="secondaire" onClick={() => choisirPeriode(voisine.p)}>{tr('vco.long.' + voisine.p)} · {voisine.n.toLocaleString(localeCourante())}</Bouton>
      {voisine.p !== 'tout' ? <Bouton variante="texte" onClick={() => choisirPeriode('tout')}>{tr('vco.toutVoir')}</Bouton> : null}</div></div> : null;
  const pasSuT = visibles.some((e) => e[1] === 'pas-su');
  const lotsVus = useLotsVentes();
  const lignesT = React.useMemo(() => {
    if (!ordiT) return undefined;
    const depuisT = surTerminees ? null : { tout: null, j7: 7, j30: 30 }[filtreT.periode];
    return enCours && !lignes.length ? undefined : (pasSuT && !lignes.length ? null
      : lignes.filter((l) => (depuisT == null || (l.t != null && Date.now() - l.t <= depuisT * 86400000)) && (vFiltre !== 'averifier' || !!l.doute))
        .map((l) => (l.site === 'vinted' && lotsVus[String(l.id)] ? { ...l, lot: lotsVus[String(l.id)] } : l)));
  }, [ordiT, filtreT.periode, enCours, lignes, pasSuT, vFiltre, lotsVus]);
  // (29 déc., revue « ventes ») L'instance CACHÉE qui ne sert qu'à publier les nombres des onglets (`compteSeul`, src/App.jsx) : tous
  // les calculs et la publication ci-dessus ont tourné ; elle ne dessine AUCUNE liste (ni tableau de 100 rangées, ni 60 rangées au
  // téléphone) et ne lit pas les factures Pro.
  const [tropLongR, setTropLongR] = React.useState(false);
  React.useEffect(() => { if (compteSeul || caseL !== 'retours') return undefined; setTropLongR(false); const t = setTimeout(() => setTropLongR(true), 20000); return () => clearTimeout(t); }, [caseL, compteSeul]);
  if (compteSeul) return null;
  const retoursEbay = caseL === 'retours' && (seulSite ? seulSite.size === 1 && seulSite.has('ebay') : !!sitesTous && sitesTous.size === 1 && sitesTous.has('ebay'));
  // (2 janv. 2027) « Retours et litiges » d'eBay : la même attente que les cartes du dessus (retours ET litiges), 20 s au plus ; la place des
  // filtres est gardée s'il y en avait la dernière fois. Et « aucun retour ni litige » ne se dit que si tout est LU et à zéro.
  const attenteR = retoursEbay && !videPeriode && !tropLongR && ((enCours && !lignes.length) || !cartesR || (!cartesR.n && (cartesR.etat === 'encours' || !!(suivisR && suivisR.enCours))) || (resteVideR && !litE));
  const os = (h, st) => ({ display: 'block', height: h, margin: '0 0 8px', ...st });
  const attenteRetours = attenteR ? <div data-toutes-attente="" role="status" aria-busy="true" aria-label={PAS_SU.enCours}><div aria-hidden="true" data-toutes-attente-retours="" style={{ boxSizing: 'border-box', padding: ordiT ? '1px 16px 0' : '12px 16px 0' }}>
    {filtresDeLaDerniereFois('ebay') ? <span data-attente-filtres="" style={{ display: 'flex', gap: 6, margin: ordiT ? '0 0 22px' : '-16px 0 27px' }}>{[112, 136].map((w) => <span key={w} className="n-os" style={{ display: 'block', width: w, height: ordiT ? 36 : 44, borderRadius: 10, margin: 0 }}/>)}</span> : null}
    <span className="n-os" style={os(14, { width: 140, margin: ordiT ? '14px 0 11px' : '3px 0 7px' })}/>{[0, 1, 2].map((k) => <span key={k} data-attente-rang="" className="n-os" style={os(84, { borderRadius: 12 })}/>)}</div></div> : null;
  const litVusE = litE && reclamR ? { ...litE, lignes: litE.lignes.filter((l) => l.sorte !== 'reclamation') } : litE;   // le bloc « Répondre… » ouvert montre déjà les réclamations
  const aVoirR = caseL === 'retours' && !attenteR && litVusE && (litVusE.ko.length || litVusE.lignes.length) ? <LitigesEbayAVoir litiges={litVusE} onRelire={relireLitE} nomDe={reliesE.length > 1 ? nomLitE : null} ordinateur={ordiT}/> : null;
  const phraseRienR = rienR ? <p className="vrm-toutes-vide-titre" data-toutes-vide-case="retours">{tr('vq.vide.retours')}</p> : null;
  if (ordiT && caseL === 'retours' && !videPeriode && (attenteR || (!lignes.length && !enCours))) return (
    <div className="vrm-ventes-toutes" data-ventes-toutes={attenteR ? 'lecture' : 'lu'} data-n="0" data-ventes-liste="retours">
      {repliJamais && !enBas ? <div style={{ padding: '0 16px' }}>{repliJamais}</div> : null}
      {attenteRetours}
      {aVoirR}
      {phraseRienR ? <div className="vrm-toutes-vide" data-toutes-vide="">{phraseRienR}</div> : null}
      {!attenteR && visibles.length ? <p data-toutes-etat-retours="" style={{ margin: 0, padding: '8px 16px', fontSize: 13, color: C.muted }}>{visibles.map(([, , txt]) => txt).join(' ')}</p> : null}
      {cachesSC}
      {repliJamais && enBas ? <div style={{ padding: '12px 16px 0' }}>{repliJamais}</div> : null}
      {feuilleEbay}<PisteVenteOuverte/>
    </div>
  );
  if (ordiT) {
    // (11 déc., train #1869) Ma journée « N ventes à vérifier sur Vinted › » à l'ordinateur : le tableau aussi n'a que celles-là
    // (`douteEnvoi`), et le filtre est DIT dans la barre (« À vérifier », retirable) — jamais un filtre caché.
    // (5 déc.) Le site et le compte : la barre Plateformes · Comptes au-dessus du tableau (plus une entrée cachée du menu).
    const filtresT = [
      ...(surTerminees ? [] : [{ cle: 'periode', libelle: tr('tableau.filtre.periode'), valeur: filtreT.periode, onChange: (v) => setFiltreT((f) => ({ ...f, periode: v })),
        options: [{ cle: 'tout', libelle: tr('tableau.filtre.toutePeriode') }, { cle: 'j7', libelle: tr('tableau.filtre.jours', { n: 7 }) }, { cle: 'j30', libelle: tr('tableau.filtre.jours', { n: 30 }) }] }]),
      ...(vFiltre === 'averifier' ? [{ cle: 'averifier', libelle: tr('envoi.doute.label'), valeur: 'averifier', onChange: (v) => { if (v !== 'averifier') setVFiltre(FILTRE_VENTES_DEFAUT); },
        options: [{ cle: 'averifier', libelle: tr('envoi.doute.label') }, { cle: 'tous', libelle: tr('tableau.tousStatuts') }] }] : []),
    ];
    const etatsT = visibles.length ? visibles.map(([, , txt]) => txt).join(' ') : '';
    return (
      <div className="vrm-ventes-toutes" data-ventes-toutes={enCours ? 'lecture' : 'lu'} data-n={String(lignes.length)} data-ventes-liste={caseL || 'toutes'}>
        {repliJamais && !enBas ? <div style={{ padding: '0 16px' }}>{repliJamais}</div> : null}
        {resumeVc ? <div style={{ padding: '12px 16px 0' }}>{resumeVc}</div> : null}
        {bande}
        {aVoirR}
        {videPeriode}
        <VentesTableau recue={surTerminees} Photo={PhotoVinted} transporteurDe={transporteurLigne} achatDe={achatToutes} netDe={sommesV ? (l) => (NET_VENTES.de ? NET_VENTES.de(l) : null) : null} euros={(c) => montant(c / 100)} lignes={lignesT} pied={etatsT} majLe={lueVinted && majLeT != null ? lueVinted : majLeT} onRafraichir={() => { setMajLeT(undefined); try { window.dispatchEvent(new Event('vrm:relire-coque')); } catch (_) {} }}
          compte={null} filtres={filtresT} prix={prix} motEtat={motEtatVente} nomSite={nomSiteT} logoSite={(x) => <LogoSiteN site={x} taille={18} nom={NOM[x] || x}/>}
          logoTransporteur={(t) => (t && t.cle ? <LogoTransporteur cle={t.cle} taille={24}/> : null)} Icon={Icon}
          factureDe={factureDe} statutsVue={caseL ? [] : statutsV} onStatutsVue={(liste) => setVFiltre(statutsVersFiltreVentes(liste))}
          imprimable={(l) => l.site === 'vinted' && motEtatVente(l.etat) === L.aEnvoyer}
          onImprimer={(ls) => { try { window.dispatchEvent(new CustomEvent('vrm:imprimer-choix', { detail: { tx: ls.filter((l) => l.site === 'vinted').map((l) => String(l.id)) } })); } catch (_) {} }}
          onOuvrir={ouvrirToutes}/>
        {cachesSC}
        {repliJamais && enBas ? <div style={{ padding: '12px 16px 0' }}>{repliJamais}</div> : null}
        <VentesAutresHorsPlan lignes={lignesHorsPlan.map((l) => ({ cle: l.cle, site: l.site, compteId: l.hp, compte: l.compte, titre: l.titre, prix: prix(l), aEnvoyer: geste(l) }))} onPro={onPro}/>
        {feuilleEbay}<LiensVenteOuverte lignes={lignes} cleDe={(l) => ficheToutes(l)['data-fiche-ligne'] || ''}/><PisteVenteOuverte/>
      </div>
    );
  }
  return (
    <div className="vrm-ventes-toutes vt-v4-tel" data-ventes-toutes={enCours ? 'lecture' : 'lu'} data-n={String(lignes.length)} data-ventes-liste={caseL || 'toutes'}>
      {/* (5 déc.) « Statut » sous la barre Plateformes · Comptes (rien sous « Annulées » : la liste n'a qu'un statut). */}
      {resumeVc}
      {bande}
      {caseL ? null : <div className="n-vt-compte-tel" data-ventes-statut-tel={vFiltre}><FiltreSeulVentes filtre={filtreStatutTel}/></div>}
      {visiblesHaut.length > 0 && (
        <div className="vrm-toutes-etats" style={{ display: 'flex', flexDirection: 'column', gap: 2, margin: '4px 0 10px', fontSize: 13, color: C.muted, lineHeight: 1.45 }}>
          {visiblesHaut.map(([s, k, txt]) => <div key={s} data-toutes-etat-site={s} data-etat={k} style={{ color: C.warn }}>{txt}</div>)}
        </div>
      )}
      {enBas ? null : repliJamais}
      {aVoirR}
      {videPeriode ? videPeriode : attenteRetours ? attenteRetours : aVoirR && !lignes.length ? null : lignes.length === 0 && enCours ? <div data-toutes-attente="" role="status" aria-busy="true" aria-label={PAS_SU.enCours}>{visiblesHaut.length
        ? <div aria-hidden="true" style={{ display: 'grid', gap: 8, padding: '0 16px' }}>{[0, 1, 2, 3, 4].map((k) => <span key={k} className="n-os" style={{ height: 84, borderRadius: 10, margin: 0 }}/>)}</div>
        : <AttenteSuite ecran="ventes"/>}</div>
        : lignesTel.length === 0 && lignesAnnul.length > 0 ? null
        : caseL === 'retours' && lignes.length === 0 && !enCours && !rienR && !visibles.length ? null   /* des cartes au-dessus, ou pas encore tout lu : jamais « aucun » */
        : lignes.length === 0 && sitesTous && sitesTous.size === 1 && sitesTous.has('ebay') && ebayTous && Array.isArray(ebayTous.items) && !(ebayTous.illisibles || []).length && !(rienR && ebayTous.items.length) ? null   /* (31 déc.) eBay sans vente : le bloc de src/ebay/stats/SansVente.jsx, jamais « sur tous tes sites » */
        : lignes.length === 0
        ? <div data-toutes-vide="" className="vrm-toutes-vide" data-acc-vide="ventes">
            {enCours ? <p>{PAS_SU.enCours}</p>
              : rienR ? phraseRienR
              : caseL && caseL !== 'retours' && lignesF.length ? <p className="vrm-toutes-vide-titre" data-toutes-vide-annulees={caseL === 'annulees' ? '' : undefined} data-toutes-vide-case={caseL}>{tr(caseL === 'annulees' ? 'fsc.annulees.vide' : 'vq.vide.terminees')}</p>
              : visibles.some((e) => e[1] === 'pas-su' || e[1] === 'partiel') ? <p>Aucune vente lue : une lecture a échoué (ci-dessus). Rien n’est perdu.</p>
              : sansCompteVinted ? <><p className="vrm-toutes-vide-titre">Tes ventes arriveront ici</p><p data-toutes-etat-site="vinted" data-etat="jamais" data-acc-vide-pourquoi="">Vinted : aucun compte relié. Installe l’extension VRM {ouExtensionIci()}, puis ouvre vinted.fr.</p><AccVide cle="ventes" lien="?tab=settings&reglage=verifier" sansPourquoi/></>
              : <><p className="vrm-toutes-vide-titre">Aucune vente pour l’instant</p><p data-acc-vide-pourquoi="">Dès qu’un article part, il apparaît ici, sur tous tes sites.</p><AccVide cle="ventes" lien="?tab=settings&reglage=verifier" sansPourquoi/></>}
          </div>
        : (
          <div className="vrm-toutes-liste">
            {/* (11 nov., lot accessibilité) Plus de role="list"/"listitem" : un <button role="listitem"> n'était plus
                annoncé comme un bouton (rôle ARIA faux) ; la liste reste une suite de boutons. */}
            {/* (21 nov., ventes-lisibles — Julien : « beaucoup trop petit […] il n'y a même pas le nom de la paire en entier avec la
                taille ») La rangée native de Ventes (src/natif/ecrans/VentesTableau.jsx `VentesListeTel`) : vignette de 64, le titre
                ENTIER, « logo · N° · Marque · T42 », prix · étiquette · transporteur · date, et l'achat (Relier, prix d'achat) au pied.
                Les mêmes lignes, le même ordre, le même toucher (SA fiche, `ficheToutes`). */}
            {/* (10 déc., bugs iPhone) Au téléphone : LES MÊMES RANGÉES que les autres cases de Ventes (À envoyer, En route —
                src/natif/ecrans/Ventes.jsx `RangeeV3Vente`) : vignette de 50, « Modèle · taille », le prix à droite, puis la plaque N° et
                « état · date ». Avant : la rangée de l'ancien design (« taille 43 », le lien bleu, une carte dans la carte). L'achat
                (Relier, prix d'achat) et la facture restent dans SA fiche (le même toucher, `ficheToutes`). */}
            <ListeGroupee attrs={{ 'data-vt-liste-tel': String(Math.min(n, lignesTel.length)), 'data-vt-v4': '' }}>
              {lignesTel.slice(0, n).map((l) => <RangeeToutesV4 key={l.cle} l={l} plusieurs={tousComptesT.length > 1} caseL={caseL} prix={prix} jour={jour} onOuvrir={ouvrirToutes}
                attrs={{ ...ficheToutes(l), 'data-annul-motif': l.annul ? l.annul.motif : undefined }}/>)}
            </ListeGroupee>
            {lignesTel.slice(0, n).map((l) => (ficheToutes(l)['data-fiche-ligne'] ? <DansFiche key={'df:' + l.cle} cle={ficheToutes(l)['data-fiche-ligne']} place="actions" seulementFiche>
                <LiensDansFiche l={l}/>
                <Bouton variante="secondaire" data-toutes-gestes={l.id} onClick={() => { fermerLigne(); onOuvrir(l); }}>{tr('ventes.gestesVinted')}</Bouton>
              </DansFiche> : null))}
            {lignesTel.length > n && <Bouton variante="secondaire" plein data-toutes-plus="" onClick={() => React.startTransition(()=>setN((x) => x + 60))} style={{ marginTop: 12 }}>Afficher {Math.min(60,lignesTel.length-n) > 1 ? `les ${Math.min(60,lignesTel.length-n)} suivantes` : 'la suivante'}</Bouton>}
          </div>
        )}
      {/* (22 nov.) « Annulées · N » : UN groupe replié, tous sites mélangés (logo du site sur la rangée), le motif quand la
          plateforme le dit. Comptées ici et dans Statistiques, jamais dans le Vendu ni le Reçu. */}
      {cachesSC}
      {lignesAnnul.length > 0 && (
        <details className="vrm-toutes-repli vrm-toutes-annulees" data-toutes-annulees={String(lignesAnnul.length)}>
          <summary className="vrm-toutes-repli-tete"><span className="vrm-toutes-repli-txt">{tr('annul.groupeN', { n: lignesAnnul.length })}</span><span className="vrm-toutes-repli-chevron" aria-hidden="true">›</span></summary>
          <div className="vrm-toutes-liste vrm-toutes-annulees-liste">
            <ListeGroupee attrs={{ 'data-vt-liste-tel': String(Math.min(nAnnul, lignesAnnul.length)), 'data-vt-v4': '' }}>
              {lignesAnnul.slice(0, nAnnul).map((l) => <RangeeToutesV4 key={l.cle} l={l} plusieurs={tousComptesT.length > 1} prix={prix} jour={jour} onOuvrir={ouvrirToutes}
                attrs={{ ...ficheToutes(l), 'data-annul-motif': l.annul.motif }}/>)}
            </ListeGroupee>
            {lignesAnnul.length > nAnnul && <Bouton variante="secondaire" plein data-toutes-annulees-plus="" onClick={() => React.startTransition(() => setNAnnul((x) => x + 30))} style={{ marginTop: 12 }}>{tr('annul.voirPlus', { n: Math.min(30, lignesAnnul.length - nAnnul) })}</Bouton>}
          </div>
        </details>
      )}
      {/* (9 nov., Solo par plateforme) Les ventes Leboncoin / eBay / Vestiaire des comptes d'achat, en aperçu. */}
      <VentesAutresHorsPlan lignes={lignesHorsPlan.map((l) => ({ cle: l.cle, site: l.site, compteId: l.hp, compte: l.compte, titre: l.titre, prix: prix(l), aEnvoyer: geste(l) }))} onPro={onPro}/>
      {visiblesBas.length > 0 ? <div className="vrm-toutes-etats vrm-toutes-etats-bas" style={{ padding: '10px 16px 0', fontSize: 13, color: C.muted, lineHeight: 1.45 }}>
        {visiblesBas.map(([s, k, txt]) => <div key={s} data-toutes-etat-site={s} data-etat={k}>{txt}</div>)}
      </div> : null}
      {enBas ? repliJamais : null}
      {feuilleEbay}<PisteVenteOuverte/>
    </div>
  );
}
// (10 déc., bugs iPhone) LA RANGÉE v4 D'UNE VENTE DE LA LISTE (téléphone) — la même que `RangeeV3Vente` (src/natif/ecrans/Ventes.jsx).
const NOMS_SITE_RANGEE = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
// (15 déc., ventes-iphone) Sous une case, l'état que la case dit déjà (« Vendue » sous Terminées, « Annulée » sous Annulées) ne se redit
// pas sur chaque rangée (§7 : la même phrase sur chaque ligne est UNE phrase — ici, le nom de la case) ; un autre état (« Suspendue »,
// « Retour en cours » sous Retours et litiges) reste écrit.
const CAT_DE_CASE = { terminees: 'terminee', annulees: 'annulee' };
function RangeeToutesV4({ l, caseL = '', prix, jour, onOuvrir, attrs, plusieurs = false }) {
  const lots = useLotsVentes(), lot = l.site === 'vinted' ? lots[String(l.id)] || null : null;   // par le n° de SA transaction
  const photo = typeof l.photo === 'string' ? l.photo : '';
  const motLu = l.etat ? motEtatVente(l.etat) : '';
  const mot = motLu && CAT_DE_CASE[caseL] && categorieVente(motLu) === CAT_DE_CASE[caseL] ? '' : motLu;
  // Sous une case, un état qui n'est pas celui de la case (« Suspendue » sous Retours et litiges) se dit EN ENTIER : deux lignes, la
  // date puis l'état (le compte, le moins utile, se tait) plutôt que « 11 déc. · Suspen… ».
  const motDeux = !!(caseL && mot);
  const p = prix(l), quand = caseL === 'terminees' ? (l.recuT != null ? tr('vco.recuJour', { d: jour(l.recuT) }) : l.t != null ? tr('vco.vendueJour', { d: jour(l.t) }) : jour(l.t)) : jour(l.t);
  // (31 déc., v19-ventes — « je voudrais aussi voir les transporteurs » ; « il faudrait afficher le compte ») UNE seconde ligne
  // (src/ventes/SousVente.jsx) : N° · date · logo du transporteur LU par l'identité de SA vente · compte. « Annulées » garde sa rangée (« c'est pas mal »).
  const uneLigne = caseL !== 'annulees';
  const plaque = lot ? null : l.num ? <span className="n-v3-n" data-vn-plaque="" data-vt-num={l.num}>{l.num}</span> : !l.numPasSu ? <span className="n-v3-n n-vt-num-inconnu" data-vn-plaque="" data-vt-num="?" role="img" aria-label={tr('vq.numInconnuAria')}>{tr('vq.numInconnu')}</span> : <span className="n-v3-n" data-vn-plaque-attente="" aria-hidden="true" style={{ visibility: 'hidden' }}>00</span>;
  return (
    <LigneListe image={lot ? <PileLot lot={lot} PhotoVinted={PhotoVinted} taille={50}/> : <Natif.Vignette src={photo} alt="" taille={50} image={photo ? <PhotoVinted src={photo} alt="" loading="lazy" decoding="async"/> : null}/>}
      titre={lot ? <TitreLot lot={lot} titre={l.titre}/> : uneLigne ? <TitreVente titre={l.titre} taille={l.taille}/> : titreTaille(l.titre, l.taille)} valeur={p ? <span className="n-vr-prix" data-vt-prix="">{p}</span> : null} onClick={() => onOuvrir(l)} className={'n-vt-rang' + (uneLigne ? ' vco-rang' : '') + (lot ? ' n-vt-rang-lot' : '')}
      // (11 déc., banc vestiaire-messages-comptes B) « Toutes » mélange les sites : chaque rangée porte le logo de SON site (§2.11,
      // src/natif/LogoSite.jsx), Vinted compris, comme la rangée d'avant 709d815c9d (`MetaVente`) — nommé pour le lecteur d'écran.
      // (15 déc., ventes-iphone — captures iPhone de Julien : « Vendue · arthuror2 · 26 n… », la date coupée) LA DATE D'ABORD, puis l'état,
      // puis le compte : à 390 px c'est le compte (le moins utile) que la ligne coupe, jamais la date. Et UN N° PARTOUT (« numéros
      // partout ») : le N° de SA vente (identité), sinon « N° ? » une fois ses sources lues (`numPasSu` : rien, jamais un « ? » d'attente).
      sous={uneLigne ? <SousVente site={l.site} nomSite={NOMS_SITE_RANGEE[l.site] || l.site} num={plaque} tr={transporteurLigne(l)} compte={plusieurs || motDeux ? l.compte : ''}
        attrsTexte={{ 'data-vt-meta': '' }} texte={<>{quand && !motDeux ? <span className="n-vt-jour" data-vt-jour="">{quand}</span> : null}{mot ? <>{quand && !motDeux ? ' · ' : ''}<span className="n-vr-etat" data-vr-etat={categorieVente(mot)}><span className="n-vr-mot">{mot}</span></span></> : null}</>}/>
        : <span className="n-v3-sous-bloc" style={{ display: 'contents' }}>{l.site ? <span className="n-vt-site-tel" data-vt-logo-site={l.site}><LogoSiteN site={l.site} taille={16} nom={NOMS_SITE_RANGEE[l.site] || l.site}/></span> : null}{plaque}<span className={'n-v3-sous-texte' + (motDeux ? ' n-vt-meta-deux' : '')} data-vt-meta="" data-vt-meta-deux={motDeux ? '' : undefined}>{jour(l.t) ? <span className="n-vt-jour" data-vt-jour="">{jour(l.t)}</span> : null}{mot ? <>{jour(l.t) ? (motDeux ? <br/> : ' · ') : ''}<span className="n-vr-etat" data-vr-etat={categorieVente(mot)}><span className="n-vr-mot">{mot}</span></span></> : null}{l.compte && !motDeux ? ((jour(l.t) || mot) ? ' · ' : '') + l.compte : ''}</span></span>}
      // L'IDENTITÉ de SA vente sur la rangée, comme la rangée d'avant (VentesTableau `LigneTermineeTel`) : site, id, date, statut.
      attrs={{ 'data-cible': cibleRangVente({ site: l.site, id: l.id }), 'data-vt-rang': l.cle, 'data-toutes-vente': l.site, 'data-toutes-id': l.id, 'data-vrm-ts': tsLigne(l.t), 'data-toutes-compte': l.compte || '', 'data-vco-recu': caseL === 'terminees' ? (l.recuT != null ? String(l.recuT) : '') : undefined, 'data-ordre-t': (caseL === 'terminees' ? l.recuT ?? l.t : l.t) != null ? String(caseL === 'terminees' ? l.recuT ?? l.t : l.t) : '', 'data-vt-statut': categorieVente(motLu), 'data-vt-mot': motLu || undefined, ...(attrs || {}) }}/>
  );
}
export { VentesToutes };
