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
// pied ; Icon ; peutRelier/onRelier ; lotDe/libelleDiviser/onDiviser.
import React from 'react';
import { tr, localeCourante } from '../../i18n/index.js';
import { TableauTravail } from '../TableauTravail.jsx';
import { Plaque } from '../Plaque.jsx';
import { CATEGORIES_ACHAT, categorieAchat } from '../../achatsColis.js';
import { valeurTriArticle } from '../../filtresArticles.js';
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
const dateCourte = (ms) => { try { return new Date(ms).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }); } catch (_) { return ''; } };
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

export default function AchatsTableau({ lignes, filtres = [], menusPlus = [], actions = [], onAction = null, compte = '', majLe, onRafraichir = null, onOuvrir = null, onCode = null, haut = null, pied = '', Icon = null, peutRelier = null, onRelier = null, lotDe = null, libelleDiviser = null, onDiviser = null, total = null }) {
  const rangees = React.useMemo(() => (Array.isArray(lignes) ? lignes.map((l) => {
    const statut = l.statut || categorieAchat(l.etape);
    const plein = l.etape ? (l.etape.cleLabel ? tr(l.etape.cleLabel) : l.etape.label) : '';
    // (1er déc., capture de Julien : « Retourné à l'expéditeur · r… » coupé) L'étiquette reste COURTE (le nom de sa case) quand le
    // libellé de l'étape est long ; le libellé entier passe en infobulle.
    const court = plein && plein.length > 18 ? tr('tableau.achat.' + statut) : plein;
    return { ...l, statut, statutLibelle: court, statutTitre: plein && plein !== court ? plein : '',
      sous: [lotDe ? lotDe(l) : '', l.compte || ''].filter(Boolean).join(' · '),
      texte: [l.titre, l.num ? 'n' + l.num + ' n°' + l.num : '', l.compte, l.transporteur && l.transporteur.nom, l.suivi && l.suivi.n, l.code, l.point && l.point.nom, l.point && l.point.adresse, l.champs && l.champs.vendeur, l.cle].filter(Boolean).join(' '),
      prixGrille: l.prix, attrs: { 'data-achat-tx': l.cle, 'data-achat-statut': statut } };
  }) : lignes), [lignes, lotDe]);
  const colonnes = [
    { cle: 'numero', libelle: tr('egalite.col.numero'), defaut: false, tri: (l) => l.num || null, rendu: (l) => (l.num ? <Plaque numero={l.num}/> : null) },
    { cle: 'prix', libelle: tr('tableau.col.prixPaye'), num: true, trierMenu: true, tri: (l) => valeurTriArticle(l, 'prix'), rendu: (l) => l.prix || null },
    { cle: 'date', libelle: tr('tableau.col.date'), num: true, trierMenu: true, tri: (l) => valeurTriArticle(l, 'date'), rendu: (l) => (l.t != null ? dateCourte(l.t) : null) },
    { cle: 'marque', libelle: tr('ac.filtre.marque'), defaut: false, trierMenu: true, tri: (l) => valeurTriArticle(l, 'marque'), rendu: (l) => (l.champs && l.champs.marque) || null },
    { cle: 'taille', libelle: tr('ac.filtre.taille'), defaut: false, trierMenu: true, tri: (l) => valeurTriArticle(l, 'taille'), rendu: (l) => (l.champs && l.champs.taille) || null },
    // (29 nov.) Une colonne vide sur les lignes montrées ne prend pas de place (`replieVide`) ; une case vide dit pourquoi (`Manque`).
    { cle: 'transporteur', libelle: tr('tableau.col.transporteur'), replieVide: true, vide: (l) => !(l.transporteur && l.transporteur.nom), tri: (l) => (l.transporteur && l.transporteur.nom) || null,
      rendu: (l) => (l.transporteur && l.transporteur.nom ? <span className="n-tt-transporteur" data-achat-transporteur={l.transporteur.cle || ''}>{l.transporteur.logo}<span>{l.transporteur.nom}</span></span> : <Manque l={l}/>) },
    { cle: 'suivi', libelle: tr('tableau.col.suivi'), replieVide: true, vide: (l) => !l.suivi, tri: (l) => (l.suivi && l.suivi.n) || null, rendu: (l) => (l.suivi ? <NumeroSuivi suivi={l.suivi}/> : <Manque l={l}/>) },
    // Le CODE de retrait (chiffres tabulaires) et la date limite LUE. Ordre visible : Article, Prix, Date, Transporteur, N° de suivi, Code, Statut.
    { cle: 'code', libelle: tr('tableau.col.code'), replieVide: true, vide: (l) => !(l.code || l.limite), tri: (l) => l.code || null,
      rendu: (l) => (l.code || l.limite ? <CodeRetrait l={l} onCode={onCode}/> : <Manque l={l}/>) },
    // Le POINT ENTIER (lu pour CE colis) : caché par défaut (il est dans l'intertitre et le filtre), triable.
    { cle: 'retrait', libelle: tr('ac.col.point'), defaut: false, replieVide: true, trierMenu: true, vide: (l) => !l.point, tri: (l) => (l.point ? [l.point.nom, l.point.adresse].join(' ') : '') || null,
      rendu: (l) => (l.point ? <PointEntier p={l.point}/> : <Manque l={l}/>) },
    { cle: 'limite', libelle: tr('ac.col.limite'), defaut: false, trierMenu: true, num: true, tri: (l) => valeurTriArticle(l, 'limite'), rendu: (l) => (l.limite ? jourCourt(l.limite) : null) },
    { cle: 'statut', libelle: tr('tableau.col.statut'), tri: (l) => CATEGORIES_ACHAT.indexOf(l.statut) },
  ];
  const statuts = CATEGORIES_ACHAT.map((c) => ({ cle: c, libelle: tr('tableau.achat.' + c), ton: TON[c] }));
  const groupe = React.useCallback((l) => (l.groupe ? { cle: l.groupe.cle, titre: (n, tot) => <TeteGroupe g={l.groupe} n={n} total={tot}/> } : null), []);
  return (
    <TableauTravail id="achats" titre={tr('tableau.achats.titre')} compte={compte} majLe={majLe} onRafraichir={onRafraichir} lignes={rangees} statuts={statuts}
      statutsDefaut={['retirer', 'renvoyer', 'retourne', 'route', 'paye', 'arrive']} filtres={filtres} menusPlus={menusPlus} colonnes={colonnes} groupe={groupe} videVisibles menuTri
      actions={actions} onAction={onAction} directesMax={4} directesPossibles
      // (21 nov., lot relier-code) « Relier à une vente / annonce » : la feuille inverse de « Lier à un achat » (un achat arrivé, libre).
      menuLigne={onOuvrir ? (l) => [{ cle: 'ouvrir', libelle: tr('tableau.ouvrir'), onClick: () => onOuvrir(l) }, ...(l.code && onCode ? [{ cle: 'code', libelle: tr('tableau.col.code'), onClick: () => onCode(l) }] : []),
        ...(onRelier && peutRelier && peutRelier(l) ? [{ cle: 'relier', libelle: tr('achats.relierA'), onClick: () => onRelier(l) }] : []),
        ...(onDiviser && l.etape && l.etape.step !== 0 ? [{ cle: 'diviser', libelle: libelleDiviser ? libelleDiviser(l) : tr('lotachat.diviser'), onClick: () => onDiviser(l) }] : [])] : null}
      onOuvrir={onOuvrir} unite={(n) => tr('tableau.achats', { n })} uniteSur={(n, tot) => tr('as.nSur', { n: n.toLocaleString(localeCourante()), total: tr('tableau.achats', { n: total != null && total > tot ? total : tot }) })} placeholder={tr('tableau.chercherAchat')} haut={haut} pied={pied}
      ligneTel={(l) => ({ sousTitre: [l.statutLibelle, (l.point && l.point.nom) || (l.transporteur && l.transporteur.nom) || '', l.t != null ? dateCourte(l.t) : ''].filter(Boolean).join(' · '), valeur: l.prix || null, detailValeur: l.code || l.compte, ton: l.statut === 'retirer' ? 'accent' : 'neutre' })}
      vide={tr('tableau.videAchats')} Icon={Icon} attrs={{ 'data-achats-tableau': '' }}/>
  );
}
