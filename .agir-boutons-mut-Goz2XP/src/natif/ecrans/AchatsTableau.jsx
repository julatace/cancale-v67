// ── src/natif/ecrans/AchatsTableau.jsx — Achats à l'ordinateur, en TABLEAU DE TRAVAIL (19 nov. soir) ──────────────────
// Les MÊMES achats que la liste d'Achats (Comptabilite, `buysBase`) et la même étape (`etapeAchat` : Payé · En route · À retirer ·
// Arrivé · À renvoyer · Annulé), rangée dans le filtre Statut. Le code de retrait n'est écrit que quand la règle des colis à retirer
// le donne (étape « À retirer », code lu). Une VUE.
//
// (1er déc., lot achats-colis — Julien : « 3 Super U, ça ne suffit pas », « le transporteur n'est même pas mis », « réorganise comme
// les Annonces ») :
//   · les lignes arrivent RANGÉES (src/achatsColis.js `rangerAchats`) : À retirer d'abord, UN INTERTITRE PAR POINT (logo du
//     transporteur, nom du point, adresse entière, identifiant du point s'il est lu, horaires lus, date limite lue, nombre de colis),
//     puis « À renvoyer », « En route », « Historique ». Un tri choisi (colonne ou « Trier ») mélange : plus d'intertitre ;
//   · la colonne « Point relais » écrit le point ENTIER (nom, rue, code postal, ville) — plus seulement « Super U » ;
//   · une colonne vide sur TOUTES les lignes montrées ne prend pas de place (`videVisibles`) ;
//   · la sélection a de vraies actions (`actions`, `onAction`) ; les filtres de l'écran vivent sous « Filtres » (`menusPlus`).
//
// Props : lignes [{ cle, o, titre, photo, prix (texte), prixNombre, t, num, compte, transporteur: { cle, nom, logo }, code, suivi,
// etape, statut, limite 'AAAA-MM-JJ', manque, point { cle, nom, adresse, pointId, horaires, consigne, conflit }, groupe, champs }]
// · undefined · null ; filtres ; menusPlus ; actions ; onAction ; compte ; majLe ; onRafraichir ; onOuvrir(l) ; onCode(l) ; haut ;
// pied ; Icon ; peutRelier/onRelier ; lotDe/libelleDiviser/onDiviser ; suiviLotDe/onSuiviLot (17 déc., le suivi d'un lot acheté).
import React from 'react';
import { pastilleSouk } from '../../achats/pastilleSouk.js';
import { tr, localeCourante } from '../../i18n/index.js';
import { TableauTravail, quandOuRien, quandRelatif, IconeCompte } from '../TableauTravail.jsx';
import { useOrdinateur } from '../Coque.jsx';
import { Plaque } from '../Plaque.jsx';
import { Bouton, BoutonIcone } from '../Bouton.jsx';
import { CATEGORIES_ACHAT, categorieAchat } from '../../achatsColis.js';
import { valeurTriArticle } from '../../filtresArticles.js';
import { ONGLETS_ACHAT, compterOnglets, lignesDeLOnglet, delaiRetrait } from '../../achatsKops.js';
import { AnneauDelai, CopierCode } from './AchatsPieces.jsx';
import { FenetreSuivi } from './AchatsSuivi.jsx';
import { mentionRecu } from '../../mentor/mention.js';   // (15 déc., mentor) « Pas de reçu » sur la ligne
import './achats-suivi.css';
import './achats-colis.css';

export { CATEGORIES_ACHAT, categorieAchat };
// (1er déc.) Ni orange ni ambre (décision du 23 nov.) : un geste à faire = le gras + l'accent de l'app (`accent`, achats-colis.css).
const TON = { retirer: 'accent', renvoyer: 'accent', retourne: 'neutre', route: 'teal', paye: 'neutre', arrive: 'vert', annule: 'neutre' };
function NumeroSuivi({ suivi }) {
  const [copie, setCopie] = React.useState(false);
  const copier = async (e) => { e.stopPropagation(); try { await navigator.clipboard.writeText(suivi.n); setCopie(true); setTimeout(() => setCopie(false), 1500); } catch (_) {} };
  return (
    <span className="n-tt-suivi" data-achat-suivi={suivi.n}>
      <button type="button" className="n-tt-suivi-n" data-suivi-copier={suivi.n} aria-label={tr('tableau.copierSuivi', { n: suivi.n })} title={tr('tableau.copierSuivi', { n: suivi.n })} onClick={copier}>
        {copie ? tr('tableau.copie') : suivi.n}</button>
      {suivi.lien && suivi.lien.url ? <a className="n-tt-suivi-lien" href={suivi.lien.url} target="_blank" rel="noreferrer" data-suivi-lien={suivi.lien.site ? 'transporteur' : 'recherche'}
        aria-label={tr('tableau.suivreChez')} title={tr('tableau.suivreChez')} onClick={(e) => e.stopPropagation()}>↗</a> : null}
    </span>
  );
}
// (29 nov., lot achats-suivi) Ce qui n'est pas su porte SA raison : « — » et la raison en infobulle (`data-achat-manque`).
const Manque = ({ l }) => (l && l.manque ? <span className="n-tt-vide-cellule" data-achat-manque={l.manque} title={tr('as.manque.' + l.manque)} aria-label={tr('as.manque.' + l.manque)}>—</span> : null);
const joursAvant = (jour) => { const t = Date.parse(jour + 'T23:59:59'); return Number.isFinite(t) ? Math.floor((t - Date.now()) / 86400000) : null; };
const jourCourt = (jour) => { try { return jour ? new Date(jour + 'T12:00:00').toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }) : ''; } catch (_) { return ''; } };
// Le POINT entier : son nom (gras), son adresse (rue, code postal, ville), puis son identifiant et ses horaires s'ils sont lus.
function PointEntier({ p, compact = false }) {
  if (!p) return null;
  return (
    <span className="ac-point" data-achat-point={p.cle || ''} data-achat-point-id={p.pointId || undefined}>
      <span className="ac-point-nom">{p.nom}{p.consigne ? <span className="ac-point-sorte"> · {tr('ac.consigne')}</span> : null}</span>
      {p.adresse ? <span className="ac-point-adresse" data-achat-adresse="">{p.adresse}</span> : <span className="ac-point-adresse" data-achat-adresse-manque="" title={tr('ac.adresseManque')}>{tr('ac.adresseManque')}</span>}
      {!compact && (p.pointId || p.horaires) ? <span className="ac-point-plus">{[p.pointId ? tr('ac.pointId', { id: p.pointId }) : '', p.horaires || ''].filter(Boolean).join(' · ')}</span> : null}
      {p.conflit ? <span className="ac-point-plus" data-achat-point-conflit="">{tr('ac.deuxAdresses')}</span> : null}
    </span>
  );
}
// (1er déc., coordinateur : « sous Point relais, les lignes affichent 111222 — c'est le code ») La colonne « Code » : le CODE DE RETRAIT
// en chiffres tabulaires et la date limite LUE ; sous l'intertitre de SON point, la date du point n'est pas redite. Le POINT vit dans
// l'intertitre, dans le filtre « Point relais » et dans la colonne « Point relais » (cachée, au choix dans « Colonnes »).
function CodeRetrait({ l, onCode }) {
  if (!l.code && !l.limite) return null;
  const sousPoint = !!(l.groupe && l.groupe.sorte === 'point' && l.groupe.point);
  const j = l.limite ? joursAvant(l.limite) : null;
  const date = jourCourt(l.limite);
  const memeDate = sousPoint && l.limite === l.groupe.limite;
  return (
    <span className="n-tt-retrait n-tt-retrait-ligne" data-achat-retrait={l.cle} data-achat-sous-point={sousPoint ? '1' : undefined}>
      {l.code ? (onCode ? <button type="button" data-n-famille="lien" className="n-eg-cellule n-tt-code" data-achat-code={l.cle} aria-label={tr('tableau.voirCode', { code: l.code })} onClick={(e) => { e.stopPropagation(); onCode(l); }}>{l.code}</button> : <span className="n-tt-code" data-achat-code={l.cle}>{l.code}</span>) : null}
      {date ? <span className="n-tt-retrait-limite" data-achat-limite={l.limite} data-achat-limite-du-point={memeDate ? '1' : undefined} data-presse={j != null && j <= 2 ? '1' : undefined}>{tr('as.limite', { date })}</span> : null}
    </span>
  );
}
// (4 déc., « date avec l'année complète ») « 29 nov. », l'année seulement si ce n'est pas celle-ci — la même forme que Ventes.
const dateCourte = (ms) => { try { const d = new Date(ms); const o = { day: 'numeric', month: 'short' }; if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric'; return d.toLocaleDateString(localeCourante(), o); } catch (_) { return ''; } };
// L'intertitre d'un groupe : le POINT (une carte en tête de ses colis) ou la section (À renvoyer · En route · Historique).
function TeteGroupe({ g, n, total }) {
  const nb = <span className="ac-g-n" data-ac-groupe-n={String(n)}>{n === total ? n.toLocaleString(localeCourante()) : tr('as.nSur', { n: n.toLocaleString(localeCourante()), total: total.toLocaleString(localeCourante()) })}</span>;
  if (g.sorte !== 'point') return <span className="ac-g ac-g-section" data-ac-section={g.sorte}><span className="ac-g-titre">{tr('ac.section.' + g.sorte)}</span>{nb}</span>;
  if (g.inconnu || !g.point) return <span className="ac-g ac-g-point" data-ac-point-inconnu=""><span className="ac-g-logo" aria-hidden="true"><span className="ac-g-epingle"/></span><span className="ac-g-texte"><span className="ac-g-titre">{tr('ac.pointInconnu')}</span></span><span className="ac-g-fin">{nb}</span></span>;
  const p = g.point; const j = g.limite ? joursAvant(g.limite) : null;
  return (
    <span className="ac-g ac-g-point" data-ac-point={p.cle} data-ac-point-id={p.pointId || undefined}>
      <span className="ac-g-logo" aria-hidden="true">{p.transporteur && p.transporteur.logo ? p.transporteur.logo : <span className="ac-g-epingle"/>}</span>
      <span className="ac-g-texte">
        <span className="ac-g-titre">{p.nom}{p.consigne ? <span className="ac-point-sorte"> · {tr('ac.consigne')}</span> : null}</span>
        <span className="ac-g-ligne">{[p.transporteur && p.transporteur.nom, p.adresse || tr('ac.adresseManque')].filter(Boolean).join(' · ')}</span>
        {p.pointId || p.horaires ? <span className="ac-g-ligne ac-g-plus">{[p.pointId ? tr('ac.pointId', { id: p.pointId }) : '', p.horaires || ''].filter(Boolean).join(' · ')}</span> : null}
      </span>
      <span className="ac-g-fin">
        {g.limite ? <span className="ac-g-limite" data-presse={j != null && j <= 2 ? '1' : undefined} data-ac-limite={g.limite}>{tr('as.limite', { date: jourCourt(g.limite) })}</span>
          : <span className="ac-g-limite" data-ac-limite-pas-lue="" title={tr('ac.limitePasLue')}>{tr('ac.limitePasLueCourt')}</span>}
        {nb}
      </span>
    </span>
  );
}

// (2 déc., lot achats-kops — Julien : « voici à quoi ressemblent les achats sur Kops, je veux que tu fasses pareil ») LES ONGLETS DE
// STATUT à compteurs (src/achatsKops.js : le même `ongletAchat` compte et montre), la mémoire de l'onglet sur CET appareil.
const MEMO_ONGLET = 'vrm_achats_onglet';
const lireOnglet = () => { try { const v = localStorage.getItem(MEMO_ONGLET); return ONGLETS_ACHAT.includes(v) ? v : 'toutes'; } catch (_) { return 'toutes'; } };
function OngletsStatut({ comptes, onglet, onChoisir }) {
  const ref = React.useRef(null);
  React.useEffect(() => { const b = ref.current && ref.current.querySelector('[aria-selected="true"]'); if (b && b.scrollIntoView) { try { b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (_) {} } }, [onglet]);
  const montres = ONGLETS_ACHAT.filter((o) => o !== 'averifier' || comptes.averifier > 0 || onglet === 'averifier');
  // (13 déc., contrôle de nuit iPhone S11) Changer d'onglet RAMÈNE EN HAUT : sinon, défilé loin dans une longue liste, le nouvel
  // onglet (plus court) s'ouvrait au milieu de rien ou sous la tête collante (titre, sites, outils), ses rangées passant sous
  // « Achats », « Tous les comptes », « Trier »… Le haut de l'écran : la tête, les onglets et le début de la liste, rien dessous.
  const choisir = (o) => {
    if (o !== onglet) {
      for (let a = ref.current && ref.current.parentElement; a; a = a.parentElement) {
        if (a.scrollTop > 0 && /auto|scroll/.test(getComputedStyle(a).overflowY)) { a.scrollTop = 0; break; }
      }
      if (typeof window !== 'undefined' && window.scrollY > 0) window.scrollTo(0, 0);
    }
    onChoisir(o);
  };
  const clavier = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault(); const i = montres.indexOf(onglet); const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + montres.length) % montres.length;
    choisir(montres[j]); const b = ref.current && ref.current.querySelector(`[data-ak-onglet="${montres[j]}"]`); if (b) b.focus();
  };
  return (
    <div className="ak-onglets" role="tablist" aria-label={tr('ak.onglets')} ref={ref} onKeyDown={clavier} data-ak-onglets="">
      {montres.map((o) => (
        <button key={o} type="button" role="tab" className="ak-onglet" data-ak-onglet={o} data-ak-n={String(comptes[o] || 0)} aria-selected={onglet === o ? 'true' : 'false'} tabIndex={onglet === o ? 0 : -1}
          data-ak-zero={comptes[o] ? undefined : '1'} onClick={() => choisir(o)}>
          <span className="ak-onglet-libelle">{tr('ak.onglet.' + o)}</span><span className="ak-onglet-n">{(comptes[o] || 0).toLocaleString(localeCourante())}</span>
        </button>
      ))}
    </div>
  );
}
const jourCourtMs = (ms) => { try { return ms != null ? new Date(ms).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }) : ''; } catch (_) { return ''; } };
// Le transporteur (logo + nom) et, dessous, SON n° de suivi (copier, lien vers la page publique du transporteur).
function CelluleTransporteur({ l }) {
  if (!(l.transporteur && l.transporteur.nom) && !l.suivi) return <Manque l={l}/>;
  return (
    // (1er déc., achats-suivi-complet) « Pas encore dit » (pictogramme neutre) porte SA raison en infobulle — jamais un transporteur
    // deviné ; sans n° de suivi, le « — » dit pourquoi (`Manque`) sous le transporteur.
    <span className="ak-transp" data-achat-transporteur={(l.transporteur && l.transporteur.cle) || ''} data-achat-transporteur-raison={(l.transporteur && l.transporteur.raison) || undefined}>
      {l.transporteur && l.transporteur.nom ? <span className={'n-tt-transporteur' + (l.transporteur.raison ? ' is-pas-dit' : '')}
        title={l.transporteur.raison ? tr('asc.raison.' + l.transporteur.raison) : undefined}>{l.transporteur.logo}<span>{l.transporteur.nom}</span></span> : null}
      {l.suivi ? <NumeroSuivi suivi={l.suivi}/> : <Manque l={l}/>}
    </span>
  );
}
// Le point (picto de lieu + nom ; l'adresse entière en infobulle). Sous l'intertitre de SON point, la ligne ne le redit pas.
// (20 déc. soir, Julien, capture de la Liste : « c'est marqué en route … mais il y a pas le transporteur ni l'endroit où il va
// arriver ») Un achat PAYÉ ou EN ROUTE sans point d'arrivée (`l.point`, posé seulement par l'e-mail ou la conversation d'ARRIVÉE)
// montre OÙ il va : la destination de SA commande (`l.destination`, src/destinationAchat.js, par identité) — le point et sa sorte
// lue, ou « À domicile » ; rien de lu ⇒ « — » et la raison. Jamais une case vide muette, jamais un point deviné.
const enChemin = (l) => !l.point && (l.statut === 'paye' || l.statut === 'route') && ('destination' in l) && !(l.etape && l.etape.aVerifier);
function CelluleDestination({ l }) {
  const d = l.destination;
  if (d && d.connu && d.sorte === 'domicile') return <span className="ak-point" data-achat-dest="domicile"><span className="ak-epingle" aria-hidden="true"/><span className="ak-point-nom">{tr('av.dest.domicile')}</span></span>;
  if (d && d.connu && d.nom) {
    const sorte = d.sorteDite ? (d.sorte === 'consigne' ? (/consigne|locker|casier/i.test(d.nom) ? '' : tr('av.dest.consigne')) : tr('av.dest.relais')) : '';
    return <span className="ak-point" data-achat-dest={d.sorteDite ? d.sorte : 'pas-su'} title={d.adresse || undefined}><span className="ak-epingle" aria-hidden="true"/><span className="ak-point-nom">{d.nom}</span>{sorte ? <span className="ac-point-sorte"> · {sorte}</span> : null}</span>;
  }
  return <span className="ak-point is-pas-dit" data-achat-dest="pas-lu" title={tr('av.dest.pasLu')}><span className="ak-point-nom">{'— · ' + tr('av.dest.pasLuCourt')}</span></span>;
}
function CellulePoint({ l }) {
  if (enChemin(l)) return <CelluleDestination l={l}/>;
  if (!l.point) return null;
  if (l.groupe && l.groupe.sorte === 'point' && l.groupe.point) return null;
  const adr = [l.point.adresse, l.point.pointId ? tr('ac.pointId', { id: l.point.pointId }) : '', l.point.horaires || ''].filter(Boolean).join(' · ');
  return <span className="ak-point" data-achat-point={l.point.cle || ''} title={adr || undefined}><span className="ak-epingle" aria-hidden="true"/><span className="ak-point-nom">{l.point.nom}</span></span>;
}
// Le code de retrait (À retirer seulement) : gros, chiffres tabulaires, un toucher le copie ; le QR seulement s'il est FOURNI.
// (3 déc., chasse aux défauts) `enClair` (la carte du téléphone) : le « pas su » s'ÉCRIT (« Code pas encore lu ») — un « — »
// seul au bas d'une carte, sans colonne ni titre au-dessus, ne disait rien (banc `achats-carte-code`).
function CelluleCode({ l, onCode, Icon, enClair = false }) {
  if (l.statut !== 'retirer') return null;
  return (
    <span className="ak-code-cellule" data-achat-retrait={l.cle} data-achat-code-etat={l.code ? 'lu' : 'passu'}>
      {l.code ? <CopierCode code={l.code} attrs={{ 'data-achat-code': l.cle }}/>
        : enClair ? <span className="n-tt-vide-cellule" data-achat-code-vide="" data-ak-code-dit="">{tr('ak.codePasLu')}</span>
        : <span className="n-tt-vide-cellule" data-achat-code-vide="" title={tr('ak.codePasLu')} aria-label={tr('ak.codePasLu')}>—</span>}
      {l.qr && onCode ? <BoutonIcone libelle={tr('ak.voirQr')} icone={Icon ? <Icon name="qr" size={18}/> : null} taille="compact" className="ak-qr" onClick={(e) => { if (e) e.stopPropagation(); onCode(l); }} attrs={{ 'data-achat-qr': l.cle }}/> : null}
    </span>
  );
}
// Les trois gestes d'une ligne : le suivi (camion), le message au vendeur (bulle, la conversation Vinted), le détail.
function Gestes({ l, onSuivi, onOuvrir, Icon }) {
  const ic = (n) => (Icon ? <Icon name={n} size={18}/> : null);
  return (
    <span className="ak-gestes" onClick={(e) => e.stopPropagation()}>
      <BoutonIcone libelle={tr('ak.suivi.titre')} icone={ic('truck')} taille="compact" onClick={() => onSuivi(l)} attrs={{ 'data-ak-geste': 'suivi' }}/>
      {l.conv ? <a className="n-bouton-icone-seule" data-n-taille="compact" data-ak-geste="message" href={l.conv} target="_blank" rel="noreferrer noopener" aria-label={tr('ak.messageVendeur')} title={tr('ak.messageVendeur')}>{ic('chat')}</a>
        : <BoutonIcone libelle={tr('ak.messageVendeur')} icone={ic('chat')} taille="compact" indisponible raison={tr('ak.pasDeConv')} attrs={{ 'data-ak-geste': 'message' }}/>}
      {onOuvrir ? <BoutonIcone libelle={tr('tableau.ouvrir')} icone={ic('box')} taille="compact" onClick={() => onOuvrir(l)} attrs={{ 'data-ak-geste': 'detail' }}/> : null}
    </span>
  );
}

// Au téléphone : une carte empilée par achat, les MÊMES informations que la ligne du tableau (photo, titre, prix, vendeur ;
// statut et délai ; transporteur et n° ; point ; code de retrait ; date ; le suivi d'un toucher).
function CarteTel({ l, x, onCode, onSuivi, Icon }) {
  const ic = (n) => (Icon ? <Icon name={n} size={18}/> : null);
  return (
    // (2 déc., main-vert) La carte n'est plus un role="button" qui CONTIENT d'autres boutons (axe nested-interactive : suivi,
    // code, n° de suivi) : son titre est LE bouton, étiré sur toute la carte (::after) ; les gestes passent au-dessus.
    <div className="ak-carte-tel" data-tt-ligne={l.cle} data-tt-statut-ligne={l.statut || ''} data-tt-coche={x.coche ? '1' : undefined} data-achat-tx={l.cle} data-achat-onglet={l.onglet || 'averifier'} data-achat-importe={l.importe ? '1' : undefined} data-achat-via={l.via || undefined} data-mentor-mention={mentionRecu(l.recuEtat) ? l.recuEtat : undefined}>
      <span className="ak-ct-haut">
        <span className="ak-ct-photo">{x.vignette}</span>
        <span className="ak-ct-texte">
          <button type="button" className="n-ct-ouvrir ak-ct-titre ak-ct-ouvrir" onClick={() => x.ouvrir(l)} aria-pressed={x.selection ? (x.coche ? 'true' : 'false') : undefined}>{l.titre || tr('tableau.sansTitre')}</button>
          {/* (18 déc., rangees-articles) au téléphone aussi : « 32 € · 👤 compte · le reste » (le compte : plusieurs comptes seulement) */}
          <span className="ak-ct-sous" data-tt-meta="">{l.prixArticle ? <b className="n-tt-article-prix" data-tt-prix-article="">{l.prixArticle}</b> : null}{x.plusieursComptes && l.compteArticle ? <span className="n-tt-article-qui" data-tt-compte-article={l.compteArticle}><IconeCompte/><span className="n-tt-article-qui-nom">{l.compteArticle}</span></span> : null}{l.sous ? <span className="n-tt-article-reste">{l.sous}</span> : null}</span>
        </span>
        {x.selection ? <span className="n-tt-rond" data-coche={x.coche ? '1' : undefined} aria-hidden="true"/> : <BoutonIcone libelle={tr('ak.suivi.titre')} icone={ic('truck')} onClick={(e) => { if (e) e.stopPropagation(); onSuivi(l); }} attrs={{ 'data-ak-geste': 'suivi' }}/>}
      </span>
      <span className="ak-ct-puces">
        <span className="n-tt-etiquette" data-tt-ton={l.statut === 'retirer' ? 'accent' : l.statut === 'arrive' ? 'vert' : l.statut === 'route' ? 'teal' : 'neutre'} title={l.statutTitre || undefined}>{l.statutLibelle}</span>
        <AnneauDelai d={l.delai}/>
        {l.transporteur && l.transporteur.nom ? <span className={'ak-ct-transp' + (l.transporteur.raison ? ' is-pas-dit' : '')} data-achat-transporteur={l.transporteur.cle || ''}
          data-achat-transporteur-raison={l.transporteur.raison || undefined} title={l.transporteur.raison ? tr('asc.raison.' + l.transporteur.raison) : undefined}>{l.transporteur.logo}<span>{l.transporteur.nom}</span></span> : null}
        {l.t != null ? <span className="ak-ct-date">{quandRelatif(l.t) || jourCourtMs(l.t)}</span> : null}
      </span>
      {l.statut === 'retirer' || l.suivi || enChemin(l) || (l.point && !(l.groupe && l.groupe.sorte === 'point' && l.groupe.point)) ? (
        <span className="ak-ct-bas">
          {l.statut === 'retirer' ? <CelluleCode l={l} onCode={onCode} Icon={Icon} enClair/> : null}
          {l.suivi ? <NumeroSuivi suivi={l.suivi}/> : null}
          <CellulePoint l={l}/>
        </span>) : null}
    </div>
  );
}

export default function AchatsTableau({ lignes, filtres = [], menusPlus = [], actions = [], onAction = null, compte = '', majLe, onRafraichir = null, onOuvrir = null, onCode = null, haut = null, pied = '', Icon = null, peutRelier = null, onRelier = null, lotDe = null, libelleDiviser = null, onDiviser = null, suiviLotDe = null, onSuiviLot = null, total = null, lireFrise = null, onExporter = null }) {
  const [onglet, setOngletBrut] = React.useState(lireOnglet);
  const setOnglet = (o) => { setOngletBrut(o); try { localStorage.setItem(MEMO_ONGLET, o); } catch (_) {} };
  const [suiviDe, setSuiviDe] = React.useState(null);
  const ordinateur = useOrdinateur();   // au téléphone, « Exporter » vit dans les actions de la sélection (la liste d'abord)
  const [maintenant] = React.useState(() => Date.now());
  const rangees = React.useMemo(() => (Array.isArray(lignes) ? lignes.map((l) => {
    const statut = l.statut || categorieAchat(l.etape);
    const plein = l.etape ? (l.etape.cleLabel ? tr(l.etape.cleLabel) : l.etape.label) : '';
    // (1er déc., capture de Julien : « Retourné à l'expéditeur · r… » coupé) L'étiquette reste COURTE (le nom de sa case) quand le
    // libellé de l'étape est long ; le libellé entier passe en infobulle.
    const court = plein && plein.length > 18 ? tr('tableau.achat.' + statut) : plein;
    return { ...l, statut, statutLibelle: court, statutTitre: plein && plein !== court ? plein : '',
      // (2 déc.) Sous le titre, comme Kops : le prix payé, le vendeur (lu), le compte.
      // (3 déc., lot import-achats-csv) un achat venu d'un fichier importé le dit, discrètement, au bout de la ligne.
      // (18 déc., rangees-articles — Kops) le prix et le compte forment la ligne sous le titre (`prixArticle`, `compteArticle`, dessinés
      // par le tableau : prix à l'encre, silhouette + pseudo) ; le reste suit en gris.
      prixArticle: l.prix || '', compteArticle: l.compte || '',
      sous: [mentionRecu(l.recuEtat) || '', l.vendeur ? '@' + l.vendeur : '', lotDe ? lotDe(l) : '', suiviLotDe ? suiviLotDe(l) : '', l.importe ? tr('aic.pastille') : '', l.via === 'kops' ? tr('kops.pastille') : l.via === 'vtools' ? tr('vtools.pastille') : l.via === 'souk' ? pastilleSouk() : ''].filter(Boolean).join(' · '),   // (15 déc., mentor) « Pas de reçu » juste après le prix : un long nom de compte ne la coupe jamais
      delai: statut === 'retirer' ? delaiRetrait({ limite: l.limite || '', arriveeMs: l.arriveeMs || null, transporteur: (l.transporteur && l.transporteur.cle) || '' }, maintenant) : null,
      texte: [l.titre, l.num ? 'n' + l.num + ' n°' + l.num : '', l.compte, l.transporteur && l.transporteur.nom, l.suivi && l.suivi.n, l.code, l.point && l.point.nom, l.point && l.point.adresse, l.destination && l.destination.connu ? [l.destination.nom, l.destination.adresse].join(' ') : '', l.champs && l.champs.vendeur, l.cle].filter(Boolean).join(' '),
      prixGrille: l.prix, attrs: { 'data-achat-tx': l.cle, 'data-achat-statut': statut, 'data-achat-onglet': l.onglet || 'averifier', 'data-achat-importe': l.importe ? '1' : undefined, 'data-achat-via': l.via || undefined, 'data-mentor-mention': mentionRecu(l.recuEtat) ? l.recuEtat : undefined } };
  }) : lignes), [lignes, lotDe, suiviLotDe, maintenant]);
  const comptes = React.useMemo(() => compterOnglets(Array.isArray(rangees) ? rangees : []), [rangees]);
  const dansOnglet = React.useMemo(() => (Array.isArray(rangees) ? lignesDeLOnglet(rangees, onglet) : rangees), [rangees, onglet]);
  // (2 déc., comme Kops) Article (photo, titre, prix, vendeur) · Transporteur (logo, n° de suivi cliquable) · Point relais · Statut ·
  // délai · Code de retrait (près de la date, Julien : « à côté de l'article, à côté de la date ») · Commandé le · trois gestes.
  const colonnes = [
    { cle: 'numero', libelle: tr('egalite.col.numero'), defaut: false, tri: (l) => l.num || null, rendu: (l) => (l.num ? <Plaque numero={l.num}/> : null) },
    { cle: 'prix', libelle: tr('tableau.col.prixPaye'), num: true, defaut: false, trierMenu: true, tri: (l) => valeurTriArticle(l, 'prix'), rendu: (l) => l.prix || null },
    { cle: 'marque', libelle: tr('ac.filtre.marque'), defaut: false, trierMenu: true, tri: (l) => valeurTriArticle(l, 'marque'), rendu: (l) => (l.champs && l.champs.marque) || null },
    { cle: 'taille', libelle: tr('ac.filtre.taille'), defaut: false, trierMenu: true, tri: (l) => valeurTriArticle(l, 'taille'), rendu: (l) => (l.champs && l.champs.taille) || null },
    { cle: 'transporteur', libelle: tr('tableau.col.transporteur'), replieVide: true, trierMenu: true, vide: (l) => !(l.transporteur && l.transporteur.nom) && !l.suivi, tri: (l) => (l.transporteur && !l.transporteur.raison && l.transporteur.nom) || null,
      rendu: (l) => <CelluleTransporteur l={l}/> },
    { cle: 'retrait', libelle: tr('ac.col.point'), replieVide: true, trierMenu: true, vide: (l) => !enChemin(l) && (!l.point || !!(l.groupe && l.groupe.sorte === 'point' && l.groupe.point)), tri: (l) => (l.point ? [l.point.nom, l.point.adresse].join(' ') : (l.destination && l.destination.connu ? [l.destination.nom || l.destination.sorte, l.destination.adresse].join(' ') : '')) || null,
      rendu: (l) => <CellulePoint l={l}/> },
    { cle: 'limite', libelle: tr('ac.col.limite'), defaut: false, trierMenu: true, num: true, tri: (l) => valeurTriArticle(l, 'limite'), rendu: (l) => (l.limite ? jourCourt(l.limite) : null) },
    { cle: 'statut', libelle: tr('tableau.col.statut'), tri: (l) => CATEGORIES_ACHAT.indexOf(l.statut) },
    { cle: 'delai', libelle: tr('ak.col.delai'), titreCourt: true, apresStatut: true, replieVide: true, vide: (l) => !l.delai, tri: (l) => (l.delai && Number.isFinite(l.delai.jours) ? l.delai.jours : l.delai && l.delai.depasse ? -1 : null), rendu: (l) => <AnneauDelai d={l.delai}/> },
    { cle: 'code', libelle: tr('tableau.col.code'), apresStatut: true, replieVide: true, vide: (l) => l.statut !== 'retirer', tri: (l) => l.code || null, rendu: (l) => <CelluleCode l={l} onCode={onCode} Icon={Icon}/> },
    { cle: 'date', libelle: tr('ak.col.commande'), num: true, apresStatut: true, trierMenu: true, tri: (l) => valeurTriArticle(l, 'date'), rendu: (l) => { const q = quandOuRien(l.t, maintenant); return q ? <span className="ak-date">{q}</span> : null; } },   // (18 déc.) « il y a 26 min », comme Kops
    { cle: 'gestes', libelle: tr('ak.col.gestes'), titreCourt: true, apresStatut: true, tri: false, rendu: (l) => <Gestes l={l} onSuivi={setSuiviDe} onOuvrir={onOuvrir} Icon={Icon}/> },
  ];
  const statuts = CATEGORIES_ACHAT.map((c) => ({ cle: c, libelle: tr('tableau.achat.' + c), ton: TON[c] }));
  const groupe = React.useCallback((l) => (l.groupe ? { cle: l.groupe.cle, titre: (n, tot) => <TeteGroupe g={l.groupe} n={n} total={tot}/> } : null), []);
  return (
    <>
    <TableauTravail id="achats" titre={tr('tableau.achats.titre')} compte={compte} majLe={majLe} onRafraichir={onRafraichir} lignes={dansOnglet} statuts={statuts} statutsDefaut={[]} menuStatut={false}
      apresOutils={Array.isArray(rangees) ? <OngletsStatut comptes={comptes} onglet={onglet} onChoisir={setOnglet}/> : null}
      outilsPlus={ordinateur && onExporter && Array.isArray(dansOnglet) ? <Bouton variante="teinte" taille="compact" icone={Icon ? <Icon name="doc" size={16}/> : null} indisponible={!dansOnglet.length} raison={tr('ak.videOnglet')} onClick={() => onExporter(dansOnglet)} attrs={{ 'data-ak-exporter': String(dansOnglet.length) }}>{tr('ac.act.exporter')}</Bouton> : null}
      carteTel={(l, x) => <CarteTel l={l} x={x} onCode={onCode} onSuivi={setSuiviDe} Icon={Icon}/>}
      filtres={filtres} menusPlus={menusPlus} colonnes={colonnes} groupe={onglet === 'toutes' || onglet === 'retirer' ? groupe : null} videVisibles menuTri
      actions={actions} onAction={onAction} directesMax={4} directesPossibles
      // (21 nov., lot relier-code) « Relier à une vente / annonce » : la feuille inverse de « Lier à un achat » (un achat arrivé, libre).
      menuLigne={onOuvrir ? (l) => [{ cle: 'ouvrir', libelle: tr('tableau.ouvrir'), onClick: () => onOuvrir(l) }, ...(l.code && onCode ? [{ cle: 'code', libelle: tr('tableau.col.code'), onClick: () => onCode(l) }] : []),
        ...(onRelier && peutRelier && peutRelier(l) ? [{ cle: 'relier', libelle: tr('achats.relierA'), onClick: () => onRelier(l) }] : []),
        // (17 déc., lot lots-achetes) « Suivi du lot » : la feuille du lot (src/natif/ecrans/LotAchete.jsx).
        ...(onSuiviLot && suiviLotDe && suiviLotDe(l) ? [{ cle: 'suivi-lot', libelle: tr('lotsuivi.titre'), onClick: () => onSuiviLot(l) }] : []),
        ...(onDiviser && l.etape && l.etape.step !== 0 ? [{ cle: 'diviser', libelle: libelleDiviser ? libelleDiviser(l) : tr('lotachat.diviser'), onClick: () => onDiviser(l) }] : [])] : null}
      onOuvrir={onOuvrir} unite={(n) => tr('tableau.achats', { n })} uniteSur={(n, tot) => tr('as.nSur', { n: n.toLocaleString(localeCourante()), total: tr('tableau.achats', { n: total != null && total > tot ? total : tot }) })} placeholder={tr('tableau.chercherAchat')} haut={haut} pied={pied}
      ligneTel={(l) => ({ sousTitre: [l.statutLibelle, (l.point && l.point.nom) || (l.transporteur && l.transporteur.nom) || '', l.t != null ? dateCourte(l.t) : ''].filter(Boolean).join(' · '), valeur: l.prix || null, detailValeur: l.code || l.compte, ton: l.statut === 'retirer' ? 'accent' : 'neutre' })}
      vide={onglet === 'toutes' ? tr('tableau.videAchats') : tr('ak.videOnglet')} Icon={Icon} attrs={{ 'data-achats-tableau': '', 'data-ak-onglet-choisi': onglet }}/>
    {suiviDe ? <FenetreSuivi ligne={(Array.isArray(rangees) && rangees.find((x) => x.cle === suiviDe.cle)) || suiviDe} lireFrise={lireFrise} onFermer={() => setSuiviDe(null)} onCode={onCode} Icon={Icon}/> : null}
    </>
  );
}
