// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « À EXPÉDIER », « À VÉRIFIER » ET « DEPUIS TA DERNIÈRE VISITE » DU STOCK (19 déc. 2026, lot stock-sans-vendus)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Julien : « Le stock me propose de ranger des articles qui sont vendus, c'est débile » ; « tout doit être notifié, montré
// visuellement, avec des animations ». Ce que rend ce fichier, LU chez l'appelant (src/ecrans/Stock.jsx, règle
// src/stockVenteEtat.js) — rien n'est écrit ici, aucun N° n'est changé (§5) :
//   · « À expédier » : un article VENDU, encore là, à emballer. SA CASE en grand (la plaque « B7 »), SON N° : il le trouve en
//     deux secondes. Un toucher montre la case (le meuble ouvert, la case allumée). Il n'est jamais proposé « à ranger ».
//   · « À vérifier » : une vente pas sûre (remis en ligne après la vente, Vinted dit vendu sans vente lue) : l'article RESTE.
//   · Une ligne qui part (vendu et expédié) glisse et se replie ; une qui arrive (vente annulée, retour) apparaît en fondu.
//     Mouvement réduit : des fondus seuls (src/stockV2/aexpedier.css).
//   · « Depuis ta dernière visite : 3 retirés, 1 revenu » : UNE ligne, jamais une carte ; « × » l'oublie.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { Groupe, Rangee, Vignette } from '../natif/index.js';
import { Plaque } from '../natif/Plaque.jsx';
import { VignetteV4, titreTaille } from '../natif/v4.jsx';
import { cx } from '../natif/outils.js';
import { lettresMeubles, libelleCase, estPortant } from './casesV4.js';
import './aexpedier.css';
import '../natif/refonte-onglets.css';

// L'adresse d'une case (« B7 ») et le meuble en mots (« Étagère A · case 7 »), lus de la place notée (`ou`), jamais devinés.
export function adresseDe(ou, lettres) {
  if (!ou || !ou.meuble) return { adr: '', mots: '' };
  const l = lettres.get(String(ou.meuble.id));
  return { adr: l ? libelleCase(l, ou.i) : '', mots: tr(estPortant(ou.meuble) ? 'v4st.crochetX' : 'v4st.caseX', { m: String(ou.meuble.name || ''), n: nombre(Number(ou.i) + 1) }) };
}

// (29 déc., revue Stock n° 3) Le rouge des N° en double vient de la publication d'Annonces : absente ou vieille, c'est DIT (jamais
// « aucun doublon » en silence), avec le geste qui la refait (ouvrir Annonces).
// (1er janv., v20-stock) Un doublon CONNU se dit d'abord, en grand : SON N°, « deux articles », et « Régler » (Annonces, la seule qui
// remet de l'ordre, §5). « Pas vérifiés » ne se dit plus que si rien n'a pu être jugé.
export function DoublonsPasVerifies({ s }) {
  if (!s) return null;
  const D = Array.isArray(s.doublons) ? s.doublons : [];
  const aller = typeof s.verifierDoublons === 'function' ? s.verifierDoublons : null;
  if (D.length) return (
    <div className="stx-doublons" role="status" data-stock-doublons={String(D.length)}>
      <span className="stx-doublons-nums">{D.slice(0, 4).map((n) => <span key={n} data-stock-double-num={n}><Plaque numero={n} doublon grand/></span>)}{D.length > 4 ? <b>+{nombre(D.length - 4)}</b> : null}</span>
      <span className="stx-doublons-txt">{tr(D.length === 1 ? 'stock.dblUn' : 'stock.dblPlusieurs')}</span>
      {aller ? <button type="button" className="stx-doublons-geste" onClick={aller} data-stock-doublons-regler="">{tr('stock.dblRegler')}</button> : null}
    </div>
  );
  if (s.doublonsVerifies !== false || (s.nombres && (s.nombres.attente || s.nombres.enLigne == null))) return null;   // annonces pas lues : l'écran le dit déjà
  return (
    <p className="stx-depuis stx-dbl" role="status" data-stock-doublons-pas-verifies="">
      <span className="stx-depuis-txt">{tr('stock.dblPasVerifies')}</span>
      {aller ? <button type="button" className="sb-lien" onClick={aller} data-stock-doublons-verifier="">{tr('stock.dblVerifier')}</button> : null}
    </p>
  );
}

export function DepuisVisite({ d, oublier }) {
  if (!d || (!d.retires.length && !d.revenus.length)) return null;
  const morceaux = [
    d.retires.length ? tr(d.retires.length === 1 ? 'stx.depuis.retire' : 'stx.depuis.retires', { n: nombre(d.retires.length) }) : '',
    d.revenus.length ? tr(d.revenus.length === 1 ? 'stx.depuis.revenu' : 'stx.depuis.revenus', { n: nombre(d.revenus.length) }) : '',
  ].filter(Boolean).join(', ');
  return (
    <p className="stx-depuis" role="status" data-stx-depuis="" data-stx-depuis-retires={String(d.retires.length)} data-stx-depuis-revenus={String(d.revenus.length)}>
      <span className="stx-depuis-txt">{tr('stx.depuis', { liste: morceaux })}</span>
      {oublier ? <button type="button" className="stx-depuis-x" onClick={oublier} aria-label={tr('stx.depuis.oublier')} data-stx-depuis-oublier="">×</button> : null}
    </p>
  );
}

// `ordi` : à l'ordinateur, la MÊME forme que « À ranger » (Groupe + Rangee, alignés) ; au téléphone, la liste v4 (Lab + LigneListe).
// (26 déc., refonte des onglets) Les premiers seulement, puis « Voir les N autres » : à l'ordinateur la liste vit À CÔTÉ de l'étagère, au
// téléphone, de grandes cartes à faire glisser (la photo, la case en gros), comme les achats à retirer. Une ligne qui part ou qui arrive est toujours montrée (son mouvement).
const MONTRES = { ordi: 6, tel: 12 };
function Liste({ ordi, titre, quoi, n, lignes: toutes }) {
  const [tout, setTout] = React.useState(false);
  const max = ordi ? MONTRES.ordi : MONTRES.tel;
  const replie = !tout && toutes.length > max + 1;
  const lignes = replie ? toutes.filter((l, i) => i < max || /is-(sort|entre)/.test(l.className || '')) : toutes;
  const suite = toutes.length > max + 1 ? <button type="button" className="ro-suite" aria-expanded={tout} onClick={() => setTout((v) => !v)} data-stx-suite={quoi} data-stx-reste={String(toutes.length - lignes.length)}>{tout ? tr('ro.replier') : tr('ro.voirAutres', { n: nombre(toutes.length - lignes.length) })}</button> : null;
  if (ordi) return (
    <Groupe titre={titre} className="stx stx-ordi" attrs={{ 'data-stx': quoi, 'data-stx-n': String(n) }}>
      {lignes.map((l) => <Rangee key={l.cle} className={l.className} vignette={<Vignette src={l.photo || ''} alt=""/>} titre={l.titre || '—'} sousTitre={l.sous}
        fin={l.fin} onClick={l.onClick} attrs={l.attrs}/>)}
      {suite}
    </Groupe>);
  return (
    <section className="stx" data-stx={quoi} data-stx-n={String(n)}>
      <h2 className="ro-titre" data-stx-titre={quoi}>{titre}</h2>
      <div className="ro-rail" data-stx-liste={quoi}>
        {lignes.map((l) => <CarteRail key={l.cle} className={l.className} photo={l.photo || ''} titre={l.titre ? titreTaille(l.titre, null) : '—'} gros={l.adr || l.numero || '—'} avant={l.adr ? '' : tr('ro.numero')} attrsGros={l.attrsGros}
          sous={l.adr ? l.sous : l.sansNumero} onClick={l.onClick} attrs={l.attrs}/>)}
        {suite ? React.cloneElement(suite, { className: 'ro-rail-suite' }) : null}
      </div>
    </section>);
}

// UNE CARTE DU RAIL (26 déc., le style validé sur Achats) : la photo en grand, dessous ce qu'on cherche en gros (SA case, ou SON N°),
// le titre entier, puis une ligne. La carte entière se touche.
export function CarteRail({ photo = '', titre, gros, avant = '', sous = null, vide = false, doublon = false, onClick = null, className = '', attrs = null, attrsGros = null }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} className={cx('ro-rc', className, doublon && 'is-doublon')} onClick={onClick || undefined} {...(attrs || {})}>
      <span className="ro-rc-photo"><VignetteV4 src={photo} alt=""/></span>
      <span className={cx('ro-rc-gros', vide && 'is-vide')} {...(attrsGros || {})}>{avant ? <small>{avant}</small> : null}{gros}</span>
      <span className="ro-rc-titre">{titre}</span>
      {sous ? <span className="ro-rc-sous">{sous}</span> : null}
    </Tag>);
}

export function AExpedierStock({ lignes, meubles, onVoir, ordi = false }) {
  const lettres = React.useMemo(() => lettresMeubles(meubles || []), [meubles]);
  const L = Array.isArray(lignes) ? lignes : [];
  if (!L.length) return null;
  const n = L.filter((l) => !l.partant).length;
  const rangs = L.map((l) => {
    const { adr, mots } = adresseDe(l.ou, lettres);
    return { cle: l.cle, photo: l.photo, titre: l.titre, adr, numero: String(l.numero || ''), sansNumero: l.partant ? tr('stx.parti') : tr('stx.sansCase'), attrsGros: { 'data-stx-case': adr || '', 'aria-label': adr ? tr('stx.caseAria', { c: adr }) : tr('stx.sansCase') },
      sous: [tr('v4st.num', { num: String(l.numero) }), l.partant ? tr('stx.parti') : (mots || tr('stx.sansCase'))].filter(Boolean).join(' · '),
      className: cx('stx-ligne', l.partant && 'is-sort', l.arrivant && 'is-entre'),
      fin: adr ? <span className="v4st-plaque stx-case" data-stx-case={adr} aria-label={tr('stx.caseAria', { c: adr })}>{adr}</span> : null,   // (v20-stock) sans case : la ligne le dit, plus de cadre « — »
      onClick: l.partant || !onVoir || !l.ou ? null : () => onVoir(l),
      attrs: { 'data-stx-article': l.cle, 'data-stx-etat': l.partant ? 'parti' : l.etat, 'data-stx-num': String(l.numero), 'data-stx-adr': adr || 'aucune' } };
  });
  return <Liste ordi={ordi} titre={tr('stx.aExpedier', { n: nombre(n) })} quoi="aexpedier" n={n} lignes={rangs}/>;
}

export function AVerifierStock({ lignes, meubles, onVoir, ordi = false }) {
  const lettres = React.useMemo(() => lettresMeubles(meubles || []), [meubles]);
  const L = Array.isArray(lignes) ? lignes : [];
  if (!L.length) return null;
  const rangs = L.map((l) => {
    const { adr } = adresseDe(l.ou, lettres);
    return { cle: l.cle, photo: l.photo, titre: l.titre, adr, numero: String(l.numero || ''), sansNumero: tr('stx.raison.' + l.raison), attrsGros: adr ? { 'data-stx-case': adr } : null, sous: tr('v4st.num', { num: String(l.numero) }) + ' · ' + tr('stx.raison.' + l.raison), className: 'stx-ligne',
      fin: adr ? <span className="v4st-plaque stx-case" data-stx-case={adr}>{adr}</span> : null,
      onClick: onVoir && l.ou ? () => onVoir(l) : null, attrs: { 'data-stx-article': l.cle, 'data-stx-etat': 'averifier', 'data-stx-raison': l.raison } };
  });
  return <Liste ordi={ordi} titre={tr('stx.aVerifier', { n: nombre(L.length) })} quoi="averifier" n={L.length} lignes={rangs}/>;
}

// Les articles REVENUS au Stock pendant que l'écran est ouvert (vente annulée, retour) : leur ligne, où qu'elle soit (« À ranger »,
// l'étagère, la liste des articles), apparaît en fondu (`stx-revenu`, 280 ms). Rien n'est rendu ni écrit : une classe posée puis
// retirée sur les lignes déjà là, par leur clé de N° (`data-sr-ligne`, `data-v4st-article`, `data-v4st-ranger`).
export function ArriveesStock({ cles }) {
  const sig = Array.isArray(cles) ? cles.slice().sort().join(',') : '';
  React.useEffect(() => {
    if (!sig || typeof document === 'undefined') return undefined;
    const esc = (k) => (window.CSS && CSS.escape ? CSS.escape(k) : k.replace(/"/g, ''));
    const sel = sig.split(',').flatMap((k) => [`[data-sr-ligne="${esc(k)}"]`, `[data-v4st-article="${esc(k)}"]`, `[data-v4st-ranger="${esc(k)}"]`]).join(',');
    let els = [];
    const poser = () => { els = [...document.querySelectorAll(sel)]; for (const e of els) { e.classList.add('stx-revenu'); e.setAttribute('data-stx-revenu', ''); } };
    const r = requestAnimationFrame(poser);
    const t = setTimeout(() => { for (const e of els) { e.classList.remove('stx-revenu'); e.removeAttribute('data-stx-revenu'); } }, 1400);
    return () => { cancelAnimationFrame(r); clearTimeout(t); for (const e of els) { e.classList.remove('stx-revenu'); e.removeAttribute('data-stx-revenu'); } };
  }, [sig]);
  return null;
}
