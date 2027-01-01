// ── src/natif/ecrans/VentesTableau.jsx — Ventes à l'ordinateur, en TABLEAU DE TRAVAIL (19 nov. soir) ──────────────────
// Les MÊMES ventes que la liste « Toutes » (VentesToutes, src/App.jsx : chaque ligne est UNE vente lue sur SON site, sous
// SON identité, rangée du plus récent au plus ancien) ; la même étiquette d'état (`etapeVente` et celles des autres sites),
// rangée dans les cases du filtre Statut (`categorieVente`, src/ventesEcran.js). Une VUE : aucune lecture, aucune règle.
//
// Props : lignes (la forme de VentesToutes) · undefined · null ; etats (phrases de lecture, dites une fois) ; majLe ;
// onRafraichir ; compte ; filtres ; prix(l) ; jour(l.t) ; motEtat(etat) ; nomSite(site) ; logoSite(site) ; logoTransporteur(tr) ;
// onOuvrir(l) ; onImprimer([l]) (le chemin EXISTANT de l'impression) ; imprimable(l) ; Icon.
import { tsLigne } from '../../abonnement/offresApp.js';   // (20 déc.) la date d'une vente, pour l'aperçu d'un ancien abonné (nette avant sa fin)
import React from 'react';
import { cibleRangVente } from '../../cibleNotif.js';   // (31 déc., v19) une notification ouvre SA vente
import { tr, localeCourante } from '../../i18n/index.js';
import { TableauTravail, quandOuRien } from '../TableauTravail.jsx';
export { FiltreSeul } from '../TableauTravail.jsx';   // (27 nov.) le filtre « Compte » de « Terminées » au téléphone
import { Plaque } from '../Plaque.jsx';
import { CATEGORIES_VENTE, categorieVente } from '../../ventesEcran.js';
import { celluleAchat } from './celluleAchat.jsx';
import { Groupe } from '../Groupe.jsx';
import { Rangee, Vignette } from '../Rangee.jsx';
import { Pastille } from '../Pastille.jsx';
import '../ventes-lisibles.css';
import { morceauxMarqueTaille } from '../../ventes/marqueTaille.js';
import { AchatRangee, relierDans } from './liensVente.jsx';
import BoutonRelie from '../BoutonRelie.jsx';   // (2 déc.) « Relier un achat » / « Relié »
import { MetaVente, useAchatRange } from './rangeeVente.jsx';   // (25 nov., ventes-rangee) la rangée compacte, la même partout
import { texteNet } from '../../coutReel.js';
import { PileLot, TitreLot, titreVenteLot } from '../ArticlesLot.jsx';   // (1er janv. 2027) un lot : ses photos et ses deux articles
import { ParPaquets } from '../../composants/ParPaquets.jsx';   // (22 nov., latence) la liste des ventes au téléphone posée par paquets

const TON = { envoyer: 'ambre', route: 'teal', terminee: 'vert', annulee: 'neutre', litige: 'ambre', encours: 'neutre' };
const joint = (...x) => x.filter(Boolean).join(' · ');
// (21 nov.) « Marque · T42 » : la marque de la ligne (lue, ou écrite dans le titre — pour l'affichage seulement) et sa taille.
// Ce que le titre dit déjà ne se répète pas (src/ventes/marqueTaille.js).
const marqueTaille = (l) => joint(...morceauxMarqueTaille(l, (t) => tr('vv.taille', { t })));
const dateCourte = (ms) => { try { return new Date(ms).toLocaleDateString(localeCourante(), { day: '2-digit', month: '2-digit', year: 'numeric' }); } catch (_) { return ''; } };

export default function VentesTableau({ lignes, haut = null, pied = '', majLe, onRafraichir = null, rafraichit = false, compte = '', onCompte = null, filtres = [],
  prix = (l) => (l.prix == null ? '' : String(l.prix) + ' €'), motEtat = (e) => e, nomSite = (s) => s, logoSite = () => null, logoTransporteur = () => null,
  onOuvrir = null, onImprimer = null, imprimable = () => false, Icon = null, achatDe = null, netDe = null, euros = null, factureDe = null,
  statutsVue = undefined, onStatutsVue = null, transporteurDe = null, Photo = null, recue = false }) {   // (4 déc., lot reprise-ecrans-natif) le filtre Statut retenu de l'écran (`ventes-filtre`)
  const rangees = React.useMemo(() => (Array.isArray(lignes) ? lignes.map((l) => {
    const mot = l.etat ? motEtat(l.etat) : '';
    return { ...l, v: l, titre: l.titre, ...(l.lot ? { titre: titreVenteLot(l.lot, l.titre) || l.titre, titreNoeud: <TitreLot lot={l.lot} titre={l.titre}/>, vignetteNoeud: <PileLot lot={l.lot} PhotoVinted={Photo} taille={44}/> } : {}), photo: typeof l.photo === 'string' ? l.photo : '', statut: categorieVente(mot), statutLibelle: mot,
      sous: marqueTaille(l), sousSite: nomSite(l.site),   // (27 déc.) le site a SA colonne : répété ici, il se coupait en « Vi… » ou en un point seul
      compteArticle: l.compte || '',   // (18 déc., rangees-articles) le compte : silhouette + pseudo (plusieurs comptes)
      texte: [l.titre, l.num ? 'n' + l.num + ' n°' + l.num + ' ' + l.num : '', ...(l.lot ? l.lot.articles.map((a) => [a.num ? 'n' + a.num + ' n°' + a.num + ' ' + a.num : '', a.titre].join(' ')) : []), l.compte, nomSite(l.site), l.tr && l.tr.nom, l.id].filter(Boolean).join(' '),
      prixGrille: prix(l), attrs: { 'data-cible': cibleRangVente({ site: l.site, id: l.id }), 'data-vt-site': l.site, 'data-toutes-vente': l.site, 'data-toutes-id': l.id, 'data-vrm-ts': tsLigne(l.t), 'data-toutes-compte': l.compte || '', 'data-annul-motif': l.annul ? l.annul.motif : undefined, 'data-vco-recu': recue ? (l.recuT != null ? String(l.recuT) : '') : undefined, 'data-ordre-t': (recue ? l.recuT ?? l.t : l.t) != null ? String(recue ? l.recuT ?? l.t : l.t) : '' } };
  }) : lignes), [lignes, motEtat, nomSite, prix, recue]);
  const trDe = (l) => (transporteurDe ? transporteurDe(l.v) : l.tr);   // (31 déc., v19-ventes) la règle de Colis, par SON n° de transaction
  const colonnes = [
    // (20 nov.) « Achat » : relier CETTE vente à son achat (son toucher), ou voir l'achat relié — src/natif/ecrans/celluleAchat.jsx.
    ...(achatDe ? [{ cle: 'achat', libelle: tr('vt.col.achat'), tri: (l) => { const a = achatDe(l.v); return a ? (a.relie ? 1 : 0) : null; }, rendu: (l) => { const a = achatDe(l.v); return celluleAchat(a ? { ...a, titre: a.titre || l.titre } : null, Icon); } }] : []),
    { cle: 'numero', libelle: tr('egalite.col.numero'), tri: (l) => l.num || null, rendu: (l) => (l.lot ? <span className="n-tt-nums-lot n-lu-seul">{l.lot.nums.join(' · ')}</span> : l.num ? <Plaque numero={l.num}/> : null) },   // un lot : SES N° sont dans le titre, un par article
    // (10 déc. après-midi — « chaque rangée porte le logo du site ») La colonne Site montrée d'office, étroite : le logo (le nom au survol).
    { cle: 'site', libelle: tr('tableau.col.site'), defaut: true, tri: (l) => l.site, rendu: (l) => <span className="n-vt-site-logo" title={nomSite(l.site)} data-vt-logo-site={l.site}>{logoSite(l.site)}</span> },
    { cle: 'prix', libelle: tr('egalite.col.prix'), num: true, tri: (l) => l.prix, rendu: (l) => prix(l) || null },
    // (21 nov., lot rentabilite — choix n° 41) « Net » : le bénéfice net de la paire, la règle du bénéfice (src/coutReel.js), posé
    // par l'app (`netDe`) ; « — » s'il n'est pas su, « au plus » tant que des frais ne sont pas confirmés. Une vue : rien calculé ici.
    ...(netDe ? [{ cle: 'net', libelle: tr('cr.col.net'), num: true, tri: (l) => { const n = netDe(l.v); return n && n.c != null ? n.c : null; },
      rendu: (l) => { const n = netDe(l.v); if (!n || n.etat === 'annulee') return null; return <span data-vt-net={n.c == null ? '' : String(n.c)} data-vt-net-etat={n.etat}>{texteNet(n.c, n.etat, euros || undefined)}</span>; } }] : []),
    // (1er janv. 2027) « Terminées » : le jour où l'argent est arrivé, celui que la période compte ; pas lu ⇒ la date de vente, DITE.
    ...(recue ? [{ cle: 'date', libelle: tr('vco.col.recu'), num: true, tri: (l) => l.recuT ?? l.t, rendu: (l) => (l.recuT != null ? quandOuRien(l.recuT) : l.t != null ? <span className="n-tt-article-sous">{tr('vco.vendueJour', { d: dateCourte(l.t) })}</span> : null) }] : []),
    ...(recue ? [] : [{ cle: 'date', libelle: tr('tableau.col.date'), num: true, tri: (l) => l.t, rendu: (l) => quandOuRien(l.t) }]),   // (18 déc.) « il y a 4 h », comme Kops
    { cle: 'transporteur', libelle: tr('tableau.col.transporteur'), tri: (l) => { const t = trDe(l); return (t && t.nom) || null; },
      rendu: (l) => { const t = trDe(l); return t && t.nom ? <span className="n-tt-transporteur" data-transporteur={t.cle || ''}>{logoTransporteur(t)}<span>{t.nom}</span></span> : null; } },
    { cle: 'statut', libelle: tr('tableau.col.statut'), tri: (l) => CATEGORIES_VENTE.indexOf(l.statut) },
    // (29 nov., lot factures-acheteur — Julien : « à côté de la vente, appuyer sur « Envoyer la facture à l'acheteur » ») La cellule
    // vient de l'app (`factureDe`, src/FactureAcheteur.jsx) : un compte Pro seulement ; rien ailleurs. Une VUE : aucune règle ici.
    ...(factureDe ? [{ cle: 'facture', libelle: tr('fa.col'), tri: false, apresStatut: true, rendu: (l) => factureDe(l.v) }] : []),
  ];
  const statuts = CATEGORIES_VENTE.map((c) => ({ cle: c, libelle: tr('tableau.vente.' + c), ton: TON[c] }));
  const actions = onImprimer ? [{ cle: 'imprimer', libelle: tr('tableau.action.imprimer'), aucune: tr('tableau.action.imprimerAucune'), pour: (l) => imprimable(l.v) }] : [];
  return (
    <TableauTravail id="ventes" titre={tr('tableau.ventes.titre')} compte={compte} onCompte={onCompte} majLe={majLe} onRafraichir={onRafraichir} rafraichit={rafraichit}
      lignes={rangees} statuts={statuts} filtres={filtres} colonnes={colonnes} actions={actions}
      onAction={(cle, ls) => { if (cle === 'imprimer' && onImprimer) onImprimer(ls.map((l) => l.v)); }}
      menuLigne={onOuvrir ? (l) => [{ cle: 'ouvrir', libelle: tr('tableau.ouvrirVente'), onClick: () => onOuvrir(l.v) }] : null}
      onOuvrir={onOuvrir ? (l) => onOuvrir(l.v) : null}
      ligneTel={(l) => ({ sousTitre: [l.statutLibelle, l.t != null ? dateCourte(l.t) : ''].filter(Boolean).join(' · '), valeur: l.prixGrille || null, detailValeur: joint(l.sous, l.sousSite, l.compteArticle), plaque: l.num ? <Plaque numero={l.num}/> : null, ton: l.statut === 'envoyer' ? 'ambre' : 'neutre' })}
      unite={(n) => tr('tableau.ventes', { n })} placeholder={tr('tableau.chercherVente')} haut={haut} pied={pied}
      vide={tr('tableau.videVentes')} Icon={Icon} attrs={{ 'data-ventes-tableau': '' }} statutsVue={statutsVue} onStatutsVue={onStatutsVue}/>
  );
}

// ── (21 nov., ventes-lisibles) TERMINÉES AU TÉLÉPHONE : la rangée de Ventes « comme la page Commandes de Vintex », empilée ─────────
// Julien : « les icônes devant […] beaucoup trop petit, on ne voit même pas ce que c'est, il n'y a même pas le nom de la paire en
// entier avec la taille ». Les MÊMES lignes que le tableau (VentesToutes, src/App.jsx), dans le même ordre ; une rangée native :
// vignette de 64, le titre ENTIER (deux lignes, toute la largeur), « logo du site · N° · Marque · T42 », puis le prix, l'étiquette
// d'état, le transporteur et la date ; au pied, l'ACHAT (Relier, prix d'achat) en un toucher — jamais derrière « ⋯ ».
// Une VUE : aucune lecture, aucune règle (`achatDe` vient de l'app, comme la colonne « Achat » du tableau).
export function VentesListeTel({ lignes, avant = null, prix = (l) => (l.prix == null ? '' : String(l.prix) + ' €'), motEtat = (e) => e, jour = (t) => dateCourte(t),
  nomSite = (s) => s, logoTransporteur = () => null, Plaque: PlaqueN = Plaque, Photo = null, onOuvrir = null, attrsDe = () => ({}), achatDe = null, factureDe = null, Icon = null }) {
  return (
    <Groupe attrs={{ 'data-vt-liste-tel': String((lignes || []).length) }}>
      <ParPaquets items={lignes || []} rendre={(l, i) => (
        <React.Fragment key={l.cle}>
          {avant ? avant(i) : null}
          <LigneTermineeTel l={l} prix={prix} motEtat={motEtat} jour={jour} nomSite={nomSite} logoTransporteur={logoTransporteur} PlaqueN={PlaqueN} Photo={Photo}
            onOuvrir={onOuvrir} attrsDe={attrsDe} achatDe={achatDe} factureDe={factureDe} Icon={Icon}/>
        </React.Fragment>
      )}/>
    </Groupe>
  );
}

// (25 nov., lot ventes-rangee — Julien : « c'est atroce ») La rangée COMPACTE de « Terminées », la même que « À envoyer » et
// « En route » (src/natif/ecrans/rangeeVente.jsx) : photo de 56, titre (deux lignes au plus) et prix à droite, puis UNE ligne
// « site · N° · taille · état · compte · date · transporteur ». L'achat (Relier, prix d'achat) au balayage, quand il manque.
// (2 déc., lot ventes-relier-achat) Le pied : « Relier un achat » ou « ✓ Relié » (src/natif/ecrans/liensVente.jsx), puis la facture.
// (8 déc., ventes-moins-texte) Comme « À envoyer » et « En route » (src/natif/ecrans/Ventes.jsx) : « Relier un achat » répété sur
// chaque rangée devient son icône (`court`), posée DANS la rangée au bout de la ligne d'état (`relierDans`) ; « Relié » est une
// INFORMATION de la ligne d'état (décision du 7 déc.), plus un bouton sous la carte. Le pied ne garde que le champ du prix
// ouvert au balayage et la facture. Rangée ≤ 104 px (banc ventes-rangee H).
const piedTerminee = (a, l, achat, factureDe, Icon) => {
  const g = (a && a.relie !== true && a.ouvrir) || achat.pied ? <AchatRangee a={a} titre={l.titre} Icon={Icon} pied={achat.pied} court/> : null;
  const f = factureDe ? factureDe(l) : null;
  return g && f ? <>{g}{f}</> : (g || f || null);
};
function LigneTermineeTel({ l, prix, motEtat, jour, nomSite, logoTransporteur, PlaqueN, Photo, onOuvrir, attrsDe, achatDe, factureDe = null, Icon }) {
  const mot = l.etat ? motEtat(l.etat) : '';
  const cat = categorieVente(mot);
  const a = achatDe ? achatDe(l) : null;
  const achat = useAchatRange(a, l.titre, Icon);
  const photo = typeof l.photo === 'string' ? l.photo : '';
  const taille = morceauxMarqueTaille({ titre: l.titre, taille: l.taille }, (t) => tr('vv.taille', { t }))[0] || '';
  const p = prix(l);
  return (
    <Rangee
      vignette={<Vignette src={photo} alt="" taille={56} image={photo && Photo ? <Photo src={photo} alt="" loading="lazy" decoding="async"/> : null}/>}
      titre={l.titre} lignes={2} valeur={p ? <span className="n-vr-prix" data-vt-prix="">{p}</span> : null} valeurForte
      plaque={<MetaVente site={l.site} nomSite={l.site ? nomSite(l.site) : ''} num={l.num} taille={taille} etat={mot ? { cle: cat, mot, etiquette: <Pastille ton="neutre">{mot}</Pastille> } : null}
        morceaux={[l.compte, l.detail, jour(l.t), a && a.relie === true ? <BoutonRelie key="relie" className="n-vr-relie" titre={a.titre || l.titre} detail={a.prix || ''} attrs={{ 'data-vt-relier': 'relie-info' }}/> : '']} transporteur={l.tr && l.tr.cle ? { cle: l.tr.cle, nom: l.tr.nom || '', logo: logoTransporteur(l.tr) } : null}/>}
      // (29 nov., lot factures-acheteur) « Envoyer la facture » SOUS la rangée, à côté de la vente (compte Pro seulement).
      pied={piedTerminee(a, l, achat, factureDe, Icon)} actions={achat.actions.length ? achat.actions : null}
      onClick={onOuvrir ? () => onOuvrir(l) : null} fin={null} className={'n-vr' + (relierDans(a, achat) && !(factureDe && factureDe(l)) ? ' n-vr-relier-dans' : '')}
      // L'IDENTITÉ de SA vente (`attrsDe` = `ficheToutes` : attrsFicheLigne, n° de transaction) posée sur la rangée (§5).
      attrs={{ 'data-cible': cibleRangVente({ site: l.site, id: l.id }), 'data-toutes-vente': l.site, 'data-toutes-id': l.id, 'data-vrm-ts': tsLigne(l.t), 'data-toutes-compte': l.compte || '', 'data-ordre-t': l.t != null ? String(l.t) : '', 'data-vt-statut': cat, 'data-vr-achat': a ? (achat.libre ? 'libre' : 'connu') : '', ...attrsDe(l) }}/>
  );
}
