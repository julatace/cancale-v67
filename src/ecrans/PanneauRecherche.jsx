// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { estBientotIci } from '../plateformesOuvertesApp.js';   // (29 déc., coutures-sites-bientot) un site fermé n'est pas cherché
import { motifRecherche } from '../parcoursQuotidien.js';
import { motsVendeur } from '../profilVendeur.js';
import { lireNumeroCherche } from '../rechercheNumero.js';
import { ventesDuMois } from '../rechercheVocale.js';
import { LigneVoix } from '../composants/voix.jsx';
import { GardeEcran } from '../composants/GardeEcran.jsx';
import { fichesPour as fichesAidePour, chercherAide } from '../aideFiches.js';
import { indexMemo as indexRechercheMemo, chercherPartout, destinationResultat, suggestions as suggestionsRecherche, reconnaitreRequete, GENRES_REQUETE, GROUPES_LOUPE, IDENTITES_EXACTES, phraseNonLues, cleSku, ouvertureDirecte, identiteSansReponse } from '../rechercheUnique.js';
import { Vivant as RechercheVivante } from '../LoupeVivante.jsx';
import { FIL_RECHERCHE, memoSur, numerosDesVentes, facturesPourRecherche, motPastille, MOTIFS as MOTIFS_RECHERCHE, noterRecent, oublierRecents, demanderOuverture, requeteEmails, ventesAutresPourRecherche, annoncesEbayPourRecherche } from '../rechercheEcran.js';
import { LogoTransporteur } from '../PastilleTransporteur.jsx';
import { publicationColisFraiche } from '../design/carteChiffres.js';
import { motEtatVente } from '../ventesEcran.js';   // (18 déc., chasse-defauts-suite) l'état d'une vente : les mots de Ventes
import { redirigerOnglet } from '../navigationTache.js';
import { CLE_STOCK_IMPORTE } from '../importStockCles.js';
import { importeesPourRecherche } from '../stockImporteVue.js';
import { LogoSite } from '../SelecteurSites.jsx';
import { actionsPour } from '../annulerCommandes.js';
import { chercherEcrans } from '../rechercheEcransReglages.js';   // (22 déc., recherche-unique) les écrans et les réglages
import { tr, localeCourante } from '../i18n/index.js';
import { stockDansOffreApp } from '../abonnement/stockOffre.js';   // (23 déc., essentiel-leger) Stock fermé ⇒ la fiche, jamais l'écran Stock
import { abonnementPublie } from '../abonnement/etatAbonnement.js';
import { AUTH } from '../App.jsx';
import { cleVue } from '../abonnement/voirComme.js';
import { porteeAppLue, resultatMontre, indexMontre } from '../abonnement/porteApp.js';
import { rechercheParNumero, lbcAnnulee, commandeEbayEngagee } from '../App.jsx';   // (12 déc., une-verite) les actions d'un N° VENDU
import { C, CARRIERS, DEMANDE_EBAY_CIBLE, DEMANDE_REGLAGE_SOUS, DEMANDE_STOCK_CHERCHE, FermeAuRetour, Icon, ONGLETS_DEPLACES, PROFIL_VENDEUR, PhotoVinted, Pourquoi, _acctCache, aLaDemande, archiveNumeros, carrierKey, casesDe, cleNum, comptesRecherche, demanderVue, dimsMeuble, etapeAchat, etapeVente, graviteCases, lireStockImporte, load, meubleACases, nomCase, normalizePlan, numEbayLu, numLigneEbay, numeroLbcIdentite, orderPhoto, ouvrirAtelier, poserCible, prefixeNumeros, prixCourt, vendActuel } from '../App.jsx';

// ⟦← App.jsx #2⟧
import { ligneEmail, siteExpediteur, monogramme } from "../boiteEmails.js";
import { expediteurLisible } from "../journalEmail.js";
// ⟦← App.jsx #3⟧   // (22 nov., style-clarte) la liste groupée des comptes (feuille d'état de l'extension)
import { LogoSite as LogoSiteRang } from "../natif/LogoSite.jsx";
// ⟦← App.jsx #4⟧
import LigneCouleurLoupe from '../LigneCouleurLoupe.jsx';
// ⟦← App.jsx #5⟧   // (14 nov., refonte des listes) Ma journée, Ventes, Annonces : une carte héros, des rangées denses, rien qui déborde — après le système, avant la tablette
// (14 nov., chantiers 92–95) Listes : la recherche en PHRASE sans IA (src/recherchePhrase.js) en capsules,
// cocher en glissant le doigt, épingler en haut, comparer deux paires — docs/passation/2026-11-14-listes-recherche.md.
import { analyserPhrase, estPhrase, filtrerPhrase, ailleurs as phraseAilleurs, jourParis as jourParisPhrase } from '../recherchePhrase.js';
// ⟦← App.jsx #6⟧
// ⟦→ ecrans/Comptabilite.jsx #106⟧
import { CapsulesPhrase } from '../ui/CapsulesPhrase.jsx';
// ⟦← App.jsx #7⟧ // (8 nov.) style de ./ui/ComparerFeuille.jsx, gardé à sa place (son écran est chargé à la demande)
import { retirerPublie as retirerPubliePhrase } from '../../api/_lib/retrait-colis.js';
import { NOM_TRANSPORTEUR as NOM_TRANSPORTEUR_PHRASE, filtreApplicable as filtreApplicablePhrase } from '../recherchePhrase.js';

// ⟦← App.jsx #1⟧
// ⟦→ ecrans/Comptabilite.jsx #47⟧
const ToutSurLeNumero = aLaDemande(() => import('./Loupe.jsx').then((m) => ({ default: m.ToutSurLeNumero })));
// ⟦← App.jsx #8⟧
// (15 nov., vendre plus) TOUS les N° rangés et leur lieu, pour la loupe (src/rechercheUnique.js, `stock`) :
// le plan (pièce · meuble · case, les MÊMES règles qu'`ouEstNumero`) et le garage. `brut` : le texte rangé de
// `vrm_room_plan` (relu seulement s'il change) ; illisible ⇒ seulement le garage. Rien n'est écrit.
const stockPourRecherche = (brut, grille) => {
  const out = [];
  let plan = null; try { plan = brut ? normalizePlan(JSON.parse(brut)) : null; } catch (_) { plan = null; }
  for (const rm of ((plan && plan.rooms) || [])) for (const it of (rm.items || [])) {
    const lieu = [rm.name, it.name].filter(Boolean).join(' · ');
    try {
      if (meubleACases(it)) {
        const { nr, nc } = dimsMeuble(it); const { mode } = casesDe(it); const vue = graviteCases(it.slots, nr, nc, mode, it, rm.room && rm.room.wallH);
        for (const k in vue) for (const v of (vue[k] || [])) if (v != null && String(v).trim()) out.push({ numero: String(v), lieu: [lieu, nomCase(nr, k, mode, it)].filter(Boolean).join(' · ') });
      }
    } catch (_) {}
    if (Array.isArray(it.nums)) for (const v of it.nums) if (v != null && String(v).trim()) out.push({ numero: String(v), lieu });
    if (it.num != null && String(it.num).trim()) out.push({ numero: String(it.num), lieu });
  }
  for (const [box, arr] of Object.entries(grille || {})) if (Array.isArray(arr)) for (const v of arr) if (v != null && String(v).trim()) out.push({ numero: String(v), lieu: String(box) });
  return out;
};
// ⟦← App.jsx #9⟧   // (30 nov., S2a) le nom gardé au build minifié : le banc rendus-coque compte ses rendus
// (2 déc., budget-demarrage) LA RECHERCHE (la loupe), ouverte d’un geste : son rendu sort d’AppCoeur tel quel (le même JSX ;
// ce qu’il lisait d’AppCoeur lui est passé, les mêmes valeurs, au même rendu — aucune n’est réaffectée), puis part dans
// un morceau à la demande (scripts/decouper-app.cjs). Rien ne change à l’écran, seulement le moment où son code arrive.
function PanneauRecherche({ achatDuNum = null, gsOpen, fermerRecherche, vintedAccounts, gsData, numData, invoices, garageGrid, setGsRecents, setGsOpen, setFicheNum, setGarageLocate, setTab, subVoulue, collerOuvrir, ficheDeLoupe, lancerActionRecherche, setGsQ, ordi, hautRecherche, clavierPanneau, streamOn, gsRecents, gsChampRef }) {
  return <GardeEcran nom="recherche" feuille onFermer={fermerRecherche}><RechercheVivante rendre={(fil, gsQLent)=>{
        const gsMax = fil.max && fil.max.q === gsQLent ? fil.max.m : {};
        const setGsMax = (f) => FIL_RECHERCHE.poser((s) => ({ ...s, max: { q: gsQLent, m: f(s.max && s.max.q === gsQLent ? s.max.m : {}) } }));
        const gsEmails = fil.emails;
        // (6 nov., v36) LA LOUPE UNIVERSELLE : la frappe reste fluide — le calcul suit la
        // valeur DIFFÉRÉE (`gsQLent`, React la reprend quand il a le temps), l'index est
        // mémorisé tant que ses sources sont les mêmes objets (`memoSur`, `indexMemo`).
        const qBrut = gsQLent;
        const q = qBrut.trim().toLowerCase();
        const okUid = memoSur('gs-comptes', [vintedAccounts], () => comptesRecherche(vintedAccounts));
        // Les fiches N° : relues seulement quand le texte rangé change (le même texte ⇒ le même objet).
        let brutFiches = null; try { brutFiches = localStorage.getItem('vinted_annonce_numeros'); } catch (_) {}
        const fichesToutes = memoSur('gs-fiches', [brutFiches], () => load('vinted_annonce_numeros', {}) || {});
        const fiches = memoSur('gs-fiches-cpt', [fichesToutes, okUid], () => { if (!okUid) return fichesToutes; const o = {}; for (const [id, e] of Object.entries(fichesToutes)) if (!e || !e.accountId || okUid.has(String(e.accountId))) o[id] = e; return o; });
        // (10 nov., lot AX) Pas encore lu (ni le cache de l'app, ni la lecture de la loupe) ⇒ `null`,
        // et la loupe le DIT (« Achats pas encore lus ») au lieu de se taire.
        const soldCache = ((_acctCache['sold'] && _acctCache['sold'].items) || []).length ? _acctCache['sold'].items : gsData ? gsData.sold : null;
        const buyCache = ((_acctCache['purchased'] && _acctCache['purchased'].items) || []).length ? _acctCache['purchased'].items : gsData ? gsData.bought : null;
        let brutOv = null; try { brutOv = localStorage.getItem('vinted_sale_overrides'); } catch (_) {}
        const numerosTx = memoSur('gs-ntx', [fichesToutes, numData && numData.txnItem, brutOv], () => numerosDesVentes(fichesToutes, numData && numData.txnItem, load('vinted_sale_overrides', {}) || {}));
        const factures = memoSur('gs-fac', [invoices, gsData && gsData.facturesPro], () => facturesPourRecherche(invoices, gsData && gsData.facturesPro));
        const lbcSet = (gsData && gsData.lbc) || new Set();
        const garageBoxOf = (numero)=>{ for(const [box,arr] of Object.entries(garageGrid||{})){ if(Array.isArray(arr)&&cleNum(numero)&&arr.some(v=>cleNum(v)===cleNum(numero))) return box; } return null; };
        // (9 nov.) Les ventes hors Vinted, chacune par SON n° de commande, et leur N° par
        // IDENTITÉ seulement (eBay : le SKU ; Leboncoin : le lien ou la référence ;
        // Vestiaire : le N° de la vente lue) — jamais par le titre.
        const autres = memoSur('gs-autres', [numData && numData.ebayCommandes, numData && numData.lbcVentes, numData && numData.lbcItems, gsData && gsData.vcVentes], () => ventesAutresPourRecherche(
          { ebay: numData && numData.ebayCommandes, lbc: numData && numData.lbcVentes, vc: gsData && gsData.vcVentes },
          { numEbay: (c, li) => numLigneEbay(c, li) || '', numLbc: (v) => numeroLbcIdentite(v, (numData && numData.lbcItems) || null, load('vrm_lbc_liens', {}) || {}) })
          // (29 déc., coutures-sites-bientot) un site fermé à ce compte (« Bientôt ») : ses ventes ne sont pas cherchées.
          .filter((x) => !estBientotIci(x.site)));
        // (15 nov., vendre plus) LE STOCK : chaque N° rangé (le plan, par `cleNum`) et son lieu ; le garage aussi.
        let brutPlan = null; try { brutPlan = localStorage.getItem('vrm_room_plan'); } catch (_) {}
        // (16 nov., lot ecrans-restes) + les paires IMPORTÉES d'un autre outil (`vrm_stock_importe`), par leur N°.
        let brutImp = null; try { brutImp = localStorage.getItem(CLE_STOCK_IMPORTE); } catch (_) {}
        const stockGs = memoSur('gs-stock', [brutPlan, garageGrid, brutImp], () => [...stockPourRecherche(brutPlan, garageGrid), ...importeesPourRecherche(lireStockImporte(), { cleNum })]);
        // (29 nov., lot parcours-recherche) Les annonces eBay, chacune par SON SKU ; leur N° par la règle d'identité (`numEbayLu`).
        const annoncesEbayGs = memoSur('gs-ebay-ann', [numData && numData.ebayAnnonces], () => annoncesEbayPourRecherche(numData && numData.ebayAnnonces, (a) => numEbayLu(a && a.sku, a && a.itemId, null, a && a.depuis) || ''));
        const porteeGs = porteeAppLue(abonnementPublie(), cleVue((AUTH.user && AUTH.user.id) || '')), voitGs = (t) => resultatMontre(porteeGs, t);   // (1er janv. 2027) les seuls objets que SON offre ouvre dans l'app
        const idxTout = indexRechercheMemo({ ventes: soldCache, achats: buyCache, pseudos: gsData ? gsData.pseudos : null, bordereaux: gsData ? gsData.bordereaux : null, colis: gsData ? gsData.colis : null, fiches, annonces: gsData ? gsData.annonces : null, factures, numerosTx, autres, messages: gsData ? gsData.messages : null,
          stock: stockGs, retours: gsData ? (gsData.retours === undefined ? null : gsData.retours) : null, annoncesEbay: annoncesEbayGs });
        const idx = memoSur('gs-idx-offre', [idxTout, porteeGs], () => indexMontre(idxTout, porteeGs));
        // (29 nov.) « VRM-128 » est un SKU eBay, pas le N° « VRM128 » : il trouve SON annonce ou SA commande (sauf si « VRM » est SA série).
        const skuQ = cleSku(qBrut) && !/^VRM$/i.test(String(prefixeNumeros() || ''));
        const kNumQ = skuQ ? null : lireNumeroCherche(qBrut, { cleNum }, [prefixeNumeros(), archiveNumeros()]);
        // Une seule recherche pour tout : N° (partiel), pseudo, n° de suivi, code de retrait,
        // n° de transaction, n° de facture, montant, titre / marque / taille. Le titre ne sert
        // qu'à CHERCHER : chaque ligne ouvre SON objet par son identité (src/rechercheUnique.js).
        // (10 nov., lot AX) `exactesEnTete` : une correspondance EXACTE d'identité (N°, suivi, code,
        // transaction, commande, facture — jamais le titre) sort de son groupe et passe EN TÊTE.
        const trouve = q ? chercherPartout(idx, qBrut, { numero: kNumQ, exactesEnTete: true, max: { acheteur: gsMax.acheteur || 6, paire: gsMax.paire || 12, vente: gsMax.vente || 8, achat: gsMax.achat || 8, colis: gsMax.colis || 8, retrait: gsMax.retrait || 8, message: gsMax.message || 6, annonce: gsMax.annonce || 8, facture: gsMax.facture || 6, stock: gsMax.stock || 6, retour: gsMax.retour || 6 } }) : null;
        // (9 nov.) Ce que la requête a l'air d'être — DIT, jamais décidé : tout est cherché.
        const compris = q ? reconnaitreRequete(qBrut, { numero: kNumQ }) : null;
        // Un NUMÉRO tapé (« 128 », « B128 », « n128 ») : le bloc « Tout sur le N° » passe devant,
        // par identité (src/rechercheNumero.js). (3 nov.) Un nombre long (≥ 5 chiffres) qui EST un
        // code de retrait, un n° de suivi ou de transaction exact : « Tout sur le N°482913 — jamais
        // servi » ne s'affiche pas par-dessus.
        const identiteExacte = !!(trouve && trouve.exactes.some(r => r.par !== 'numero'));
        // (6 nov.) Idem quand ce nombre long est trouvé dans un e-mail (un code de retrait lu).
        const mailsTrouves = !!(gsEmails && Array.isArray(gsEmails.liste) && gsEmails.liste.length && gsEmails.q === requeteEmails(qBrut.trim()));
        const estNumQ = !!kNumQ && voitGs('paire') && !((identiteExacte || mailsTrouves) && /^\d{5,}$/.test(kNumQ));
        // Les correspondances exactes sont EN TÊTE (`exactes`), plus dans leur groupe. La fiche du N°
        // exact est déjà dans « Tout sur le N° » : pas deux fois (la tête le dit seulement).
        const groupe = (t) => !trouve ? [] : trouve.groupes[t];
        const totalDe = (t) => !trouve ? 0 : trouve.totaux[t];
        const exactes = !trouve ? [] : trouve.exactes.filter(r => !(estNumQ && r.par === 'numero')).slice(0, 10);
        const exacteNumero = !!(trouve && estNumQ && trouve.exactes.some(r => r.par === 'numero'));
        // (10 nov., lot AX) Ce qui n'est pas lu, DIT : « Achats pas encore lus » (la loupe lit
        // encore) ou « pas lus » (la lecture n'a pas répondu) — jamais un silence.
        const nonLues = q && idx && idx.nonLues && idx.nonLues.length ? phraseNonLues(idx.nonLues, { enCours: !gsData }) : '';
        const mails = gsEmails && gsEmails.q === requeteEmails(qBrut.trim()) ? gsEmails : null;
        const listeMails = mails && Array.isArray(mails.liste) ? mails.liste : [];
        const total = trouve ? GROUPES_LOUPE.reduce((n,[t])=>n+groupe(t).length,0) + exactes.length + listeMails.length : 0;
        const shipDoneGs = load('vinted_ship_done', {}) || {};
        const posteMain = (o) => !!(o && shipDoneGs[String(o.transaction_id)]);
        const jourCourt = (d) => { const t = new Date(d); return isNaN(t.getTime()) ? '' : t.toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); };
        const nomCompteGs = (uid) => { const a = (vintedAccounts || []).find(x => String(x.vinted_user_id) === String(uid)); if (!a) return ''; const labels = load('vinted_account_labels', {}) || {}; return labels[a.vinted_user_id] || a.login || ''; };
        const numBadge=(n)=> <span className="vrm-recherche-num" style={{flexShrink:0,minWidth:26,height:26,borderRadius:12,background:C.accent,color:C.onAccent,fontSize:12,fontWeight:700,display:'flex',alignItems:'center',justifyContent:'center',padding:'0 5px'}}>{n?`N°${n}`:'—'}</span>;
        const thumb=(src,fb)=> <div style={{width:44,height:44,borderRadius:12,background:C.border,flexShrink:0,overflow:'hidden',display:'flex',alignItems:'center',justifyContent:'center'}}>{src?<PhotoVinted src={src} alt="" loading="lazy" decoding="async" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<span style={{fontSize:20,display:'flex'}}>{fb||<Icon name="image" size={18} style={{color:C.muted,opacity:.55}}/>}</span>}</div>;
        // Où mène une ligne : SON objet, par son identité (`destinationResultat`).
        const ouvrir = (r, type) => {
          const d = type === 'email' ? { tab: 'emails', email: r.id } : destinationResultat(r); if (!d) return;
          if (qBrut.trim()) setGsRecents(noterRecent(qBrut.trim()));
          setGsOpen(false);
          if (d.fiche) { setFicheNum(String(d.fiche)); return; }
          // (11 déc., recherche-historique) Un acheteur eBay : SA fiche (CRM, par identifiant), chargée à la demande.
          if (d.acheteurEbay) { import('../crm/api.js').then((m) => m.ouvrirFicheAcheteur(d.acheteurEbay)).catch(() => {}); return; }
          // (15 nov.) Un N° rangé sans fiche : le Stock, sur CE N° (comme « Tout sur le N° »).
          // (23 déc., essentiel-leger) Stock fermé à son offre : la FICHE de ce N° (le N° reste visible), jamais l'écran Stock.
          if (d.stock && stockDansOffreApp(abonnementPublie()).etat === 'non') { setFicheNum(String(d.stock)); return; }
          if (d.stock) { setGarageLocate(String(d.stock)); DEMANDE_STOCK_CHERCHE.nums=[String(d.stock)]; DEMANDE_STOCK_CHERCHE.at=Date.now(); setTab('garage'); return; }
          if (d.facture) demanderOuverture('facture', d.facture);
          if (d.email) demanderOuverture('email', d.email);
          if (type === 'achat') demanderVue('achats');
          // (9 nov.) Une vente eBay : SA commande (`DEMANDE_EBAY_CIBLE`) ; Leboncoin, Vestiaire : SON site.
          if (d.ebay) { DEMANDE_EBAY_CIBLE.compte = d.ebay.compte || null; DEMANDE_EBAY_CIBLE.id = d.ebay.orderId; DEMANDE_EBAY_CIBLE.at = Date.now(); }
          else if (type === 'vente') subVoulue.current = d.sub || 'vinted';
          if (d.cible) poserCible(d.cible, redirigerOnglet(d.tab, null, ONGLETS_DEPLACES).tab);
          setTab(d.tab);
        };
        // (29 nov., lot parcours-recherche) UN CODE COLLÉ (ou une identité validée par Entrée) qui désigne UN SEUL objet par
        // égalité exacte (`ouvertureDirecte` : suivi, code de retrait, transaction, commande, SKU, N° d'une seule fiche) ⇒ CET
        // objet s'ouvre. Plusieurs ⇒ la liste ; aucun ⇒ c'est dit. Jamais en tapant : seulement après SON collage, une fois les
        // sources lues (sinon on attend la lecture, sans rien deviner).
        const directGs = q && gsData ? ouvertureDirecte(trouve, qBrut, { numero: kNumQ }) : null;
        const ficheDirecte = q && gsData && !directGs && estNumQ && trouve ? (() => { const l = trouve.exactes.filter((r) => r.par === 'numero' && r.e.type === 'paire'); return l.length === 1 && cleNum(l[0].e.numero) === kNumQ ? l[0] : null; })() : null;
        const cibleDirecte = directGs || ficheDirecte;
        if (collerOuvrir.current && collerOuvrir.current === qBrut.trim() && gsData) {
          collerOuvrir.current = '';
          if (cibleDirecte) { const r0 = cibleDirecte; setTimeout(() => { if (r0.e.type === 'paire' && r0.par === 'numero') ficheDeLoupe.current = String(r0.e.numero); ouvrir(r0, r0.e.type); }, 0); }
        }
        const aucuneIdentite = !!(q && gsData && trouve && !estNumQ && identiteSansReponse(trouve, qBrut, { numero: kNumQ }));
        // La pastille : PAR QUOI la ligne est trouvée. Un pseudo et un code suivent les
        // cases du mode stream (`vrm-sensible`, src/modeStream.js).
        // (21 nov., prio-recherche) Trouvée À PEU PRÈS (une faute de frappe dans un mot du texte) : c'est DIT sur la ligne.
        const pastille = (r) => { if (r && r.approx) return <span className="vrm-recherche-par" data-recherche-approx="" style={{flexShrink:0,fontSize:12,fontWeight:500,color:C.muted}}>{tr('rech.approx')}</span>;
          const mot = motPastille(r); if (!mot) return null;
          const sensible = r.par === 'pseudo' ? 'acheteur' : r.par === 'code' ? 'code' : null;
          return <span className={'vrm-recherche-par' + (sensible ? ' vrm-sensible' : '')} data-stream-type={sensible || undefined} data-recherche-par-valeur={String(r.valeur)} style={{flexShrink:1,minWidth:0,maxWidth:'40%',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',fontSize:12,fontWeight:600,color:C.text,background:C.bg,borderRadius:999,padding:'4px 9px'}}>{mot}</span>; };
        // (21 nov., prio-recherche — Julien : « des rangées fines séparées par un filet, pas de cartes arrondies empilées ») UNE rangée
        // par résultat : un filet dessous, aucune bordure ni coin arrondi ; le titre COMPLET (deux lignes au plus) ; la ligne d'état
        // commence par le logo du SITE de l'objet (Vinted, Leboncoin, eBay, Vestiaire) — un colis garde son transporteur en vignette.
        const styleLigne = {width:'100%',minHeight:56,display:'flex',alignItems:'center',gap:11,padding:'8px 4px',margin:0,background:'transparent',border:0,borderBottom:'0.5px solid var(--d-filet)',borderRadius:0,cursor:'pointer',fontFamily:'inherit',textAlign:'left',color:C.text};
        const ligneTexte = (titre, info, site = null) => (<div style={{flex:1,minWidth:0}}>
          <div data-recherche-titre="" style={{fontSize:14,fontWeight:600,color:C.text,overflow:'hidden',display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',lineHeight:'18px'}}>{titre}</div>
          <div data-recherche-info="" data-recherche-logo={site || undefined} style={{display:'flex',alignItems:'center',gap:5,fontSize:12,color:C.muted,fontWeight:400,marginTop:2,minWidth:0}}>{site ? <LogoSiteRang site={site} taille={14}/> : null}<span style={{minWidth:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{info}</span></div>
        </div>);
        // Le site de l'objet trouvé : celui qu'il porte (une vente eBay, Leboncoin, Vestiaire), sinon Vinted pour ce qui vient de Vinted.
        const SITE_VINTED_TYPES = { paire: 1, annonce: 1, vente: 1, achat: 1, message: 1, retour: 1 };
        const siteDe = (type, e) => (e && e.site ? e.site : SITE_VINTED_TYPES[type] ? 'vinted' : null);
        // UNE ligne de résultat, quel que soit son type : vignette · titre · une ligne d'info · pastille · ›
        const ligne = (r, type, i) => { const e = r.e; const o = e.o; const c = e.c || {};
          let vignette, titre, info, etat = '';
          if (type === 'acheteur') {
            // (11 déc.) UN acheteur, par son pseudo EXACT tel que lu : combien de ventes, sur quel site — rien n'est relié ici.
            vignette = thumb(null, <Icon name="compte" size={18} style={{color:C.muted}}/>);
            titre = <span className="vrm-sensible" data-stream-type="acheteur">{e.pseudo}</span>; etat = tr('rhs.loupe.acheteur.etat');   // le titre EST le pseudo : pas de pastille qui le redit ; le mode stream le cache
            info = [tr(e.site === 'ebay' ? 'rhs.loupe.acheteur.fiche' : 'rhs.loupe.acheteur.derniere'), tr('rhs.loupe.acheteur.n', { n: String(e.ventes.length) }), e.date ? jourCourt(e.date) : ''].filter(Boolean).join(' · ');
          } else if (type === 'paire') {
            const box = garageBoxOf(e.numero); const onLbc = lbcSet.has(String(e.id)) || lbcSet.has(String(e.numero));
            vignette = <>{numBadge(e.numero)}{thumb(e.photo)}</>;
            titre = e.titre || '(sans titre)';
            etat = e.enLigne === true ? 'En ligne' : e.enLigne === false ? 'Pas en ligne sur Vinted' : '';
            info = [etat, onLbc ? 'Leboncoin' : '', e.lieuxAff && e.lieuxAff.length ? tr('vp.loupe.range', { lieu: e.lieuxAff[0] }) : box != null ? 'Au garage' : '', e.f && e.f.buyPrice ? `achat ${prixCourt(String(e.f.buyPrice).replace(',', '.'))}` : '', e.f && e.f.price ? prixCourt(String(e.f.price).replace(',', '.')) : ''].filter(Boolean).join(' · ');
          } else if (type === 'annonce') {
            vignette = <>{numBadge(null)}{thumb(e.photo)}</>;
            titre = e.titre || '(sans titre)'; etat = 'En ligne · sans N°';
            info = [etat, e.a && (e.a.brand || e.a.size) ? [e.a.brand, e.a.size].filter(Boolean).join(' ') : '', e.montants[0] ? prixCourt(e.montants[0] / 100) : ''].filter(Boolean).join(' · ');
          } else if (type === 'vente' && e.site) {
            const NOM_SITE = { ebay: 'eBay', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };
            vignette = thumb(e.photo, <span style={{display:'flex',color:C.text}}><LogoSite site={e.site}/></span>);
            titre = e.titre || `Vente ${NOM_SITE[e.site] || e.site}`; etat = `Vendue sur ${NOM_SITE[e.site] || e.site}`;
            info = [etat, e.numero ? `N°${e.numero}` : '', e.date ? jourCourt(e.date) : '', e.montants && e.montants[0] ? prixCourt(e.montants[0] / 100) : ''].filter(Boolean).join(' · ');
          } else if (type === 'message') {
            vignette = thumb(e.photo, <Icon name="chat" size={18} style={{color:C.muted}}/>);
            titre = e.titre || 'Conversation'; etat = 'Conversation Vinted';
            info = [etat, nomCompteGs(e.compte), e.date ? jourCourt(e.date) : ''].filter(Boolean).join(' · ');
          } else if (type === 'stock') {
            vignette = <>{numBadge(e.numero)}{thumb(null, <Icon name="box" size={18} style={{color:C.muted}}/>)}</>;
            titre = e.importe && e.titre ? e.titre : tr('vp.loupe.stockSeul'); etat = e.importe ? tr('er.loupe.importee') : tr('vp.loupe.stockSeul');
            info = [e.importe ? etat : '', ...(e.lieuxAff || []).slice(0, 2)].filter(Boolean).join(' · ');
          } else if (type === 'retour') {
            vignette = <>{e.numero ? numBadge(e.numero) : null}{thumb(e.photo, <Icon name="box" size={18} style={{color:C.muted}}/>)}</>;
            titre = e.titre || tr('vp.loupe.retourInfo'); etat = tr('vp.loupe.retourInfo');
            info = [etat, e.date ? jourCourt(e.date) : ''].filter(Boolean).join(' · ');
          } else if (type === 'facture') {
            vignette = thumb(null, <Icon name="doc" size={18} style={{color:C.muted}}/>);
            titre = e.titre || `Facture ${e.facture}`;
            info = [`Facture ${e.facture}`, e.x && e.x.pro ? 'Pro' : '', e.date ? jourCourt(e.date) : '', e.montants[0] ? prixCourt(e.montants[0] / 100) : ''].filter(Boolean).join(' · ');
          } else {
            etat = type==='vente' ? motEtatVente(etapeVente(o, { poste: posteMain }).label) : type==='achat' ? etapeAchat(o, null).label : ({ available:'À retirer', retour:'Reparti', delivered:'Retiré' }[c.status] || (c.lieu ? String(c.lieu).split(',')[0] : (c.carrier || '')));
            vignette = type === 'colis' ? thumb(null, <LogoTransporteur cle={carrierKey(c.carrier || '')} taille={26} repli={<Icon name="box" size={18} style={{color:C.muted}}/>}/>) : thumb(e.photo || (o ? orderPhoto(o) : null));
            titre = e.titre || (type==='colis' ? (c.carrier ? `Colis ${(CARRIERS[carrierKey(c.carrier)] || {}).name || c.carrier}` : 'Colis') : '(sans titre)');   // (24 nov., parcours iPhone) le NOM du transporteur, jamais son identifiant (« Colis mondial_relay »)
            info = [etat, e.numero ? `N°${e.numero}` : '', e.date ? jourCourt(e.date) : '', type !== 'colis' && e.montants && e.montants[0] ? prixCourt(e.montants[0] / 100) : ''].filter(Boolean).join(' · ');
          }
          return (
            <button key={type+(e.cle||i)} type="button" className="vrm-recherche-ligne" onClick={()=>ouvrir(r, type)} data-recherche-resultat={type} data-recherche-par={r.par} title={MOTIFS_RECHERCHE[r.par] || motifRecherche(r.par)} data-recherche-cle={e.cle}
              data-recherche-vente={type==='vente'&&e.tx?e.tx:undefined} data-recherche-achat={type==='achat'&&e.tx?e.tx:undefined} data-recherche-num={e.numero || undefined} data-recherche-statut={etat || undefined}
              data-recherche-site={e.site || undefined} data-recherche-commande={e.site ? e.id : undefined} data-recherche-conv={type==='message' ? e.id : undefined}
              style={styleLigne}>
              {/* (14 nov., passe 2) Trouvée PAR son N° : le N° est déjà écrit sur la rangée (la pastille de gauche, ou « N°… »
                  de la ligne d'info) — il ne s'écrit pas une seconde fois à droite (§7 : le même nombre, une fois). */}
              {vignette}{ligneTexte(titre, info, siteDe(type, e))}{(r.par === 'numero' && e.numero) || r.par === 'rangement' || type === 'acheteur' ? null : pastille(r)}
              <span style={{fontSize:17,color:C.muted}}>›</span>
            </button>); };
        // Un e-mail trouvé par le moteur de l'écran E-mails : sa nature, l'essentiel, sa date.
        const ligneMail = (x, i) => { const em = x.email; const l = ligneEmail(em, load('vrm_recus_delies',{})||{});
          const site = siteExpediteur(em.from);
          const marque = site ? <span style={{display:'flex',color:C.text}}><LogoSite site={site}/></span> : <span style={{fontSize:13,fontWeight:700,color:C.muted}}>{monogramme(expediteurLisible(em.from))}</span>;
          return (
            <button key={x.cle||i} type="button" className="vrm-recherche-ligne" onClick={()=>ouvrir(x, 'email')} data-recherche-resultat="email" data-recherche-cle={x.cle} title={tr('td.ouvrirEMail')} style={styleLigne}>
              {thumb(null, marque)}
              {ligneTexte(l.titre, [l.essentiel.slice(0, 2).join(' · '), jourCourt(em.sourceDate || em.at)].filter(Boolean).join(' · '))}
              <span style={{fontSize:17,color:C.muted}}>›</span>
            </button>); };
        // (21 nov., prio-recherche) L'intertitre d'un groupe : petit, gris, SANS capitales (« Ventes · 12 »).
        const entete = (lib, n, cle) => <div className="vrm-recherche-groupe" data-recherche-entete={cle} style={{fontSize:13,fontWeight:600,color:C.muted,margin:'16px 4px 2px'}}>{lib}{n != null ? ` · ${n}` : ''}</div>;
        const plus = (type, reste) => reste > 0 ? <button type="button" className="vrm-lien-action" data-recherche-plus={type} onClick={()=>setGsMax(m=>({...m,[type]:500}))} style={{minHeight:44,width:'100%',border:0,background:'transparent',color:C.accentTexte,fontFamily:'inherit',fontSize:13,fontWeight:600,cursor:'pointer',textAlign:'left',padding:'0 10px'}}>Voir les {reste} autres</button> : null;
        // (10 nov., lot AX) Paires · Ventes · Achats · Colis · Retraits · … (src/rechercheUnique.js).
        // (15 nov., vendre plus) + Stock et Retours ; les groupes suivent `ordre` (le plus probable d'abord).
        const libGroupe = (t, l) => (t === 'paire' ? motsVendeur().Noms : t === 'acheteur' ? tr('rhs.loupe.acheteurs') : t === 'stock' ? tr('vp.loupe.stock') : t === 'retour' ? tr('vp.loupe.retour') : l);
        const GROUPES = (trouve && Array.isArray(trouve.ordre) ? trouve.ordre.map((t) => GROUPES_LOUPE.find(([k]) => k === t)).filter(Boolean) : GROUPES_LOUPE).map(([t, l]) => [t, libGroupe(t, l)]);
        // La TÊTE : la correspondance exacte d'identité, et PAR QUOI (« par son n° de suivi »).
        const parExacte = (l) => [...new Set(l.map(r => IDENTITES_EXACTES[r.par]).filter(Boolean))].join(', ');
        const blocExactes = exactes.length ? <div data-recherche-groupe="exacte" data-recherche-exacte="" data-recherche-n={exactes.length}>
          {entete('Correspondance exacte', null, 'exacte')}
          <div data-recherche-exacte-par={exactes.map(r=>r.par).join(' ')} style={{fontSize:12,color:C.muted,margin:'-2px 2px 6px',lineHeight:1.4}}>Trouvé par {parExacte(exactes)} — pas par ressemblance.</div>
          {exactes.map((r,i)=>ligne(r, r.e.type, i))}
        </div> : null;
        // Champ vide : les recherches récentes (cet appareil — tues en mode stream, une
        // recherche tapée peut être un pseudo) et des suggestions tirées de ce qui est lu.
        const sugg = !q ? suggestionsRecherche(idx, { n: 3 }) : null;
        // (9 nov., lot B) ⌘K QUI AGIT : des ACTIONS en plus des résultats (src/annulerCommandes.js).
        // Une action OUVRE un écran ou une feuille existante — elle n'écrit rien, n'envoie rien.
        // (10 nov., lot AX) Un nombre qui est l'identité EXACTE d'autre chose (code de retrait, suivi,
        // transaction — « Tout sur le N° » s'efface alors) ne propose pas « Baisser le prix de N°482913 ».
        const actionsGs = actionsPour(qBrut, { lireNumero: (t) => lireNumeroCherche(t, { cleNum }, [prefixeNumeros(), archiveNumeros()]) }).filter(a => !(a.num && kNumQ && !estNumQ));
        // (11 nov., saisie rapide) « vendues en octobre » : une action en tête (Ventes sur ce mois).
        { const vm = ventesDuMois(qBrut); if (vm) actionsGs.unshift({ id: 'ventes-mois', libelle: `Ventes de ${vm.label.toLowerCase()}`, sous: 'Ventes · Vinted, sur ce mois', icone: 'calendar', num: null, mois: vm }); }
        const ligneAction = (a) => (
          <button key={'action-' + a.id + (a.num || '')} type="button" className="vrm-recherche-ligne" onClick={()=>lancerActionRecherche(a, qBrut)} data-recherche-resultat="action" data-recherche-action={a.id} data-recherche-num={a.num || undefined} title={a.cleSous ? tr(a.cleSous) : a.sous} style={styleLigne}>
            {thumb(null, <Icon name={a.icone} size={18} style={{color:C.text}}/>)}
            {ligneTexte(a.cle ? tr(a.cle, { n: String(a.num || '') }) : a.libelle, a.cleSous ? tr(a.cleSous) : a.sous)}
            <span style={{fontSize:17,color:C.muted}}>›</span>
          </button>);
        // (11 nov., lot centre-aide) « Comment faire » : les fiches d'aide (src/aideFiches.js), trois au plus ;
        // un toucher ouvre la feuille d'aide sur la fiche (`vrm:aide`), d'où « M'y emmener ».
        const fichesGs = q && q.length >= 3 && !estNumQ ? chercherAide(memoSur('gs-aide', [PROFIL_VENDEUR.vend, PROFIL_VENDEUR.mode], () => fichesAidePour({ vend: PROFIL_VENDEUR.vend || vendActuel(), mode: PROFIL_VENDEUR.mode })), qBrut, { max: 3 }) : [];
        const blocAide = fichesGs.length ? <div data-recherche-groupe="aide" data-recherche-n={fichesGs.length}>{entete('Comment faire', null, 'aide')}{fichesGs.map((f)=>(
          <button key={'aide-' + f.id} type="button" className="vrm-recherche-ligne" onClick={()=>{ if (qBrut.trim()) setGsRecents(noterRecent(qBrut.trim())); setGsOpen(false); try { window.dispatchEvent(new CustomEvent('vrm:aide', { detail: { fiche: f.id, q: qBrut.trim() } })); } catch (_) {} }} data-recherche-resultat="aide" data-recherche-aide-fiche={f.id} title={tr('td.ouvrirAide')} style={styleLigne}>
            {thumb(null, <Icon name="help" size={18} style={{color:C.text}}/>)}
            {ligneTexte(f.q, f.etapes[0])}
            <span style={{fontSize:17,color:C.muted}}>›</span>
          </button>))}</div> : null;
        // (22 déc., recherche-unique) « Écrans et réglages » : un mot (« imprimante », « notifications », « colis ») ouvre l'écran
        // ou le PANNEAU du réglage directement (src/rechercheEcransReglages.js) — rien n'est écrit. Pas pour un N° ni un montant.
        const ecransGs = q && !estNumQ ? chercherEcrans(qBrut, { trad: tr, max: 4 }) : [];
        const ouvrirEcranGs = (r) => { if (qBrut.trim()) setGsRecents(noterRecent(qBrut.trim())); setGsOpen(false);
          if (r.type === 'reglage') { DEMANDE_REGLAGE_SOUS.id = r.id; setTab('settings'); setTimeout(() => { try { window.dispatchEvent(new Event('vrm:reglage-sous')); } catch (_) {} }, 0); return; }
          setTab(r.id); };
        const blocEcrans = ecransGs.length ? <div data-recherche-groupe="ecran" data-recherche-n={ecransGs.length}>{entete(tr('rechu.groupe'), null, 'ecran')}{ecransGs.map((r)=>(
          <button key={r.type + '-' + r.id} type="button" className="vrm-recherche-ligne" onClick={()=>ouvrirEcranGs(r)} data-recherche-resultat={r.type} data-recherche-ecran={r.type === 'ecran' ? r.id : undefined} data-recherche-reglage={r.type === 'reglage' ? r.id : undefined} title={r.nom} style={styleLigne}>
            {thumb(null, <Icon name={r.icone} size={18} style={{color:C.text}}/>)}
            {ligneTexte(r.nom, r.type === 'reglage' ? tr('rechu.sous.reglage') : tr('rechu.sous.ecran'))}
            <span style={{fontSize:17,color:C.muted}}>›</span>
          </button>))}</div> : null;
        const blocActions = actionsGs.length ? <div data-recherche-groupe="action" data-recherche-n={actionsGs.length}>{entete('Actions', null, 'action')}{actionsGs.map(ligneAction)}</div> : null;
        // (26 nov., Julien : « c'est moche ») Les actions d'UN N° : des tuiles (icône + verbe court) — le nom complet reste
        // celui que lit le lecteur d'écran ; mêmes attributs, même geste (`lancerActionRecherche`) que la ligne.
        const COURT_NUM = { 'baisser-prix': 'loupe.act.baisser', 'republier-num': 'loupe.act.republier', 'partout-num': 'loupe.act.partout', 'stock-num': 'loupe.act.stock', 'vente-main-num': 'loupe.act.venteMain', 'ouvrir-num': 'loupe.act.ouvrir' };
        const tuileAction = (a) => { const plein = a.cle ? tr(a.cle, { n: String(a.num || '') }) : a.libelle; return (
          <button key={'action-' + a.id + (a.num || '')} type="button" className="vrm-recherche-ligne vrm-loupe-tuile" onClick={()=>lancerActionRecherche(a, qBrut)} data-recherche-resultat="action" data-recherche-action={a.id} data-recherche-num={a.num || undefined} aria-label={plein}>
            <span className="vrm-loupe-tuile-ico" aria-hidden="true"><Icon name={a.icone} size={19}/></span>
            <span className="vrm-loupe-tuile-mot" aria-hidden="true">{COURT_NUM[a.id] ? tr(COURT_NUM[a.id]) : plein}</span>
          </button>); };
        // (12 déc., une-verite) Les actions SUIVENT L'ÉTAT : un article VENDU (vente engagée, lue par identité — la même recherche que
        // « Tout sur le N° ») ne propose ni Baisser, ni Republier, ni Publier partout, ni Au Stock, mais Imprimer (son bordereau à
        // imprimer, s'il y en a un) et Voir la vente. « Pas su » (lecture en cours) ⇒ les tuiles d'avant, jamais une vente devinée.
        const venteNum = estNumQ ? memoSur('gs-vendu', [qBrut, numData, vintedAccounts], () => {
          try {
            const { rn } = rechercheParNumero(qBrut, numData, vintedAccounts);
            if (!rn || rn.etat === 'invalide' || rn.double) return null;
            const v = (rn.ventes.vinted || []).find((o) => { try { return etapeVente(o).step > 0; } catch (_) { return false; } });
            const bord = (Array.isArray(rn.bordereaux) ? rn.bordereaux : []).find((b) => b && b.etat !== 'poste' && b.etat !== 'attente');
            if (v) return { site: 'vinted', tx: String(v._tx || v.transaction_id || ''), bord: bord ? String(bord.tx) : '', num: rn.cle };
            if ((rn.ventes.lbc || []).some((x) => !lbcAnnulee(x))) return { site: 'leboncoin', num: rn.cle };
            if ((rn.ventes.ebay || []).some((x) => commandeEbayEngagee(x))) return { site: 'ebay', num: rn.cle };
            if ((rn.ventes.vc || []).length) return { site: 'vestiaire', num: rn.cle };
            return null;
          } catch (_) { return null; }
        }) : null;
        const navLoupe = (tab, cible) => { setGsOpen(false); if (cible) poserCible(cible, redirigerOnglet(tab, null, ONGLETS_DEPLACES).tab); setTab(tab); };
        const tuileVendu = (id, icone, cle, go) => (
          <button key={'action-' + id} type="button" className="vrm-recherche-ligne vrm-loupe-tuile" onClick={go} data-recherche-resultat="action" data-recherche-action={id} data-recherche-num={venteNum.num || undefined} aria-label={tr(cle)}>
            <span className="vrm-loupe-tuile-ico" aria-hidden="true"><Icon name={icone} size={19}/></span>
            <span className="vrm-loupe-tuile-mot" aria-hidden="true">{tr(cle)}</span>
          </button>);
        const tuilesVendu = venteNum ? [
          venteNum.bord ? tuileVendu('imprimer-num', 'printer', 'loupe.act.imprimer', () => navLoupe('cat_bord', { type: 'colis', tx: venteNum.bord })) : null,
          tuileVendu('vente-num', 'bag', 'loupe.act.voirVente', () => (venteNum.site === 'vinted' ? navLoupe('cat_ventes', { type: 'vente', tx: venteNum.tx }) : navLoupe(venteNum.site === 'ebay' ? 'ebay_ventes' : 'plat_' + venteNum.site))),
        ].filter(Boolean) : null;
        const blocActionsNum = tuilesVendu ? <div data-recherche-groupe="action" data-recherche-n={tuilesVendu.length} data-recherche-vendu={venteNum.site}>{entete('Actions', null, 'action')}<div className="vrm-loupe-tuiles">{tuilesVendu}</div></div>
          : actionsGs.length ? <div data-recherche-groupe="action" data-recherche-n={actionsGs.length}>{entete('Actions', null, 'action')}<div className="vrm-loupe-tuiles">{actionsGs.map(tuileAction)}</div></div> : null;
        // (14 nov., chantier 92) LA PHRASE (src/recherchePhrase.js) : « nike 42 pas vendue depuis 2 mois », « colis mondial
        // relay demain ». Des FILTRES en capsules (on les change ou on les retire), appliqués à ce que la loupe a LU :
        // paires et annonces (l'index), ventes et achats (l'index), colis à retirer (la publication de Colis,
        // `vrm_colis_retirer`, relue par la même règle que le widget). Rien de deviné : un filtre sans sens pour un type
        // l'écarte, une valeur pas lue est comptée « pas lue ».
        const phraseGs = q && !estNumQ ? memoSur('gs-phrase', [qBrut], () => { const a = analyserPhrase(qBrut, { maintenant: Date.now() }); return estPhrase(a) ? a : null; }) : null;
        let blocPhrase = null, nPhrase = 0;
        if (phraseGs) {
          const quoiF = phraseGs.filtres.find((f) => f.k === 'quoi');
          const veut = (typ) => !quoiF || quoiF.v === typ;
          const centimesEnEuros = (e) => (e.montants && e.montants.length ? e.montants[0] / 100 : null);
          const tailleTitre = (s) => { const m = /(?:taille|size|talla|taglia|gr(?:ö|o)(?:ß|ss)e|eu|t)\s?\.?\s?(\d{2}(?:[.,]5)?)\b/i.exec(String(s || '')); return m ? m[1] : null; };
          const ageDe = (d) => { const ms = Date.parse(d || ''); return Number.isFinite(ms) ? Math.floor((Date.now() - ms) / 86400000) : null; };
          const ents = (idx && idx.entrees) || [];
          const pasSuTous = {};
          // Un type n'est cherché que si CHAQUE filtre y a un sens (« vendue hier » ne ramène pas les achats d'hier) ;
          // un filtre « pas ici » est celui qui n'a de sens pour AUCUN type cherché.
          let sansSens = null;
          const passe = (liste, opts) => {
            const hors = phraseGs.filtres.filter((f) => f.k !== 'quoi' && !filtreApplicablePhrase(f, opts)).map((f) => f.id);
            sansSens = sansSens == null ? new Set(hors) : new Set([...sansSens].filter((x) => hors.includes(x)));
            if (hors.length) return [];
            const r = filtrerPhrase(liste, phraseGs.filtres, opts); Object.entries(r.pasSu).forEach(([k, v]) => { pasSuTous[k] = (pasSuTous[k] || 0) + v; }); return r.liste; };
          const paires = veut('annonce') ? passe(ents.filter((e) => e.type === 'paire' || e.type === 'annonce'), { quoi: 'annonce', etats: ['en-ligne'], acces: {
            titre: (e) => e.titre, marque: (e) => (e.a && e.a.brand) || (e.f && e.f.brand) || null, taille: (e) => (e.a && e.a.size) || (e.f && e.f.size) || tailleTitre(e.titre),
            numero: (e) => e.numero || '', prix: (e) => { const p = e.a ? e.a.price : e.f ? e.f.price : null; const v = Number(String(p && typeof p === 'object' ? p.amount : p ?? '').replace(',', '.')); return p == null || p === '' || !isFinite(v) ? null : v; },
            etat: (e) => (e.enLigne === true ? 'en-ligne' : e.enLigne === false ? 'hors-ligne' : null) } }) : [];
          const ventesP = veut('vente') ? passe(ents.filter((e) => e.type === 'vente'), { quoi: 'vente', etats: ['vendue'], acces: {
            titre: (e) => e.titre, taille: (e) => tailleTitre(e.titre), numero: (e) => e.numero || '', prix: centimesEnEuros, etat: () => 'vendue',
            age: (e) => ageDe(e.date), jour: (e) => (e.date ? jourParisPhrase(Date.parse(e.date)) : null) } }) : [];
          const achatsP = veut('achat') ? passe(ents.filter((e) => e.type === 'achat'), { quoi: 'achat', etats: [], acces: {
            titre: (e) => e.titre, taille: (e) => tailleTitre(e.titre), prix: centimesEnEuros, age: (e) => ageDe(e.date), jour: (e) => (e.date ? jourParisPhrase(Date.parse(e.date)) : null) } }) : [];
          // Les colis à retirer : la liste PUBLIÉE par l'écran Colis (§11 : un propriétaire, les autres consomment).
          const pubR = load('vrm_colis_retirer', null);
          const lusColis = pubR ? retirerPubliePhrase(pubR, Date.now()) : null;
          const colisP = veut('colis') && voitGs('retrait') && lusColis ? passe(lusColis.liste.map((c, i) => ({ ...c, _i: i })), { quoi: 'colis', etats: ['a-retirer'], acces: {
            titre: (c) => c.nom || '', transporteur: (c) => c.transporteur || null, etat: () => 'a-retirer', jour: (c) => c.limite || null } }) : [];
          // (16 nov., lot ecrans-restes) Les colis À EXPÉDIER et leur date limite : la liste publiée par Ventes « À expédier »
          // (`vrm_colis_aposter.liste`, la règle de Colis `limiteExpedition`), crue si elle a moins de 12 h — sinon « pas su ».
          const pubE = load('vrm_colis_aposter', null);
          const lusEnv = pubE && Array.isArray(pubE.liste) && publicationColisFraiche(pubE) ? pubE.liste : null;
          const colisE = veut('colis') && voitGs('colis') && lusEnv ? passe(lusEnv.map((c, i) => ({ ...c, _i: i })), { quoi: 'colis', etats: ['a-expedier'], acces: {
            titre: (c) => c.nom || '', numero: (c) => c.num || '', etat: () => 'a-expedier', jour: (c) => c.jour || null } }) : [];
          const MAXP = 8;
          nPhrase = paires.length + ventesP.length + achatsP.length + colisP.length + colisE.length;
          const lignesEnvoyer = colisE.slice(0, MAXP).map((c) => (
            <button key={'phrase-env-' + c._i} type="button" className="vrm-recherche-ligne" data-recherche-resultat="phrase-colis-envoyer" data-phrase-limite={c.jour || ''} data-phrase-num={c.num || undefined}
              onClick={() => ouvrir({ e: { type: 'colis', c: { sens: 'aenvoyer' } }, par: 'phrase' }, 'colis')} style={styleLigne}>
              {thumb(null, <Icon name="box" size={18} style={{color:C.muted}}/>)}
              {ligneTexte((c.num ? `N°${c.num} · ` : '') + (c.nom || tr('er.phrase.colisSansTitre')), c.jour ? tr(c.estimee ? 'er.phrase.limiteEstimee' : 'er.phrase.limite', { d: jourCourt(c.jour + 'T12:00:00') }) : '')}
              <span style={{fontSize:17,color:C.muted}}>›</span>
            </button>));
          const lignesColis = colisP.slice(0, MAXP).map((c) => (
            <button key={'phrase-colis-' + c._i} type="button" className="vrm-recherche-ligne" data-recherche-resultat="phrase-colis" data-phrase-colis={c.transporteur || ''} data-phrase-limite={c.limite || ''}
              onClick={() => ouvrir({ e: { type: 'colis', c: { sens: 'entrant' } }, par: 'phrase' }, 'colis')} style={styleLigne}>
              {thumb(null, <LogoTransporteur cle={carrierKey(c.transporteur || '')} taille={26} repli={<Icon name="box" size={18} style={{color:C.muted}}/>}/>)}
              {ligneTexte(c.nom || tr('listes.phrase.colisNom', { t: NOM_TRANSPORTEUR_PHRASE[c.transporteur] || c.transporteur || '' }).trim(), [NOM_TRANSPORTEUR_PHRASE[c.transporteur] || c.transporteur || '', c.limite ? tr('listes.phrase.colisLimite', { d: jourCourt(c.limite + 'T12:00:00') }) : ''].filter(Boolean).join(' · '))}
              <span style={{fontSize:17,color:C.muted}}>›</span>
            </button>));
          const sous = (cleT, liste, type) => liste.length ? <div data-recherche-phrase-type={type} data-recherche-n={liste.length}>{entete(cleT, liste.length, 'phrase-' + type)}{liste.slice(0, MAXP).map((e, i) => ligne({ e, par: 'phrase', exact: false, valeur: '' }, e.type, i))}</div> : null;
          blocPhrase = (
            <div data-recherche-groupe="phrase" data-recherche-n={nPhrase}>
              {entete(tr('listes.phrase.loupe'), null, 'phrase')}
              <CapsulesPhrase analyse={phraseGs} q={qBrut} onQ={(v) => setGsQ(v)} resultat={{ ignores: [...(sansSens || [])], pasSu: pasSuTous, n: nPhrase }} motTotal="trouves"/>
              {sous(motsVendeur().Noms, paires, 'paire')}
              {sous(tr('listes.phrase.quoi.vente'), ventesP, 'vente')}
              {sous(tr('listes.phrase.quoi.achat'), achatsP, 'achat')}
              {veut('colis') && (phraseGs.filtres.some((f) => f.k === 'transporteur' || (f.k === 'etat' && f.v === 'a-retirer')) || quoiF) && !lusColis ? <div data-phrase-colis-pas-su="" style={{fontSize:12,color:C.muted,padding:'4px 2px'}}>{tr('listes.phrase.colisPasSu')}</div> : null}
              {colisP.length ? <div data-recherche-phrase-type="colis" data-recherche-n={colisP.length}>{entete(tr('listes.phrase.loupeColis'), colisP.length, 'phrase-colis')}{lignesColis}</div> : null}
              {veut('colis') && phraseGs.filtres.some((f) => f.k === 'etat' && f.v === 'a-expedier') && !lusEnv ? <div data-phrase-envoyer-pas-su="" style={{fontSize:12,color:C.muted,padding:'4px 2px'}}>{tr('er.phrase.envoyerPasSu')}</div> : null}
              {colisE.length ? <div data-recherche-phrase-type="colis-envoyer" data-recherche-n={colisE.length}>{entete(tr('er.phrase.aEnvoyer'), colisE.length, 'phrase-colis-envoyer')}{lignesEnvoyer}</div> : null}
            </div>);
        }
        // (1er janv. 2027, v20-stock — risque de mauvais article) Les résultats suivent le texte DIFFÉRÉ (`gsQLent`) : sur un appareil
        // chargé, le champ disait « 40 » et le panneau montrait encore le N°128, qui se touchait. Tant que les deux diffèrent, l'ancien
        // résultat ne se touche pas (`inert`), Entrée attend (App.jsx `clavierChamp`) ; dès qu'un N° est en jeu, il disparaît.
        const perimee = fil.q.trim() !== qBrut.trim();
        const numVoulu = perimee ? lireNumeroCherche(fil.q, { cleNum }, [prefixeNumeros(), archiveNumeros()]) : null;
        const cacher = perimee && !!(numVoulu || kNumQ);
        return (
        <div className="vrm-global-search vrm-recherche-panneau" id="vrm-recherche-resultats" data-recherche-panneau="" data-recherche-q={q} data-recherche-perimee={perimee ? '1' : undefined} data-recherche-pret={gsData ? '1' : '0'} role="region" aria-label={tr('td.resultatsRecherche')}
          style={ordi?{background:C.bg,borderColor:C.border}:{top:hautRecherche,background:C.bg,borderColor:C.border}} onMouseDown={e=>{ if(e.target===e.currentTarget) e.preventDefault(); }} onKeyDown={clavierPanneau}>
          <FermeAuRetour fermer={()=>setGsOpen(false)}/>
          {cacher && fil.q.trim() ? <p data-recherche-cherche="" role="status" style={{position:'absolute',left:0,right:0,zIndex:1,margin:0,padding:'16px 14px',fontSize:17,fontWeight:600,color:C.text}}>{numVoulu ? tr('loupe.num.cherche', { k: String(numVoulu) }) : tr('loupe.num.chercheAutre')}</p> : null}
          <div className="vrm-recherche-corps" inert={perimee ? '' : undefined} style={cacher ? {visibility:'hidden'} : undefined}>
            {!q && <div data-recherche-vide="">
              {!streamOn && gsRecents.length > 0 && <div data-recherche-recents="">
                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>{entete('Récentes', null, 'recents')}<button type="button" className="vrm-lien-action" data-recherche-oublier="" onClick={()=>setGsRecents(oublierRecents())} style={{minHeight:44,border:0,background:'transparent',color:C.muted,fontFamily:'inherit',fontSize:12,cursor:'pointer'}}>Effacer</button></div>
                <div style={{display:'flex',flexWrap:'wrap',gap:6}}>{gsRecents.map(t=><button key={t} type="button" data-recherche-recent={t} onClick={()=>{ setGsQ(t); try{ gsChampRef.current&&gsChampRef.current.focus({preventScroll:true}); }catch(_){} }}
                  style={{minHeight:44,display:'inline-flex',alignItems:'center',gap:6,padding:'0 12px',border:`1px solid ${C.border}`,borderRadius:999,background:C.card,color:C.text,fontFamily:'inherit',fontSize:13,cursor:'pointer',maxWidth:'100%',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}><Icon name="clock" size={14} style={{color:C.muted}}/>{t}</button>)}</div>
              </div>}
              {sugg && sugg.colis.length > 0 && <div data-recherche-suggestions="colis">{entete('Colis à retirer', null, 'sugg-colis')}{sugg.colis.map((r,i)=>ligne(r,'colis',i))}</div>}
              {sugg && sugg.ventes.length > 0 && <div data-recherche-suggestions="ventes">{entete('Dernières ventes', null, 'sugg-ventes')}{sugg.ventes.map((r,i)=>ligne(r,'vente',i))}</div>}
              {blocActions}
              {/* (9 nov.) L'état vide UTILE : ce qu'on peut taper, et le clavier (ordinateur). */}
              <div data-recherche-aide="" style={{padding:'12px 2px 4px',color:C.muted,fontSize:12,lineHeight:1.5}}>N°, pseudo, suivi, commande, code de retrait, montant ou titre.{ordi ? ' ↑ ↓ pour choisir, Entrée pour ouvrir, Échap pour fermer.' : ''}</div>
            </div>}
            {/* (11 nov., parler à la loupe) J'écoute / ce qui est entendu en direct / l'erreur dite (micro refusé), et le « Pourquoi ? ». */}
            <LigneVoix canal="loupe" Pourquoi={Pourquoi} couleur={C.muted} mobile={!ordi} vide={!q}/>
            {q && compris && compris.genres.length > 0 && <div data-recherche-compris={compris.genres.join(' ')} style={{padding:'8px 2px 0',color:C.muted,fontSize:12,lineHeight:1.4}}>Je cherche {compris.genres.map(g=>GENRES_REQUETE[g]).filter(Boolean).join(', ')}.</div>}
            {nonLues.length > 0 && <div data-recherche-non-lu={idx.nonLues.join(' ')} data-recherche-non-lu-encours={gsData ? '0' : '1'} style={{padding:'6px 2px 0',color:C.muted,fontSize:12,lineHeight:1.4}}>{nonLues}</div>}
            {q && blocPhrase}
            {q && blocExactes}
            {aucuneIdentite && <div data-recherche-aucune-identite="" style={{padding:'10px 2px 0',color:C.text,fontSize:13,lineHeight:1.45}}>{tr('rech.code.aucun', { q: qBrut.trim() })}</div>}
            {q && !estNumQ && <LigneCouleurLoupe q={qBrut} onOuvrir={(f)=>{ setGsOpen(false); ouvrirAtelier('couleur', { famille: f }); }}/>}
            {q && !estNumQ && blocActions}
            {q && blocEcrans}
            {q && blocAide}
            {q && total===0 && !aucuneIdentite && !nPhrase && !estNumQ && !actionsGs.length && !fichesGs.length && !ecransGs.length && !(mails && mails.liste === undefined) && <div data-recherche-rien="" style={{padding:'14px 12px',textAlign:'left',color:C.muted,fontSize:13,lineHeight:1.45}}>{gsData?<>Aucun résultat pour « {qBrut.trim()} ».<br/>Essaie un N° (« B125 »), un pseudo, un suivi ou deux mots.</>:'Je lis tes ventes, achats et colis…'}</div>}
            {q && estNumQ && exacteNumero && <div data-recherche-exacte-numero="" style={{padding:'8px 2px 0',fontSize:12,color:C.muted,lineHeight:1.4}}>Correspondance exacte · trouvé par son N° — pas par ressemblance.</div>}
            {q && estNumQ && <ToutSurLeNumero q={qBrut} achatDuNum={achatDuNum} numData={numData} comptes={vintedAccounts} onNav={(tab,cible)=>{ setGsOpen(false); if(cible) poserCible(cible, redirigerOnglet(tab, null, ONGLETS_DEPLACES).tab); setTab(tab); }} onFiche={(n)=>{ ficheDeLoupe.current=String(n); setFicheNum(String(n)); setGsOpen(false); /* (12 déc., une-verite) la fiche s'ouvre SEULE : la liste ne reste plus devant, son « Retour » rouvre la loupe */ }} onChercher={(n)=>setGsQ(String(n))} onStock={(n)=>{ setGsOpen(false); if (stockDansOffreApp(abonnementPublie()).etat === 'non') { setFicheNum(String(n)); return; } setGarageLocate(String(n)); DEMANDE_STOCK_CHERCHE.nums=[String(n)]; DEMANDE_STOCK_CHERCHE.at=Date.now(); setTab('garage'); }}/>}
            {q && estNumQ && blocActionsNum}
            {/* Les résultats, groupés par type : chaque ligne dit PAR QUOI elle a été trouvée et
                ouvre SON objet par son identité. 50 paires au même titre = 50 lignes (« Voir les N autres »). */}
            {q && GROUPES.map(([type,lib])=>{ const liste = groupe(type); if (!liste.length) return null; const n = totalDe(type);
              return (<div key={type} data-recherche-groupe={type} data-recherche-n={liste.length} data-recherche-total={n}>
                {entete(lib, n, type)}
                {liste.map((r,i)=>ligne(r,r.e.type,i))}
                {plus(type, n - liste.length)}
              </div>); })}
            {q && mails && (mails.liste === undefined
              ? <div data-recherche-groupe-attente="email" style={{padding:'10px 12px',color:C.muted,fontSize:12}}>Je cherche dans tes e-mails…</div>
              : mails.liste === null
                ? <div data-recherche-mails-ko="" style={{padding:'10px 12px',color:C.muted,fontSize:12}}>E-mails : la recherche n’a pas répondu — rien n’est perdu, réessaie dans un instant.</div>
                : listeMails.length ? <div data-recherche-groupe="email" data-recherche-n={listeMails.length}>
                    {entete('E-mails', mails.suite ? `${listeMails.length}+` : listeMails.length, 'email')}
                    {listeMails.map(ligneMail)}
                    {mails.suite ? <button type="button" className="vrm-lien-action" data-recherche-plus="email" onClick={()=>{ setGsOpen(false); setTab('emails'); }} style={{minHeight:44,width:'100%',border:0,background:'transparent',color:C.accentTexte,fontFamily:'inherit',fontSize:13,fontWeight:600,cursor:'pointer',textAlign:'left',padding:'0 10px'}}>Tous les e-mails…</button> : null}
                  </div> : null)}
          </div>
        </div>
        );
      }}/></GardeEcran>;
}
export { PanneauRecherche, stockPourRecherche };   // (7 déc., #1241) aussi lu par « Partager le stock avec un aidant »
