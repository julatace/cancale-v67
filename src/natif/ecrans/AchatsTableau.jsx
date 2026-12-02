// ── src/natif/ecrans/AchatsTableau.jsx — Achats à l'ordinateur, en TABLEAU DE TRAVAIL (19 nov. soir) ──────────────────
// Les MÊMES achats que la liste d'Achats (Comptabilite, `buysBase`, du plus récent au plus ancien, `ordreRecent`) et la même
// étape (`etapeAchat` : Payé · En route · À retirer · Arrivé · À renvoyer · Annulé), rangée dans le filtre Statut. Le code de
// retrait n'est écrit que quand la règle des colis à retirer le donne (étape « À retirer », code lu). Une VUE.
//
// Props : lignes [{ cle, o, titre, photo, prix (texte), t, num, compte, transporteur: { nom, logo }, code, etape: { label, step, retour } }]
// · undefined · null ; (29 nov., achats-suivi) + point { nom, adresse }, limite 'AAAA-MM-JJ', manque ('suivi-pas-lu' · 'pas-expedie' · '') ;
// filtres ; compte ; majLe ; onRafraichir ; onOuvrir(l) ; onCode(l) ; haut ; pied ; Icon.
// (22 nov., achats-lot) lotDe(l) → texte du lot (« Lot de 3 articles ») · libelleDiviser(l) · onDiviser(l) : « Diviser cet achat ».
import React from 'react';
import { tr, localeCourante } from '../../i18n/index.js';
import { TableauTravail } from '../TableauTravail.jsx';
import { Plaque } from '../Plaque.jsx';
import './achats-suivi.css';

// (30 nov., lot colis-non-retire) + 'retourne' : un colis pas retiré, reparti chez l'expéditeur, remboursement pas encore
// prouvé — montré par défaut (de l'argent attendu), jamais « À retirer » ; remboursé ⇒ 'annule' (fini).
export const CATEGORIES_ACHAT = ['retirer', 'renvoyer', 'retourne', 'route', 'paye', 'arrive', 'annule'];
const TON = { retirer: 'ambre', renvoyer: 'ambre', retourne: 'neutre', route: 'teal', paye: 'neutre', arrive: 'vert', annule: 'neutre' };
// L'étape déjà calculée (`etapeAchat`) rangée dans sa case : une mise en forme, jamais une règle neuve.
export const categorieAchat = (e) => {
  if (!e) return 'paye';
  if (e.retour) return 'renvoyer';
  if (e.nonRetire === 'retourne') return 'retourne';
  if (e.step === 0) return 'annule';
  if (e.step === 4) return 'arrive';
  if (e.step === 3) return 'retirer';
  if (e.step === 2) return 'route';
  return 'paye';
};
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
// (29 nov., lot achats-suivi) Ce qui n'est pas su porte SA raison : « — » et la raison en infobulle (`data-achat-manque`) ; la
// phrase entière est dite UNE fois en tête du tableau (`haut`), jamais répétée sur chaque ligne.
const Manque = ({ l }) => (l && l.manque ? <span className="n-tt-vide-cellule" data-achat-manque={l.manque} title={tr('as.manque.' + l.manque)} aria-label={tr('as.manque.' + l.manque)}>—</span> : null);
// La date limite LUE (AAAA-MM-JJ) : « avant le 1 déc. », en gras (le jeton du geste) à 2 jours ou moins.
const joursAvant = (jour) => { const t = Date.parse(jour + 'T23:59:59'); return Number.isFinite(t) ? Math.floor((t - Date.now()) / 86400000) : null; };
function Retrait({ l, onCode }) {
  if (!l.point && !l.code) return null;
  const j = l.limite ? joursAvant(l.limite) : null;
  let date = ''; try { date = l.limite ? new Date(l.limite + 'T12:00:00').toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }) : ''; } catch (_) { date = ''; }
  return (
    <span className="n-tt-retrait" data-achat-retrait={l.cle}>
      {l.point ? <span className="n-tt-retrait-point" data-achat-point="" title={[l.point.nom, l.point.adresse].filter(Boolean).join(', ')}>{l.point.nom}</span> : null}
      {l.code || date ? <span className="n-tt-retrait-ligne">
        {l.code ? (onCode ? <button type="button" data-n-famille="lien" className="n-eg-cellule n-tt-code" data-achat-code={l.cle} aria-label={tr('tableau.voirCode', { code: l.code })} onClick={(e) => { e.stopPropagation(); onCode(l); }}>{l.code}</button> : <span className="n-tt-code">{l.code}</span>) : null}
        {date ? <span className="n-tt-retrait-limite" data-achat-limite={l.limite} data-presse={j != null && j <= 2 ? '1' : undefined}>{tr('as.limite', { date })}</span> : null}
      </span> : null}
    </span>
  );
}
const dateCourte = (ms) => { try { return new Date(ms).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }); } catch (_) { return ''; } };

export default function AchatsTableau({ lignes, filtres = [], compte = '', majLe, onRafraichir = null, onOuvrir = null, onCode = null, haut = null, pied = '', Icon = null, peutRelier = null, onRelier = null, lotDe = null, libelleDiviser = null, onDiviser = null }) {
  const rangees = React.useMemo(() => (Array.isArray(lignes) ? lignes.map((l) => ({ ...l, statut: categorieAchat(l.etape), statutLibelle: l.etape ? (l.etape.cleLabel ? tr(l.etape.cleLabel) : l.etape.label) : '',
    sous: [lotDe ? lotDe(l) : '', l.compte || ''].filter(Boolean).join(' · '),   // (22 nov., achats-lot) « Lot de 3 articles » · « Divisé en 3 · N°45 · 46 · 47 »
    texte: [l.titre, l.num ? 'n' + l.num + ' n°' + l.num : '', l.compte, l.transporteur && l.transporteur.nom, l.suivi && l.suivi.n, l.code, l.point && l.point.nom, l.cle].filter(Boolean).join(' '),
    prixGrille: l.prix, attrs: { 'data-achat-tx': l.cle } })) : lignes), [lignes]);
  const colonnes = [
    { cle: 'numero', libelle: tr('egalite.col.numero'), defaut: false, tri: (l) => l.num || null, rendu: (l) => (l.num ? <Plaque numero={l.num}/> : null) },
    { cle: 'prix', libelle: tr('tableau.col.prixPaye'), num: true, tri: (l) => l.prixNombre, rendu: (l) => l.prix || null },
    { cle: 'date', libelle: tr('tableau.col.date'), num: true, tri: (l) => l.t, rendu: (l) => (l.t != null ? dateCourte(l.t) : null) },
    // (29 nov., lot achats-suivi) Une colonne vide sur TOUTES les lignes ne prend pas de place (`replieVide`) ; une case vide dit
    // pourquoi (`Manque`). Le transporteur est écrit dès qu'une source reliée par identité le nomme, même sans n° de suivi.
    // (1er déc., achats-suivi-complet) CHAQUE achat dit son transporteur : son logo et son nom, ou « Pas encore dit » (pictogramme neutre)
    // avec SA raison en infobulle (`data-achat-transporteur-raison`) — jamais une case vide, jamais un transporteur deviné.
    { cle: 'transporteur', libelle: tr('tableau.col.transporteur'), replieVide: true, vide: (l) => !(l.transporteur && l.transporteur.nom), tri: (l) => (l.transporteur && !l.transporteur.raison && l.transporteur.nom) || null,
      rendu: (l) => (l.transporteur && l.transporteur.nom ? <span className={'n-tt-transporteur' + (l.transporteur.raison ? ' is-pas-dit' : '')} data-achat-transporteur={l.transporteur.cle || ''}
        data-achat-transporteur-raison={l.transporteur.raison || undefined} title={l.transporteur.raison ? tr('asc.raison.' + l.transporteur.raison) : undefined}>{l.transporteur.logo}<span>{l.transporteur.nom}</span></span> : <Manque l={l}/>) },
    // (20 nov.) Le N° de suivi : toucher = le copier (« Copié ✓ »), ↗ = le suivre chez SON transporteur (lien lu, jamais deviné).
    { cle: 'suivi', libelle: tr('tableau.col.suivi'), replieVide: true, vide: (l) => !l.suivi, tri: (l) => (l.suivi && l.suivi.n) || null, rendu: (l) => (l.suivi ? <NumeroSuivi suivi={l.suivi}/> : <Manque l={l}/>) },
    // (29 nov.) Le POINT (lu dans l'e-mail relié par SA transaction, SA conversation ou SON n°), le CODE et la date limite LUE.
    { cle: 'retrait', libelle: tr('as.col.retrait'), replieVide: true, vide: (l) => !(l.point || l.code), tri: (l) => (l.point && l.point.nom) || l.code || null,
      rendu: (l) => (l.point || l.code ? <Retrait l={l} onCode={onCode}/> : <Manque l={l}/>) },
    { cle: 'statut', libelle: tr('tableau.col.statut'), tri: (l) => CATEGORIES_ACHAT.indexOf(l.statut) },
  ];
  const statuts = CATEGORIES_ACHAT.map((c) => ({ cle: c, libelle: tr('tableau.achat.' + c), ton: TON[c] }));
  return (
    <TableauTravail id="achats" titre={tr('tableau.achats.titre')} compte={compte} majLe={majLe} onRafraichir={onRafraichir} lignes={rangees} statuts={statuts}
      statutsDefaut={['retirer', 'renvoyer', 'retourne', 'route', 'paye', 'arrive']} filtres={filtres} colonnes={colonnes}
      // (21 nov., lot relier-code) « Relier à une vente / annonce » : la feuille inverse de « Lier à un achat » (un achat arrivé, libre).
      menuLigne={onOuvrir ? (l) => [{ cle: 'ouvrir', libelle: tr('tableau.ouvrir'), onClick: () => onOuvrir(l) }, ...(l.code && onCode ? [{ cle: 'code', libelle: tr('tableau.col.code'), onClick: () => onCode(l) }] : []),
        ...(onRelier && peutRelier && peutRelier(l) ? [{ cle: 'relier', libelle: tr('achats.relierA'), onClick: () => onRelier(l) }] : []),
        ...(onDiviser && l.etape && l.etape.step !== 0 ? [{ cle: 'diviser', libelle: libelleDiviser ? libelleDiviser(l) : tr('lotachat.diviser'), onClick: () => onDiviser(l) }] : [])] : null}
      onOuvrir={onOuvrir} unite={(n) => tr('tableau.achats', { n })} uniteSur={(n, total) => tr('as.nSur', { n: n.toLocaleString(localeCourante()), total: tr('tableau.achats', { n: total }) })} placeholder={tr('tableau.chercherAchat')} haut={haut} pied={pied}
      ligneTel={(l) => ({ sousTitre: [l.statutLibelle, (l.point && l.point.nom) || (l.transporteur && l.transporteur.nom) || '', l.t != null ? dateCourte(l.t) : ''].filter(Boolean).join(' · '), valeur: l.prix || null, detailValeur: l.code || l.compte, ton: l.statut === 'retirer' ? 'ambre' : 'neutre' })}
      vide={tr('tableau.videAchats')} Icon={Icon} attrs={{ 'data-achats-tableau': '' }}/>
  );
}
