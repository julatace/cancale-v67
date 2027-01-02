// ── src/natif/ecrans/VentesBureau.jsx — le TABLEAU DE TRAVAIL de Ventes à l'ordinateur (À envoyer · En route) ──────────────────
// Déplacé TEL QUEL de src/natif/ecrans/Ventes.jsx le 10 déc. 2026 (budget de vitesse : le téléphone et Aujourd'hui ne chargent plus
// ce tableau ni TableauTravail). Les aides partagées viennent de ./Ventes.jsx (exportées), rien n'est réécrit.
import React from 'react';
import { cibleRangVente } from '../../cibleNotif.js';   // (31 déc., v19) une notification ouvre SA vente
import { lazySur } from '../../chargementSur.js';   // (23 déc.) un morceau qui rate : relancé (audit-ouverture)
// (23 déc., ebay-parite, chantier 1) Les bordereaux eBay « à la suite » : la feuille, chargée au toucher.
const BordereauxEbaySuite = lazySur(() => import('../../ebay/BordereauxEbaySuite.jsx'));
import { tr } from '../../i18n/index.js';
import { Groupe, Rangee, Plaque, Bouton, BoutonIcone } from '../index.js';
import { rangChoisi, statutRangee } from '../../ventes/modeleVentes.js';
import { ETAPES_ROUTE, etapeRoute, raisonRoute } from '../../ventes/enRoute.js';   // (31 déc., v19-ventes) l'étape de la rangée = celle de sa puce
import { TableauTravail, quandOuRien } from '../TableauTravail.jsx';
import { gestePhotoPreuve } from '../../PhotosPreuve.jsx';
import { FermeAuRetourUi } from '../../ui/retour.jsx';
import { LogoSite } from '../LogoSite.jsx';
import { lireEspacePage } from '../../navigation/espaces.js';   // (29 déc.) eBay · Commandes vide dit SON vide
const ebayIci = (m) => m.site === 'ebay' || !!(lireEspacePage().espace && lireEspacePage().espace.site === 'ebay');
import { AnneauDelai } from '../AnneauDelai.jsx';   // (17 déc.) le délai d'envoi en anneau, comme au téléphone
import { DELAI_EXPEDITION_J } from '../../../api/_lib/limite-envoi.js';
import { celluleAchat } from './celluleAchat.jsx';
import { PileLot, TitreLot } from '../ArticlesLot.jsx';   // (29 déc., vente-lot)
import { nombreAChercher, allerChercher } from '../../allerChercher.js';
import { allerOnglet } from '../../guides/premiereFois.js';
import { DonneesDu } from '../../DonneesDu.jsx';
import { NoteAnnuleesParToi } from '../../ventes/AnnulationNotes.jsx';   // (17 déc., lot-annule) « 1 vente annulée par toi »
import HerosListe from '../panneau/HerosListe.jsx';   // (31 déc., v19-onglets) LE chiffre de l'écran, un geste
import { useEspacePage } from '../../navigation/hooks.js';
import { rangementsVentes } from '../panneau/ranger.jsx';
import NoteVentesPasRelues from '../../ventes/NoteVentesPasRelues.jsx';   // (11 déc., urgence ventes)
import { joint, marqueTaille, attenteNum, texteEcheance, logoTr, motStatut, NoteAConfirmer, DetailVente, BoutonImprimerLigne, genererDeLigne, textePlace, marqueVente, attrsArrivee, ebaySansEtiquetteDe, texteAlerteEnvoi, videEnvoyer, pasLusDe, OuvrirVintedPasLu } from './Ventes.jsx';

const STATUTS_ENVOYER = ['pret', 'attente', 'imprime', 'site'];
const statutEnvoyer = (r) => (r.bordereau === 'pret' || r.bordereau === 'attente' || r.bordereau === 'imprime' ? r.bordereau : 'site');
const rangLimite = (e) => (!e ? null : e.ambre ? 0 : e.sorte === 'lue' ? 1 : 2);

export default function VentesBureau({ m, g, Icon, Logo, Photo, Generer, segment, avant, avantRoute, filtreEtape = null, apresListe, filtre, onOutils, fp, emailSites = null }) {
  const { espace } = useEspacePage();
  const espacePage = espace ? espace.site : '';
  const [choisie, setChoisie] = React.useState(null);
  const [feuilleBordEbay, setFeuilleBordEbay] = React.useState(false);   // (23 déc., ebay-parite) bordereaux eBay à la suite
  // (19 déc.) Un bordereau qui s'imprime (ligne ou volet, `imprimerLigne`) referme le volet : rien ne reste à côté du PDF.
  React.useEffect(() => { const f = () => setChoisie(null); window.addEventListener('vrm:vn-imprime', f); return () => window.removeEventListener('vrm:vn-imprime', f); }, []);
  const [majLe, setMajLe] = React.useState(undefined);
  // (25 nov., « un filtre avec toutes les plateformes ») Le filtre « Site » du menu de filtres du tableau est LE filtre de
  // l'onglet (`fp` : le choix retenu sur cet appareil, src/filtrePlateforme.js), le même qu'au téléphone et sous « Terminées ».
  const E = m.envoyer, R = m.route;
  const surEnvoyer = m.onglet === 'envoyer';
  React.useEffect(() => { setChoisie(null); }, [m.onglet]);
  const rangs = surEnvoyer ? E.rangs : R ? R.rangs : [];
  const lu = surEnvoyer ? (E.lu || E.rangs.length > 0) : !!(R && R.lu);
  const erreur = surEnvoyer ? (E.erreur && !E.rangs.length) : !!(R && R.erreur && !R.lu);
  const ouverte = rangChoisi(rangs, choisie);
  // La fraîcheur : l'heure où la liste montrée a été lue ici (« pas su » si la lecture a échoué) ; ⟳ relance la lecture EXISTANTE.
  React.useEffect(() => { if (erreur) setMajLe(null); else if (lu) setMajLe(Date.now()); }, [lu, erreur, rangs]);
  // (28 nov., boutons-donnees — audit a11y O2, WCAG 2.4.3) Le focus ENTRE dans le volet à son ouverture (son titre), Échap le
  // ferme — même pris dans le tableau, qui retenait la touche — et rend le focus à la ligne d'où il venait.
  const refVolet = React.useRef(null);
  const retourFocus = React.useRef(null);
  const fermerVolet = React.useCallback(() => {
    setChoisie(null);
    const r = retourFocus.current; retourFocus.current = null;
    if (r && r.isConnected) setTimeout(() => { try { r.focus({ preventScroll: true }); } catch (_) {} }, 0);
  }, []);
  const cleOuverte = ouverte ? ouverte.cle : '';
  React.useEffect(() => {
    if (!cleOuverte) return undefined;
    const a = refVolet.current;
    if (a && !a.contains(document.activeElement)) {
      if (!retourFocus.current) retourFocus.current = document.activeElement;
      const t = a.querySelector('.n-vt-volet-titre'); if (t) try { t.focus({ preventScroll: true }); } catch (_) {}
    }
    // (audit a11y P9) Un texte coupé (« Bordereau… ») se lit en entier au survol et au lecteur : son `title`.
    const titres = () => { if (!a) return; for (const x of a.querySelectorAll('*')) { if (x.children.length || x.title || x.scrollWidth <= x.clientWidth + 1) continue; const cs = getComputedStyle(x); if (cs.textOverflow === 'ellipsis' || cs.overflow === 'hidden') x.title = (x.textContent || '').trim(); } };
    const tt = setTimeout(titres, 250);
    // (4 déc., audit-site-1, robot chaque-bouton) Une feuille posée PAR-DESSUS (« Où est le N° », « Relier un achat »…) prend Échap
    // pour elle seule : écouté en capture, le volet se fermait AVANT elle — on perdait la vente ouverte en refermant la feuille.
    const couche = () => [...document.querySelectorAll('.n-feuille, [role="dialog"], [role="alertdialog"], [aria-modal="true"]')]
      .some((x) => !(a && a.contains(x)) && !x.contains(a) && !x.closest('[hidden],[inert]') && x.getClientRects().length && x.getBoundingClientRect().height > 40 && getComputedStyle(x).visibility !== 'hidden');
    const f = (e) => { if (e.key === 'Escape' && (!e.defaultPrevented || (a && a.contains(e.target))) && !couche()) fermerVolet(); };
    window.addEventListener('keydown', f, true); return () => { clearTimeout(tt); window.removeEventListener('keydown', f, true); };
  }, [cleOuverte, fermerVolet]);
  // UNE vérité : une lecture ratée sans rien de lu ⇒ « pas su » (jamais « Mis à jour à l'instant » + « Rien à envoyer »).
  const rangsF = fp.filtre ? fp.garder(rangs) : rangs;
  const rangsVus = !surEnvoyer && filtreEtape ? filtreEtape(rangsF) : rangsF;   // (31 déc., v19-ventes) la puce d'étape de la tête d'« En route »
  const filtresSite = [];   // (5 déc.) le site et le compte : la barre Plateformes · Comptes tout en haut de l'écran (`barreHaut`)
  // (23 nov., style-clarte-5 — §7 « une même phrase sur chaque ligne est UNE phrase ») L'état d'envoi (« Bordereau prêt »…) n'est
  // écrit sur la rangée que s'il ne vaut PAS pour toutes les rangées montrées ; sinon il est dit une fois, à côté du nombre.
  // (14 déc., Julien : « simplifie absolument tout ») Sous « À envoyer », « Bordereau prêt » ne s'écrit plus : la case COCHABLE le dit déjà
  // (jamais cochable sans bordereau, §5). Seules les exceptions restent écrites (« Sans bordereau », « Imprimé ») ; le filtre Statut les garde toutes.
  // (19 déc.) « Imprimé » est dit par la touche « Imprimer / Imprimé » de la rangée quand elle est là : pas deux fois (§7).
  const toucheImpr = (r) => !!(r.gestes && typeof r.gestes.imprimerLigne === 'function');
  const sousDe = (r) => { const st = surEnvoyer ? statutEnvoyer(r) : statutRangee(r); return surEnvoyer ? (st === 'site' || st === 'pret' || (st === 'imprime' && toucheImpr(r)) ? '' : tr('vt.st.' + st)) : raisonRoute(r); };
  // L'état le PLUS FRÉQUENT (au moins deux rangées) se tait sur les rangées et se dit une fois en tête (« 24 · bordereau prêt ») ;
  // seules les rangées qui en diffèrent gardent le leur — on lit l'exception, pas la règle répétée.
  const compteSous = new Map(); for (const r of rangsVus) { const x = sousDe(r); if (x) compteSous.set(x, (compteSous.get(x) || 0) + 1); }
  const [sousCommun, nCommun] = [...compteSous.entries()].sort((a, b) => b[1] - a[1])[0] || ['', 0];
  // (4 déc., disposition — « 39 ventes · 6 : livré · vendue il y a 25 j », incompréhensible) L'état ne se dit UNE fois en tête
  // que s'il vaut pour TOUTES les rangées montrées (§7 : une même phrase sur chaque ligne est UNE phrase) ; sinon chaque rangée
  // garde le sien (rien de perdu). Banc : scripts/bancs/style-pistes.cjs P8.
  const factorise = sousCommun && nCommun >= 2 && nCommun === rangsVus.length;
  const lignes = erreur ? null : !lu ? undefined : rangsVus.map((r) => {
    const st = surEnvoyer ? statutEnvoyer(r) : etapeRoute(r);
    const sousR = sousDe(r);
    const sous = factorise && sousR === sousCommun ? '' : sousR;
    return { cle: r.cle, r, titre: r.titre, photo: r.photo || '', image: r.photo && Photo ? <Photo src={r.photo} alt="" loading="lazy" decoding="async"/> : null,
      // (10 déc.) Une vente connue PAR E-MAIL seulement le dit dans la colonne Statut (ordinateur), comme sur la rangée du téléphone.
      // (17 déc., lot-annule) un e-mail d'annulation non relié pourrait être le sien : la suggestion, discrète (le geste est dans le volet).
      // (18 déc., rangees-articles) `compteArticle` : le compte sous le titre, comme Kops (plusieurs comptes seulement).
      sous: joint(marqueTaille(r), sous, surEnvoyer && r.annulEmail ? tr('lan.indice') : '', surEnvoyer ? texteAlerteEnvoi(r, true) || '' : ''), compteArticle: r.compte || '', statut: st, statutLibelle: r.parEmail && surEnvoyer ? tr('vem.recue') : surEnvoyer ? motStatut(r) : tr('vco.' + st), nonCochable: !(r.coche && r.coche.possible), num: r.num, prix: r.prix, t: r.t, prixGrille: r.prix,
      texte: [r.titre, r.num ? 'n' + r.num + ' n°' + r.num + ' ' + r.num : '', r.taille, r.acheteur, r.compte, r.transporteur, r.suivi, sousR,
        // (30 déc., v18-lotapp) une vente en lot se trouve par le N°, le titre ou la taille de CHACUN de ses articles
        ...((r.lot && r.lot.articles) || []).flatMap((a) => [a.titre, a.taille, a.num ? 'n' + a.num + ' n°' + a.num + ' ' + a.num : ''])].filter(Boolean).join(' '),
      // (29 déc., vente-lot) une vente en LOT : ses photos empilées, ses deux articles en titre (N° par identité) ; la rangée garde la hauteur des autres, le détail est dans le volet.
      ...(r.lot ? { vignetteNoeud: <PileLot lot={r.lot} PhotoVinted={Photo} taille={48}/>, titreNoeud: <TitreLot lot={r.lot} titre={r.titre}/> } : {}),
      avantTitre: marqueVente(r, !surEnvoyer),   // (21 déc.) « Nouveau » : le bordereau arrivé (« expedier »), sinon la vente
      attrs: surEnvoyer
        ? { ...attrsArrivee(r), 'data-cible': cibleRangVente(r), 'data-vn-rang': r.cle, 'data-lan-indice': r.annulEmail ? r.cle : undefined, 'data-envoi-jumelles': surEnvoyer && Array.isArray(r.jumelles) && r.jumelles.length ? r.jumelles.join(',') : undefined, 'data-envoi-meme-acheteur': surEnvoyer && r.memeAcheteur > 1 ? String(r.memeAcheteur) : undefined, 'data-vn-a-confirmer': r.aConfirmer ? '1' : undefined, 'data-vn-bordereau': r.bordereau || '', 'data-vn-limite': r.echeance ? r.echeance.sorte : '', 'data-vn-limite-code': r.echeance ? r.echeance.code : '', 'data-vn-num': r.num, 'data-vn-prix': r.prix, 'data-vt-site': r.site, 'data-vt-statut': 'envoyer', 'data-vt-transporteur': r.transporteurCle || '' }
        : { 'data-cible': cibleRangVente(r), 'data-vt-site': r.site, 'data-vn-route': r.cle, 'data-vn-num': r.num, 'data-vn-etape': String((r.etapes || []).filter((e) => e.fait).length), 'data-vt-statut': statutRangee(r), 'data-vco-etape-rang': st, 'data-vt-transporteur': r.transporteurCle || '' } };
  });
  const statutUniforme = surEnvoyer && Array.isArray(lignes) && lignes.length > 0 && lignes.every((l) => l.statutLibelle === lignes[0].statutLibelle);
  const presses = surEnvoyer ? rangsVus.filter((r) => r.echeance && r.echeance.ambre).length : 0;
  const nAVerifier = surEnvoyer ? rangsVus.filter((r) => r.echeance && r.echeance.code === 'estimee-depassee').length : 0;
  const aVerifierPartout = nAVerifier >= 2;
  // (1er janv.) Une vente Vestiaire ou eBay SEULE doit dire son site aussi (banc vestiaire-messages-comptes B) ; muet seulement quand
  // tout est Vinted, ou déjà dit par l'onglet du site où l'on est.
  const sitesRangs = [...new Set(rangs.map((r) => r.site).filter(Boolean))];
  const siteADire = sitesRangs.length > 1 || (sitesRangs.length === 1 && sitesRangs[0] !== 'vinted' && sitesRangs[0] !== espacePage);
  const colonnes = [
    // (20 nov. soir) Tout est mélangé : une colonne « Site » ÉTROITE, le logo seul (le nom au survol).
    { cle: 'site', defaut: siteADire, libelle: tr('tableau.col.site'), titreCourt: false,   /* (4 déc.) « Site » écrit : une colonne au titre vide (« ↕ » seul) ne se lit pas */ tri: (l) => l.r.site || null, rendu: (l) => (l.r.site ? <LogoSite site={l.r.site} taille={18} nom={Logo && Logo.nom ? Logo.nom(l.r.site) : l.r.site}/> : null) },
    // (20 nov., Julien : « il y a la place pour mettre le bouton relier ») L'ACHAT : le bouton-icône « Relier » (les deux maillons) ouvre
    // l'atelier sur CETTE vente ; reliée : les maillons en gris et le prix d'achat. Hors Vinted : « — ». Jamais relié tout seul (§5).
    { cle: 'achat', libelle: tr('vt.col.achat'), tri: (l) => (l.r.achat ? (l.r.achat.relie ? 1 : 0) : null), rendu: (l) => celluleAchat(l.r.achat ? { ...l.r.achat, titre: l.r.achat.titre || l.r.titre } : null, Icon) },
    { cle: 'numero', libelle: tr('egalite.col.numero'), tri: (l) => l.num || null, rendu: (l) => (l.r && l.r.lot ? <span className="n-tt-nums-lot n-lu-seul" data-vn-lot-nums={(l.r.lot.nums || []).join(',')}>{(l.r.lot.nums || []).join(' · ')}</span> : l.num ? <Plaque numero={l.num} doublon={l.r.numDouble}/> : l.r && l.r.numAttendu ? attenteNum(l.r) : null) },   // (2 déc.) sans identité : « Attente Vinted »
    // (20 déc., Julien : « remets où dans le stock ») « À envoyer » : la colonne « Où dans le stock », lue du Stock par le N° (la MÊME
    // source que le volet, `textePlace(r.place)`) ; vide sur toutes les lignes montrées ⇒ repliée.
    ...(surEnvoyer ? [{ cle: 'ou', libelle: tr('vv.col.ou'), titreCourt: tr('vv.col.ouCourt'), replieVide: true, tri: (l) => textePlace(l.r.place) || null,
      rendu: (l) => (l.r.place ? <span className="n-tt-place" data-vv-col="ou" data-vn-ou={`${l.r.place.nom || ''}|${l.r.place.rangee}|${l.r.place.colonne}`}>{textePlace(l.r.place)}</span> : null) }] : []),
    { cle: 'prix', libelle: tr('egalite.col.prix'), num: true, tri: (l) => { const n = parseFloat(String(l.prix || '').replace(/[^\d,.-]/g, '').replace(',', '.')); return Number.isFinite(n) ? n : null; }, rendu: (l) => l.prix || null },
    // (20 nov.) Tableau étroit (1280 px, Site + Achat en plus) : la date de vente se replie (src/natif/tableau.css, requête de conteneur)
    // pour que le titre garde ≥ 200 px ; la date LIMITE reste.
    { cle: 'date', defaut: !surEnvoyer, libelle: tr('tableau.col.date'), num: true, tri: (l) => l.t, rendu: (l) => quandOuRien(l.t) },   // (18 déc.) « il y a 4 h », comme Kops
    // (23 nov.) Une colonne vide sur TOUTES les rangées montrées (aucun transporteur lu) ne se montre pas (`replieVide`).
    { cle: 'transporteur', libelle: tr('tableau.col.transporteur'), replieVide: true, tri: (l) => l.r.transporteur || null,
      rendu: (l) => (l.r.transporteur ? <span className="n-tt-transporteur" data-transporteur={l.r.transporteurCle || ''} title={l.r.transporteur}>{logoTr(l.r)}<span className="n-tt-transporteur-nom">{l.r.transporteur}</span></span> : null) },
    // (14 déc.) La colonne Statut se tait quand elle dirait la MÊME chose sur chaque ligne montrée (« À envoyer » ×30 sous « À envoyer ») :
    // c'est le segment choisi. Une ligne qui diffère (« Reçue par e-mail », « À vérifier ») la fait revenir pour toutes.
    ...(statutUniforme ? [] : [{ cle: 'statut', libelle: tr('tableau.col.statut'), tri: (l) => l.statut }]),
    ...(surEnvoyer ? [{ cle: 'limite', apresStatut: true, libelle: tr('vt.col.limite'), titreCourt: presses > 0 ? tr('vt.col.limiteN', { n: presses }) : '', tri: (l) => rangLimite(l.r.echeance),
      // (23 nov.) « à vérifier » (aucune date lue) répété sur chaque rangée ne disait rien : la case reste vide (« — » du tableau) et
      // l'en-tête dit combien sont à vérifier ; une date lue ou estimée s'écrit comme avant.
      // (28 nov., Julien : « la colonne ⋯ est coupée, il faut faire glisser ») La date limite sur DEUX lignes courtes (« avant le 3 déc. »
      // puis « dans 5 j ») au lieu d'une longue : la colonne garde la largeur de la date.
      rendu: (l) => { const e = l.r.echeance; const masque = e && e.code === 'estimee-depassee' && aVerifierPartout; const t = masque ? '' : texteEcheance(e); if (!t) return null;
        const deux = e && e.code === 'date' && e.sorte !== 'estimee' && e.dans;
        // (9 déc., lot ebay-heure-delai) eBay : le compte à rebours sur la 2e ligne (« Reste 1 j 4 h »), à la place de « dans N j ».
        const dl = l.r.delai && l.r.delai.lu ? l.r.delai : null;
        return <span className="n-vt-limite" data-vt-ambre={e.ambre ? '1' : undefined} title={t}>{dl ? <><span className="n-vt-limite-l">{deux ? tr('vv.ech.avantLe', { date: e.texte }) : t}</span><span className="n-vt-limite-l n-vt-limite-dans" data-vt-delai-ebay={String(dl.ms)}>{dl.texte}</span></>
          // (17 déc., anneau-delai) Les jours restants sus (lue ou estimée) : l'ANNEAU sur la 2e ligne, à la place de « dans N j » —
          // le même signe qu'au téléphone (src/natif/AnneauDelai.jsx) ; la date reste écrite une fois, sur la 1re ligne.
          : e && e.jours != null && !masque ? <><span className="n-vt-limite-l">{deux ? tr('vv.ech.avantLe', { date: e.texte }) : t}</span><span className="n-vt-limite-l n-vt-limite-dans"><AnneauDelai taille="grand" sorte="envoi" jours={e.jours} fenetre={DELAI_EXPEDITION_J} finMs={e.finMs} debutMs={e.debutMs} estimee={e.sorte === 'estimee'} date={e.texte} attrs={{ 'data-vt-anneau': '' }}/></span></>
          : deux ? <><span className="n-vt-limite-l">{tr('vv.ech.avantLe', { date: e.texte })}</span><span className="n-vt-limite-l n-vt-limite-dans">{tr('vv.ech.dans', { n: e.dans })}</span></> : t}</span>; } }] : []),
    // (19 déc., Julien : « je voudrais le bouton imprimer à côté de l'article ») « Imprimer » sur la ligne : le PDF de CE bordereau
    // s'ouvre au clic (visionneuse, impression lancée seule), la ligne ne s'ouvre pas. Sans bordereau prêt : la case reste vide.
    // (30 déc., lot genbord) Sans PDF encore, la MÊME colonne porte « Générer » (une commande pour CETTE vente) : « Imprimer » la remplace au PDF.
    ...(surEnvoyer && rangsVus.some((r) => toucheImpr(r) || (Generer && genererDeLigne(r))) ? [{ cle: 'imprimer', apresStatut: true, libelle: tr('vn.il.col'), tri: (l) => (toucheImpr(l.r) ? (l.r.bordereau === 'imprime' ? 1 : 0) : Generer && genererDeLigne(l.r) ? -1 : null),
      rendu: (l) => (toucheImpr(l.r) ? <span onClick={(ev) => ev.stopPropagation()}><BoutonImprimerLigne r={l.r}/></span> : Generer && genererDeLigne(l.r) ? <span onClick={(ev) => ev.stopPropagation()}><Generer {...l.r.gestes.generer} ligne titre={l.r.titre || l.r.num || ''}/></span> : null) }] : []),
  ];
  const statuts = surEnvoyer
    ? STATUTS_ENVOYER.map((c) => ({ cle: c, libelle: tr('vt.st.' + c), ton: 'ambre' }))
    : ETAPES_ROUTE.map((c) => ({ cle: c, libelle: tr('vco.' + c), ton: 'neutre' }));
  const P = fp.plein || E.plein;
  const nChercher = surEnvoyer ? nombreAChercher() : 0;
  // LES CASES = LE LOT D'IMPRESSION (la règle d'avant : `cochesEffectives`, cochées d'office là où le bordereau est prêt, jamais
  // sans bordereau) ; « Imprimer N bordereaux » de la barre d'outils imprime CES cases (N = le plein d'avant, `pleinImprimer`).
  const coches = React.useMemo(() => new Set(rangs.filter((r) => r.coche && r.coche.on).map((r) => r.cle)), [rangs]);
  const cocher = (cles, on) => { const k = new Set(cles); for (const r of rangs) if (k.has(r.cle) && r.coche && r.coche.possible && !!r.coche.on !== !!on) g.basculer(r.coche.cle); };
  const { liste: ebaySansEtiquette, lien: lienEbaySansEtiquette } = ebaySansEtiquetteDe(surEnvoyer ? rangsVus : []);
  const imprimerTout = surEnvoyer ? (P.n > 0 || P.occupe ? <Bouton variante="plein" ajuste icone={<Icon name="printer" size={18}/>} chargement={P.occupe} onClick={fp.imprimer || g.imprimer}
      attrs={{ 'data-vn-plein': String(P.n), 'data-colis-barre-btn': 'imprimer', 'data-imprimer-prets': P.nVentes, 'data-impr-lot': P.nVentes, 'data-impr-pret': P.pret ? '1' : '0', 'data-impr-retours-coches': P.nRetours, 'data-fsc-imprimer': fp.filtre ? fp.texte : undefined }}>{fp.filtre ? tr('fsc.imprimer', { texte: tr('vt.imprimerN', { n: P.n }), filtre: fp.texte }) : tr('vt.imprimerN', { n: P.n })}</Bouton> : null) : null;
  const outilsPlus = surEnvoyer ? <>
    {/* (22 déc. soir, regard revendeur) rien à imprimer ici, des ventes eBay sans étiquette : le chemin chez eBay (règle du téléphone, Ventes.jsx). */}
    {ebaySansEtiquette.length ? <Bouton variante="teinte" ajuste icone={<Icon name="printer" size={18}/>} onClick={() => (ebaySansEtiquette.length > 1 ? setFeuilleBordEbay(true) : (() => { try { window.open(lienEbaySansEtiquette, '_blank', 'noopener'); } catch (_) {} })())}
      attrs={{ 'data-vn-ebay-etiquettes': String(ebaySansEtiquette.length), 'data-href': lienEbaySansEtiquette }}>{tr('vn.ebayEtiquettesN', { n: ebaySansEtiquette.length })}</Bouton> : null}
    {feuilleBordEbay ? <React.Suspense fallback={null}><BordereauxEbaySuite rangs={rangsVus} onFermer={() => setFeuilleBordEbay(false)}/></React.Suspense> : null}
    {nChercher > 0 ? <Bouton variante="teinte" ajuste icone={<Icon name="box" size={18}/>} onClick={allerChercher} attrs={{ 'data-stp-vers-chercher': String(nChercher) }}>{tr('stp.allerChercherN', { n: nChercher })}</Bouton> : null}
    {filtre}
    <BoutonIcone libelle={tr('vt.outils')} icone={<Icon name="more" size={20}/>} onClick={onOutils} attrs={{ 'data-vn-plus': '' }}/>
  </> : filtre;
  // (11 déc., ventes-vide) « Au moins 0 vente » ne se dit jamais (§5) : partiel et rien de lu ici ⇒ aucun nombre (ni 0, ni « au moins 0 »).
  // (14 déc.) Le nombre de la liste entière est déjà sur le segment (« À envoyer 30 ») : il ne se redit que s'il diffère (recherche, filtre).
  const memeQueSegment = (n) => !fp.filtre && !m.auMoins && n === rangs.length && n > 0;
  const unite = (n) => [memeQueSegment(n) ? '' : m.auMoins && surEnvoyer && n === rangs.length ? (n > 0 ? tr('vt.auMoins', { n }) : '') : tr('tableau.ventes', { n }),
    factorise && rangsVus.length === n ? (nCommun === n ? tr('vt.tous', { etat: sousCommun.toLowerCase() }) : tr('vt.nEtat', { n: nCommun, etat: sousCommun.toLowerCase() })) : '',
    aVerifierPartout ? tr('vt.limitesAVerifier', { n: nAVerifier }) : '', fp.phrase].filter(Boolean).join(' · ');
  const retours = surEnvoyer && E.retours.length && fp.retours ? <Groupe titre={tr('vn.retours')} attrs={{ 'data-vn-retours': String(E.retours.length) }}>
    {E.retours.map((l) => <Rangee key={l.cle} titre={l.titre || tr('retours.article')} plaque={l.num ? <Plaque numero={l.num}/> : null} sousTitre={l.vendeur ? tr('impr.retour.vendeur', { qui: l.vendeur }) : ''}
      selection={{ cochee: l.on, libelle: tr('impr.retour.caseAria', { qui: l.num ? tr('retours.numero', { n: l.num }) : (l.titre || tr('retours.article')) }), onChange: () => g.basculerRetour(l.cle), attrs: { 'data-retour-coche': l.cle } }}
      attrs={{ 'data-lot-retour': l.tx }}/>)}
  </Groupe> : null;
  // (31 déc., v19-onglets) LE CHIFFRE : ce qu'il y a à expédier (ou en route), la date LUE la plus proche, et LE geste, « Imprimer N ».
  for (const c of colonnes) if (['prix', 'date', 'numero', 'limite', 'transporteur'].includes(c.cle)) c.trierMenu = true;
  const lues = surEnvoyer ? rangsVus.map((r) => r.echeance).filter((e) => e && e.code === 'date' && e.sorte === 'lue' && e.jours != null && e.jours >= 0).sort((a, b) => a.jours - b.jours) : [];
  // (1er janv. 2027) Un colis dont la date est PASSÉE passe d'abord : « le premier part avant le 12 » à côté d'un retard se lisait « tout va bien ».
  const nRetard = surEnvoyer ? rangsVus.filter((r) => r.echeance && r.echeance.code === 'retard').length : 0;
  const sansBord = surEnvoyer ? rangsVus.filter((r) => statutEnvoyer(r) === 'attente').length : 0;
  const tetiere = () => <HerosListe surtitre={nRetard ? tr('px.ve.retard', { n: nRetard }) : lues.length ? tr('px.ve.premier', { date: lues[0].texte }) : tr(surEnvoyer ? 'px.ve.sur' : 'px.ve.surRoute')} valeur={erreur ? null : !lu ? undefined : rangsVus.length} plancher={m.auMoins && surEnvoyer && rangsVus.length ? tr('px.auMoins') : ''}
    unite={tr(surEnvoyer ? 'px.ve.unite' : 'px.ve.uniteRoute')} sous={sansBord ? tr('px.ve.sansBord', { n: sansBord }) : surEnvoyer && lu && !erreur && rangsVus.length && !E.bordsPasSu && rangsVus.every((r) => ['pret', 'imprime'].includes(statutEnvoyer(r))) ? tr('px.ve.tousPrets') : ''} geste={imprimerTout} attrs={{ 'data-px-heros-de': 'ventes-' + m.onglet }}/>;
  const rangements = React.useMemo(() => rangementsVentes(), []);
  return (
    <div className="n-vt" data-vt={m.onglet} data-vt-detail={ouverte ? '1' : '0'}>
      <TableauTravail key={m.onglet} id={'ventes-' + m.onglet} tetiere={tetiere} rangements={rangements} menuTri cacheesAvant={[]} titre={tr('vn.titre')} compte={null} cases={surEnvoyer} coches={surEnvoyer ? coches : null} onCocher={surEnvoyer ? cocher : null} majLe={majLe} onRafraichir={() => { setMajLe(undefined); try { window.dispatchEvent(new Event('vrm:relire-coque')); } catch (_) {} }} lignes={lignes} filtres={filtresSite} statuts={statuts} colonnes={colonnes}
        onOuvrir={(l) => setChoisie((c) => (c === l.cle ? null : l.cle))} ligneChoisie={ouverte ? ouverte.cle : ''}
        menuLigne={(l) => [{ cle: 'ouvrir', libelle: tr('tableau.ouvrirVente'), onClick: () => setChoisie(l.cle) },
          // (9 déc., lot photo-preuve) le geste facultatif de la ligne, comme le balayage au téléphone
          ...(l.r.preuve ? [{ cle: 'photo-colis', libelle: tr('ppc.titre'), onClick: () => gestePhotoPreuve(l.r.preuve) }] : []),
          ...(l.r.lienSuivi ? [{ cle: 'suivre', libelle: tr('vv.volet.suivre'), onClick: () => { try { window.open(l.r.lienSuivi, '_blank', 'noopener'); } catch (_) {} } }] : [])]}
        unite={unite} placeholder={tr('vt.chercher')} avantOutils={segment} haut={<>{m.site && m.site !== 'vinted' ? null : <DonneesDu flux={['ventes', 'commandes']}/>}<NoteVentesPasRelues liste={m.pasRelues} lieu="ventes"/>{m.site && m.site !== 'vinted' ? null : <NoteAnnuleesParToi lieu="ventes"/>}{avant}{surEnvoyer && emailSites ? emailSites.noeud : null}{surEnvoyer ? <NoteAConfirmer rangs={rangsVus}/> : avantRoute}</>} outilsPlus={outilsPlus}
        pied={surEnvoyer && E.bordsPasSu ? tr('vt.bordsPasSu') : ''} grille={false}
        /* ⚠️ (29 déc., Julien : « quand j'appuie sur les ventes eBay ça me ramène sur Vinted ») eBay · Commandes vide : SON vide et SON geste. */
        vide={ebayIci(m) ? tr('ebm.ventes.aucunePourLInstant') : surEnvoyer ? videEnvoyer(m) : tr('v2v.vide.route')}
        actionVide={ebayIci(m) ? <Bouton variante="teinte" onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=plat_ebay&section=annonces' })); } catch (_) {} }} attrs={{ 'data-vide-geste': 'annonces-ebay' }}>{tr('ebm.ventes.voirAnnoncesEbay')}</Bouton>
          /* (1er janv.) Vinted aussi, comme au téléphone : un écran vide mène au geste. */
          : surEnvoyer && pasLusDe(m).length ? <OuvrirVintedPasLu/>
          : <Bouton variante="teinte" onClick={() => allerOnglet('annonces')} attrs={{ 'data-vide-geste': 'annonces' }}>{tr('gpf.vide.annonces')}</Bouton>} pasSu={tr('v2v.erreur')} Icon={Icon} iconeVide={surEnvoyer ? 'box' : 'truck'}
        actionPasSu={g.relire ? <Bouton variante="texte" onClick={g.relire} attrs={{ 'data-vt-reessayer': '' }}>{tr('commun.reessayer')}</Bouton> : null}
        enfants={<>{surEnvoyer ? fp.caches : null}{retours}{surEnvoyer ? apresListe : null}</>} attrs={{ 'data-vn': 'ventes', 'data-vn-onglet': m.onglet, 'data-vn-liste': surEnvoyer ? 'envoyer' : 'route', 'data-vn-n': String(rangs.length), 'data-vn-affiche': surEnvoyer && m.nEnv != null ? String(m.nEnv) : '' }}/>
      {/* (22 nov., bugs-totale) Le volet du détail se ferme au geste « retour » (← du navigateur, glisser du trackpad) comme une
          feuille : avant, le retour quittait Ventes pour l'écran d'avant, volet ouvert. Une entrée pour tout le temps où un détail
          est montré (passer d'une vente à l'autre n'en ajoute pas). */}
      {ouverte ? <FermeAuRetourUi fermer={() => setChoisie(null)}/> : null}
      {ouverte ? <aside ref={refVolet} className="n-vt-volet" data-vn-detail={ouverte.cle} aria-label={ouverte.lot ? ouverte.titre : ouverte.num ? tr('natif.plaque.prefixe') + ' ' + ouverte.num : tr('vn.detail')}>
        <div className="n-vt-volet-tete">
          {/* (30 déc., v18-lotapp — « je vois que le premier article ») un lot : « Lot · 2 articles », jamais le N° du premier seul */}
          <span className="n-vt-volet-titre" tabIndex={-1}>{ouverte.lot ? ouverte.titre : ouverte.num ? tr('natif.plaque.prefixe') + ' ' + ouverte.num : tr('vn.detail')}</span>
          <BoutonIcone libelle={tr('vt.fermer')} icone={<Icon name="close" size={20}/>} onClick={fermerVolet} attrs={{ 'data-vt-fermer': '' }}/>
        </div>
        <div className="n-vt-volet-corps"><DetailVente r={ouverte} g={g} Icon={Icon} Logo={Logo} Photo={Photo} Generer={Generer}/></div>
      </aside> : null}
    </div>
  );
}
