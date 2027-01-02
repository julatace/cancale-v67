// ── src/natif/ecrans/AnnoncesTableau.jsx — Annonces à l'ordinateur, en TABLEAU DE TRAVAIL (19 nov. soir) ──────────────
// Les MÊMES articles que la liste (src/articles/modele.js, `construireArticles`), les mêmes faits, les mêmes saisies, les
// mêmes actions (« Actions » d'annonces-a-egalite, `onAction` → le chemin existant) : seule la disposition change
// (TableauTravail, NATIF.md §2 bis). Une VUE : aucune lecture, aucune règle.
//
// Props : articles [{ a: article, statut }] (déjà au site et au compte choisis) · undefined · null ; filtres ; compte ; majLe ;
// onRafraichir ; rafraichit ; actions [{ cle, libelle, pour(a), juger([a]) }] ; onAction(cle, [a]) ; onOuvrir(a) ; saisir(a, champ) ;
// onNumero { permis, clavier, poser, offre, fait } (le N° en place) ; onPrix(a) ; onRelier(a) ; onFiche(a) ; plein ; haut ; pied ; euros ; depuisTexte ; nomSite ; Icon.
import NumeroEnPlace from '../../etiquetage/NumeroEnPlace.jsx';   // (24 déc., etiquetage-design) le N° se tape en place
import { lireEspacePage } from '../../navigation/espaces.js';
import { BadgeLectureSeule } from '../../agir/Agir.jsx';   // (24 nov., lot agir-si-connecte) « Lecture seule » par compte
import React from 'react';
import { tr, localeCourante } from '../../i18n/index.js';
import { beneficeTexte } from '../../articles/beneficeTexte.js';   // (29 déc., revue) « avant frais eBay »
import { TableauTravail } from '../TableauTravail.jsx';
import { Plaque } from '../Plaque.jsx';
import { etatAMontrer } from '../EtatAnnonce.jsx';   // (1er janv. 2027) « réservée » lue chez Vinted
import { LogoSite } from '../LogoSite.jsx';   // (20 nov. soir) le logo du site
import { AvatarCompte } from '../visuel/Inventaire.jsx';   // (25 nov., logo-vinted-pp) le rond du compte : sa photo de profil, sinon l'initiale
import { PropositionLiaison } from './PropositionLiaison.jsx';   // (20 nov.) relier depuis la liste
import { STATUTS_TABLEAU, nArticles, STATUTS_EN_LIGNE, statutTableau } from '../../articles/modele.js';
import { MarqueNouveau } from '../../vu/Nouveaute.jsx';   // (22 déc.) « Nouveau » à l'ordinateur aussi : une annonce lue pas encore vue (le registre partagé, une marque par rangée)
import HerosListe from '../panneau/HerosListe.jsx';   // (31 déc., v19-onglets) LE chiffre de l'écran, un geste
import { rangementsAnnonces } from '../panneau/ranger.jsx';
import { Bouton } from '../Bouton.jsx';
import { groupesParCompte } from './annoncesComptes.js';   // (20 nov.) un intertitre par compte
import { CarteAnnonce, seulementBloque, ebayTermineeSeule, traceDe, texteTrace, idCarteAnnonce } from './AnnoncesCartes.jsx';   // (21 nov.) la grille « Dressing », le compte bloqué

const TON = { corriger: 'ambre', attente: 'neutre', refusee: 'neutre', enligne: 'vert', masquee: 'neutre', pause: 'neutre', aconfirmer: 'ambre', bloque: 'neutre', brouillon: 'neutre', vendue: 'vert', retiree: 'neutre' };
// (4 déc., « date avec l'année complète ») « 29 nov. », l'année seulement si ce n'est pas celle-ci — la même forme que Ventes.
const dateCourte = (ms) => { try { const d = new Date(ms); const o = { day: 'numeric', month: 'short' }; if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric'; return d.toLocaleDateString(localeCourante(), o); } catch (_) { return ''; } };

export default function AnnoncesTableau({ articles, filtres = [], compte = '', majLe, onRafraichir = null, rafraichit = false, vendues = 'su', actions = [], onAction, onOuvrir,
  saisir, onNumero = null, onPrix = null, onRelier = null, onRelierAchat = null, onFiche = null, plein = null, haut = null, pied = '', euros = (n) => String(n) + ' €',
  depuisTexte = () => '', nomSite = (s) => s, Icon = null, sites = [], onAutomatisations = null, onPublier = null, onEcranSite = null, ecransRelies = [], liaison = null, site = 'tous', Logo = null, dortDe = null, plusVueDe = null, Photo = null,
  recherche = undefined, onRecherche = null, triVue = undefined, onTriVue = null, actionsPlus = null, grouperActions = null, statutsVue = undefined, onStatutsVue = null, filtrer = null, aRelire = 0, pasSu = '', actionPasSu = null }) {   // (24 déc.) pasSu/actionPasSu : « Pas encore lu » et SON geste (dressing jamais lu)
  // (20 nov.) La colonne et le filtre « Liaison » : l'état du lien de chaque article (Reliée · À relier · Que sur ce site), lu
  // dans src/liaisonEtat.js par l'écran (`liaison.de`). Un article seulement sur Vinted n'a rien à relier : « — ».
  const [filtreLien, setFiltreLien] = React.useState('tous');
  const lienDe = (a) => (liaison && a ? liaison.de(a) : null);
  const classeLien = (a) => { const l = lienDe(a); if (!l) return ''; return l.etat === 'aRelier' ? 'arelier' : l.etat === 'propre' ? 'propre' : l.etat === 'relie' || l.etat === 'aVerifier' ? 'reliee' : ''; };
  // (20 nov., Julien : « divise par comptes ») Les lignes rangées PAR COMPTE (src/natif/ecrans/annoncesComptes.js) : une paire en
  // ligne sur deux comptes a une ligne sous chacun (`cle` = article | compte) ; une action reçoit chaque ARTICLE une fois.
  // (27 déc., chiffres) Rien en ligne à lecture fraîche, mais des annonces « à confirmer » (Vinted pas relu depuis 24 h) : le tableau vide le dit, avec le geste.
  const nARelire = Number(aRelire) || 0;
  const lignes = React.useMemo(() => {
    if (!Array.isArray(articles)) return articles;
    const statutDe = new Map(articles.map(({ a, statut }) => [a.cle, statut]));
    const garde = articles.filter(({ a }) => filtreLien === 'tous' || classeLien(a) === filtreLien).map(({ a }) => a);
    const out = [];
    for (const g of groupesParCompte(garde, site)) {
      // (23 nov., revue UX P2) Le nombre du groupe = ses lignes AFFICHÉES (filtres compris), « 36 sur 82 » quand un filtre en cache : la
      // même règle et le même mot (« annonces ») que le nombre en tête du tableau.
      // (24 déc., revue design 1 sur capture) « • Lecture seule » écrit sur CHAQUE compte : le cadenas seul (nom et raison au survol et au
      // lecteur d’écran), comme l’en-tête des groupes de Messages (1er déc.) — une même phrase sur chaque ligne est UNE phrase (§7).
      const titre = (n, total) => <span className="n-eg-compte" data-eg-compte-cle={g.cle}>{Logo && g.site ? <span className="n-eg-compte-logo" aria-hidden="true">{Logo(g.site)}</span> : null}{g.cle !== 'sans' ? <AvatarCompte pseudo={g.pseudo || ('#' + g.compte)} cle={g.cle} petit/> : null}{g.cle === 'sans' ? tr('egalite.groupe.sansCompte') : (g.pseudo || ('#' + g.compte))}<span className="n-tt-intertitre-n" data-eg-groupe-n={String(n)} data-eg-groupe-total={String(total)}>{n < total ? tr('egalite.groupe.nSur', { k: n, n: total }) : tr('egalite.groupe.n', { n })}</span>{['vinted', 'leboncoin', 'vestiaire'].includes(g.site) && g.compte ? <> <BadgeLectureSeule forme="icone" site={g.site} compte={g.compte}/></> : null}</span>;
      // (22 nov., Julien : « les filtres ne sont pas précis ») La rangée d'un COMPTE porte l'état de SON annonce (vendue sur Vinted,
      // en ligne sur Leboncoin : deux rangées, « Vendue » et « En ligne ») — le compteur de chaque statut = ses rangées.
      for (const a of g.articles) out.push({ a, statut: (g.cle !== 'sans' && statutTableau(a, { site: g.site, compte: g.compte })) || statutDe.get(a.cle), groupe: { cle: g.cle, titre }, qui: g.cle === 'sans' ? '' : (g.pseudo || (g.compte ? '#' + g.compte : '')), de: g.cle === 'sans' ? null : { uid: g.compte, login: g.pseudo || '#' + g.compte, site: g.site } });
    }
    return out.map(({ a, statut, groupe, qui, de }) => ({
    cle: a.cle + '|' + groupe.cle, groupe, a, statut, compteArticle: qui, compteAvatar: de, titre: a.titre || tr('egalite.sansTitre'), photo: a.photo || '',
    avantTitre: <MarqueNouveau genre="annonces" id={a.cle} t={a.depuis}/>,   // (22 déc.) la même marque que la vignette du téléphone (AnnoncesCartes)
    // (21 nov.) Une annonce d'un compte bloqué dit sa dernière trace (« Lu le 21 nov. ») à la place de son état.
    sous: [a.taille ? tr('egalite.taille', { t: a.taille }) : '', a.condition, statut === 'bloque' ? texteTrace(traceDe(a)) : '', statut === 'enligne' && etatAMontrer(a) === 'reservee' ? tr('tableau.etat.reservee') : ''].filter(Boolean).join(' · '),
    nonCochable: seulementBloque(a) && !ebayTermineeSeule(a),   // (1er déc., ebay-parite) une terminée eBay se coche pour « Remettre en vente »
    texte: [a.titre, a.numero ? 'n' + a.numero + ' n°' + a.numero + ' ' + a.numero : '', a.taille, ...a.annonces.map((x) => x.pseudo + ' ' + nomSite(x.site))].join(' '),
    prixGrille: a.prix != null ? euros(a.prix) : '',
    // (25 nov., train #1388) L'identité de son annonce Vinted (`data-carte-annonce`, src/natif/ecrans/AnnoncesCartes.jsx) : l'écran
    // d'hier caché ne rend plus ses vignettes, c'est ici qu'une annonce est vue à l'ordinateur.
    attrs: { 'data-eg-article': a.cle, 'data-eg-numero': a.numero || '', 'data-eg-sites': a.sites.join(','), 'data-eg-compte': groupe.cle, 'data-carte-annonce': idCarteAnnonce(a) },
  })); }, [articles, euros, nomSite, filtreLien, liaison, site, Logo]);   // eslint-disable-line react-hooks/exhaustive-deps
  const unParArticle = (ls) => { const vu = new Set(); return ls.filter((l) => (vu.has(l.a.cle) ? false : (vu.add(l.a.cle), true))).map((l) => l.a); };

  // Une cellule qui se modifie : la valeur, ou « — » qui ouvre SA saisie (la même feuille que la liste).
  // (24 nov., main-vert) Le nom d'une cellule COMMENCE par ce qu'elle montre (« 45,00 € · Prix de … ») : avant, le lecteur d'écran
  // disait « Prix de … » sans la valeur visible (axe label-content-name-mismatch).
  const nomCellule = (v) => (v == null ? '— · ' : typeof v === 'string' || typeof v === 'number' ? String(v) + ' · ' : '');
  const modifiable = (l, cle, valeur, onModifier) => (onModifier && !seulementBloque(l.a)
    ? <button type="button" data-n-famille="lien" className="n-eg-cellule" data-eg-modifier={cle} data-eg-vide={valeur == null ? '1' : undefined}
        aria-label={nomCellule(valeur) + tr('egalite.modifier', { quoi: tr('egalite.col.' + cle), article: l.titre })} onClick={(e) => { e.stopPropagation(); onModifier(); }}>{valeur == null ? '—' : valeur}</button>
    : valeur);
  const pasFourni = () => <span className="n-tt-vide-cellule" title={tr('cqm.pasFourni')} aria-label={'— · ' + tr('cqm.pasFourni')} data-eg-pasfourni="">—</span>;
  const colonnes = [
    // (20 nov. soir, plus de sélecteur de plateforme) Une colonne « Site » ÉTROITE : le logo de chaque site où l'article est en
    // vente, rien d'autre (le compte est l'intertitre du groupe ; le nom au survol).
    { cle: 'site', libelle: tr('tableau.col.site'), titreCourt: true, tri: (l) => l.a.sites.join(','),
      rendu: (l) => <span className="n-eg-logos" data-eg-logos={l.a.sites.join(',')}>{l.a.sites.map((x) => <LogoSite key={x} site={x} taille={18} nom={nomSite(x)}/>)}</span> },
    { cle: 'numero', libelle: tr('egalite.col.numero'), tri: (l) => l.a.numero || null,
      // (24 déc., etiquetage-design) le N° se tape EN PLACE (src/etiquetage/NumeroEnPlace.jsx), plus de feuille
      rendu: (l) => (onNumero && !seulementBloque(l.a) ? <NumeroEnPlace a={l.a} action={onNumero} variante="cellule" attrs={{ 'data-eg-modifier': 'numero' }}
        repos={l.a.numero ? <Plaque numero={l.a.numero} doublon={l.a.doublon}/> : <span className="n-eg-valeur n-nep-vide">{tr('natif.plaque.prefixe')} —</span>}/>
        : (l.a.numero ? <Plaque numero={l.a.numero} doublon={l.a.doublon}/> : null)) },
    { cle: 'prix', libelle: tr('egalite.col.prix'), num: true, tri: (l) => l.a.prix, rendu: (l) => modifiable(l, 'prix', l.a.prix != null ? euros(l.a.prix) : null, onPrix && l.a.numero ? () => onPrix(l.a) : null) },
    { cle: 'prixMini', libelle: tr('egalite.col.prixMini'), num: true, replieVide: true, priorite: 3, tri: (l) => l.a.prixMini, rendu: (l) => modifiable(l, 'prixMini', l.a.prixMini != null ? euros(l.a.prixMini) : null, () => saisir(l.a, 'min')) },
    { cle: 'achat', libelle: tr('egalite.col.achat'), num: true, replieVide: true, priorite: 2, tri: (l) => l.a.achat, rendu: (l) => modifiable(l, 'achat', l.a.achat != null ? euros(l.a.achat) : null, () => saisir(l.a, 'buyPrice')) },
    { cle: 'benefice', libelle: tr('egalite.col.benefice'), num: true, defaut: false, replieVide: true, priorite: 2.5, tri: (l) => l.a.benefice, rendu: (l) => beneficeTexte(l.a, euros) },
    // (22 nov.) Une annonce VENDUE dit la date de SA vente (lue) ; les autres, leur mise en ligne.
    { cle: 'date', libelle: tr('tableau.col.date'), num: true, priorite: 6, tri: (l) => (l.statut === 'vendue' && l.a.venduLe != null ? l.a.venduLe : l.a.depuis),
      rendu: (l) => (l.statut === 'vendue' && l.a.venduLe != null ? <span data-eg-vendu-le=""><span>{dateCourte(l.a.venduLe)}</span><span className="n-tt-cellule-sous">{tr('tableau.venduLe')}</span></span>
        : l.a.depuis != null ? <span className="n-tt-date-ligne"><span>{dateCourte(l.a.depuis)}</span><span className="n-tt-cellule-sous">{depuisTexte(l.a.depuis)}</span></span> : null) },
    // (20 nov., « ce qui manque ») Vues et favoris : lus dans le dressing de chaque site (aucune requête de plus) ; ce qu'aucun
    // de ses sites ne donne s'écrit « — », dit au survol et à la lecture d'écran « pas fourni par le site » (une fois par
    // cellule, jamais une phrase répétée à l'écran).
    { cle: 'vues', libelle: tr('tableau.col.vues'), num: true, replieVide: true, priorite: 4, tri: (l) => l.a.vues, rendu: (l) => { const pv = plusVueDe ? plusVueDe(l.a) : null; const v = l.a.vues != null ? String(l.a.vues) : pasFourni();
        // (22 nov., choix 27) « Plus vue depuis N j » (src/plusVue.js), sous le nombre de vues.
        return pv != null ? <span><span>{v}</span><span className="n-tt-cellule-sous n-ad-etiquette" data-ad-conseil="plusvue" data-ad-plusvue={String(pv)}>{tr('af.pv.etiquette', { n: pv })}</span></span> : v; } },
    { cle: 'favoris', libelle: tr('egalite.col.favoris'), num: true, replieVide: true, priorite: 5, tri: (l) => l.a.favoris, rendu: (l) => (l.a.favoris != null ? String(l.a.favoris) : pasFourni()) },
    { cle: 'place', libelle: tr('egalite.col.place'), defaut: false, replieVide: true, priorite: 1.5, tri: (l) => (l.a.place ? (l.a.place.nom || String(l.a.place.i)) : null),
      rendu: (l) => (l.a.place ? (l.a.place.nom || tr('egalite.placeCase', { i: Number(l.a.place.i) + 1 })) : null) },
    ...(liaison ? [{ cle: 'liaison', libelle: tr('liaL.col'), replieVide: true, priorite: 1, vide: (l) => !lienDe(l.a) || lienDe(l.a).etat === 'passu', tri: (l) => ({ arelier: 0, propre: 2, reliee: 1 }[classeLien(l.a)] ?? 3),
      rendu: (l) => { const x = lienDe(l.a); if (!x) return null;
        if (x.etat === 'aRelier') return <PropositionLiaison l={x} forme="cellule" onRelier={liaison.relier} onAutre={liaison.autre} onPropre={liaison.propre} Photo={liaison.Photo || null}/>;
        if (x.etat === 'propre') return <span data-eg-lien="propre">{tr('liaL.etat.propre', { site: x.site })}</span>;
        if (x.etat === 'relie') return <span data-eg-lien="reliee">{tr('liaL.etat.reliee', { numero: x.numero })}</span>;
        if (x.etat === 'aVerifier') return <span className="n-eg-arelier" data-eg-lien="averifier">{tr('liaL.etat.aVerifier')}</span>;
        return null; } }] : []),
    { cle: 'statut', libelle: tr('tableau.col.statut'), tri: (l) => STATUTS_TABLEAU.indexOf(l.statut) },
  ];
  const filtresL = liaison ? [...filtres, { cle: 'liaison', libelle: tr('liaL.col'), valeur: filtreLien, onChange: setFiltreLien,
    options: [{ cle: 'tous', libelle: tr('liaL.filtre.tous') }, { cle: 'arelier', libelle: tr('liaL.filtre.arelier') }, { cle: 'reliee', libelle: tr('liaL.filtre.reliee') }, { cle: 'propre', libelle: tr('liaL.filtre.propre') }] }] : filtres;
  const statuts = STATUTS_TABLEAU.map((s) => ({ cle: s, libelle: tr('tableau.etat.' + s), ton: TON[s] }));
  const acts = actions.map((x) => ({ cle: x.cle, libelle: x.libelle, courante: !!x.courante, aucune: tr('tableau.actionAucuneIci'),
    pour: x.pour ? (l) => x.pour(l.a) : null, juger: x.juger ? (ls) => x.juger(unParArticle(ls)) : null }));
  // (12 déc., lot annonces-suite) Les gestes d'UN article dans le « ⋯ » de sa ligne (ceux du « ⋯ » de la fiche) : Modifier, Baisser le
  // prix, Republier, Mettre en brouillon / Remettre en ligne — l'action de « Choisir une action » sur cette seule ligne (TableauTravail).
  const GESTES_LIGNE = ['modifier', 'baisser', 'recreer', 'versBrouillon', 'enLigne'];
  const menuLigne = (l) => (seulementBloque(l.a) ? [{ cle: 'fiche', libelle: tr('tableau.ouvrir'), onClick: () => onOuvrir(l.a) }] : [
    ...(onRelierAchat && l.a.achat == null ? [{ cle: 'relierAchat', libelle: tr('ventes.relierAchat2'), onClick: () => onRelierAchat(l.a) }] : []),
    { cle: 'fiche', libelle: tr('tableau.ouvrir'), onClick: () => onOuvrir(l.a) },
    { cle: 'mini', libelle: tr('egalite.saisie.min'), onClick: () => saisir(l.a, 'min') },
    { cle: 'achat', libelle: tr('egalite.saisie.buyPrice'), onClick: () => saisir(l.a, 'buyPrice') },
    ...(l.a.aRelier && onRelier ? [{ cle: 'relier', libelle: tr('egalite.relier.titre'), onClick: () => onRelier(l.a) }] : []),
    // (12 déc., lot annonces) Plus de « Toute la fiche » ici : « Ouvrir la fiche » (onOuvrir, Annonces.jsx) ouvre DÉJÀ la fiche
    // complète quand l'article a son N° — deux entrées pour le même geste, deux mots pour une chose.
  ]);
  // (21 nov.) La GRILLE de l'ordinateur : les mêmes cartes que le téléphone (photo, N°, logos, prix, vues · favoris · jours).
  const carteGrille = (l, { coche, cochable, basculer, ouvrir: ouvrirL, selection, revele = null, plus = null, compte: qui = '', case: caseCarte = null }) => (
    <CarteAnnonce revele={revele} plus={plus} case={caseCarte} compte={qui} qui={l.compteAvatar} groupe={!!qui} a={l.a} onOuvrir={() => ouvrirL(l)} euros={euros} depuisTexte={depuisTexte} nomSite={nomSite} Icon={Icon} Photo={Photo} dort={dortDe && !selection ? dortDe(l.a) : null} plusVue={plusVueDe && !selection ? plusVueDe(l.a) : null}
      selection={selection ? { cochee: coche, cochable, onBascule: () => basculer(l) } : null} attrs={{ ...l.attrs, 'data-tt-ligne': l.cle, 'data-tt-coche': coche ? '1' : undefined }}/>
  );
  // (29 nov., finitions-29) À l'ordinateur aussi, l'écran d'un SITE (ses brouillons, sa programmation, « Vendre sur eBay »…)
  // s'ouvre quand le tableau est filtré sur ce site — au téléphone, c'est « ⋯ › Tout l'écran eBay ». Avant : rien ne
  // menait à l'écran eBay à l'ordinateur (§2.11, mêmes gestes partout).
  // Un seul site d'annonces, autre que Vinted : son écran aussi (sans filtre « Site » à poser).
  const siteF = site && site !== 'tous' ? site : (Array.isArray(sites) && sites.length === 1 ? sites[0] : '');
  // (4 déc., F2) eBay relié sans annonce lue ni filtre sur lui (le vendeur Vinted qui vient de relier eBay) : l'écran du site
  // relié reste joignable, sauf quand le tableau est filtré sur un AUTRE site qui a son écran.
  const siteE = ['ebay', 'leboncoin', 'vestiaire'].includes(siteF) || site !== 'tous' && site !== 'vinted' ? siteF
    : (Array.isArray(ecransRelies) && ecransRelies.length === 1 ? ecransRelies[0] : siteF);
  // (23 déc., navigation « comme Boursorama ») Dans l'espace d'un site, l'écran d'un AUTRE site n'a rien à faire ici (le passage est dans la tête).
  const espPage = lireEspacePage().espace;
  const ecranSite = onEcranSite && ['ebay', 'leboncoin', 'vestiaire'].includes(siteE) && !(espPage && espPage.site !== siteE)
    ? <button type="button" data-n-famille="second" className="n-tt-bouton" data-eg-ecran-site={siteE} aria-label={tr('egalite.ecranSite', { site: nomSite(siteE) })} title={tr('egalite.ecranSite', { site: nomSite(siteE) })} onClick={() => onEcranSite(siteE)}>{Icon ? <Icon name="tag" size={16}/> : null}<span className="n-tt-bouton-libelle">{tr('egalite.ecranSite', { site: nomSite(siteE) })}</span></button>
    : null;
  // (31 déc., v19-onglets) LE CHIFFRE : les annonces en ligne (le compteur de l'onglet, la même règle), et ce qu'elles attirent. Vues et
  // favoris ne s'additionnent que si CHAQUE annonce en ligne les donne (un total partiel ne se présente pas comme complet, §5).
  const EN_LIGNE = [...STATUTS_EN_LIGNE];
  // (1er janv. 2027) « Vendues » et « Toutes » comptent les ventes, lues après la liste : en lecture ⇒ la place sans nombre ; pas lues ⇒ « — » plutôt que 0.
  const ongletsStatut = [
    { cle: 'enligne', libelle: tr('px.an.enligne'), statuts: [...EN_LIGNE, 'bloque'], unite: (l) => l.a.memeCle || l.a.cle }, { cle: 'apublier', libelle: tr('px.an.apublier'), statuts: ['brouillon', 'corriger', 'attente', 'refusee'] },
    { cle: 'aconfirmer', libelle: tr('px.an.aconfirmer'), statuts: ['aconfirmer'] }, { cle: 'masquees', libelle: tr('px.an.masquees'), statuts: ['masquee', 'pause'] }, { cle: 'verification', libelle: tr('egalite.etat.verification'), statuts: ['verification'] },
    { cle: 'vendues', libelle: tr('px.an.vendues'), statuts: ['vendue'], su: vendues }, { cle: 'retirees', libelle: tr('px.an.retirees'), statuts: ['retiree'] }, { cle: 'toutes', libelle: tr('px.an.toutes'), statuts: [], su: vendues },
  ];
  // (1er janv.) Une lecture ratée ou un compte jamais lu (`pied` le dit sous la liste) : rien compté ⇒ « — », jamais « 0 en ligne » ; sinon « au moins ».
  const tetiere = ({ lignes: ls, lu }) => { const el = ls.filter((l) => EN_LIGNE.includes(l.statut)), comptesN = new Set(el.map((l) => l.compteArticle).filter(Boolean)).size;
    const uns = unParArticle(el);   // (1er janv. 2027) un article sur deux comptes a deux rangées : ses vues (déjà la somme de ses annonces) comptaient deux fois
    const somme = (k) => (el.length && uns.every((a) => a[k] != null) ? uns.reduce((x, a) => x + Number(a[k]), 0) : null), v = somme('vues'), f = somme('favoris');
    const reste = ls.filter((l) => l.statut === 'aconfirmer').length, nArt = nArticles(el.map((l) => l.a));   // (1er janv. 2027) des ARTICLES ; quand il y a plus d'annonces, la barre de la liste dit déjà « 220 annonces » (TableauTravail `dejaDit`)
    return <HerosListe surtitre={comptesN > 1 ? tr('px.an.surN', { n: comptesN }) : tr('px.an.sur')} plancher={pied && el.length ? tr('essai.auMoins') : ''} valeur={lu !== true ? lu : !el.length && (pied || nARelire) ? null : nArt} unite={tr('px.an.unite')} attrs={{ 'data-px-heros-de': 'annonces' }}
      sous={lu === true ? [v != null ? tr('egalite.vues', { n: v }) : '', f != null ? tr('egalite.favoris', { n: f }) : '', reste ? tr('px.an.reste', { n: reste }) : ''].filter(Boolean).join(' · ') : ''}
      geste={onPublier ? <Bouton variante={articles === null && actionPasSu ? 'teinte' : 'plein'} ajuste icone={Icon ? <Icon name="plus" size={20}/> : null} onClick={onPublier} attrs={{ 'data-eg-publier': '', 'data-af-publier-tete': '' }}>{tr('egalite.publier')}</Bouton> : null}/>; };
  const rangements = React.useMemo(() => rangementsAnnonces(), [articles]);   // eslint-disable-line react-hooks/exhaustive-deps
  const TRIS = new Set(['prix', 'date', 'vues', 'favoris', 'numero']); for (const c of colonnes) if (TRIS.has(c.cle)) c.trierMenu = true;
  return (
    <TableauTravail id="annonces" tetiere={tetiere} ongletsStatut={ongletsStatut} rangements={rangements} menuTri vueDefaut="grille" apresOutils={filtrer && filtrer.actifs ? filtrer.actifs : null} titre={tr('egalite.titre')} compte={compte} majLe={majLe} onRafraichir={onRafraichir} rafraichit={rafraichit}
      lignes={lignes} statuts={statuts} statutsDefaut={[...STATUTS_EN_LIGNE, 'bloque']} carteGrille={carteGrille} carteCorps={96} filtres={filtresL} colonnes={colonnes}
      actions={acts} actionsPlus={actionsPlus} grouperActions={grouperActions} onAction={(cle, ls) => onAction(cle, unParArticle(ls))} menuLigne={menuLigne} gestesLigne={GESTES_LIGNE} onOuvrir={(l) => onOuvrir(l.a)} groupe={(l) => l.groupe}
      unite={(n) => tr('egalite.groupe.n', { n })} zeroPasSu={!!(pied || nARelire)} placeholder={tr('tableau.chercherArticle')} plein={plein} haut={haut} pied={pied}
      // (17 déc., annonces-filtres) « Filtrer » (Plateforme · Compte · Marque · Taille · Couleur) et, à côté, les filtres posés en puces.
      filtresUnis={filtrer ? { n: filtrer.n || 0, onPlus: filtrer.onOuvrir, attrs: { 'data-af-filtrer': String(filtrer.n || 0) } } : null}
      // (21 déc., niveau Revolut) « Filtrer » entre dans le menu « Filtres » de l'ordinateur (`filtresUnis`) ; le bouton à part ne reste que sans lui.
      outilsPlus={onAutomatisations || ecranSite ? <>{ecranSite}{onAutomatisations ? <button type="button" data-n-famille="second" className="n-tt-bouton" data-tt-automatisations="" onClick={onAutomatisations}>{Icon ? <Icon name="spark" size={16}/> : null}<span className="n-tt-bouton-libelle">{tr('auto.titre')}</span></button> : null}</> : null}
      vide={nARelire ? tr('egalite.vide.aRelire', { n: nARelire }) + ' · ' + tr('egalite.vide.aRelireGeste') : tr('tableau.videAnnonces')} pasSu={pasSu || tr('egalite.pasSu')} actionPasSu={actionPasSu} Icon={Icon} attrs={{ 'data-eg-ecran': '', 'data-eg-vue': 'tableau' }}
      // (4 déc., lot reprise-ecrans-natif) La recherche et le tri sont ceux de l'écran (`annonces-recherche`, `annonces-tri`, retenus pour le compte).
      recherche={recherche} onRecherche={onRecherche} triVue={triVue} onTriVue={onTriVue}
      // (15 déc., annonces-vc-parfait) Les statuts cochés sont ceux de l'écran : la rangée des sites compte les MÊMES rangées.
      statutsVue={onStatutsVue ? statutsVue : undefined} onStatutsVue={onStatutsVue || undefined}/>
  );
}
